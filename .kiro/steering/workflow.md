---
inclusion: always
---

# How we build THIS repo

Separate from the package template in `package.md`.

## Acts
- `tasks.md` is grouped into acts, the same method the app teaches.

## "/next" (or "next act")
1. Take the next unfinished act.
2. In conductor mode, hand Act 2 and Act 7 tasks to parallel workers. Run every other act sequentially.
   Task 7.4 (media) may start early, alongside Act 6, because it touches no source file.
3. Run `npm test`.
4. Update `STATUS.md` at the repo root.
5. Commit with message `Act N: <summary>`.
6. STOP and show the user what was done.

## Never
- Never edit files in `public/assets/`.
- Never add `.kiro` to `.gitignore`.

## Style
- Short replies, step by step.
- Say what you did and why in 1-2 lines.
- Code comments: short and educational.
