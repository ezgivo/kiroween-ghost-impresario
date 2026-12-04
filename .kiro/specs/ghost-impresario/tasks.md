# Tasks: The Ghost Impresario

Run with `/next` (see `.kiro/steering/workflow.md`).
- **Act 1**: sequential. Lays the shared ground every later task needs.
- **Act 2**: `[parallel]`. No two tasks touch the same file. Hand them to conductor workers.
- **Act 3**: sequential. Integration, end-to-end test, demo, accessibility, polish.
- **Act 4**: sequential. UI upgrade: chat panel, closing line, animations.
- **Act 5**: sequential. Layout and motion.
- **Act 6**: sequential. Live Kiro bridge and mode switch.
- **Act 7**: `[parallel]`. Wander, finale, video layer, generated assets, bridge safety tests, optional trailer.
- **Act 8**: sequential. Wire it together, live e2e with a fake Kiro, docs, release.

Each task lists **Files** (the only files it may create or edit) and **Done when** (the proof).

---

## Act 1: Foundation (sequential)

- [x] **1.1 Scaffold the project**
  - Files: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `.gitignore`, `src/main.ts` (stub), `tests/smoke.test.ts`
  - Notes: Vite + TS, Vitest, fast-check, JSZip, jsdom (for UI tests). `"test": "vitest run"` (no watch mode, so the save hook finishes). `base: '/kiroween-ghost-impresario/'`. `tsconfig` includes `src` and `tests`. `.gitignore` has `node_modules` and `dist`, never `.kiro`.
  - Done when: `npm test` passes `tests/smoke.test.ts`, and `npm run build` makes `dist/`.

- [x] **1.2 Engine types and text helpers**
  - Files: `src/engine/types.ts`, `src/engine/words.ts`, `src/engine/text.ts`, `tests/text.test.ts`
  - Notes: all types from design (Slot, Verdict, Reaction, Phase, State, StepResult, Probe, Script, PackageFile). Word lists. `normalize`, `tokens`, `contentWords`.
  - Done when: `tests/text.test.ts` passes ("an app" has 0 content words; "Apartment residents who travel for work." has 4+).

- [x] **1.3 Page skeleton and base styles**
  - Files: `index.html`, `src/style.css`
  - Notes: all screen sections with fixed ids (`#lobby`, `#stage`, `#curtain`, `#ghost`, `#line`, `#answer-form`, `#result`, `#file-list`, `#preview`, `#copy-btn`, `#zip-btn`, `#mute-btn`). Theme CSS variables. Act 2 UI tasks only fill these in.
  - Done when: `npm run build` passes and `tests/smoke.test.ts` (extended) finds every id in `index.html`.

---

## Act 2: Parallel parts (`[parallel]`, no shared files)

- [x] **2.1 Classifier and probes** `[parallel]`
  - Files: `src/engine/classifier.ts`, `src/engine/probes.ts`, `tests/classifier.test.ts`, `tests/classifier.property.test.ts`
  - Notes: rules a-e in order, one probe per slot (design table).
  - Done when: example tests pass for every rule and every PlantPal answer's verdict; fast-check properties 1-4 pass.

- [x] **2.2 Escalation and ghost lines** `[parallel]`
  - Files: `src/engine/escalation.ts`, `src/engine/lines.ts`, `tests/escalation.test.ts`
  - Notes: `tier = min(3, base + streak - 1)`. Lines per slot and verdict, rotated by attempt count. Comic-spooky, never cute, anger at the answer not the person.
  - Done when: `tests/escalation.test.ts` passes the full table and fast-check property 6.

