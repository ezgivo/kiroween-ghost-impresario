import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseTag, tagToVerdict, type Tag } from '../src/live/tags';

const all: Tag[] = ['approve', 'probe', 'vague', 'dodge', 'nonsense', 'confirm', 'done'];

describe('parseTag', () => {
  it.each(all)('reads the %s tag and strips the line', (t) => {
    expect(parseTag(`Hmm. Go on.\n[[ghost: ${t}]]`)).toEqual({ text: 'Hmm. Go on.', tag: t });
  });
  it('missing tag means probe', () => {
    expect(parseTag('Just words.')).toEqual({ text: 'Just words.', tag: 'probe' });
  });
  it('malformed tag means probe and is not shown', () => {
    expect(parseTag('Words.\n[[ghost: banana]]')).toEqual({ text: 'Words.', tag: 'probe' });
    expect(parseTag('Words.\n[[ghost: approve')).toMatchObject({ tag: 'probe' });
  });
  it('allows trailing blank lines', () => {
    expect(parseTag('A\n[[ghost: dodge]]\n\n')).toEqual({ text: 'A', tag: 'dodge' });
  });
  it('maps tags to verdicts', () => {
    expect(all.map(tagToVerdict)).toEqual(['CLEAR', 'OPEN_DOOR', 'VAGUE', 'DODGE', 'NONSENSE', null, null]);
  });
  it('property: never throws, never leaves a tag line', () => {
    const piece = fc.oneof(
      fc.string(),
      fc.constantFrom('[[ghost: approve]]', '[[ghost:x]]', '\n', '[[ghost: done', ' [[Ghost: DODGE]] '),
    );
    fc.assert(
      fc.property(fc.array(piece), (parts) => {
        const { text } = parseTag(parts.join(''));
        return !text.split('\n').some((l) => /^\s*\[\[\s*ghost\s*:[^\]]*\]\]\s*$/i.test(l));
      }),
    );
  });
});
