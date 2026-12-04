# Live check: real `kiro-cli acp` (3.8.2)

Date: 2026-12-04. Owner logged in. Probe scripts were in /tmp, not in the repo.

## What ran
initialize -> session/new -> session/prompt (read a file, write a file, run a shell command, write outside the project).

## Matches the bridge
- JSON-RPC lines over stdio.
- `session/update` with `agent_message_chunk` and `content.text`.
- Turn end `stopReason: end_turn`.
- Permission reply `{outcome:{outcome:'selected', optionId}}` and option kinds.

## Differed, now fixed
| Seen | Fix |
|---|---|
| Permission request has only `toolCallId` + `title` (no kind, no path). The guard would deny every edit. | `bridge/acp.ts` merges the earlier `tool_call` update by id. |
| `--trust-tools fs_read,fs_write` skips permission. A write outside the project succeeded. | `--trust-tools` removed. Writes and shell now ask the guard. |

fakeKiro now sends the real shape. A new test covers an edit outside the project.

## Live proof after the fix
Asked Kiro to write one file outside and one inside the project. Outside: denied by the guard. Inside: written. Shell: asked, denied (kind `execute`).

## Results
npm test 232 passed, typecheck clean, build ok.

## Notes
- The default Kiro agent loads the owner's MCP servers (an `eachlabs` OAuth request appeared). The bridge ignores it. Not changed.
- Not checked: `session/cancel`, long turns, many turns in one session.
