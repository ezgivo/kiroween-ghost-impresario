# Design: The Ghost Impresario

## Overview
Three layers, one direction of dependency:

```
UI (DOM, audio, demo)  ->  Engine (pure interview logic)
UI                     ->  Package (templates, Kiro prompt, ZIP)
```

- **Engine** and **Package** are pure TypeScript: no DOM, no audio. Vitest runs them in Node.
- **UI** is thin: it turns Engine results into a face, a sound and a line of text.
- The PlantPal fixture drives both the e2e test and `?demo=plantpal`, so they cannot drift.

## File layout
```
index.html
src/
  main.ts                 boot: wire lobby -> stage -> result, read ?demo
  style.css               stage, curtain, ghost, placeholders, reduced motion
  engine/
    types.ts              Slot, Verdict, Reaction, State, StepResult
    words.ts              word lists: dodge, hedge, filler, stop, known-short, yes, no
    text.ts               normalize(), tokens(), contentWords()
    classifier.ts         classify(text, slot, firedProbes) -> Verdict (+ probe)
    probes.ts             probe table, one per slot
    escalation.ts         reactionFor(verdict, streak)
    lines.ts              ghost lines per slot and verdict
    interview.ts          start(), answer(state, text) -> StepResult  (pure reducer)
    script.ts             toScript(state) -> Script
  package/
    build.ts              buildPackage(script) -> PackageFile[]
    kiroPrompt.ts         buildKiroPrompt(files) -> string
    zip.ts                buildZip(files, type) -> Promise<Blob | Uint8Array>
  templates/              one function per package file: (s: Script) => string
    requirements.ts design.ts tasks.ts acceptance.ts
    passCriteria.ts status.ts next.ts howToUse.ts
  ui/
    audio.ts              AudioManager: unlock, play, loop, mute, volume
    ghost.ts              setReaction(): swap image, play sound, placeholder on error
    stage.ts              curtain open, line bubble, input form, LISTENING on input
    result.ts             file list, preview, Copy for Kiro, Download ZIP
  demo/
    autoplay.ts           types fixture answers into the real input and submits
tests/
  fixtures/plantpal.ts    the 13-step scenario (single source of truth)
  classifier.test.ts      example-based rules
  classifier.property.test.ts   fast-check properties
  interview.test.ts       escalation, probes, confirmation, reopen
  plantpal.e2e.test.ts    full run + package + ZIP + Kiro prompt
.github/workflows/deploy.yml
vite.config.ts            base: '/kiroween-ghost-impresario/'
```

## Engine

### Types
```ts
type Slot = 'PLAY' | 'AUDIENCE' | 'MAIN_SCENE' | 'BOUNDARIES' | 'PROPS' | 'FINALE';
type Verdict = 'NONSENSE' | 'DODGE' | 'VAGUE' | 'OPEN_DOOR' | 'CLEAR';
type Reaction = 'WAITING' | 'LISTENING' | 'APPROVE' | 'DISAPPOINTED' | 'IRRITATED' | 'FURIOUS';
type Phase = 'INTERVIEW' | 'CONFIRM' | 'APPROVED';

interface SlotState { answers: string[]; clear: boolean }

interface State {
  phase: Phase;
  current: Slot | null;           // slot being asked; null in CONFIRM / APPROVED
  slots: Record<Slot, SlotState>;
  firedProbes: string[];          // probe ids, each fires once
  streak: number;                 // consecutive bad answers
}

interface StepResult {
  state: State;                   // new state (old one is never mutated)
  verdict: Verdict | 'YES' | 'NO' | 'UNCLEAR';
  reaction: Reaction;
  line: string;                   // what the ghost says next
  probeId?: string;
  asked: Slot | 'CONFIRM';        // what this answer was answering
}
```

### Text helpers (`text.ts`, `words.ts`)
- `normalize`: lowercase, curly quotes to straight, collapse spaces, trim.
- `tokens`: split on anything that is not a letter, digit, `'` or `-`.
- `contentWords`: tokens minus stop words (a, an, the, it, when, and, ...), filler words (app, website, project, tool, thing, idea, platform, system) and hedge words.
- Hedge list: maybe, probably, something, stuff, things, etc, kind of, sort of, everyone, anyone, anything.
- Known-short list (not nonsense): idk, nvm, tbd, ok, y, n.

