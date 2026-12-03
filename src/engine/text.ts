// Small text helpers shared by the classifier and the reducer.
import { FILLER_WORDS, HEDGE_WORDS, STOP_WORDS } from './words';

// Lowercase, straighten curly quotes, collapse spaces, trim.
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

// Split on anything that is not a letter, digit, ' or -.
export function tokens(text: string): string[] {
  return normalize(text)
    .split(/[^\p{L}\p{N}'-]+/u)
    .filter(Boolean);
}

// Words that carry meaning: no stop, filler or hedge words.
export function contentWords(text: string): string[] {
  const skip = new Set([...STOP_WORDS, ...FILLER_WORDS, ...HEDGE_WORDS]);
  return tokens(text).filter((w) => !skip.has(w));
}
