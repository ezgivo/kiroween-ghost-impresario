# Asset prompts (task 7.4)

Source look: `public/assets/images/ghost-waiting.png` (896x1200). An old translucent teal ghost in a torn top hat with a monocle, big white moustache, torn frock coat, arms crossed, a scroll under each arm, a smoky tail instead of legs, glowing cyan rim light, pure black background, painterly comic-spooky style.

## Rules for every clip and image
- Pure black background (#000000) everywhere, no floor, no set, no text, no logo, no watermark.
- Same character, same painterly style, same teal glow. No cute or friendly look. Grumpy.
- Camera locked. No zoom, no cut.
- Size: 720 px tall at most, H.264 MP4, no audio, 1.5 MB or less. Compress with ffmpeg if needed.
- Make 2 candidates. Keep the better one. Log both in `docs/asset-log.md`.
- Tools: Wiro image-to-video for clips (pick a current model with image input and a start-end frame option, if offered). Wiro or each::labs for the crew images. Cost caps: Wiro 40 USD, each::labs 4 USD. Stop at the cap.

## Clip 1: `ghost-waiting-loop.mp4` (4 s, seamless)
Input: `ghost-waiting.png`. If the tool takes a last frame, give the same image as the last frame so it loops.
> The old grumpy ghost impresario hovers in place. Slow breathing. His smoky tail curls and sways gently. Torn coat edges and hat tatters flutter slightly. The cyan glow pulses softly. A few tiny dust sparks drift. His arms stay crossed and his stern expression stays. Locked camera, pure black background, painterly style, no cut.

## Clip 2: `ghost-fly-left.mp4` (3 s)
Input: `ghost-waiting.png`.
> The ghost glides smoothly to the left across the frame, still facing the viewer, arms crossed, scrolls under his arms. His smoky tail trails behind him to the right. Coat and hat tatters stream. He slows and settles at the left third. Locked camera, pure black background, painterly style.

## Clip 3: `ghost-fly-right.mp4` (3 s)
Same as clip 2, mirrored: glides to the right, tail trails to the left, settles at the right third.

## Images: `crew-1.png`, `crew-2.png`, `crew-3.png` (896x1200 or 640x900)
Input: `ghost-waiting.png` as the style reference.
> A smaller crew-member ghost from an old theatre: a stagehand with a flat cap and rolled sleeves holding a lantern. Same translucent teal painterly style, same cyan rim glow, smoky tail, grumpy and tired, not cute. Full body, centered, pure black background.

- `crew-1`: stagehand with cap and lantern.
- `crew-2`: seamstress ghost with a measuring tape around her neck and a pair of big scissors.
- `crew-3`: prompter ghost with a small bell and a script book, thin round glasses.

## Optional: `finale-crew.mp4` (6 s). Only if the CSS finale looks weak.
Input: a frame of the stage with the impresario (`ghost-approve.png`).
> Five smaller ghosts in the same teal painterly style burst out around the impresario, scatter to the edges of the frame, then return carrying small scrolls while he taps his cane. Pure black background, locked camera.

## Checks (run with ffmpeg and log the result)
- Corner pixels of the first, middle and last frame are below 8 in each channel.
- File size is at most 1.5 MB.
- First and last frame of the loop clip are close (no visible jump).
- Open the middle frame as an image and look: face is intact, hat and monocle are still there, no extra limbs.

## Hand-off
Files stay in `assets-src/video/` and `assets-src/images/`. The owner copies approved ones with:
```
cp assets-src/video/*.mp4 public/assets/video/
cp assets-src/images/crew-*.png public/assets/images/
```
Agents never write to `public/assets/`.