### Classifier (`classify`)
First match wins:

| # | Verdict | Rule |
|---|---|---|
| a | NONSENSE | fewer than 2 letters; one repeated character (`/^(.)\1+$/` after removing spaces); keyboard mash (4+ chars of a keyboard row run like `asdf`, `qwer`, `zxcv`, `hjkl`, or 6+ consonants in a row); every word has no vowel (`aeiouy`) and is not in known-short |
| b | DODGE | contains a dodge phrase AND fewer than 3 content words remain after removing it |
| c | VAGUE | (has a hedge word AND fewer than 3 content words) OR zero content words |
| d | OPEN_DOOR | the slot's probe is not yet fired AND `probe.missing(text)` is true |
| e | CLEAR | everything else |

"When unsure, accept" is built in: every bad rule needs a positive signal, and long concrete answers escape b and c through the 3-content-word floor.

### Probes (`probes.ts`)
One probe per slot. `missing(text)` is true when no keyword appears as a token (or phrase).

| Slot | id | Missing when no word from | Line |
|---|---|---|---|
| PLAY | `pitch` | (fewer than 4 words) | "A NAME is not a PLAY! What HAPPENS in it?!" |
| AUDIENCE | `specific` | who, that, with, in, at, for, from, aged, living, working | "WHICH ones?! Name the crowd, not the planet!" |
| MAIN_SCENE | `failure` | fail, fails, failed, miss, missed, forget, forgets, forgot, offline, backup, fallback, retry, error, late, if, unless | "And when someone FORGETS? The fern DIES? You didn't think of that?!" |
| BOUNDARIES | `not` | no, not, never, without, won't, don't, except, only | "That is what it DOES. What will it NOT do?!" |
| PROPS | `where` | stored, store, saved, local, localstorage, device, browser, server, cloud, database, db, account, file, private, only, see, visible, access | "And WHERE do these props live? Who may LOOK at them?!" |
| FINALE | `measurable` | test, tests, pass, passes, measure, within, seconds, minutes, percent, count, each, every, any digit, one..ten | "'Works'?! Give me a TEST I can watch pass or fail!" |

### Escalation (`escalation.ts`)
```
base:  NONSENSE=3  DODGE=2  OPEN_DOOR=2  VAGUE=1
tier = min(3, base + streak - 1)      // streak counts this answer
1 -> DISAPPOINTED, 2 -> IRRITATED, 3 -> FURIOUS
CLEAR -> APPROVE, streak = 0
```

### Interview reducer (`interview.ts`)
- `start()` returns the first state and the PLAY question. Reaction WAITING.
- `answer(state, text)`:
  - **INTERVIEW phase**
    - CLEAR: append answer, mark slot clear, streak 0, move to next open slot. Line = "Hmm." + next question.
    - OPEN_DOOR: append answer (it is concrete), record probe as fired, streak +1, stay on slot. Line = probe line.
    - VAGUE: streak +1, stay. Line = sharper question for the slot.
    - DODGE / NONSENSE: streak +1, stay. Line = dodge or nonsense line.
    - When no open slot is left: phase CONFIRM, line = `So: ${name}, for ${audience}, without ${boundaries}. Yes?`
  - **CONFIRM phase** (yes/no checked before the classifier)
    - yes, y, yep, yeah, correct, sure -> phase APPROVED, reaction APPROVE, line "Hmm. ...I will stage it."
    - no / nope + a slot word -> re-open that slot (clear answers, keep fired probes), phase INTERVIEW.
    - no alone -> stay, line "Then WHICH part is wrong?"
    - anything else -> UNCLEAR, IRRITATED, line "Yes or no. It is not a riddle."
- Slot words for re-open: play/name/pitch, audience/who, scene/features, boundaries/limits, props/data, finale/done/test.
- Lines rotate by attempt count, so the same state always gives the same line.

