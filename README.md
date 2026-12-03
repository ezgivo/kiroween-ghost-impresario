# The Ghost Impresario

A grumpy ghost theatre impresario interviews you about your software project (the "play"). When the script is clear he approves it, and the app builds a file package for your real project. Kiroween 2026, Costume Contest.

Everything runs in the browser. No backend, no AI calls, no API keys.

## Run it
```
npm install
npm run dev        # local dev server
npm test           # all tests
npm run typecheck  # TypeScript check
npm run build      # static build in dist/
npm run preview    # serve the build at http://localhost:4173/kiroween-ghost-impresario/
```

## Demo (no typing)
Open `?demo=plantpal` and click "Enter the theatre". The PlantPal scenario types itself and ends on the result screen.

- Local: http://localhost:4173/kiroween-ghost-impresario/?demo=plantpal (after `npm run preview`)
- Live: https://ezgivo.github.io/kiroween-ghost-impresario/?demo=plantpal (live after the owner pushes and enables Pages: Settings > Pages > Source: GitHub Actions)

## The package
The result screen has two buttons:
- **Copy for Kiro**: one prompt that tells Kiro to create all 8 files with their exact content.
- **Download ZIP**: the same files as a ZIP.

Drop the files into your repo, open Kiro, turn on conductor, type `/next`.

## Art and sound
Put images in `public/assets/images/` and sounds in `public/assets/sounds/` (names in `.kiro/steering/interview.md`). Missing files show a CSS ghost and stay silent.

## How this repo was built
In acts, see `.kiro/specs/ghost-impresario/tasks.md` and `STATUS.md`.
