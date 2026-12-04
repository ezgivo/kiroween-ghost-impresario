# STATUS: The Ghost Impresario

**Current act:** Act 6 and Act 7 code done (7.4 media and 7.5-7.6 still open); Act 8 not started
**Last update:** 2026-12-04, Act 7 code wired (task 8.1)

Source of truth: `.kiro/specs/ghost-impresario/tasks.md`.

## Act 1: Foundation (sequential)
- [x] 1.1 Scaffold the project
- [x] 1.2 Engine types and text helpers
- [x] 1.3 Page skeleton and base styles

## Act 2: Parallel parts (conductor workers)
- [x] 2.1 Classifier and probes
- [x] 2.2 Escalation and ghost lines
- [x] 2.3 Package templates and builder
- [x] 2.4 Copy-for-Kiro prompt and ZIP
- [x] 2.5 Audio manager
- [x] 2.6 Ghost view
- [x] 2.7 Stage view
- [x] 2.8 Result view
- [x] 2.9 GitHub Pages deploy

## Act 3: Integration, demo, polish (sequential)
- [x] 3.1 Interview reducer and script
- [x] 3.2 PlantPal end-to-end test green
- [x] 3.3 Wire the app
- [x] 3.4 Demo mode `?demo=plantpal`
- [x] 3.5 Accessibility checks
- [x] 3.6 Visual polish
- [x] 3.7 Release

## Act 4: UI upgrade (sequential)
- [x] 4.1 Chat panel
- [x] 4.2 Closing line
- [x] 4.3 Animations
- [x] 4.4 Release

## Act 5: layout and motion (sequential)
- [x] 5.1 Layout
- [x] 5.2 Ghost layers and motion
- [x] 5.3 Chat, curtain, dust
- [x] 5.4 Pace and speed option
- [x] 5.5 Release

## Test log
| Act | `npm test` | Commit |
|---|---|---|
| Act 1 | pass (2 files, 6 tests); build ok | see git log |
| Act 2 | pass (13 files, 84 tests); build ok | see git log |
| Act 3 | pass (19 files, 132 tests); typecheck ok; build ok; preview 200 | see git log |
| Act 4 | pass (19 files, 144 tests); typecheck ok; build ok | see git log |
| Assets wired | pass (20 files, 146 tests); typecheck ok; build ok; preview: 13 asset URLs all 200; real Chrome run of `?demo=plantpal` | see git log |
| Act 5 | pass (21 files, 157 tests); typecheck ok; build ok; headless Chrome 1440x900 and 390x844 (`/tmp/ghost-impresario/act5-desktop.png`, `act5-mobile.png`), no page errors | see git log |
| Act 5: ghost size | pass (21 files, 157 tests); typecheck ok; build ok; headless Chrome 1440x900 and 390x844 (`/tmp/ghost-impresario/bigger-desktop.png`, `bigger-mobile.png`), no page errors | see git log |

## What was built
- **Act 5:** chat left (40%) and ghost right (98vh) behind its edge; glass panel; two-layer crossfade; idle float/sway/breath; glow; per-reaction motion; 2.5 s curtain; dust; word-by-word lines; human demo pace; `?speed=N`.
- **Act 1:** Vite + TypeScript scaffold, engine types, word lists, text helpers, page skeleton and theme CSS.
- **Act 2:** answer classifier and probes, escalation and ghost lines, package templates and builder (8 files), Copy-for-Kiro prompt, ZIP, audio manager, ghost / stage / result views, GitHub Pages workflow.
- **Act 3:** interview reducer and script, PlantPal end-to-end test (now run), app wiring (lobby, curtain, interview, result), `?demo=plantpal` autoplay, accessibility checks, curtain / float / flicker animations, README.
- **Act 4:** chat panel (history, avatar, auto-growing textarea, typing indicator), closing line on the result screen, shake on thunder, message fade-in, typing dots, panel rise.

