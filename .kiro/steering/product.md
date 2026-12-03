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

## Hard limits
- All UI text in English.
- No backend, no AI calls, no API keys.
- Everything is rule-based and runs in the browser.
