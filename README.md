# The Ghost Impresario

A grumpy ghost theatre impresario interviews you about your software project (the "play"). When the script is clear he approves it, and the app builds a file package for your real project. Kiroween 2026, Costume Contest.

Two modes:

| | Theatre (default, the live link) | Live Kiro (your computer) |
|---|---|---|
| Who asks | Rules in the browser | Real Kiro, through a small local bridge |
| Needs | Nothing | Node, `kiro-cli`, `kiro-cli login` |
| Output | 8 files to copy or zip | 8 real files written into your project folder |

The deployed site has no backend, no AI calls, no API keys. The bridge is local only, never deployed, and holds no key. No bridge found: the page plays Theatre by itself.

## Live run (3 steps)
1. `git clone https://github.com/ezgivo/kiroween-ghost-impresario.git` and `cd` into it
2. `npm install`
3. `npm run bridge -- --project <your-project-folder>`

Then open the live link (or `npm run dev`) in Chrome. The badge in the lobby says "Live Kiro". Stop the bridge with Ctrl+C: the page goes back to Theatre.

Safari blocks a secure page from talking to `ws://127.0.0.1`, so there the live link stays in Theatre. Use `npm run dev` and open `http://localhost:5173/?mode=live`, or use Chrome.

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
- Live: https://ezgivo.github.io/kiroween-ghost-impresario/?demo=plantpal (needs Pages enabled: Settings > Pages > Source: GitHub Actions)

## The package
The result screen has two buttons:
- **Copy for Kiro**: one prompt that tells Kiro to create all 8 files with their exact content.
- **Download ZIP**: the same files as a ZIP.

Drop the files into your repo, open Kiro, turn on conductor, type `/next`.

## Art and sound
Put images in `public/assets/images/` and sounds in `public/assets/sounds/` (names in `.kiro/steering/interview.md`). Missing files show a CSS ghost and stay silent.

## How this repo was built
In acts, see `.kiro/specs/ghost-impresario/tasks.md` and `STATUS.md`.