### Script (`script.ts`)
```ts
interface Script {
  name: string; pitch: string; slug: string;
  audience: string; features: string[]; boundaries: string;
  props: string; criteria: string[];
}
```
- `name`: text before `:` or ` - `; else first capitalized word; else first 3 words.
- `slug`: name, lowercase, non `a-z0-9` -> `-`, trimmed. Empty -> `my-play`.
- `features`: MAIN_SCENE answers split into clauses on `;`, `.` and `, then`.
- `criteria`: FINALE answers that pass the measurable probe. If none, all FINALE answers.

## Package

### `buildPackage(script)` -> `PackageFile[]`
```ts
interface PackageFile { path: string; content: string }
```
Fixed order, fixed paths:
1. `.kiro/specs/<slug>/requirements.md` (EARS: one requirement per feature, one per criterion, one for boundaries)
2. `.kiro/specs/<slug>/design.md`
3. `.kiro/specs/<slug>/tasks.md` (Act 1 foundation, Act 2 one `[parallel]` task per feature, Act 3 integration + tests + polish)
4. `tests/acceptance.feature` (one scenario per feature and per criterion)
5. `PASS_CRITERIA.md`
6. `STATUS.md` (Act 1 current, all boxes empty)
7. `.kiro/steering/next.md`
8. `HOW_TO_USE.md`

Templates are plain template-literal functions. No template engine.

### Copy for Kiro (`kiroPrompt.ts`)
One plain-text prompt:
```
Create these files in this repository with exactly this content.
Create folders as needed. If a file already exists, ask before overwriting.
When done, list the files you created.

### FILE: .kiro/specs/plantpal/requirements.md
````markdown
...exact content...
````
```
- The fence uses one more backtick than the longest backtick run in the content (minimum 3), so no file can break out of its block.
- Content is inserted unchanged.

### ZIP (`zip.ts`)
- JSZip: `zip.file(path, content)` for every file.
- Browser: `generateAsync({ type: 'blob' })` -> object URL -> `<a download="<slug>-kiro-package.zip">`.
- Tests: `generateAsync({ type: 'uint8array' })`, then read it back with `JSZip.loadAsync`.

## UI

### Screens
1. **Lobby**: dark stage, closed curtain, "Enter the theatre" button.
2. **Stage**: curtain halves slide apart, ghost image, speech line (also `aria-live="polite"`), chat panel (see Chat panel).
3. **Result**: file list (left), selected file preview in `<pre>` (right), "Copy for Kiro" (primary), "Download ZIP" (secondary).
4. **Mute** button fixed in a corner on all screens.

### Ghost (`ghost.ts`)
- One `<img>`, `mix-blend-mode: screen` over the stage. Source swaps by reaction.
- `onerror` -> add `.ghost--placeholder`: a CSS ghost shape whose color and tilt show the reaction. Text still shows.
- Input `input` event -> LISTENING; submit -> reaction from the Engine.

### Audio (`audio.ts`)
- Files: `sfx-door-creak.mp3`, `sfx-curtain.mp3`, `sfx-wind-whisper.mp3` (loop), `sfx-cane-tap.mp3`, `sfx-thunder.mp3`, `sfx-wail.mp3`.
- Nothing is created before the Enter click. The click unlocks and preloads.
- Volumes: effects 0.35, ambience 0.12. Mute sets all to 0 and remembers in `localStorage`.
- Every `play()` is wrapped: a missing file or a blocked play is ignored silently.

### Chat panel (Act 4)
- `index.html` `#stage`: `#curtain`, `#ghost` (top), then `#chat` (panel) holding `#history` (`role="log"`, `aria-live="polite"`), `#typing`, and `#answer-form` with a labelled `<textarea id="answer-input" rows="3">` and a Send button. `#line` stays as a visually hidden, `aria-hidden` mirror of the latest ghost line (old contract; the history is what is announced).
- `stage.ts`: `say(text)` adds a ghost message (inline-SVG avatar, `textContent` only). Submit adds a right-aligned user message, then calls `onSubmit`. `setTyping(on)` shows `#typing`. Enter sends through `form.requestSubmit()`; Shift+Enter and IME composition are left alone. The textarea grows from its `scrollHeight`; CSS sets min 3 rows, max 8 rows.
- `main.ts`: the reaction (face, sound, state) is applied at once. The ghost line shows after a 700 ms "He is listening..." pause (`THINK_MS`).
- Layout: `#stage` fills the viewport. `#chat` is absolute at the bottom, 45% high (50% under 640px, full width, rounded top). `#ghost` fills the space above it.

