# Asset log (task 7.4)

Generated 2026-12-04 with Wiro MCP. Input style/start frame: `ghost-waiting.png`, read from the public Pages URL (`.../assets/images/ghost-waiting.png`). each::labs was not needed (USD 0). No API keys are in the repo. Nothing was written to `public/assets/`.

Prompts: exactly those in `docs/prompts/asset-prompts.md` (clips 1-3, crew 1-3). For crew images the prompt began with "Using the input image only as style reference (do not copy the character):" and ended with "no floor, no text, no logo", 3:4 ratio.

## Chosen files (in `assets-src/`)
| File | Source candidate | Tool / model | Cost (USD) | Size | Checks |
|---|---|---|---|---|---|
| `video/ghost-waiting-loop.mp4` | A | Wiro `minimax/h3-lite`, 768P, 4 s, first AND last frame = ghost-waiting.png | 0.16 | 114 KB | 540x720 H.264, no audio, corners 0/0/0, first-vs-last frame PSNR 36.3 dB (no visible jump) |
| `video/ghost-fly-left.mp4` | B | Wiro `minimax/h3-highspeed`, 768P, 4 s | 0.24 | 212 KB | 540x720 H.264, no audio, corners max 2, settles at left edge (cloak touches the left border) |
| `video/ghost-fly-right.mp4` | B | Wiro `minimax/h3-highspeed`, 768P, 4 s | 0.24 | 240 KB | 540x720 H.264, no audio, corners max 5, settles at right third |
| `images/crew-1.png` (stagehand) | nano-banana-2 | Wiro `google/nano-banana-2` | 0.067 | 426 KB | 640x900, corners 0 |
| `images/crew-2.png` (seamstress) | nano-banana-2 | Wiro `google/nano-banana-2` | 0.067 | 495 KB | 640x900, corners 0 |
| `images/crew-3.png` (prompter) | nano-banana-2 | Wiro `google/nano-banana-2` | 0.067 | 438 KB | 640x900, corners 0 |

## Rejected candidates (kept in `assets-src/candidates/`)
| File | Tool / model | Cost (USD) | Why rejected |
|---|---|---|---|
| `waiting-B.mp4` (+ `waiting-B-final.mp4`) | `minimax/h3-highspeed` | 0.24 | Same quality, bigger and dearer. Both were intact; A kept for cost. |
| `left-A.mp4`, `right-A.mp4` | `minimax/h3-lite` | 0.16 each | Moved less (right-A barely left the center). |
| `crew1-lite.png`, `crew2-lite.png`, `crew3-lite.png` | `google/nano-banana-2-lite` | 0.034 each | Flatter, weaker cyan rim glow than the impresario. |

## Post-processing (ffmpeg)
- Videos: `-an`, `scale=-2:720`, `libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart`. Raw model output was 768x1024 with an AAC audio track.
- Crew images: raw output was 896x1200 JPEG with corner values 21-27. Applied `colorlevels=rimin=0.14:gimin=0.14:bimin=0.14` to push the background to pure black, then scaled to 640x900 PNG.

## Spend
| Tool | Spent (USD) | Cap (USD) |
|---|---|---|
| Wiro | 1.503 (videos 1.20 + crew 0.303) | 40 |
| each::labs | 0 | 4 |

## Not done / notes
- Optional `finale-crew.mp4` was not made (CSS finale not judged weak).
- Fly clips had no last-frame input, so they do not loop; they are one-shot moves. Fly-left ends slightly cut at the left border.
- Wiro run_model has no quote step here; each run was within the caps, started on the dispatcher's instruction.
- The `.mp4` mid-frame stills were visually checked: hat, monocle, crossed arms, scrolls present; no extra limbs seen.

## Hand-off (owner)
```
mkdir -p public/assets/video
cp assets-src/video/*.mp4 public/assets/video/
cp assets-src/images/crew-*.png public/assets/images/
```
`assets-src/candidates/` (14 MB of raw candidates) can be deleted or left out of git.
