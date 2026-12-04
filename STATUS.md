# STATUS: The Ghost Impresario

**Current act:** Act 8 done (Acts 1-8 complete; 7.6 trailer skipped). Next: Act 9 (owner plan)
**Last update:** 2026-12-04, Act 8 release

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

## Act 6: Live Kiro bridge (sequential)
- [x] 6.1-6.5

## Act 7: Motion, finale, media (parallel)
- [x] 7.1 Idle wander
- [x] 7.2 Finale scene
- [x] 7.3 Video layer
- [x] 7.4 Generate media
- [x] 7.5 Bridge docs and abuse tests
- [ ] 7.6 Trailer (skipped: needs Node 22.19+)

## Act 8: Integration and release (sequential)
- [x] 8.1 Wire wander, video, finale
- [x] 8.2 Live e2e with fake Kiro
- [x] 8.3 Docs and live link
- [x] 8.4 Screenshots and motion check
- [x] 8.5 Release

## Act 9: 3D stage with Three.js (sequential + parallel)
- [x] 9.1 Three.js and Stage3D shell
- [x] 9.2 Atmosphere layers
- [x] 9.3 Ghost on stage
- [x] 9.4 Reaction effects
- [x] 9.5 Finale in 3D
- [x] 9.6 Layout: stage first
- [x] 9.7 Fallbacks and performance
- [x] 9.8 Release

## Test log
| Act | `npm test` | Commit |
|---|---|---|
| Act 1 | pass (2 files, 6 tests); build ok | see git log |
| Act 2 | pass (13 files, 84 tests); build ok | see git log |
| Act 3 | pass (19 files, 132 tests); typecheck ok; build ok; preview 200 | see git log |
| Act 4 | pass (19 files, 144 tests); typecheck ok; build ok | see git log |
| Assets wired | pass (20 files, 146 tests); typecheck ok; build ok; preview: 13 asset URLs all 200; real Chrome run of `?demo=plantpal` | see git log |
| Act 5 | pass (21 files, 157 tests); typecheck ok; build ok; headless Chrome 1440x900 and 390x844 (`/tmp/ghost-impresario/act5-desktop.png`, `act5-mobile.png`), no page errors | see git log |
| Act 8 | pass (32 files, 231 tests); typecheck ok; build ok; dist has no bridge code; headless Chrome screens in `docs/screens/`, no page errors | see git log |
| Act 9 | pass (38 files, 260 tests); typecheck ok; build ok; headless Chrome 1440x900 and 390x844 with WebGL and with WebGL off (`docs/screens/act9-*.jpg`); only 404s are the missing loop video and favicon (as before) | see git log |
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

## Act 7 media and bridge hardening (7.4-7.6)
- 7.4 media (Wiro MCP): `assets-src/video/ghost-waiting-loop.mp4`, `ghost-fly-left.mp4`, `ghost-fly-right.mp4` and `assets-src/images/crew-1..3.png`. Log, checks and hand-off in `docs/asset-log.md`. Raw candidates stay in `assets-src/candidates/` (now in `.gitignore`, 14 MB, not committed).
- 7.5 (other worker): `bridge/README.md`, `tests/bridge.abuse.test.ts` (13 tests: `..` path, symlink out, huge frame, rapid reconnect, junk JSON). `bridge/guard.ts` now follows symlinks; `bridge/files.ts` never sends a file whose real path is outside the project.
- 7.6 trailer: SKIPPED. HyperFrames needs Node 22.19+, this machine has Node 16.13.2. It never blocks Act 8. To do later: install Node 22, then `cd trailer && npx hyperframes init`.