- [x] **2.3 Package templates and builder** `[parallel]`
  - Files: `src/templates/requirements.ts`, `src/templates/design.ts`, `src/templates/tasks.ts`, `src/templates/acceptance.ts`, `src/templates/passCriteria.ts`, `src/templates/status.ts`, `src/templates/next.ts`, `src/templates/howToUse.ts`, `src/package/build.ts`, `tests/build.test.ts`
  - Notes: input is a hand-made `Script`. 8 files, fixed order and paths. EARS requirements, acts in tasks, one Gherkin scenario per feature and criterion.
  - Done when: `tests/build.test.ts` passes (8 exact paths, slug in spec paths, scenario count = features + criteria, Act 2 tasks marked `[parallel]`).

- [x] **2.4 Copy-for-Kiro prompt and ZIP** `[parallel]`
  - Files: `src/package/kiroPrompt.ts`, `src/package/zip.ts`, `tests/kiroPrompt.test.ts`, `tests/zip.test.ts`
  - Notes: fence = longest backtick run + 1 (min 3). ZIP via JSZip, `blob` or `uint8array`.
  - Done when: `tests/kiroPrompt.test.ts` passes fast-check property 7 (any content, even with backticks); `tests/zip.test.ts` round-trips paths and content.

- [x] **2.5 Audio manager** `[parallel]`
  - Files: `src/ui/audio.ts`, `tests/audio.test.ts`
  - Notes: no audio before `unlock()`. Effects 0.35, ambience 0.12 looping `sfx-wind-whisper.mp3`. Mute saved in `localStorage`. Failed `play()` is silent.
  - Done when: `tests/audio.test.ts` (fake `Audio`) proves: nothing plays before unlock, mute sets volume 0, a rejected `play()` does not throw.

- [x] **2.6 Ghost view** `[parallel]`
  - Files: `src/ui/ghost.ts`, `src/ui/ghost.css`, `tests/ghost.test.ts`
  - Notes: one `<img>` with `mix-blend-mode: screen`. Reaction -> image + sound (via injected play function). `onerror` -> `.ghost--placeholder`.
  - Done when: `tests/ghost.test.ts` (jsdom) proves each reaction sets the right image and sound, and a broken image shows the placeholder.

- [x] **2.7 Stage view** `[parallel]`
  - Files: `src/ui/stage.ts`, `src/ui/stage.css`, `tests/stage.test.ts`
  - Notes: open curtain (no animation yet), line bubble with `aria-live="polite"`, input form, `onTyping` and `onSubmit` callbacks.
  - Done when: `tests/stage.test.ts` (jsdom) proves: typing fires `onTyping`, Enter fires `onSubmit` with the text and clears the input, `say()` updates the line.

- [x] **2.8 Result view** `[parallel]`
  - Files: `src/ui/result.ts`, `src/ui/result.css`, `tests/result.test.ts`
  - Notes: file list, preview in `<pre>`, "Copy for Kiro" (primary), "Download ZIP" (secondary). Clipboard fallback: selected `<textarea>`.
  - Done when: `tests/result.test.ts` (jsdom) proves: all files listed, click shows content, copy calls clipboard with the prompt, missing clipboard shows the textarea.

- [x] **2.9 GitHub Pages deploy** `[parallel]`
  - Files: `.github/workflows/deploy.yml`, `tests/deploy.test.ts`
  - Notes: on push to `main`: `npm ci`, `npm test`, `npm run build`, upload `dist`, deploy Pages.
  - Done when: `tests/deploy.test.ts` checks the workflow runs `npm test` before build and uses `actions/deploy-pages`.

---

## Act 3: Integration, demo, polish (sequential)

- [x] **3.1 Interview reducer and script**
  - Files: `src/engine/interview.ts`, `src/engine/script.ts`, `tests/interview.test.ts`
  - Notes: `start()`, `answer()` pure; CONFIRM phase checks yes/no first; "no + slot" re-opens; `toScript()` name, slug, features, criteria.
  - Done when: `tests/interview.test.ts` passes (escalation across steps, probe once per slot, yes / no + slot / no alone, property 5).

