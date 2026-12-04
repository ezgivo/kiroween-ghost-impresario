# Paste this into a Kiro chat AFTER the Act 8 chat has finished and committed (conductor mode on)

You are working in the repo `kiroween-ghost-impresario`. Read `.kiro/steering/*.md` and `.kiro/specs/ghost-impresario/{requirements,design,tasks}.md`. Act 9 (3D stage with Three.js) is new and approved by the owner.

## First check
Run `git status`. If there are uncommitted changes you did not make, stop and tell the owner. Another chat may still be working.

## Goal
The page must feel like one flowing film scene, like lusion.co: a 3D theatre, parallax camera, dust, fog, light, smooth transitions. The chat becomes a slim panel at the bottom. Logic (engine, bridge, package) does not change.

## Order
1. 9.1 first, alone (adds `three`, scene shell).
2. 9.2, 9.3, 9.4 in parallel workers (separate files in `src/stage3d/`).
3. 9.5 finale, then 9.6 layout, then 9.7 fallbacks, then 9.8 release. Sequential.

## Per task
- Run `npm test`, `npm run typecheck`, `npm run build`.
- Commit after each task group: `Act 9: <summary>`.
- Save screenshots at 1440x900 and 390x844 in `docs/screens/` (headless browser). Look at them yourself and fix anything cramped, empty or hard to read before moving on.

## Design rules
- Ghost = plane with the existing PNG or video, additive blending (black becomes transparent).
- Reaction map lives in `src/ui/ghost.ts`; reuse it.
- Reactions: APPROVE warm and calm, DISAPPOINTED dim, IRRITATED flicker, FURIOUS shake + red + fog surge.
- No WebGL, reduced motion or low fps: fall back to the current CSS stage.
- Cap pixel ratio at 2. Pause when the tab is hidden.
- Keep all fixed element ids in `index.html`.

## Stop and report only if
- A test fails 3 times on the same task.
- A choice would change the spec beyond what is written.
- `three` does not work with Vite 4 on Node 16 (write what you found in `docs/3d-notes.md`).

## Never
- Never edit `public/assets/`. Never add `.kiro` to `.gitignore`. Never weaken a test. Never change `src/engine/*` or `bridge/*`. Never push. Never put a key in the repo.

## Style
Short replies. Say what you did and why in 1-2 lines. Short, educational code comments.
