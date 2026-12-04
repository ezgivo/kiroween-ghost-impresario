# Ghost bridge (Live Kiro mode)

A small local server. It connects the page to `kiro-cli acp`. It runs only on your computer and is never deployed. It holds no key.

## Run
1. Log in once: `kiro-cli login`.
2. Start it: `npm run bridge -- --project <existing folder>`
3. You should see: `Ghost bridge on ws://127.0.0.1:8787, project: <folder>`.
4. Open the page (the Pages link or `npm run dev`). The badge turns on by itself.

Kiro writes the spec files into `<folder>`. Pick an empty or throwaway folder first.

## Port
`8787`, on `127.0.0.1` only. Other computers cannot reach it.

## How the Pages link finds it
The page tries `ws://127.0.0.1:8787` on load. If it answers, the page uses Live Kiro mode. If not, or on any error, the page silently uses Theatre mode (the rule-based interview).

## Who may connect
- Origins allowed: `http://localhost:*`, `http://127.0.0.1:*` and `https://ezgivo.github.io`. Any other origin gets `403`.
- One browser connection at a time. A second one gets `409`.
- One message is 8 KB at most. A bigger one gets an error. A far bigger frame closes the socket.

## What Kiro may do
- Only file read and file write, and only inside `--project`. Symlinks are followed, so a link that points outside is refused.
- Shell, network, delete and move requests are denied.

## Browsers
- Safari blocks a page on `https` from talking to `127.0.0.1`. In Safari the page stays in Theatre mode.
- Chrome may ask once for permission to reach the local network. Click Allow.

## Stop
Press `Ctrl+C` in the terminal. Closing the browser tab also ends the Kiro process.

## Tests
`npx vitest run tests/bridge.server.test.ts tests/bridge.abuse.test.ts` (uses `bridge/fakeKiro.ts`, no Kiro needed).