### Closing line (Act 4)
- `lines.ts` has `closing()`. When the package is built, `#result` shows `#closing` (approve image + bubble with the line) above the two buttons, and plays `sfx-cane-tap.mp3`. The result screen still replaces the stage.

### Animations (Act 4)
- Kept from 3.6: curtain slide, ghost float, FURIOUS flicker. Added: shake on DISAPPOINTED (`.is-thunder`, restarted by removing the class, forcing a reflow, adding it again), message fade-in, typing dots, chat panel rise.
- Every `@keyframes` file ends with one `prefers-reduced-motion` block: `animation: none; transition: none`.

### Lines table (ghost lines that are not per-slot)
| Moment | Line |
|---|---|
| Confirm yes | "Hmm. ...I will stage it." |
| Package ready (closing) | "Take this and open it in Kiro. My crew will know what to do." |
| Typing indicator | "He is listening..." (UI text, not a ghost line) |

### Reduced motion
- `@media (prefers-reduced-motion: reduce)`: no curtain slide (it just opens), no ghost float, demo shows answers at once.

### Demo (`autoplay.ts`)
- Active only with `?demo=plantpal`. The Enter click is still needed (browsers block audio without it).
- For each fixture step: type the answer into the real textarea (35 ms per char), submit through the same handler as a human, wait 1.8 s.
- Ends on the normal result screen.

## Error handling
| Problem | Behavior |
|---|---|
| Image missing | CSS placeholder, app goes on |
| Sound missing or blocked | silent, app goes on |
| Clipboard API missing or denied | show prompt in a selected `<textarea>` + "Press Ctrl/Cmd+C" |
| Unknown `?demo=` value | ignored, normal mode |

## Testing

### Example tests
- Each classifier rule, including borderline accepts ("No payments, no chat." is CLEAR).
- Escalation table, probe fires once, confirmation yes / no + slot / no alone.

### Properties (fast-check)
1. Determinism: `classify(x, s, p)` twice gives the same result.
2. A single character repeated 2+ times is NONSENSE.
3. A string with no letters is NONSENSE.
4. Any dodge phrase, any case, extra spaces -> DODGE.
5. After a CLEAR answer, `streak === 0`.
6. On a bad streak of length n, the tier is at least min(3, n) and never above FURIOUS.
7. `buildKiroPrompt(files)` contains every path and every content, for any generated file content (including backticks).

### PlantPal e2e (`tests/plantpal.e2e.test.ts`)
- Runs all 13 fixture steps through `start()` and `answer()`.
- Per step asserts: the slot asked, the reaction, the probe id (or none). Failure message names the step number.
- At the end: phase APPROVED, slug `plantpal`.
- Builds the package, asserts the 8 exact paths.
- Builds the ZIP, reads it back, asserts same paths and same content.
- Builds the Kiro prompt, asserts it contains every path and content.

## Deploy
- `.github/workflows/deploy.yml` on push to `main`: `npm ci` -> `npm test` -> `npm run build` -> upload `dist` -> deploy to GitHub Pages.
- `vite.config.ts`: `base: '/kiroween-ghost-impresario/'`. Asset URLs use `import.meta.env.BASE_URL`.

## Decisions
- **Pure reducer engine**: easy to test and replay. The demo is just the fixture fed through the same path.
- **One probe per slot**: enough to show the idea and keeps the demo predictable.
- **Fixture lives in `tests/`, imported by the demo**: one source of truth, as asked.

## Act 5: layout and motion

