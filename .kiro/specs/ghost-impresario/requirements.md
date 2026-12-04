# Requirements: The Ghost Impresario

## Introduction
A single-page, browser-only web app. A grumpy ghost theatre impresario interviews the user about their software project (the "play"). His face and sound react to the quality of each answer. When all six slots are clear and the user confirms, he approves the script and the app builds a Kiro-ready file package, shown on screen and downloadable as one ZIP.

No backend, no AI calls, no API keys. All logic is rule-based and deterministic.

*Acts 6-8 add an optional Live Kiro mode through a local bridge (Requirements 21-27). The deployed site stays backend-free and rule-based; Theatre mode is the fallback.*

## Glossary
- **Engine**: the pure, UI-free interview logic (classifier, slots, escalation, confirmation).
- **Slot**: one of PLAY, AUDIENCE, MAIN SCENE, BOUNDARIES, PROPS, FINALE.
- **Verdict**: classifier output: NONSENSE, DODGE, VAGUE, OPEN_DOOR, CLEAR.
- **Reaction**: ghost state: WAITING, LISTENING, APPROVE, DISAPPOINTED, IRRITATED, FURIOUS.
- **Bad answer**: any verdict except CLEAR.
- **Package**: the generated files for the user's own project.

---

## Requirement 1: Enter the theatre
**User story:** As a visitor, I want a clear entrance, so that the show starts on my action and sound is allowed.

1. WHEN the page loads, THE app SHALL show a closed curtain and an "Enter the theatre" button, and SHALL play no audio.
2. WHEN the user clicks "Enter the theatre", THE app SHALL unlock audio, play `sfx-door-creak.mp3`, then open the curtain with `sfx-curtain.mp3`.
3. WHEN the curtain is open, THE app SHALL show the ghost in WAITING state and ask the first question.
4. WHILE the theatre is open, THE app SHALL loop `sfx-wind-whisper.mp3` as quiet ambience.

## Requirement 2: Interview slots
**User story:** As a user, I want to be asked only what is still unclear, so that the interview is as short as my answers allow.

1. THE Engine SHALL track six slots: PLAY (name + one-line pitch), AUDIENCE, MAIN SCENE, BOUNDARIES, PROPS, FINALE.
2. THE Engine SHALL ask about the first slot that is not yet clear, in the order listed.
3. THE Engine SHALL NOT use a fixed question count; it SHALL continue until all six slots are clear.
4. WHEN an answer is CLEAR, THE Engine SHALL store it in the current slot and mark the slot clear.

## Requirement 3: Answer classifier
**User story:** As a user, I want fair, predictable reactions, so that I learn what a good answer looks like.

1. THE classifier SHALL check rules in this order and return the first match: NONSENSE, DODGE, VAGUE, OPEN_DOOR, CLEAR.
2. IF the answer is empty, has under 2 letters, is keyboard mash, is one repeated character, or has only vowel-less words, THEN THE classifier SHALL return NONSENSE. Known short words (idk, nvm, tbd, ok) SHALL NOT count as vowel-less nonsense.
3. IF the answer is a dodge ("I don't know", "idk", "not sure", "no idea", "whatever", "you decide", "doesn't matter"), THEN THE classifier SHALL return DODGE.
4. IF the answer has hedge words (maybe, probably, something, stuff, things, etc, kind of, sort of, everyone, anyone, anything) and fewer than 3 content words, OR has no content words at all (e.g. "an app"), THEN THE classifier SHALL return VAGUE.
5. IF the answer is concrete AND the current slot has an unfired probe whose keywords are all absent, THEN THE classifier SHALL return OPEN_DOOR with that probe.
6. OTHERWISE THE classifier SHALL return CLEAR.
7. WHEN a short answer is concrete (for example "No payments, no chat."), THE classifier SHALL NOT reject it for length alone.
8. WHEN a rule match is uncertain, THE classifier SHALL prefer CLEAR over a false accusation.
9. THE classifier SHALL be deterministic: the same input and state SHALL always give the same verdict.

## Requirement 4: Probes (open doors)
**User story:** As a user, I want the ghost to point at the gap I missed, so that my plan gets stronger.

