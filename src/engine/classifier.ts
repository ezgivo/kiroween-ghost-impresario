// Rule-based answer classifier. Rules a-e, first match wins. Pure and deterministic.
import type { Probe, Slot, Verdict } from './types';
import { DODGE_PHRASES, HEDGE_WORDS, KNOWN_SHORT } from './words';
import { contentWords, normalize, tokens } from './text';
import { probeFor, probeMissing } from './probes';

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
// Real keyboard-row runs of 4+ letters (also backwards), e.g. "asdf", "hjkl".
function hasRowRun(word: string): boolean {
  for (const row of KEY_ROWS) {
    for (const r of [row, [...row].reverse().join('')]) {
      for (let i = 0; i + 4 <= r.length; i++) if (word.includes(r.slice(i, i + 4))) return true;
    }
  }
  return false;
}

function isNonsense(text: string): boolean {
  const norm = normalize(text);
  const toks = tokens(text);
  const letters = (norm.match(/\p{L}/gu) ?? []).length;
  // shortcut: "3" or "10 min" count as nonsense (no letters); upgrade if numeric answers must pass.
  if (letters < 2 && !(toks.length === 1 && KNOWN_SHORT.includes(toks[0]))) return true;
  if (/^(.)\1+$/u.test(norm.replace(/\s/g, ''))) return true;
  for (const w of toks) {
    if (KNOWN_SHORT.includes(w)) continue;
    const word = w.replace(/[^\p{L}]/gu, '');
    if (hasRowRun(word) || /[^aeiouy\P{L}]{6,}/u.test(word)) return true;
  }
  // Every word without a vowel (known-short words are exempt, so "idk" reaches DODGE).
  return toks.every((w) => !KNOWN_SHORT.includes(w) && !/[aeiouy]/.test(w));
}

function stripDodge(norm: string): string {
  let out = norm;
  for (const p of DODGE_PHRASES) out = out.split(p).join(' ');
  return out;
}

function hasHedge(norm: string): boolean {
  return HEDGE_WORDS.some((h) => new RegExp(`(^|[^\\p{L}])${h}($|[^\\p{L}])`, 'u').test(norm));
}

export function classify(
  text: string,
  slot: Slot,
  firedProbes: string[],
): { verdict: Verdict; probe?: Probe } {
  if (isNonsense(text)) return { verdict: 'NONSENSE' }; // a
  const norm = normalize(text);
  const content = contentWords(text).length;
  if (DODGE_PHRASES.some((p) => norm.includes(p)) && contentWords(stripDodge(norm)).length < 3) {
    return { verdict: 'DODGE' }; // b
  }
  if (content === 0 || (hasHedge(norm) && content < 3)) return { verdict: 'VAGUE' }; // c
  const probe = probeFor(slot); // d
  if (!firedProbes.includes(probe.id) && probeMissing(probe, text)) return { verdict: 'OPEN_DOOR', probe };
  return { verdict: 'CLEAR' }; // e
}