## Act 6: live Kiro bridge (6.1-6.5)
- Built: `bridge/` (acp, guard, files, server, cli, fakeKiro, interview-prompt.md copied as is), `src/live/` (protocol, tags, client, mode), `#mode-badge` in the lobby, Live branch in `src/main.ts`. Script: `npm run bridge -- --project <dir>` (vite-node, Node 16 ok). New deps: `ws`, `@types/ws`.
- Tests: all green, 6 new files (bridge.acp, bridge.server, live.tags, live.client, live.mode, app.live). Every one uses fakeKiro or a fake client. No existing assertion changed. `dist/` has no bridge code (checked for WebSocketServer, kiro-cli, session/prompt).
- Real `kiro-cli acp` (3.7.1) run once: `initialize` and `session/new` work. This machine was not logged in, so prompt streaming was NOT seen live. See `docs/acp-notes.md`. `design.md` needed no change.
- A6-1: the interview prompt is sent as its own first `session/prompt`; its reply is dropped. The page shows the usual first question itself.
- A6-2: after `[[ghost: done]]` the bridge reads the 8 files. If some are missing it asks Kiro once, silently, then sends `files` with the rest listed in `missing`. No files at all: page falls back to Theatre.
- A6-3: failure of any kind (error, close, 20 s silence, also 20 s wait for files after `done`) gives "The wires are cut. Back to my rules." and a fresh Theatre interview.
- A6-4: `initApp({client})` takes a fake client; under tests the default is no client, so old tests never open a socket.
- A6-5: `?mode=live` with no bridge: badge says "Theatre (no bridge found)".
- A6-6: guard allows only tool kinds `read` and `edit` with every path inside `--project`; the bridge trusts only `fs_read,fs_write` and answers all other Kiro requests with an error.
- Check by hand (Act 6): `kiro-cli login`, then `npm run bridge -- --project <empty dir>`, open `http://localhost:5173/?mode=live`. Badge "Live Kiro"? Does a real reply stream and end with a tag? If chunks or permission shapes differ, fix `bridge/acp.ts` only. Do the 8 files appear and reach the result screen? Stop the bridge: page goes to Theatre.

## Test results
- `npm test`: 19 files, 132 tests pass (includes PlantPal e2e, fast-check properties, jsdom UI tests, demo with fake timers).
- `npm run typecheck`: pass.
- `npm run build`: ok.
- Preview: `curl` on `/kiroween-ghost-impresario/?demo=plantpal` gave HTTP 200. The preview server was stopped afterwards.

## Decisions made without you
- **D1:** API contracts between Act 2 parts (plan review items 1-5): `classify(text, slot, firedProbes) -> {verdict, probe?}`; `probeMissing` in `probes.ts`; `lines.ts` functions `question`, `sharper`, `dodge`, `nonsense`, `confirm`, `approve`, `hmm`; `reactionFor(verdict, streak)` with streak counted after increment; `createGhost(root, play)` and `createResult(root, files, deps)` with injected functions.
- **D2:** `src/main.ts` imports `ghost.css` and `stage.css` (`result.ts` imports `result.css`).
- **D4:** 3.2 could edit `vitest.config.ts` and Act 2 engine files. Only the e2e exclude was removed: the e2e passed at once. Test and fixture untouched.
- **D5:** no push. 3.7 proof is local (test, build, preview 200). README states the live URL as live after you push and enable Pages.
- **D6:** `npm run typecheck` passes.
- **D7:** screenshots by eye are your check. `public/assets` has no art, so placeholders show.
- Act 3: the ghost reaction after "no" (slot re-opened, or no slot named) is DISAPPOINTED. After "yes" the result screen shows 1.5 s later, so the last ghost line can be read.
- Act 3: `initApp()` is exported from `main.ts` and only auto-runs outside tests. `tests/helpers.ts` loads the real `index.html` into jsdom.
- Act 3: `tasks.md` text for 3.2 and 3.7 updated to match D4 and D5.
- Act 3: the curtain is one panel that slides left, not two halves (`index.html` has one `#curtain`).
- **Act 4 (A4-1):** `#line` stays as a hidden, `aria-hidden` mirror of the latest ghost line so the old id and tests hold. The history is what screen readers announce.
- **Act 4 (A4-2):** the reaction (face, sound) happens at once; his chat line appears 700 ms later, after "He is listening...". The engine is untouched.
- **Act 4 (A4-3):** the result screen still replaces the stage. The closing line is a chat bubble with the approve image on that screen, above the two buttons. Cane tap plays then too (the APPROVE reaction already tapped on the last answer).
- **Act 4 (A4-4):** empty sends show "..." in the user bubble. Enter on an empty box still sends and the engine calls it nonsense, as before.
- **Act 4 (A4-5):** the avatar is my own inline SVG. No new asset files. Thunder shake is on DISAPPOINTED (the face that plays `sfx-thunder.mp3`).
- **Act 4 (A4-6):** new CSS variables `--panel` and `--user-bg`; the ghost image is capped at 48vh to leave room for the panel.
- **Assets wired (AW1):** all 13 expected files exist, none missing; one extra, `stage.png` (1145x639), now the `#stage` backdrop in `src/ui/stage.css` (dim overlay, colour fallback). It is not named in the spec.
- **AW2:** no image is over 600 KB (largest 526,750 bytes). Nothing in `public/assets/` was edited.
- **AW3:** sound files have mode 600 here. The build copies them as is. Git stores only 644/755, so a fresh checkout is readable.
- **AW4:** `.DS_Store` is in `.gitignore`; none was tracked; local copies kept. New `tests/assets.test.ts` checks every file the code asks for exists.
- **AW5:** real-Chrome demo run (headless, reduced motion): each reaction set the right image and played the right sound. Only 404s: `/favicon.ico` (no favicon exists).
- **Act 5 (A5-1):** real users still get the face at once; the 1.2 s hold before the reaction is demo only (keeps Act 4 behavior and tests).
- **Act 5 (ghost size):** owner asked for a bigger ghost. Desktop 85vh -> 98vh (tuck behind chat 5rem -> 8rem). Mobile 42vh -> 48vh, bottom 55% -> 50% so the taller ghost tucks behind the sheet; head stays fully visible.
- **A5-2:** word-by-word applies to every ghost line. Words are spans that fade in; the full text is in the DOM from the start, so screen readers and tests see it whole. The result screen now comes 1.5 s after the line ends.
- **A5-3:** demo typing jitter uses a fixed-seed generator, bounded to 260 ms, so every run is the same.
- **A5-4:** tests app, a11y and demo use `?speed=50`. `demo` is read when used, `speed` once at start. No assertion weakened.
- **A5-5:** glass panel is 86% opaque (80% failed 4.5:1 for muted text over white). `--muted` lightened from #9a9486 to #b3ad9f for the same reason.
- **A5-6:** screen blend moved to `#ghost` as a group (also kept per image), because animated wrappers make stacking contexts and showed the black box.
- **A5-7:** four wrappers (idle, held pose, one-shot move, two layers) so moves add up. `is-thunder` now marks the DISAPPOINTED sink pose. Idle uses the individual `translate`, `rotate`, `scale` CSS properties (Chrome 104+, Safari 14.1+).
- **A5-8:** curtain forces a style flush before opening, so the 2.5 s slide always animates.
- **A5-9:** the ghost's repeated LISTENING (every keystroke) does nothing; the same face does not swap layers.