- [x] **3.2 PlantPal end-to-end test green**
  - Files: `tests/plantpal.e2e.test.ts`, `tests/fixtures/plantpal.ts`, `vitest.config.ts` (remove the e2e exclude); tuning allowed in Act 2 engine files (never edit the test or fixture)
  - Done when: `tests/plantpal.e2e.test.ts` passes: exact 13-step reaction sequence, probes, APPROVED, slug `plantpal`, ZIP has all 8 files with same content, Kiro prompt has every path and content.

- [x] **3.3 Wire the app**
  - Files: `src/main.ts`, `tests/app.test.ts`
  - Notes: lobby -> Enter (unlock audio, door creak) -> curtain (curtain sound, wind loop) -> interview -> result. Mute button on every screen.
  - Done when: `tests/app.test.ts` (jsdom) clicks Enter, sends answers, and reaches the result screen with 8 files listed.

- [x] **3.4 Demo mode `?demo=plantpal`**
  - Files: `src/demo/autoplay.ts`, `src/main.ts`, `tests/demo.test.ts`
  - Notes: after the Enter click, type each fixture answer (35 ms per char), submit through the real handler, wait 1.8 s. Reduced motion: answer appears at once.
  - Done when: `tests/demo.test.ts` (fake timers) shows the demo reaches the result screen and the ghost reactions match the fixture.

- [x] **3.5 Accessibility checks**
  - Files: `index.html`, `src/style.css`, `src/ui/stage.css`, `src/ui/result.css`, `tests/a11y.test.ts`
  - Notes: input has a label, line is `aria-live`, focus moves to input after curtain and to "Copy for Kiro" on result, all controls keyboard-usable, visible focus ring, text contrast 4.5:1, `prefers-reduced-motion` honored.
  - Done when: `tests/a11y.test.ts` (jsdom) passes, and a keyboard-only run of the full flow works.

- [x] **3.6 Visual polish**
  - Files: `src/ui/stage.css`, `src/ui/ghost.css`, `src/ui/ghost.ts`, `tests/polish.test.ts`
  - Notes: curtain slide-open animation, slow ghost float, flicker on FURIOUS. All off under `prefers-reduced-motion`.
  - Done when: `tests/polish.test.ts` proves FURIOUS adds `.is-furious` and the CSS turns every animation off under reduced motion; a screenshot of each reaction is checked by eye.

- [x] **3.7 Release**
  - Files: `README.md`, `STATUS.md`
  - Notes: how to run, how to demo (`?demo=plantpal`), live Pages link.
  - Done when: `npm test` and `npm run build` pass, `npm run typecheck` passes, and the local preview serves `/kiroween-ghost-impresario/?demo=plantpal` with HTTP 200. The live Pages URL works after the owner pushes and enables Pages.

---

## Act 4: UI upgrade (sequential)

- [x] **4.1 Chat panel**
  - Files: `index.html`, `src/ui/stage.ts`, `src/ui/stage.css`, `src/main.ts`, `src/demo/autoplay.ts`, `src/style.css`, `tests/stage.test.ts`, `tests/app.test.ts`, `tests/a11y.test.ts`
  - Notes: Requirement 15. Keep every id. Textarea replaces the input. Classifier and escalation untouched.
  - Done when: tests prove Enter sends, Shift+Enter does not, user and ghost messages appear in order, the typing indicator toggles, the textarea has a label, the history is `aria-live`, panel colors reach 4.5:1.

- [x] **4.2 Closing line**
  - Files: `src/engine/lines.ts`, `index.html`, `src/main.ts`, `src/ui/result.css`, `tests/plantpal.e2e.test.ts`, `tests/app.test.ts`
  - Notes: Requirement 16. Add `closing()`. Result screen shows the message with the approve image above the two buttons; cane tap plays. Only the e2e addition is allowed; no existing assertion changes.
  - Done when: the e2e test asserts the closing line text, and the app test finds `#closing-line` before `#copy-btn` and `#zip-btn`.