### Layout (desktop > 640px)
- `#stage` is fixed full screen. The stage image is `#stage::before` (it fades in over 2.5 s).
- `#chat`: `left: 1.5rem; top/bottom: 1.5rem; width: clamp(20rem, 40vw, 40rem)`. Background `rgba(27,22,38,.86)` plus `backdrop-filter: blur(10px)`. Worst case (panel over a white pixel) still gives text contrast above 4.5:1; a test computes it.
- `#ghost`: bottom aligned, `height: min(98vh, 100vw)`, aspect 896/1200, `left` = chat right edge minus 8rem, so he sits partly behind the chat (chat has the higher z-index).
- Mobile (<= 640px): ghost on top 45%, chat bottom sheet 55%, as in Act 4.

### Ghost DOM and motion (`src/ui/ghost.ts`, `ghost.css`)
```
#ghost
  .ghost-glow                       slow pulse (opacity + scale)
  .ghost-float                      idle: individual CSS props translate / rotate / scale, 3 different periods
    .ghost-rig[data-reaction]       held pose by transition on transform (lean, sink)
      .ghost-fx.is-<reaction>       one-shot keyframes (nod, shake, furious)
        img.ghost x2                two layers, opacity crossfade 700 ms, mix-blend-mode: screen
```
- Each layer owns an `<img>`. `setReaction` writes the new image on the hidden layer, then swaps which layer is visible. `ghost.img` is a getter for the visible layer.
- Same image as now: no swap (no flash). Repeated LISTENING does nothing.
- Classes `is-furious` and `is-thunder` stay on the visible img and on `.ghost-fx`. `is-thunder` now marks DISAPPOINTED (the sink pose).
- Separate wrappers let idle, held pose and one-shot motion add up without one animation overwriting another.
- All images are preloaded once, so the crossfade never shows a blank layer.

### Pace (`src/main.ts`, `src/demo/autoplay.ts`, `src/ui/stage.ts`)
- `?speed=N` is read once by `getSpeed()` (default 1). Every wait below is divided by it.
- Constants: type 45 ms per char, jitter pauses, react delay 1200 ms (demo only), think 700 ms, word 90 ms, between lines 1500 ms, result delay 1500 ms after the line is done.
- Jitter: a small seeded generator (fixed seed), bounded 0 to 260 ms, so a run is the same every time.
- Real users: the face reacts at once, as before. In the demo the face waits 1.2 s while "He is listening..." shows.
- `stage.say(text, { wordMs, onDone })` puts each word in a span with opacity 0 and fades them in one by one. The text is in the DOM from the start, so history, tests and screen readers see it whole.
- `main` keeps a `settled` promise per answer; the demo awaits it, then waits 1.5 s.

### Curtain, dust, chat
- Curtain: `transition: transform 2.5s cubic-bezier(.65,0,.35,1)`. `openCurtain()` forces a reflow first, so the transition always runs.
- Dust: 16 `<i>` in `#dust` (aria-hidden), made in `createStage` from fixed numbers. Each drifts up with transform and opacity, 20 to 34 s.
- Chat: `msg-in` 250 ms ease-out, typing dots, caret pulse.
- Reduced motion: every CSS file sets `animation: none` and `transition: none`; JS shows lines and demo answers at once and the layers swap without a fade.

### Decisions
- Real users keep the instant face reaction (Act 4 behavior and tests); the 1.2 s hold is demo only.
- Word-by-word lines apply to everyone, with the result screen timed after the line ends.
- Timing tests pass `?speed=50`. No assertion changes.


---

# Acts 6-8: Live Kiro mode, wander, finale, video

## Big picture
```
Browser page (Pages or localhost)
  Theatre mode:  engine (rules)  ->  ghost face/sound   (unchanged)
  Live mode:     src/live/client  <--WebSocket-->  bridge/server  <--stdio ACP-->  kiro-cli acp
                 tag -> verdict -> reactionFor() -> ghost face/sound
```
- Both modes feed the same `Ghost`, `Stage`, `Result`. Only the source of the ghost's line and verdict differs.
- "Kiro scope mode" means Kiro's spec flow (requirements, design, tasks). The Kiro chat itself cannot be put in an iframe, so the page owns the chat UI and Kiro runs behind it.

