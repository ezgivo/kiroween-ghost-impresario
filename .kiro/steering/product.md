---
inclusion: always
---

# Product: The Ghost Impresario

Kiroween 2026 hackathon, Costume Contest category. Deadline is tight: keep scope small and simple.

## What it is
- A single-page web app.
- An old, grumpy ghost theatre impresario lives in an abandoned theatre.
- The user's software project is a "play" he may agree to stage.

## Tone
- Comic-spooky, never cute.
- He never applauds. His best approval is a small, reluctant "Hmm."
- His anger is theatrical. It is aimed at vague answers, never at the person.

## Flow
1. "Enter the theatre" button. This click also unlocks audio.
2. The curtain opens.
3. The ghost interviews the user.
4. He reacts to every answer.
5. When the project frame is complete, he "approves the script".
6. The app generates a file package for the user's real project.
7. The package is previewed on screen. Two buttons:
   - **Copy for Kiro** (primary): copies ONE prompt that tells Kiro to create every file with its exact content.
   - **Download ZIP** (secondary): the same files as one ZIP.

## Demo mode
- `?demo=plantpal` auto-plays the PlantPal scenario with a typing animation, so judges can watch without typing.

## Design principle
- The spooky design must strengthen function, not decorate.
- His face and sound ARE the feedback on answer quality.

## Two modes
- **Theatre mode** (the live link, default): rule-based, runs only in the browser. No backend, no AI calls, no API keys.
- **Live Kiro mode** (Acts 6-8): the same page talks to a small local bridge on the owner's computer (`127.0.0.1`). The bridge runs `kiro-cli acp`. Kiro leads the interview and writes the real spec files into the user's project. The ghost's face and sound only follow a reaction tag from Kiro.
- The page detects the bridge by itself. No bridge, or any error: it falls back to Theatre mode, silently.

## Hard limits
- All UI text in English.
- The deployed site has no backend, no AI calls, no API keys.
- The bridge is the only exception: local only, never deployed, never holds a key.
- Theatre mode stays fully rule-based and deterministic.
