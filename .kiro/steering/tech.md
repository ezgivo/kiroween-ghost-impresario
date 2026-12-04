---
inclusion: always
---

# Tech

## Stack
- Vite + TypeScript. No UI framework.
- Exception (Act 9, owner-approved): `three` for the 3D stage in `src/stage3d/`. Nothing else new. Without WebGL the page falls back to the CSS stage.
- Vitest for tests.
- fast-check for property-based tests of the answer classifier.
- JSZip for the ZIP.

## Deploy
- Static build, deployed to GitHub Pages with GitHub Actions.
- Set Vite `base` to the repo name: `/kiroween-ghost-impresario/`.

## Assets
- Images: `public/assets/images/`
- Sounds: `public/assets/sounds/`
- Use exactly the file names in `interview.md`, including `sfx-door-creak.mp3`, `sfx-curtain.mp3` and `sfx-wind-whisper.mp3` (looping).
- If a file is missing: show a CSS placeholder and stay silent. Never block on assets.

## Audio
- Starts only after the user's click.
- Mute button. Low default volume.

## Accessibility
- Respect `prefers-reduced-motion`.
- All ghost lines also appear as text.

## Ghost rendering
- Ghost images have a pure black background.
- Render them with `mix-blend-mode: screen` over the stage so he looks translucent.
- No background removal.

## Live bridge (Acts 6-8)
- Folder `bridge/`. Small Node server, `ws` for WebSocket, Agent Client Protocol (ACP) to `kiro-cli acp` over stdio.
- Runs on Node 16 (the repo's Node). No new framework. Started by `npm run bridge -- --project <dir>`.
- Binds `127.0.0.1` only. Port 8787. Allows only listed origins (localhost and the GitHub Pages origin).
- Writes only inside `--project`. Trusts only file read/write tools. No shell tool.
- The page never imports from `bridge/`. They share only the message shapes in `src/live/protocol.ts`.

## Generated media (Act 7)
- Raw outputs go to `assets-src/` (not served). The owner copies approved files into `public/assets/`; agents never edit `public/assets/`.
- Video: H.264 MP4, muted, looping, 720 px tall at most, about 1.5 MB at most each. Black background, rendered with `mix-blend-mode: screen`, like the PNGs.
- Every video has its PNG as fallback. Missing or failing video: the PNG shows. Never block.
- Optional trailer with HyperFrames lives in `trailer/` with its own `package.json` (needs Node 22.19 or newer). It is not part of the app build.

## Security
- Never commit API keys or secrets.
- Media tool keys (Wiro, each::labs) live in the owner's MCP settings only. Never in the repo.