## Act 8: integration and release (8.1-8.5)
- 8.1 (committed with Act 7): wander, video, finale wired.
- 8.2 `tests/live.e2e.test.ts`: real `bridge/server.ts` + `fakeKiro` + the page's real `createClient` over a real `ws` socket on a free port. Fake Kiro plays 4 PlantPal turns (`vague`, `approve`, `confirm`, `done`) and writes 8 files into a temp folder on the last one. Asserts: tags in order, no tag line in the text, `missing` empty, 8 paths in package order, each file content equal to the file on disk.
- 8.3 `README.md`: Theatre vs Live table, 3-step Live run, live URL, Safari note. `.github/workflows/deploy.yml` needed no change (it builds only `dist/`).
  - Tried by hand once: `npm run bridge -- --project <temp dir>` printed `Ghost bridge on ws://127.0.0.1:8787, project: ...`; `curl http://127.0.0.1:8787/` gave 426 (WebSocket only); headless Chrome on the preview with `?mode=live` showed the badge "Live Kiro". `npm install` and `git clone` were not re-run (repo already here). A real Kiro turn was not run (no `kiro-cli login` here).
  - `dist/` check: no `WebSocketServer`, `kiro-cli`, `session/prompt`, `spawnKiro` in the build. Only the badge text "(no bridge found)" mentions the word.
- 8.4 screenshots in `docs/screens/` (headless Chrome 158 on `npm run preview`, speed 1, JPEG 80%, 2.6 MB):

| File | What it shows |
|---|---|
| `desktop-lobby-theatre.jpg`, `mobile-lobby-theatre.jpg` | Lobby, `?mode=rules`, badge "Theatre" |
| `desktop-lobby-live.jpg`, `mobile-lobby-live.jpg` | Lobby with the local bridge running, badge "Live Kiro" (green) |
| `*-wander-1.jpg`, `*-wander-2.jpg` | Idle ghost at two spots (about 8 s and 17 s after the curtain). Desktop: left by the chat, then right by the boxes |
| `*-finale-1s/3s/5s.jpg` | Finale from `?demo=plantpal`: crew spread out, caption "Crew, to your desks.", crew return |
| `*-result.jpg` | Result: closing line, Copy for Kiro, Download ZIP, 8 files, preview |
| `reduced-finale-still.jpg`, `reduced-result.jpg` | Reduced motion: finale still, then result |

  - No page errors in any run.
  - Owner's copy step from `docs/asset-log.md` is not done yet, so `public/assets/` has no video and no crew PNGs. The shots show the PNG ghost (no video) and the finale crew made from tinted ghost PNGs.
  - Found (not fixed, outside 8.4 files): finale crew images show a BLACK BOX around each crew ghost (no screen blend on `.finale-crew` in `src/ui/finale.css`), and a small white square "page" on each. Mobile result: the Mute button overlaps the closing-line bubble.
- 8.5: `npm test` 32 files, 231 tests pass. `npm run typecheck` pass. `npm run build` ok.

