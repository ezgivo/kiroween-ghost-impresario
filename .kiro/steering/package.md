---
inclusion: always
---

# The generated package

This is a PRODUCT OUTPUT. Its templates live in `src/templates/`.
Keep them separate from this repo's own `.kiro/` files.

The package is an add-on to Kiro's own spec flow, not a replacement.

## Files in the ZIP
| Path | Content |
|---|---|
| `.kiro/specs/<project-slug>/requirements.md` | EARS-style requirements |
| `.kiro/specs/<project-slug>/design.md` | design |
| `.kiro/specs/<project-slug>/tasks.md` | tasks grouped into ACTS |
| `tests/acceptance.feature` | Gherkin: one scenario per FINALE criterion and per main feature |
| `PASS_CRITERIA.md` | what must be true to close each act |
| `STATUS.md` | acts with checkboxes, current act |
| `.kiro/steering/next.md` | defines "/next" |
| `HOW_TO_USE.md` | quick start |

## Delivery
- **Copy for Kiro** (primary): one prompt with every path and exact content. The user pastes it into Kiro, Kiro writes the files.
- **Download ZIP** (secondary): the same files, same paths.

## Acts in tasks.md
- **Act 1**: sequential foundation.
- **Act 2**: parallel independent tasks, marked for conductor workers.
- **Act 3**: sequential integration, tests and polish.

## "/next" (in next.md)
1. Run the next act.
2. In conductor mode, hand Act 2 tasks to parallel workers.
3. Run the tests.
4. Update STATUS.md.
5. Stop and show the user for approval.

## HOW_TO_USE.md
Drop the files into your repo, open Kiro, turn on conductor, type `/next`.
