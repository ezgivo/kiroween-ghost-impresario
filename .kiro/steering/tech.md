---
inclusion: always
---

# Tech

## Stack
- Vite + TypeScript. No UI framework.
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

## Security
- Never commit API keys or secrets.