- [x] **4.3 Animations**
  - Files: `src/ui/ghost.ts`, `src/ui/ghost.css`, `src/ui/stage.css`, `tests/polish.test.ts`
  - Notes: Requirement 17. Add shake on DISAPPOINTED, message fade-in, typing dots. Keep curtain, float and flicker.
  - Done when: `tests/polish.test.ts` proves DISAPPOINTED adds `.is-thunder`, the keyframes exist, and every CSS file turns animation and transition off under reduced motion.

- [x] **4.4 Release**
  - Files: `STATUS.md`
  - Done when: `npm test`, `npm run typecheck`, `npm run build` pass; STATUS.md updated; commit `Act 4: chat panel`.

---

## Act 5: layout and motion (sequential)

- [x] **5.1 Layout**
  - Files: `src/ui/stage.css`, `src/style.css`, `tests/a11y.test.ts`
  - Notes: Requirement 18. Chat left 40%, ghost right 98vh behind its edge, blurred translucent panel, stage image full background, mobile unchanged.
  - Done when: a test computes worst-case panel contrast >= 4.5:1; screenshots at 1440x900 and 390x844 look right.

- [x] **5.2 Ghost layers and motion**
  - Files: `src/ui/ghost.ts`, `src/ui/ghost.css`, `tests/ghost.test.ts`, `tests/polish.test.ts`
  - Notes: Requirement 20. Two-layer crossfade, idle float/rotate/breathe, glow, per-reaction motion, reduced motion.
  - Done when: tests prove `ghost.img` follows the visible layer, same image does not swap, and every CSS file turns animation and transition off under reduced motion.

- [x] **5.3 Chat, curtain, dust**
  - Files: `src/ui/stage.ts`, `src/ui/stage.css`, `index.html`, `tests/stage.test.ts`
  - Notes: Requirement 20.6 to 20.8. Word-by-word `say`, 250 ms message slide, caret pulse, 2.5 s curtain, dust.
  - Done when: tests prove `say` keeps the full text in the DOM, reveals words over time, and shows all at once without `wordMs`.

- [x] **5.4 Pace and speed option**
  - Files: `src/main.ts`, `src/demo/autoplay.ts`, `tests/demo.test.ts`, `tests/app.test.ts`, `tests/a11y.test.ts`
  - Notes: Requirement 19. `?speed=N`, 45 ms typing with seeded jitter, 1.2 s react delay (demo), 1.5 s between lines.
  - Done when: demo, app and a11y tests use `?speed=50` and pass with no weakened assertion; a speed test shows the waits scale.

- [x] **5.5 Release**
  - Files: `STATUS.md`
  - Done when: `npm test`, `npm run typecheck`, `npm run build` pass; screenshots saved; STATUS.md updated; commit `Act 5: layout and motion`.


---

## Act 6: Live Kiro bridge (sequential)

- [x] **6.1 ACP spike and fake Kiro**
  - Files: `bridge/acp.ts`, `bridge/fakeKiro.ts`, `tests/bridge.acp.test.ts`, `docs/acp-notes.md`
  - Notes: Requirements 21, 22. Start the real `kiro-cli acp` once, record the real method names, update shape and tool ids in `docs/acp-notes.md`. Build `fakeKiro.ts` (a stdio JSON-RPC child that replays a scripted reply with a tag line) so every later test runs without Kiro or credits. If the real names differ from design.md, change design.md first and say so in STATUS.md.
  - Done when: the test starts `acp.ts` against `fakeKiro`, sends one prompt, gets streamed chunks and a turn end.

