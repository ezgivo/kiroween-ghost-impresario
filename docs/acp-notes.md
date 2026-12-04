# ACP notes (task 6.1)

Checked 2026-12-04 against `kiro-cli 3.7.1` (`kiro-cli acp --help`, one short real run).

## What the real run showed
- `kiro-cli acp` speaks JSON-RPC 2.0, one JSON object per line, over stdio.
- `initialize` with `{protocolVersion: 1, clientCapabilities: {}}` works. Reply: `agentCapabilities`, `authMethods` (`kiro-login`), `agentInfo`.
- `session/new` with `{cwd, mcpServers: []}` is the real method name. Returns `sessionId`.
- The spike machine was NOT logged in: `session/new` and `session/prompt` answered error `-32000 "Authentication required"`. So the streaming part was not seen live. Nothing else in the run contradicted `design.md`.
- Flags that matter: `--trust-tools <names>` (v2 engine), `--trust-all-tools` (never used), `--agent-engine v2|v3`.

## Method names the bridge uses (ACP standard; not seen live because of the login error)
| Direction | Method | Use |
|---|---|---|
| bridge -> kiro | `initialize` | handshake |
| bridge -> kiro | `session/new` | `{cwd: <project>, mcpServers: []}` |
| bridge -> kiro | `session/prompt` | `{sessionId, prompt: [{type:'text', text}]}`; result `{stopReason}` ends the turn |
| kiro -> bridge | `session/update` (notification) | `update.sessionUpdate === 'agent_message_chunk'`, `update.content.text` is the streamed text |
| kiro -> bridge | `session/request_permission` | `{toolCall:{kind, title, locations:[{path}], rawInput}, options:[{optionId, kind}]}`; bridge answers `{outcome:{outcome:'selected', optionId}}` or `{outcome:{outcome:'cancelled'}}` |

## Guard rules
- Allow only `toolCall.kind` of `read` or `edit`, and only when every path (`locations[].path`, `rawInput.path|file_path|filePath`) is inside `--project`.
- A request with no path, any other kind (`execute`, `fetch`, `delete`, `move`, `other`), or a path outside: reject (`reject_once` option, else `cancelled`).
- The bridge also passes `--trust-tools fs_read,fs_write` and declares no `fs` or terminal client capability, so Kiro cannot ask the bridge for a shell.

## Open items for the owner
- Run `kiro-cli login`, then `npm run bridge -- --project <dir>` once and watch the first reply. If chunk or permission shapes differ, fix `bridge/acp.ts` (one place).
- Tool ids (`fs_read`, `fs_write`) come from Kiro's docs; confirm with a real run.

`design.md` needed no change.

## Live check (2026-12-04, kiro-cli 3.8.2, logged in)
Full text: `docs/live-check.md`.
- `initialize`, `session/new`, `session/prompt` work as assumed. `agent_message_chunk` shape matches. Turn ends with `{stopReason:'end_turn'}`.
- Kiro also sends `_kiro.dev/*` notifications (metadata, commands, mcp/oauth_request). The bridge ignores them. Good.
- DIFFERENCE 1: `session/request_permission` carries only `toolCall:{toolCallId,title}`. Kind, path and input come earlier in a `session/update` with `sessionUpdate:'tool_call'`. Fix: `acp.ts` remembers tool_call updates by id and merges them.
- DIFFERENCE 2: with `--trust-tools fs_read,fs_write` Kiro asks nothing. A write to `/tmp/...` outside the project went through. Fix: the bridge no longer passes `--trust-tools`. Without it, writes and shell ask, and the guard answers.
- Reads inside the project are not asked. A read outside the project went through the shell tool (asked, denied).
- Real option ids: `accept`, `reject` (kinds `allow_once`, `reject_once`). The guard picks by kind, so it works.