## New file layout
```
bridge/
  server.ts            WebSocket server, origin check, one client, size cap
  acp.ts               spawns `kiro-cli acp`, JSON-RPC over stdio, session/prompt stream
  guard.ts             path check (inside --project), tool allow-list, permission replies
  files.ts             reads the eight package paths from --project
  interview-prompt.md  the instruction Kiro gets at session start
  README.md            how to run, how the live link finds it
src/live/
  protocol.ts          message shapes shared with the bridge (no imports from bridge/)
  tags.ts              parseTag(text) -> { text, tag }; tagToVerdict(tag)
  client.ts            detect(), connect(), send(text), onLine(cb), onDone(cb), close()
  mode.ts              pickMode(url, detectResult) -> 'live' | 'rules'
src/ui/
  wander.ts / wander.css     idle drift controller
  finale.ts / finale.css     crew scene
  ghostVideo.ts              optional video layer with PNG fallback
assets-src/                  raw generated media (owner copies to public/assets)
docs/asset-log.md, docs/prompts/
trailer/                     optional HyperFrames project (own package.json, Node 22.19+)
```

## Wire protocol (`src/live/protocol.ts`)
Browser to bridge:
```ts
{ type: 'hello' }
{ type: 'user', text: string }          // max 8 KB
{ type: 'bye' }
```
Bridge to browser:
```ts
{ type: 'ready', project: string }       // folder name only
{ type: 'chunk', text: string }          // streamed Kiro text
{ type: 'turn-end' }                     // Kiro finished this reply
{ type: 'files', files: PackageFile[], missing: string[] }
{ type: 'error', message: string }
```
- The page buffers `chunk` text until `turn-end`, then parses the tag and shows the whole line (the word-by-word reveal already exists in `stage.say`).
- Any `error`, close, or 20 s of silence: page switches to Theatre mode and the ghost says one line: "The wires are cut. Back to my rules."

## Tags (`src/live/tags.ts`)
- Last non-empty line of the reply must match `^\[\[ghost:\s*(approve|probe|vague|dodge|nonsense|confirm|done)\s*\]\]$`.
- `parseTag` returns the text without that line and the tag (default `probe`).
- Verdict map: approve -> CLEAR, probe -> OPEN_DOOR, vague -> VAGUE, dodge -> DODGE, nonsense -> NONSENSE. `confirm` keeps the WAITING face and does not change the streak. `done` triggers the finale, then `files`.
- `streak` is counted in the page with the same rule as Theatre (clear answer resets). No new engine code: `reactionFor` is reused as is.

## Bridge (`bridge/`)
- `acp.ts` start: `kiro-cli acp --trust-tools <read,write>` with `cwd = --project`. Calls `initialize`, `session/new`, then on the first user message sends the interview prompt as its own `session/prompt` and the user text after. The exact method names and tool ids are confirmed in task 6.1 against the installed `kiro-cli` (3.7.x), and fixed in a fake ACP server used by tests.
- `guard.ts` answers every `session/request_permission`: allow only file read or write whose resolved path is inside `--project`; deny the rest and tell Kiro why.
- `server.ts` checks `Origin` on upgrade, refuses a second connection, kills the child on close.
- `files.ts` returns the eight paths; the slug comes from the `.kiro/specs/<slug>` folder Kiro created.
- Start: `npm run bridge -- --project ../my-real-project`. Script uses `vite-node` (already installed with Vitest) so Node 16 works without a build step. If that fails in 6.1, fall back to plain `.mjs`.

## How the live link finds the bridge
1. User opens the Pages URL in Chrome or Firefox and runs the bridge on the same computer.
2. Page tries `ws://127.0.0.1:8787`. Browsers treat loopback as a secure context, so an HTTPS page may connect. Chrome may show a one-time "local network" permission prompt. Safari blocks it, so Safari users stay in Theatre mode.
3. The bridge allows the Pages origin, so no CORS or token step.
4. Judges (no bridge) get Theatre mode. The owner demoing from a laptop gets Live mode on the same URL.

