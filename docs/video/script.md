# Trailer script: The Ghost Impresario (about 2:20, calm pace)

Status: DRAFT, waiting for owner approval. Nothing is recorded yet.

## Example project used in the video: PlantPal
Neighbours in one building water each other's plants when someone travels.
Answers come from tests/fixtures/plantpal.ts. Every ghost reaction happens naturally:
- vague start ("something for neighbours maybe") -> DISAPPOINTED
- dodge ("idk, you decide") -> FURIOUS
- concrete answers -> "Hmm." (APPROVE)
- gap probe: "And when someone FORGETS? The fern DIES?" -> IRRITATED, then a good fix

Typed answers (real typing speed, about 70 ms per key):
1. PLAY: "something for neighbours maybe" (vague), "idk, you decide" (dodge), then "PlantPal: neighbors in one building water each other's plants when someone travels."
2. AUDIENCE: "Apartment residents who travel for work."
3. MAIN SCENE: "Post a trip, a neighbor accepts, gets watering reminders." -> probe returns
   -> "Each watering day the neighbor sends a photo check-in; if missed, a backup neighbor is pinged."
4. BOUNDARIES: "No payments, no chat, one building only."
5. PROPS: "Stored in the building's account; only the owner and the sitter see a trip's photos."
6. FINALE: "A test posts a trip, a neighbor accepts, and three check-ins complete."
7. Confirmation: "yes"

## Rules for pace
- No two big things start at the same time.
- Every new scene gets 2 to 3 seconds of silence first.
- Music: very low, one drone. Sound effects only from the app.

## Timeline
| Time | On screen | Voice-over (English, calm) |
|---|---|---|
| 0:00-0:14 | Black. Wind. A lamp flickers on. Slow push into fog and an empty stage. Nothing else. | (from 0:05) "Every software project starts the same way. An idea, and no plan." |
| 0:14-0:28 | Title fades in: THE GHOST IMPRESARIO. The old ghost drifts in, floats left and right. | "Meet the Ghost Impresario. A grumpy theatre ghost who will not stage your project until you can explain it." |
| 0:28-0:42 | Cursor moves to "Enter the theatre". Click. Door creak. Curtain opens. Wait 3 s on the open stage. | (silence, then) "Step inside. The curtain opens. He has questions." |
| 0:42-1:20 | Interview in the chat bar. Real typing. Four beats: vague, dodge, clear, probe. Slot chips fill one by one. | "Answer vaguely, and he is disappointed." / "Dodge, and he loses his temper." / "Be clear, and you earn one reluctant 'Hmm.'" / "Forget a case, and he will find it." |
| 1:20-1:32 | Confirmation line: "So: PlantPal, for one building, without payments. Yes?" Type yes. Ghost nods. | "When every gap is closed, he approves the script." |
| 1:32-1:50 | Finale: crew ghosts fly out, circle, each takes a file, return. Calm, 3 s of no voice in the middle. | "His crew gets to work. Requirements, design, tasks, tests." |
| 1:50-2:10 | Result screen: eight files listed. Click "Copy for Kiro". Cut to Kiro CLI: paste, files appear. | "One click, and Kiro writes the whole package into your real project." |
| 2:10-2:20 | Short split: the chat bar with "Live Kiro" badge. End card: title, link, "Kiroween 2026". | "Run it live, and Kiro itself leads the interview. The ghost only reacts." |

## Chat bar look (owner request)
Must look like Kiro CLI / Kiro Crew: dark panel, monospace text, a prompt marker, a real text field with a blinking cursor and a rounded border, a send button, small mode badge. Buttons: same radius and weight as Kiro. This is task 9.9.

## How it is made
1. Record the page with a scripted headless browser (Playwright), real key-by-key typing, 1440x810.
2. Voice-over: one TTS clip per sentence. Each clip is placed at its time with ffmpeg.
3. Captions burned in. A silent captioned version is also exported.
4. Output: `assets-src/video/trailer.mp4` (not served by the app).