- [x] **6.2 Guard, files, server**
  - Files: `bridge/guard.ts`, `bridge/files.ts`, `bridge/server.ts`, `bridge/interview-prompt.md`, `package.json` (scripts `bridge`, dep `ws`), `tests/bridge.server.test.ts`
  - Notes: Requirements 23, 24. Prompt text comes from `docs/prompts/interview-prompt.md` (copy it as is).
  - Done when: tests prove a bad origin is refused, a second client is refused, a path outside `--project` is denied, a shell tool request is denied, a message over 8 KB is refused, and `files.ts` returns the eight paths and lists missing ones.

- [x] **6.3 Page client, tags, mode**
  - Files: `src/live/protocol.ts`, `src/live/tags.ts`, `src/live/client.ts`, `src/live/mode.ts`, `tests/live.tags.test.ts`, `tests/live.client.test.ts`, `tests/live.mode.test.ts`
  - Notes: Requirements 21, 22. fast-check property: `parseTag` never throws and never leaves a tag line in the visible text. `client.detect()` resolves within 1.5 s with `false` on failure.
  - Done when: tests cover all seven tags, a missing tag (= probe), a malformed tag, a closed socket, 20 s silence (fake timers), and `pickMode` for `?mode=rules`, `?mode=live`, `?demo=plantpal`, no bridge.

- [x] **6.4 Wire Live mode into the page**
  - Files: `src/main.ts`, `index.html`, `src/style.css`, `tests/app.live.test.ts`
  - Notes: Requirements 21 to 23. Badge `#mode-badge` in the lobby. In Live mode, a user answer goes to `client.send`, the line and tag come back, `reactionFor(verdict, streak)` sets face and sound. On any failure switch to Theatre and say the fallback line. Theatre mode code paths and every existing test stay as they are.
  - Done when: an app test with a fake socket plays a full Live run to the result screen, and a second test breaks the socket mid-interview and ends in Theatre mode. All Act 1-5 tests still pass with no assertion changed.

- [x] **6.5 Release**
  - Files: `STATUS.md`
  - Done when: `npm test`, `npm run typecheck`, `npm run build` pass; `dist/` contains no `bridge` code; STATUS.md updated; commit `Act 6: live Kiro bridge`.

---

## Act 7: Motion, finale, media (`[parallel]`, no shared files)

- [x] **7.1 Idle wander** `[parallel]`
  - Files: `src/ui/wander.ts`, `src/ui/wander.css`, `tests/wander.test.ts`
  - Notes: Requirement 25. Controller only. Wiring into `ghost.ts` and `index.html` happens in 8.1.
  - Done when: fake-timer tests prove no move before 6 s, a move after, a return on `touch()`, a seeded repeatable sequence, spots inside bounds, and no move under reduced motion; the CSS file turns animation and transition off under reduced motion.

- [x] **7.2 Finale scene** `[parallel]`
  - Files: `src/ui/finale.ts`, `src/ui/finale.css`, `tests/finale.test.ts`
  - Notes: Requirement 26. `playFinale(root, opts)` builds its own layer in the DOM. Uses `import.meta.env.BASE_URL` image paths.
  - Done when: tests prove 5 to 7 crew nodes, the caption text in the DOM, the promise resolves after the time (fake timers), skip by click and by Escape resolves at once, reduced motion shows a still for 1 s, and the node count is cleaned up after.

- [x] **7.3 Video layer** `[parallel]`
  - Files: `src/ui/ghostVideo.ts`, `src/ui/ghostVideo.css`, `tests/ghostVideo.test.ts`
  - Notes: Requirement 27. jsdom has no real playback, so tests fake `play()` and fire `loadeddata` and `error`.
  - Done when: tests prove it fades in on success, removes itself on error and on a rejected `play()`, never shows under reduced motion, and sets `muted`, `loop`, `playsinline`.

