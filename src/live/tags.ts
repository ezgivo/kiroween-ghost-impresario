// Reads Kiro's tag line `[[ghost: <tag>]]` and turns it into a verdict. Never throws.
import type { Verdict } from '../engine/types';

export type Tag = 'approve' | 'probe' | 'vague' | 'dodge' | 'nonsense' | 'confirm' | 'done';

const TAGS: readonly string[] = ['approve', 'probe', 'vague', 'dodge', 'nonsense', 'confirm', 'done'];
const ANY_TAG_LINE = /^\s*\[\[\s*ghost\s*:[^\]]*\]\]\s*$/i; // valid or not: none may reach the screen
const VALID = /^\s*\[\[\s*ghost\s*:\s*([a-z]+)\s*\]\]\s*$/i;

// The last non-empty line decides the tag; a missing or unknown tag means `probe` (never an error).
export function parseTag(raw: string): { text: string; tag: Tag } {
  const lines = String(raw ?? '').split(/\r?\n/);
  let last = lines.length - 1;
  while (last >= 0 && lines[last].trim() === '') last--;
  let tag: Tag = 'probe';
  if (last >= 0) {
    const m = VALID.exec(lines[last]);
    const t = m?.[1].toLowerCase();
    if (t && TAGS.includes(t)) tag = t as Tag;
  }
  const text = lines.filter((l) => !ANY_TAG_LINE.test(l)).join('\n').trim();
  return { text, tag };
}

// confirm and done are not answers to judge: the page keeps the streak and the face.
export function tagToVerdict(tag: Tag): Verdict | null {
  switch (tag) {
    case 'approve': return 'CLEAR';
    case 'probe': return 'OPEN_DOOR';
    case 'vague': return 'VAGUE';
    case 'dodge': return 'DODGE';
    case 'nonsense': return 'NONSENSE';
    default: return null;
  }
}