1. THE Engine SHALL define 1-2 probes per slot, each a keyword set plus one short, aggressive line that names the gap.
2. THE Engine SHALL include at least these probes: MAIN SCENE -> failure / forgetting / offline; PROPS -> where data lives and who can see it; FINALE -> a measurable test; AUDIENCE -> a specific group, not everyone.
3. WHEN a probe fires, THE ghost SHALL show IRRITATED and say the probe line.
4. THE Engine SHALL fire each probe at most once per slot.
5. WHEN the user answers a fired probe with a non-bad answer, THE Engine SHALL add it to the slot and mark the slot clear.

## Requirement 5: Reactions and escalation
**User story:** As a user, I want his face and sound to tell me how good my answer was.

1. THE Engine SHALL map verdicts to base reactions: NONSENSE -> FURIOUS, DODGE -> IRRITATED, VAGUE -> DISAPPOINTED, OPEN_DOOR -> IRRITATED, CLEAR -> APPROVE.
2. WHILE bad answers come in a row, THE Engine SHALL raise each one tier above its base: tier = min(3, base + streak - 1), with DISAPPOINTED = 1, IRRITATED = 2, FURIOUS = 3.
3. WHEN an answer is CLEAR, THE Engine SHALL reset the streak to zero.
4. WHEN the verdict is DODGE or VAGUE, THE ghost SHALL re-ask the same slot; for VAGUE with a sharper question.
5. WHEN the verdict is CLEAR, THE ghost SHALL say "Hmm." and never applaud or praise loudly.
6. THE ghost's anger lines SHALL target the answer, never the person.

## Requirement 6: Ghost visuals and sound
**User story:** As a user, I want the spooky stage to carry the feedback, not just decorate.

1. THE app SHALL show the image and play the sound for each reaction:

| Reaction | Image | Sound |
|---|---|---|
| WAITING | ghost-waiting.png | none |
| LISTENING | ghost-listening.png | none |
| APPROVE | ghost-approve.png | sfx-cane-tap.mp3 |
| DISAPPOINTED | ghost-disappointed.png | sfx-thunder.mp3 |
| IRRITATED | ghost-irritated.png | none |
| FURIOUS | ghost-furious.png | sfx-wail.mp3 |

2. WHILE the user is typing, THE ghost SHALL show LISTENING.
3. THE app SHALL render ghost images with `mix-blend-mode: screen` over the stage.
4. IF an image or sound file is missing, THEN THE app SHALL show a CSS placeholder or stay silent, and SHALL keep working.
5. THE app SHALL show every ghost line as text.

## Requirement 7: Confirmation
**User story:** As a user, I want one final check, so that the script matches what I meant.

1. WHEN all six slots are clear, THE ghost SHALL ask once: "So: X, for Y, without Z. Yes?" (X = play name, Y = AUDIENCE, Z = BOUNDARIES).
6. WHILE the confirmation question is open, THE Engine SHALL check yes/no before the classifier, so "y" is valid.
2. WHEN the user replies with a yes variant ("yes", "y", "yep", "yeah", "correct"), THE Engine SHALL approve the script.
3. WHEN the user replies "no" and names a slot, THE Engine SHALL re-open that slot and ask it again.
4. WHEN the user replies "no" without naming a slot, THE ghost SHALL ask which slot to re-open.
5. THE classifier SHALL treat a bare "yes" as a valid answer to the confirmation question.

## Requirement 8: Package generation
**User story:** As a user, I want a ready file package, so that I can start building in Kiro right away.

1. WHEN the script is approved, THE app SHALL generate the package from templates in `src/templates/`.
2. THE package SHALL contain: `.kiro/specs/<project-slug>/requirements.md` (EARS), `design.md`, `tasks.md`, `tests/acceptance.feature`, `PASS_CRITERIA.md`, `STATUS.md`, `.kiro/steering/next.md`, `HOW_TO_USE.md`.
3. THE `<project-slug>` SHALL be the PLAY name in lowercase kebab-case, using only `a-z`, `0-9` and `-`.
4. THE `tasks.md` SHALL group tasks into Act 1 (sequential foundation), Act 2 (parallel, marked for conductor workers), Act 3 (sequential integration, tests, polish).
5. THE `acceptance.feature` SHALL have one Gherkin scenario per FINALE criterion and per main feature.
6. THE `next.md` SHALL define "/next": run the next act, hand Act 2 to parallel workers in conductor mode, run tests, update STATUS.md, stop for approval.
7. THE `HOW_TO_USE.md` SHALL say: drop into your repo, open Kiro, turn on conductor, type `/next`.
8. THE package SHALL be an add-on to Kiro's spec flow and SHALL NOT replace it.