- [x] **7.4 Generate media** `[parallel]` `[needs MCP: Wiro, each::labs]`
  - Files: `assets-src/**`, `docs/asset-log.md` (never `public/assets/`)
  - Notes: Requirement 27. Follow `docs/prompts/asset-prompts.md`. Make 2 candidates per file, keep the better, log prompt, tool, model, cost and file size. Check black corners with ffmpeg, size, and the loop seam. Stop when the caps in design.md are reached. If an MCP tool is missing, write what was blocked in the log and finish the rest.
  - Done when: `assets-src/video/ghost-waiting-loop.mp4`, `ghost-fly-left.mp4`, `ghost-fly-right.mp4` and `assets-src/images/crew-1..3.png` exist and pass the checks; `docs/asset-log.md` lists them with costs.

- [x] **7.5 Bridge docs and abuse tests** `[parallel]`
  - Files: `bridge/README.md`, `tests/bridge.abuse.test.ts`
  - Notes: Requirement 24. README: run steps, port, how the Pages link finds it, Safari note, Chrome prompt note, how to stop. Abuse tests: path with `..`, symlink out of the project, huge frame, rapid reconnect, junk JSON.
  - Done when: all abuse tests pass against `server.ts` with `fakeKiro`.

- [ ] **7.6 Trailer (optional)** `[parallel]` `[needs Node 22.19+]`
  - Files: `trailer/**`
  - Notes: HyperFrames project (`npx hyperframes init`). 30 s trailer: lobby, curtain, ghost reactions, finale, result. Uses screenshots or the generated clips. Own `package.json`, not in the app build or tests.
  - Done when: `trailer/out/trailer.mp4` renders, or the log says why it was skipped. Never blocks Act 8.
  - Skipped (Act 8): Node here is 16.13.2; see STATUS.md.

---

## Act 8: Integration and release (sequential)

- [x] **8.1 Wire wander, video, finale**
  - Files: `src/ui/ghost.ts`, `src/ui/ghost.css`, `src/main.ts`, `index.html`, `src/style.css`, `tests/ghost.test.ts`, `tests/app.test.ts`, `tests/polish.test.ts`
  - Notes: Requirements 25 to 27. Add `.ghost-wander`, call `touch()` on typing and line start, start video only when the file loads, call `playFinale` between approval and the result screen in both modes. No assertion weakened.
  - Done when: tests prove the finale runs before `#result` shows in Theatre and Live runs, the wander timer resets on typing, and the reaction image map still passes.

- [x] **8.2 Live e2e with fake Kiro**
  - Files: `tests/live.e2e.test.ts`
  - Notes: Requirements 21 to 23. Real `server.ts` + `fakeKiro` + page client with a real WebSocket in Node. Fake Kiro plays the PlantPal scenario with tags and writes eight files into a temp folder.
  - Done when: the test reaches the result with eight files; the files in the result equal the files on disk.

- [x] **8.3 Docs and live link**
  - Files: `README.md`, `.github/workflows/deploy.yml` (only if needed)
  - Notes: README: what the project is, Theatre vs Live, three-step Live run (clone, `npm install`, `npm run bridge -- --project <dir>`), the live URL, what to do in Safari. Pages build must not include `bridge/`.
  - Done when: README steps are tested once by hand and listed in STATUS.md; `dist/` has no bridge files.

- [x] **8.4 Screenshots and motion check**
  - Files: `docs/screens/*`, `STATUS.md`
  - Notes: Headless browser at 1440x900 and 390x844: lobby with each badge, wander at two spots, finale at 1 s, 3 s, 5 s, result. Reduced motion run.
  - Done when: screenshots saved and described in STATUS.md.

- [x] **8.5 Release**
  - Files: `STATUS.md`
  - Done when: `npm test`, `npm run typecheck`, `npm run build` pass; STATUS.md lists what was built, test results, every decision, costs, and what the owner checks by hand (real Live run with real Kiro, Chrome on the live link, Safari fallback, sound and video feel); commit `Act 8: live mode, finale, media`.

---

## Act 9: 3D stage with Three.js (owner-approved, after Act 8)

Goal: the page feels like one flowing film scene, not a form. Reference: lusion.co (3D scene, parallax camera, particles, smooth transitions). Theatre and Live logic stay untouched. Only the look changes.

