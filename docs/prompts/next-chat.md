# Paste this into a new Kiro chat (conductor mode on)

You are working in the repo `kiroween-ghost-impresario`. Read `.kiro/steering/*.md` and `.kiro/specs/ghost-impresario/{requirements,design,tasks}.md` first. Requirements 21-27 and Acts 6-8 are new and already approved by the owner.

## Goal
Finish Acts 6, 7 and 8 tonight, with no questions unless a rule below says stop.

## Order
The owner wants to SEE visual progress around 21:00. So the visual parts go first. Bridge work follows.

1. Start now, in parallel workers: 7.4 (media), 7.1 (wander), 7.2 (finale), 7.3 (video layer). 7.4 needs the Wiro and each::labs MCP tools; if a tool is missing, the worker logs what was blocked and finishes the rest. Brief for 7.4: `docs/prompts/asset-prompts.md`. One worker per task, file ownership as listed in tasks.md.
2. When 7.1 to 7.3 are done: run task 8.1 (wire wander, video, finale) at once. Run tests, commit `Act 7: motion, finale, video layer` (include 8.1 in this commit and tick it in tasks.md), then start `npm run dev` and tell the owner the local URL. This is the 21:00 checkpoint. Do not stop; keep going.
3. Then Act 6 (6.1 to 6.5), in order. Run 7.5 (bridge docs and abuse tests) as a parallel worker once 6.2 is done.
4. As soon as 7.4 is done, tell the owner which files in `assets-src/` are ready to copy. Keep going.
5. Then the rest of Act 8 (8.2 to 8.5), in order. 7.6 trailer only if Node 22.19+ is available, otherwise skip and log.

## Per act
- Run `npm test`, `npm run typecheck`, `npm run build`.
- Update `STATUS.md` (built, test results, every autonomous decision, costs, what the owner checks by hand).
- Commit `Act N: <summary>`.
- Do not stop between acts. Do not push to GitHub.

## Stop and report only if
- A test still fails after 3 fix attempts on the same task.
- A choice would change the spec beyond what is written.
- Real `kiro-cli acp` behaves so differently from `design.md` that the bridge design breaks. In that case write what you found in `docs/acp-notes.md` and stop.

## Never
- Never edit files in `public/assets/`.
- Never add `.kiro` to `.gitignore`. Add `.DS_Store` to `.gitignore`; never commit `.DS_Store`.
- Never weaken an existing test assertion.
- Never put an API key in the repo.
- Never change `src/engine/*` (Theatre mode stays as it is).
- Never run Kiro with a shell tool in the bridge; file read and write only.

## Notes
- Node is 16. Vite 4 and Vitest 0.34 stay. The bridge runs with `vite-node`.
- Use `fakeKiro` in every automated test. Use the real `kiro-cli acp` only in 6.1 (one short run) and in the owner's hand check.
- The interview prompt text is in `docs/prompts/interview-prompt.md`. Copy it as is to `bridge/interview-prompt.md`.
- Short replies. Say what you did and why in 1-2 lines. Short, educational code comments.
