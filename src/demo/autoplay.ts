// Demo mode: types the PlantPal fixture into the REAL textarea and submits the real form,
// so the demo runs the same code path as a human.
import { plantpal } from '../../tests/fixtures/plantpal';

const CHAR_MS = 35; // typing speed
const PAUSE_MS = 1800; // time to read the ghost's reaction

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function runDemo(form: HTMLFormElement, reducedMotion: boolean): Promise<void> {
  const input = form.querySelector<HTMLTextAreaElement>('#answer-input')!;
  await sleep(PAUSE_MS / 2); // let the curtain open first
  for (const step of plantpal) {
    if (reducedMotion) {
      // Reduced motion: the answer appears at once.
      input.value = step.answer;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      for (const ch of step.answer) {
        input.value += ch;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await sleep(CHAR_MS);
      }
    }
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await sleep(PAUSE_MS);
  }
}