## Requirement 9: Preview, Copy for Kiro, Download ZIP
**User story:** As a user, I want to see the files and get them into my repo in one step.

1. WHEN the package is ready, THE app SHALL list every file and show its content on screen.
2. THE result screen SHALL show "Copy for Kiro" as the primary button and "Download ZIP" as the secondary button.
3. WHEN the user clicks "Copy for Kiro", THE app SHALL copy ONE prompt to the clipboard that tells Kiro to create every package file at its exact path with its exact content.
4. THE prompt SHALL contain every file path and every file's full content, unchanged.
5. IF the clipboard is not available, THEN THE app SHALL show the prompt in a selectable text box.
6. WHEN the user clicks "Download ZIP", THE app SHALL produce one ZIP (JSZip) with the same files, paths and content.

## Requirement 10: Audio, motion and accessibility
1. THE app SHALL start audio only after the user's click, at a low default volume.
2. THE app SHALL offer a mute button that silences all sound at once.
3. WHERE the user prefers reduced motion, THE app SHALL skip or shorten curtain and ghost animations.
4. THE app SHALL show all UI text in English.

## Requirement 11: Platform and deploy
1. THE app SHALL be built with Vite + TypeScript, with no UI framework.
2. THE app SHALL run fully in the browser with no backend, AI calls or API keys.
3. THE repo SHALL deploy a static build to GitHub Pages via GitHub Actions, with Vite `base` set to `/kiroween-ghost-impresario/`.
4. THE repo SHALL NOT contain secrets.

## Requirement 12: Tests
1. THE repo SHALL test the Engine with Vitest.
2. THE repo SHALL test the classifier with fast-check properties, at least:
   - determinism: same input, same verdict;
   - any single repeated character -> NONSENSE;
   - any string with no letters -> NONSENSE;
   - any dodge phrase alone (any case, extra spaces) -> DODGE;
   - a CLEAR answer always resets the streak to zero.

## Requirement 13: PlantPal end-to-end demo
**User story:** As the team, I want the demo run as a test, so that the live demo cannot break silently.

1. THE repo SHALL store the PlantPal scenario in `tests/fixtures/plantpal.ts`: 13 ordered steps, each with slot, answer, expected reaction and, where one fires, the probe id.
2. THE scenario SHALL be:

| # | Slot | Answer | Expected |
|---|---|---|---|
| 1 | PLAY | an app | DISAPPOINTED |
| 2 | PLAY | idk, you decide | FURIOUS (dodge + escalation) |
| 3 | PLAY | PlantPal: neighbors in one building water each other's plants when someone travels. | APPROVE |
| 4 | AUDIENCE | everyone | DISAPPOINTED |
| 5 | AUDIENCE | Apartment residents who travel for work. | APPROVE |
| 6 | MAIN SCENE | Post a trip, a neighbor accepts, gets watering reminders. | IRRITATED + failure probe |
| 7 | MAIN SCENE | Each watering day the neighbor sends a photo check-in; if missed, a backup neighbor is pinged. | APPROVE |
| 8 | BOUNDARIES | No payments, no chat, one building only. | APPROVE |
| 9 | PROPS | Trips and check-in photos. | IRRITATED + where-does-data-live probe |
| 10 | PROPS | Stored in the building's account; only the owner and the sitter see a trip's photos. | APPROVE |
| 11 | FINALE | When it works. | IRRITATED + measurable-test probe |
| 12 | FINALE | A test posts a trip, a neighbor accepts, and three check-ins complete. | APPROVE |
| 13 | CONFIRM | yes | SCRIPT APPROVED, package generated |

3. THE Vitest test `tests/plantpal.e2e.test.ts` SHALL feed every answer through the Engine, with no UI, and assert the exact reaction sequence, the slot asked at each step, and each fired probe.
4. THE test SHALL assert the run ends with the script approved and the slug `plantpal`.
5. THE test SHALL assert the ZIP contains every file from Requirement 8, with the same content as the package.
6. THE test SHALL assert the "Copy for Kiro" prompt contains every file path and every file's full content.
7. IF any step differs from the fixture, THEN `npm test` SHALL fail and name the step.

## Requirement 14: Demo mode for judges
**User story:** As a judge, I want to watch a full run without typing.

