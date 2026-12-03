# STATUS: The Ghost Impresario

**Current act:** done (all 3 acts complete)
**Last update:** 2026-12-03, Act 3 done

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

## Test log
| Act | `npm test` | Commit |
|---|---|---|
| Act 1 | pass (2 files, 6 tests); build ok | see git log |
| Act 2 | pass (13 files, 84 tests); build ok | see git log |
| Act 3 | pass (19 files, 132 tests); typecheck ok; build ok; preview 200 | see git log |

## What was built
- **Act 1:** Vite + TypeScript scaffold, engine types, word lists, text helpers, page skeleton and theme CSS.
- **Act 2:** answer classifier and probes, escalation and ghost lines, package templates and builder (8 files), Copy-for-Kiro prompt, ZIP, audio manager, ghost / stage / result views, GitHub Pages workflow.
- **Act 3:** interview reducer and script, PlantPal end-to-end test (now run), app wiring (lobby, curtain, interview, result), `?demo=plantpal` autoplay, accessibility checks, curtain / float / flicker animations, README.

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

## Check by hand
- Push to GitHub, enable Pages (Settings > Pages > Source: GitHub Actions), open the live URL and `?demo=plantpal`.
- Add real sounds, then listen to each sound and test the mute button.
- Add real images, then eye-check each ghost reaction (black background, screen blend).
- Run the whole flow with the keyboard only.
- Run it with reduced motion on (no slide, float or flicker; demo answers appear at once).
- Paste "Copy for Kiro" into Kiro and confirm it creates all 8 files.
- Click "Download ZIP" and open the ZIP.