- [ ] **9.1 Add Three.js and a Stage3D shell**
  - Files: `package.json`, `src/stage3d/scene.ts`, `src/stage3d/scene.css`, `tests/stage3d.test.ts`
  - Notes: Add `three` (dev bundle via Vite, pinned version that works with Vite 4 and Node 16). `createStage3D(canvasParent, opts)` returns `{ setMood(reaction), pulse(), startFinale(), dispose() }`. Full-screen canvas behind the UI. Scene: dark theatre room, curtains (two planes), stage floor, a spotlight cone. Pointer moves the camera a little (parallax). Test with a mocked WebGL context: the API exists and `dispose()` is safe.
  - Done when: `npm run build` passes, tests pass, canvas shows in the browser.

- [ ] **9.2 Atmosphere layers** `[parallel]`
  - Files: `src/stage3d/particles.ts`, `src/stage3d/fog.ts`, `tests/stage3d.particles.test.ts`
  - Notes: Dust particles in the light cone, drifting fog planes, light flicker. Counts scale down on small screens. No new image files.
  - Done when: layers can be started and stopped; unit tests cover count scaling.

- [ ] **9.3 Ghost on stage** `[parallel]`
  - Files: `src/stage3d/ghostPlane.ts`, `tests/stage3d.ghost.test.ts`
  - Notes: The ghost is a plane with the existing PNG (or the video from 7.3) as texture. Use additive blending so the black background vanishes (same idea as `mix-blend-mode: screen`). Idle float, wander between points, lean toward the pointer. Reaction swaps texture: reuse the map in `src/ui/ghost.ts`; do not duplicate it. Missing image: a soft glow shape, no error.
  - Done when: texture changes per reaction in tests; missing file does not throw.

- [ ] **9.4 Reaction effects** `[parallel]`
  - Files: `src/stage3d/reactions.ts`, `tests/stage3d.reactions.test.ts`
  - Notes: `setMood` effects. APPROVE: warm light, slow calm. DISAPPOINTED: light dims. IRRITATED: light flicker. FURIOUS: camera shake, red light, fog surge. Pure functions return parameters; the scene applies them.
  - Done when: each reaction gives a different parameter set; FURIOUS is the strongest.

- [ ] **9.5 Finale in 3D**
  - Files: `src/stage3d/finale3d.ts`, `src/ui/finale.ts` (call only), `tests/finale3d.test.ts`
  - Notes: Crew ghosts (5 to 6 planes) fly out, circle, take files, return, then the result screen opens. Keep the existing CSS finale as fallback when WebGL is missing.
  - Done when: order is finale first, result second; fallback runs without WebGL.

- [ ] **9.6 Layout: stage first**
  - Files: `index.html`, `src/style.css`, `src/main.ts`, `tests/app.test.ts`
  - Notes: Chat becomes a slim bottom panel over the stage. Smooth transitions between lobby, interview, finale and result (fade and camera move, no hard cuts). Keep all fixed element ids. No assertion weakened.
  - Done when: all old tests pass; screenshots at 1440x900 and 390x844 saved in `docs/screens/`.

- [ ] **9.7 Fallbacks and performance**
  - Files: `src/stage3d/*`, `tests/stage3d.fallback.test.ts`
  - Notes: No WebGL, `prefers-reduced-motion`, or low frame rate: drop to the current CSS stage. Cap pixel ratio at 2. Pause rendering when the tab is hidden. Sound code is not touched.
  - Done when: fallback tests pass; the page works with WebGL off.

- [ ] **9.8 Release**
  - Files: `STATUS.md`
  - Done when: `npm test`, `npm run typecheck`, `npm run build` pass; STATUS.md lists decisions and what the owner checks by hand (feel of motion, phone, Safari); commit `Act 9: 3D stage`. Do not push.