1. WHERE the URL has `?demo=plantpal`, THE app SHALL auto-play the PlantPal fixture after "Enter the theatre" is clicked.
2. WHILE the demo plays, THE app SHALL type each answer into the input with a typing animation, then submit it through the same path as a real answer.
3. THE demo SHALL pause after each reaction so the face, sound and line can be seen.
4. WHERE the user prefers reduced motion, THE demo SHALL show each answer at once instead of typing it.
5. WHEN the demo ends, THE app SHALL show the normal result screen with both buttons.
6. THE demo and the e2e test SHALL use the same fixture file, so they cannot drift apart.

---

## Requirement 15: Chat panel (Act 4)
**User story:** As a user, I want the interview to read like a chat, so that I can see the whole conversation while the ghost stays in view.

1. THE stage SHALL show the ghost in the top part and a chat panel over the bottom part: about 45% of the screen height on desktop, a full-width bottom sheet on mobile (width up to 640px). (Desktop layout superseded by Requirement 18 in Act 5; mobile unchanged.)
2. THE chat panel SHALL show a scrollable history. Ghost lines SHALL be left-aligned messages with a small ghost avatar. User answers SHALL be right-aligned.
3. WHEN a message is added, THE history SHALL scroll to the newest message.
4. THE answer field SHALL be a labelled textarea (`#answer-input`) with 3 rows minimum that grows with its text up to about 8 rows, then scrolls.
5. WHEN the user presses Enter, THE app SHALL send the answer. WHEN the user presses Shift+Enter, THE textarea SHALL add a new line. THE panel SHALL also have a Send button.
6. WHILE the ghost reacts to an answer, THE panel SHALL show a typing indicator, "He is listening...".
7. THE panel SHALL use the dark theatre palette, parchment text and gold borders, and SHALL NOT use third-party logos, names or icons. THE avatar SHALL be inline SVG or the existing ghost image.
8. THE history SHALL be an `aria-live="polite"` log, and every control SHALL work by keyboard with a visible focus ring and text contrast of at least 4.5:1.
9. THE existing ids, `onTyping` / `onSubmit` behavior, classifier and escalation SHALL NOT change.
10. WHEN demo mode runs, THE app SHALL type each answer into the real textarea.

## Requirement 16: Closing line (Act 4)
**User story:** As a user, I want the ghost to hand me the package in his own words, so that the next step is clear.

1. WHEN the package is ready, THE ghost SHALL say as a chat message: "Take this and open it in Kiro. My crew will know what to do."
2. WHEN he says it, THE app SHALL show the APPROVE image and play `sfx-cane-tap.mp3`.
3. THE "Copy for Kiro" and "Download ZIP" buttons SHALL sit directly under that message.
4. THE PlantPal e2e test SHALL assert the closing line.

## Requirement 17: Animations (Act 4)
**User story:** As a visitor, I want small motion cues, so that the theatre feels alive and the ghost's mood is readable.

1. THE app SHALL animate, with CSS and JS only and no new assets: curtain opening, ghost idle float, flicker on FURIOUS, shake on thunder (DISAPPOINTED), message fade-in, typing dots.
2. WHERE the user prefers reduced motion, THE app SHALL turn off every one of these animations and transitions.

---

## Requirement 18: Layout, desktop (Act 5)
**User story:** As a visitor, I want the ghost big and the chat beside him, so that the theatre feels like a stage and the chat stays easy to read.

1. WHERE the viewport is wider than 640px, THE chat panel SHALL sit on the left, about 40% of the width, full height with a margin around it.
2. WHERE the viewport is wider than 640px, THE ghost SHALL sit on the right, about 98% of the viewport height, and SHALL overlap behind the right edge of the chat panel.
3. THE chat panel background SHALL be dark and semi-transparent with a soft blur, so the ghost shows through a little.
4. THE chat text SHALL reach a contrast of at least 4.5:1 even where the panel sits over the brightest part of the stage.
5. THE stage image SHALL fill the whole background.
6. WHERE the viewport is 640px wide or less, THE ghost SHALL be on top and the chat below, as in Act 4.
7. THE ghost images SHALL keep `mix-blend-mode: screen`, the `BASE_URL` paths and the CSS placeholder on load error.

## Requirement 19: Demo pace and speed option (Act 5)
**User story:** As a judge, I want the demo to feel like a person typing, so that I can follow each reaction.

