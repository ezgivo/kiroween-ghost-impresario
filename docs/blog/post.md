---
title: "The Ghost Impresario: a grumpy ghost that interviews you before Kiro builds your project"
published: false
tags: kiro, kiroween, webdev, ai
---

*I wrote this post as part of the Kiroween 2026 hackathon. My entry is in the Costume Contest category.*

## The idea

Most bad projects start with a vague brief. "An app for plants" is not a brief. Kiro works best when the spec is clear, so I built a character who refuses to accept vague answers.

The Ghost Impresario is a grumpy ghost theatre impresario. Your software project is "the play". He interviews you about it. If you say "something" or "I don't know", he gets angry. When your answers are clear, he approves the play and hands you a package of files for Kiro.

- Live demo: [LIVE_URL]
- Code: [REPO_URL]
- Video: [VIDEO_URL]

## What you get at the end

The package has 8 files:

- `requirements.md`, `design.md` and `tasks.md` under `.kiro/specs/<project>/`
- `tests/acceptance.feature`
- `PASS_CRITERIA.md`
- `STATUS.md`
- `.kiro/steering/next.md`
- `HOW_TO_USE.md`

The tasks are grouped into acts. Act 1 is a sequential foundation. Act 2 is a set of independent tasks for parallel workers. Act 3 is integration, tests and polish. The `next.md` steering file defines `/next`: run the next act, run the tests, update `STATUS.md`, stop and wait for approval.

The result screen has two buttons. "Copy for Kiro" copies one prompt that tells Kiro to create all 8 files. "Download ZIP" gives the same files.

## Two modes

**Theatre mode** runs in the browser with rules. There is no backend, no AI call and no API key. The ghost reads your answer, judges it, and reacts with a face and a sound: approve, irritated, furious, disappointed. The public link is Theatre mode.

**Live Kiro mode** puts real Kiro behind the ghost. A small local bridge talks to `kiro-cli acp` and connects it to the page over a local WebSocket. Kiro asks the questions and writes the 8 real files into your project folder. Kiro ends each reply with a tag such as `[[ghost: approve]]` or `[[ghost: vague]]`. The page strips the tag and the ghost plays the matching reaction.

The bridge only allows reads and edits inside the project folder. It refuses everything else, including shell commands. I tested this against the real `kiro-cli`: a write outside the project was denied, and a write inside it worked. That test also found a bug. The permission request carries no file path, so my first guard denied every edit. The bridge now matches the request to the earlier tool call.

If the bridge is not running, the page falls back to Theatre mode.

## How I used Kiro to build it

**Specs.** The repo has `requirements.md`, `design.md` and `tasks.md`. I approved each one before any code was written. The tasks are split into 9 acts.

**Steering.** Five steering files hold the product, the tech stack, the interview rules, the package format and our workflow. One rule is "never edit `public/assets/`".

**Hooks.** One hook runs `npm test` when a file under `src/` is saved and reports one line. It only reports. It never edits.

**Conductor mode and parallel workers.** In Act 2, nine tasks ran in parallel: classifier, ghost lines, templates, prompt builder, audio, ghost view, stage view, result view and the deploy workflow. Acts 3, 4, 5 and 6 ran in sequence. The `/next` command, the same one the app teaches, drove the whole build. Every act ended with a commit and a stop.

Parallel work has costs. In Act 9, three workers were reported as failed, so Kiro wrote the same files itself. The workers had actually run. Both wrote the same files, and what is committed is whatever ended up on disk. I logged it in `STATUS.md`. All tests pass.

The test suite now has 38 files and 260 tests. It includes an end-to-end test of a sample project ("PlantPal") and property tests with fast-check.

## The 3D stage

Act 9 added a 3D stage with Three.js (0.158.0). It has fog, particles, the ghost on a plane, reaction effects and a finale where six crew ghosts fly out and return with pages. If WebGL is off, a plain CSS stage shows instead. The page also pauses when the tab is hidden and watches the frame rate.

Three.js adds about 500 kB to the bundle. I did not add code splitting.

## Generated media

I used the Wiro MCP tools to generate three short video clips (a waiting loop and two fly-across clips) and three crew character images. The total was about USD 1.50 of a USD 40 cap. I kept a log of every prompt, model, cost and rejected candidate in `docs/asset-log.md`. I rejected several candidates because they moved too little or looked flat.

## Limits

- Live mode needs the local bridge. You must clone the repo, run `npm install`, run `kiro-cli login` and start `npm run bridge -- --project <folder>`.
- Safari blocks a secure page from connecting to `ws://127.0.0.1`. In Safari, the public link stays in Theatre mode.
- The public link is Theatre mode only. The bridge is never deployed.
- Theatre mode judges answers with word lists and rules. It is not an AI, so it can be fooled.
- I planned a trailer clip and skipped it, because it needs a newer Node version than I had.
- The 3D stage adds weight to the page.

## What I learned

A character is a good way to teach a method. The ghost is rude about vague answers, and that is the point: a clear spec makes the later work with Kiro easier. The acts, the steering files and `/next` kept 38 test files green across nine acts, and each act ended with a stop for my approval.

Try the ghost at [LIVE_URL]. The code is at [REPO_URL]. The video is at [VIDEO_URL].
