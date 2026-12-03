// Demo mode: types the PlantPal fixture into the REAL textarea and submits the real form,
// so the demo runs the same code path as a human.
import { plantpal } from '../../tests/fixtures/plantpal';

const CHAR_MS = 45; // typing speed per character
const BETWEEN_MS = 1500; // after his line is done, before the next answer
const FIRST_MS = 1500; // after the first question, before the first answer
const MAX_JITTER_MS = 260; // longest extra pause while typing

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// Tiny seeded generator (mulberry32): "random" pauses, but the same on every run.
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DemoOptions {
  reduced: boolean; // prefers-reduced-motion: answers appear at once
  speed: number; // ?speed=N divides every wait
  settled: () => Promise<void>; // resolves when the ghost has reacted and finished his line
}

export async function runDemo(form: HTMLFormElement, { reduced, speed, settled }: DemoOptions): Promise<void> {
  const input = form.querySelector<HTMLTextAreaElement>('#answer-input')!;
  const rand = seeded(2026);
  const pause = (ms: number) => sleep(ms / speed);
  await settled(); // his first question
  await pause(FIRST_MS);
  for (const step of plantpal) {
    if (reduced) {
      input.value = step.answer;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      for (const ch of step.answer) {
        input.value += ch;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        // Bounded jitter: a small pause now and then, longer after a space or comma.
        const slow = ch === ' ' || ch === ',' ? 0.3 : 0.08;
        await pause(CHAR_MS + (rand() < slow ? rand() * MAX_JITTER_MS : 0));
      }
    }
    await pause(300); // a beat before pressing Enter
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settled(); // reaction (after 1.2 s) and his line, word by word
    await pause(BETWEEN_MS);
  }
}