## Act 7: motion, finale, video layer (7.1-7.3 + wiring 8.1)
- Built: `.ghost-wander` wrapper in `ghost.ts` (idle drift, `touch()` on typing and on each new line); waiting-loop video layer (`assets/video/ghost-waiting-loop.mp4`, shown only on the WAITING face, only if the file loads); `playFinale` between approval and `#result`; new CSS imported in `main.ts`.
- Tests: 24 files, 179 passed. Typecheck and build pass. New: finale runs before `#result`, typing sends the wanderer home, ghost wrapper plus video removal on error.
- A7-1: `initApp()` now returns `{ finaleThenResult }`. Live mode (Act 6.4) calls it on `[[ghost: done]]`.
- A7-2: result shows from the finale promise AND a backup timer (run once), so existing sync-timer tests stay unchanged.
- A7-3: only the waiting loop is wired. `ghost-fly-left/right` are not (no wander-direction hook yet). `index.html` and `style.css` needed no change.
- A7-4: no video file is in `public/assets/video/` yet; the PNG shows. Owner copies approved files from `assets-src/`.
- Check by hand (Act 7): wait 6 s idle, he drifts and returns when you type; finale looks right and Escape/click skips it; reduced motion shows a 1 s still; dev server 404 for the missing video is harmless.

## Check by hand
- Act 5: feel of the motion (idle float, crossfade, nod, sink, shake, furious, curtain, dust). Does anything jump?
- Act 5: `?demo=plantpal` at speed 1: is the pace human (typing, 1.2 s beat, words, 1.5 s gap)?
- Act 5: mobile layout (ghost on top, chat below) on a real phone.
- Act 5: reduced motion on: no float, fade, dust; lines and demo answers appear at once.
- Act 5: ghost overlap behind the chat edge and text readability on the glass panel.
- Push to GitHub, enable Pages (Settings > Pages > Source: GitHub Actions), open the live URL and `?demo=plantpal`.
- Listen to each sound (door creak, curtain, wind, cane tap, thunder, wail) and test the mute button.
- Look at the stage backdrop: is the ghost readable on it, and is the chat text readable?
- Add real images, then eye-check each ghost reaction (black background, screen blend).
- Run the whole flow with the keyboard only.
- Run it with reduced motion on (no slide, float or flicker; demo answers appear at once).
- Paste "Copy for Kiro" into Kiro and confirm it creates all 8 files.
- Click "Download ZIP" and open the ZIP.
- Act 4: on desktop, the chat panel fills the bottom ~45% and the ghost stays visible above it.
- Act 4: on a phone-sized window (under 640px), the panel is a full-width bottom sheet and the textarea is not cut off.
- Act 4: Enter sends, Shift+Enter adds a line, the textarea grows to about 8 rows then scrolls.
- Act 4: watch the animations: curtain, ghost float, flicker on FURIOUS, shake on DISAPPOINTED, message fade-in, typing dots, panel rise. Then turn on reduced motion and confirm all stop.
- Act 4: finish an interview and check the closing line, approve image and the two buttons right under it.
- Act 4: run `?demo=plantpal` and watch it type into the textarea.