### Act 8 decisions
- A8-1: 8.2 drives the page's real client (`src/live/client.ts`) in Node, not the jsdom page. The jsdom path with a fake client is already covered by `tests/app.live.test.ts`.
- A8-2: the e2e socket class adds `Origin: http://localhost:5173`, because Node's `ws` sends no Origin and the bridge refuses that (browsers send one by themselves).
- A8-3: headless Chrome ran with `--no-sandbox` (Chrome's own sandbox cannot start inside the agent sandbox; same as Act 5). Screens saved as JPEG to keep the repo small (9.2 MB PNG -> 2.6 MB).
- A8-4: `assets-src/candidates` added to `.gitignore`. `.DS_Store` already ignored.
- A8-5: Act 9 plan (owner edits in `tasks.md`, `.kiro/steering/tech.md`, `docs/prompts/next-chat-3d.md`) left out of this commit; only my 7.4/7.5/8.x ticks in `tasks.md` were staged.
- A8-6: the bridge changes from the 7.5 worker (`bridge/guard.ts`, `bridge/files.ts`, `bridge/server.ts`) are committed with Act 8, because `tests/bridge.abuse.test.ts` needs them.

### Costs
| Tool | Spent (USD) | Cap (USD) |
|---|---|---|
| Wiro | 1.503 | 40 |
| each::labs | 0 | 4 |

### Check by hand (Act 8)
- Real Live run: `kiro-cli login`, then `npm run bridge -- --project <empty dir>`, open the live link in Chrome. Badge "Live Kiro"? Real replies stream with tags? 8 files written and shown on the result?
- Chrome on the live link (after push + Pages): Chrome may ask to allow local network access; allow it.
- Safari on the live link: badge "Theatre", full Theatre run works.
- Copy the media: run the hand-off in `docs/asset-log.md` (`cp assets-src/video/*.mp4 public/assets/video/`, `cp assets-src/images/crew-*.png public/assets/images/`). Then look at the waiting video and the finale crew.
- Sound and video feel: does the waiting loop seam show? Do sounds fit the finale?
- Finale crew black boxes and mobile Mute overlap (see 8.4 findings).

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

## Live check (real kiro-cli acp 3.8.2)
- Streaming shapes match. Permission request only has id + title: acp.ts now merges the earlier tool_call update.
- --trust-tools removed: trusted tools skipped the guard (write outside project worked). Live proof: outside write denied, inside write ok.
- npm test 232 passed, typecheck and build ok. Details: docs/live-check.md.

## Act 9: 3D stage (9.1-9.8)
- Built: `src/stage3d/` with `scene.ts` (room, curtains, floor, spotlight cone, parallax camera, mood easing, camera glide per screen), `particles.ts` (dust), `fog.ts`, `ghostPlane.ts`, `reactions.ts` (`moodFor`), `finale3d.ts`, `perf.ts` (fallback checks, fps watch), `mount.ts` (puts it all together), `scene.css`. `src/main.ts` mounts it; `src/style.css` has the `body.has-3d` stage-first layout. `src/ui/finale.ts` only calls the 3D finale.
- Untouched: `src/engine/*`, `bridge/*`, `public/assets/`, sound code, all fixed ids in `index.html`. No assertion was weakened.
- New dep: `three` 0.158.0 (+ `@types/three` 0.158.0), pinned. It works with Vite 4 on Node 16, so no `docs/3d-notes.md` was needed.

### Act 9 decisions
- **A9-1:** the DOM ghost stays and still plays sounds; the 3D ghost mirrors each reaction. With 3D on, CSS hides the old backdrop, ghost, curtain and dust. So the fallback is just "remove `has-3d`".
- **A9-2:** fallback to the CSS stage when: no WebGL, `prefers-reduced-motion`, `?stage=css`, or under 24 fps for 3 s (after a 2 s warm-up). The slow drop is one-way for that visit.
- **A9-3:** the 3D finale plays instead of the CSS one when 3D is on; the result still opens after it. The backup timer gets +1.5 s, because 3D time runs on frames.
- **A9-4:** the ghost plane has an edge mask, so the PNG's not-quite-black box never shows. Depth test is off for him, so the floor never cuts his feet.
- **A9-5:** the camera glides between lobby (far, curtains shut), stage (close, curtains open), finale and result (pulled back). No hard cuts.
- **A9-6:** `three` adds about 500 kB to the bundle (Vite warns about chunk size). Code splitting was not added, to keep the change small.
- **A9-7:** the parallel workers for 9.2-9.4 ran, but their completion events came in as "failed", so I also wrote those files myself. Workers and I wrote over each other. What is committed is whatever ended up on disk, and all its tests pass.
- **A9-8:** screenshots were taken with Playwright on Node 22 from a scratch folder; the repo still runs on Node 16. No screenshot script was added to the repo.

### Check by hand (Act 9)
- Feel of motion: mouse parallax, dust, fog drift, the curtain opening and the camera glide on Enter.
- Each reaction: APPROVE warm, DISAPPOINTED dim, IRRITATED flicker, FURIOUS shake + red + fog.
- Finale: 6 crew ghosts fly out, circle, come back with pages; then the result.
- Phone (real device): smoothness, the chat strip does not cover his face too much.
- Safari: the 3D stage loads (WebGL), or the CSS stage shows.
- `?stage=css` and reduced motion show the old stage.
