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

