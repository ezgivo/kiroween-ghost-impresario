# Tasks: The Ghost Impresario

Run with `/next` (see `.kiro/steering/workflow.md`).
- **Act 1**: sequential. Lays the shared ground every later task needs.
- **Act 2**: `[parallel]`. No two tasks touch the same file. Hand them to conductor workers.
- **Act 3**: sequential. Integration, end-to-end test, demo, accessibility, polish.
- **Act 4**: sequential. UI upgrade: chat panel, closing line, animations.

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