## Interview prompt (`bridge/interview-prompt.md`)
- Role: you are the Ghost Impresario's voice. Interview for six slots (PLAY, AUDIENCE, MAIN SCENE, BOUNDARIES, PROPS, FINALE). Ask one question per turn. Be short, comic-spooky, never cute. Anger at vague answers only.
- Accept short answers and a bare "yes" to the confirmation. When unsure, accept.
- Ask the confirmation once: "So: X, for Y, without Z. Yes?"
- After "yes": write the eight files in `package.md` into the project with the Acts structure. Use only file tools. Then reply with one closing line and `[[ghost: done]]`.
- Every reply ends with one tag line. Full text in `docs/prompts/` and in the file itself.

## Idle wander (`src/ui/wander.ts`)
- New wrapper `.ghost-wander` between `#ghost` and `.ghost-glow`, so it adds to the existing float, rig and fx layers.
- Controller `createWander(el, { idleMs: 6000, rand })`. Timer resets on `touch()` (typing, line start). On idle it picks the next spot from a seeded list of 6 offsets (percent of ghost width, at most +-35% horizontally, 8% vertically, scale 0.94-1.04), sets CSS custom properties, and a `transition: transform 4s cubic-bezier(.45,0,.2,1)` does the move. `touch()` sets home with a 1 s transition.
- Desktop keeps the ghost right of the chat edge. Spots are clamped by a CSS `min()` so he cannot pass over the textarea.
- Disabled under reduced motion (controller does nothing).

## Finale (`src/ui/finale.ts`)
- `playFinale(root, { skip, ms })` returns a promise that resolves when done or skipped.
- Layer `#finale` (aria-hidden, pointer-events only for skip). Crew: 6 `<img>` clones of the six ghost PNGs (or crew sprites if present), `mix-blend-mode: screen`, each with CSS variables for start, scatter target, return, scale and hue-rotate/tint. Timeline by CSS delays:
  0-1 s appear in a circle, 1-3 s scatter to edges and corners, 3-5 s return carrying a small paper (`<span>` with CSS), 5-6 s fade. Caption in `#finale-caption` (visible text).
- Impresario shows APPROVE and plays the cane tap at 0 s.
- Click or Escape: `skip()` resolves at once. Reduced motion: still frame and caption 1 s.
- `main.ts` calls it between "script approved" and the result screen, in both modes.

## Video layer (`src/ui/ghostVideo.ts`)
- `createGhostVideo(host, { src, poster })` makes a `<video muted loop playsinline preload=none>` with `mix-blend-mode: screen` over the PNG layer. On `loadeddata` + successful `play()` it fades in; on `error` or `play()` rejection it removes itself. Waiting loop shows while the state is WAITING and the wander controller is idle; `ghost-fly-left/right` play when a wander move starts toward that side.
- The two-layer crossfade in `ghost.ts` is unchanged. Video sits above, only for WAITING and wander moves.

## Assets (made in Act 7)
| File | What | Tool (suggested) |
|---|---|---|
| `ghost-waiting-loop.mp4` | slow float, cloak sways, 4 s seamless loop | Wiro image-to-video from `ghost-waiting.png` |
| `ghost-fly-left.mp4`, `ghost-fly-right.mp4` | 3 s glide across, cloak trails | Wiro image-to-video from `ghost-waiting.png` |
| `crew-1..3.png` | smaller crew ghosts, other cloaks, black background | each::labs or Wiro image |
| `finale-crew.mp4` (optional) | crew scatter, black background | Wiro, only if CSS finale looks weak |
- Budget: Wiro up to 40 USD, each::labs up to 4 USD. Prompts and cost go in `docs/asset-log.md`.
- Checks before the owner copies: black pure background (corner pixels < 8), size <= 1.5 MB, loops without a visible jump, no text or logos in the frame.

## Decisions
- Reuse `reactionFor`, `stage`, `ghost`, `result` unchanged. Live mode is a second source of lines, not a second UI.
- Kiro writes the files itself, so the package in Live mode is real project spec, not a template.
- Fall back silently. Never block on the bridge, the video or the sound.
- The bridge is local only and never ships in `dist/`.
