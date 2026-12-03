// One "open door" probe per slot: a gap-finder with a keyword set and an angry line.
import type { Probe, Slot } from './types';
import { normalize, tokens } from './text';

export const PROBES: Probe[] = [
  { id: 'pitch', slot: 'PLAY', keywords: [], line: 'A NAME is not a PLAY! What HAPPENS in it?!' },
  {
    id: 'specific', slot: 'AUDIENCE',
    keywords: ['who', 'that', 'with', 'in', 'at', 'for', 'from', 'aged', 'living', 'working'],
    line: 'WHICH ones?! Name the crowd, not the planet!',
  },
  {
    id: 'failure', slot: 'MAIN_SCENE',
    keywords: ['fail', 'fails', 'failed', 'miss', 'missed', 'forget', 'forgets', 'forgot', 'offline',
      'backup', 'fallback', 'retry', 'error', 'late', 'if', 'unless'],
    line: "And when someone FORGETS? The fern DIES? You didn't think of that?!",
  },
  {
    id: 'not', slot: 'BOUNDARIES',
    keywords: ['no', 'not', 'never', 'without', "won't", "don't", 'except', 'only'],
    line: 'That is what it DOES. What will it NOT do?!',
  },
  {
    id: 'where', slot: 'PROPS',
    keywords: ['stored', 'store', 'saved', 'local', 'localstorage', 'device', 'browser', 'server', 'cloud',
      'database', 'db', 'account', 'file', 'private', 'only', 'see', 'visible', 'access'],
    line: 'And WHERE do these props live? Who may LOOK at them?!',
  },
  {
    id: 'measurable', slot: 'FINALE',
    keywords: ['test', 'tests', 'pass', 'passes', 'measure', 'within', 'seconds', 'minutes', 'percent',
      'count', 'each', 'every', 'any'],
    line: "'Works'?! Give me a TEST I can watch pass or fail!",
  },
];

export function probeFor(slot: Slot): Probe {
  return PROBES.find((p) => p.slot === slot)!;
}

const NUMBER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// True when the answer lacks what the probe looks for.
// Special cases: `pitch` counts words; `measurable` also accepts a digit or one..ten.
export function probeMissing(probe: Probe, text: string): boolean {
  const toks = tokens(text);
  if (probe.id === 'pitch') return toks.length < 4;
  if (probe.keywords.some((k) => (k.includes(' ') ? normalize(text).includes(k) : toks.includes(k)))) {
    return false;
  }
  if (probe.id === 'measurable') return !(/\d/.test(text) || toks.some((t) => NUMBER_WORDS.includes(t)));
  return true;
}