1. WHILE the demo types, THE app SHALL type about 45 ms per character, with small random pauses that are bounded and seeded, so every run is the same.
2. WHEN the demo sends an answer, THE ghost SHALL wait about 1.2 s (the typing indicator shows) before his face and sound react.
3. WHEN a ghost line appears, THE app SHALL show it word by word, and THE full text SHALL stay readable by screen readers from the start.
4. WHEN a ghost line is complete, THE demo SHALL wait about 1.5 s before it types the next answer.
5. WHERE the URL has `?speed=N` (a number above 0), THE app SHALL divide every one of these waits by N. WHERE it is missing or invalid, N SHALL be 1.
6. THE timing tests SHALL use `?speed=50` and SHALL NOT weaken any assertion.
7. WHERE the user prefers reduced motion, THE lines SHALL appear at once and the demo SHALL show each answer at once.
8. THE engine, classifier, escalation and probes SHALL NOT change.

## Requirement 20: Smooth motion (Act 5)
**User story:** As a visitor, I want the ghost to move softly, so that nothing looks robotic.

1. THE app SHALL use easing curves for all motion, never linear and never a sudden jump, and SHALL animate only `transform` and `opacity`.
2. WHEN the reaction changes, THE ghost SHALL crossfade between two stacked image layers over 600 to 800 ms.
3. WHILE idle, THE ghost SHALL float on a smooth curve with 6 to 8 s per cycle, rotate by at most 1.5 degrees and breathe from scale 1.00 to 1.02, each on its own period so they are out of step.
4. THE ghost SHALL have a slow glow pulse behind him.
5. WHEN the reaction is LISTENING, THE ghost SHALL lean toward the chat. APPROVE: a slow nod. DISAPPOINTED: sink down slowly. IRRITATED: a small eased shake. FURIOUS: grow and tremble with flicker for about 1.5 s, then settle back.
6. WHEN a chat message is added, THE message SHALL fade and slide up over 250 ms. THE typing dots and the input caret SHALL pulse.
7. WHEN the curtain opens, IT SHALL open over about 2.5 s on an eased curve, and THE stage SHALL fade in behind it.
8. THE stage SHALL show a few light dust particles drifting slowly.
9. WHERE the user prefers reduced motion, THE app SHALL turn off every animation and transition, and the reaction SHALL swap at once.
10. THE existing ids, `onTyping` / `onSubmit`, the closing line and the reaction to image and sound map SHALL NOT change.

---

## Requirement 21: Live Kiro mode (Act 6)
**User story:** As the owner, I want the interview to be a real Kiro conversation about my real project, so that the output is not a demo.

1. WHEN the page loads, THE app SHALL try `ws://127.0.0.1:8787` for at most 1.5 s.
2. WHERE the bridge answers, THE lobby SHALL show a badge "Live Kiro" and the interview SHALL run in Live Kiro mode.
3. WHERE the bridge does not answer, is blocked, or fails at any time, THE app SHALL use Theatre mode with no error screen. THE badge SHALL say "Theatre".
4. WHERE the URL has `?mode=rules`, THE app SHALL use Theatre mode. WHERE it has `?mode=live`, THE app SHALL wait for the bridge and say so if it is missing.
5. WHERE the URL has `?demo=plantpal`, THE app SHALL always use Theatre mode.
6. THE live link (GitHub Pages) SHALL still work with no bridge at all.
7. THE chat panel SHALL be the same panel in both modes. It SHALL NOT embed another app or an iframe.

## Requirement 22: Kiro leads, the ghost reacts (Act 6)
**User story:** As a user, I want Kiro to ask the questions and the ghost to show how my answer landed, so that there is one brain and no second algorithm.

1. IN Live Kiro mode, THE bridge SHALL send each user message to Kiro and stream Kiro's reply back to the chat as the ghost's line.
2. THE interview prompt (`bridge/interview-prompt.md`) SHALL make Kiro run the spec flow: interview until the six slots are clear, confirm once, then write the spec files.
3. EVERY Kiro reply SHALL end with one tag line `[[ghost: <tag>]]`. Tags: `approve`, `probe`, `vague`, `dodge`, `nonsense`, `confirm`, `done`.
4. THE page SHALL remove the tag line from the visible text and map it to a verdict: `approve` to CLEAR, `probe` to OPEN_DOOR, `vague` to VAGUE, `dodge` to DODGE, `nonsense` to NONSENSE. It SHALL then reuse the existing `reactionFor(verdict, streak)` for the face and sound.
5. WHERE a reply has no valid tag, THE page SHALL treat it as `probe` (IRRITATED) and keep going. It SHALL NOT show an error.
6. THE ghost lines SHALL be short, comic-spooky and in character. THE anger SHALL aim at vague answers, never at the person.
7. THE page SHALL NOT classify the user's text in Live Kiro mode. The Theatre engine SHALL NOT change.
8. WHILE Kiro is working, THE chat SHALL show "He is listening..." and the ghost SHALL keep the LISTENING face.

## Requirement 23: Real files (Act 6)
**User story:** As the owner, I want the files Kiro wrote, not a template, so that I can start building.

1. WHEN the tag is `done`, THE bridge SHALL read the files Kiro wrote under `--project` (the eight package paths in `package.md`) and send them as `PackageFile[]`.
2. THE result screen, "Copy for Kiro" and "Download ZIP" SHALL work on those files with no change to `result.ts` behavior.
3. IF a package path is missing, THE bridge SHALL report which one, and THE ghost SHALL ask Kiro to write it once.
4. THE project folder SHALL be chosen at bridge start (`--project <dir>`). THE page SHALL show its name in the badge tooltip.

## Requirement 24: Bridge safety (Act 6)
1. THE bridge SHALL listen on `127.0.0.1` only.
2. THE bridge SHALL accept a WebSocket only from an allowed origin: `http://localhost:*`, `http://127.0.0.1:*` and the Pages origin. Any other origin SHALL get a refusal.
3. THE bridge SHALL write only inside `--project`. A path outside it SHALL be refused.
4. THE bridge SHALL trust only Kiro's file read and file write tools. A shell or network tool request SHALL be denied.
5. THE bridge SHALL accept one browser connection at a time and cap one message at 8 KB.
6. THE bridge SHALL hold no key and SHALL NOT be part of the Pages build.

## Requirement 25: Idle wander (Act 7)
**User story:** As a visitor, I want the ghost to drift around when I pause, so that he feels alive and waiting.

1. WHILE the user has not typed for 6 s and no ghost line is being revealed, THE ghost SHALL drift to another spot on the stage (left, right, forward, back) on an eased curve over 3 to 5 s.
2. THE drift SHALL pick its next spot from a fixed seeded sequence, so tests are stable. THE ghost SHALL stay fully on screen and SHALL NOT cover the chat input.
3. WHEN the user types or a line starts, THE ghost SHALL glide back to his home spot over 1 s.
4. THE drift SHALL use only `transform` and `opacity`.
5. WHERE the user prefers reduced motion, THE ghost SHALL NOT drift.

## Requirement 26: Finale, the crew leaves (Act 7)
**User story:** As a visitor, I want a closing scene where the ghost crew sets off to work, so that the handoff to Kiro feels like an event.

1. WHEN the script is approved (before the result screen), THE app SHALL play a finale of about 6 s.
2. THE finale SHALL show 5 to 7 crew ghosts, made from the existing ghost images or the crew sprites, differing in size and tint. They SHALL appear around the impresario, then scatter to the edges as if sent to tasks, then fly back carrying a small page each.
3. THE impresario SHALL use the APPROVE face and `sfx-cane-tap.mp3`. A short caption SHALL read as text too, for example "Crew, to your desks."
4. THE finale SHALL be done with CSS and DOM. A generated video MAY replace it when the file exists.
5. THE finale SHALL be skippable with a click or Escape, and SHALL end by itself.
6. WHERE the user prefers reduced motion, THE finale SHALL be replaced by a still frame and the caption, for 1 s.
7. THE result screen, buttons and closing line SHALL NOT change.

## Requirement 27: Video layers and generated assets (Act 7)
**User story:** As a visitor, I want the ghost to feel filmed, not drawn, so that the costume is convincing.

1. THE app SHALL support an optional looping video per ghost state: `ghost-waiting-loop`, `ghost-fly-left`, `ghost-fly-right`. Other states keep the PNG.
2. THE video SHALL be muted, `playsinline`, looping, and blended with `mix-blend-mode: screen`.
3. WHERE the video file is missing, fails, or autoplay is blocked, THE PNG SHALL stay. There SHALL be no error and no blank frame.
4. WHERE the user prefers reduced motion, THE app SHALL show the PNG only.
5. EVERY video SHALL be 1.5 MB or less. THE app SHALL preload only the waiting loop.
6. THE asset prompts, tools used, costs and chosen files SHALL be logged in `docs/asset-log.md`.
7. NO file in `public/assets/` SHALL be edited by an agent. The owner copies approved files from `assets-src/`.
