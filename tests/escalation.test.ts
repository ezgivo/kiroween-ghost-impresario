import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { reactionFor } from '../src/engine/escalation';
import * as lines from '../src/engine/lines';
import type { Slot, Verdict } from '../src/engine/types';

const SLOTS: Slot[] = ['PLAY', 'AUDIENCE', 'MAIN_SCENE', 'BOUNDARIES', 'PROPS', 'FINALE'];
const BAD: Verdict[] = ['VAGUE', 'DODGE', 'OPEN_DOOR', 'NONSENSE'];

describe('reactionFor table', () => {
  const table: [Verdict, number, string][] = [
    ['VAGUE', 1, 'DISAPPOINTED'], ['VAGUE', 2, 'IRRITATED'], ['VAGUE', 3, 'FURIOUS'],
    ['DODGE', 1, 'IRRITATED'], ['DODGE', 2, 'FURIOUS'], ['DODGE', 5, 'FURIOUS'],
    ['OPEN_DOOR', 1, 'IRRITATED'], ['OPEN_DOOR', 2, 'FURIOUS'],
    ['NONSENSE', 1, 'FURIOUS'], ['NONSENSE', 4, 'FURIOUS'],
    ['CLEAR', 1, 'APPROVE'], ['CLEAR', 9, 'APPROVE'],
  ];
  it.each(table)('%s streak %i -> %s', (v, s, r) => expect(reactionFor(v, s)).toBe(r));
  it('PlantPal: "an app" then "idk, you decide"', () => {
    expect(reactionFor('VAGUE', 1)).toBe('DISAPPOINTED');
    expect(reactionFor('DODGE', 2)).toBe('FURIOUS');
  });
});

describe('property 6', () => {
  it('tier >= min(3, n) and never above FURIOUS', () => {
    const rank = { DISAPPOINTED: 1, IRRITATED: 2, FURIOUS: 3 } as Record<string, number>;
    fc.assert(
      fc.property(fc.constantFrom(...BAD), fc.integer({ min: 1, max: 50 }), (v, n) => {
        const t = rank[reactionFor(v, n)];
        return t >= Math.min(3, n) && t <= 3;
      }),
    );
  });
});

describe('lines', () => {
  it('has a question per slot and is deterministic', () => {
    for (const s of SLOTS) {
      expect(lines.question(s).length).toBeGreaterThan(0);
      expect(lines.sharper(s, 0)).toBe(lines.sharper(s, 0));
    }
  });
  it('rotates by attempt', () => {
    expect(lines.dodge(0)).not.toBe(lines.dodge(1));
    expect(lines.dodge(0)).toBe(lines.dodge(3));
    expect(lines.nonsense(1)).toBe(lines.nonsense(4));
  });
  it('confirm, approve, hmm formats', () => {
    expect(lines.confirm('PlantPal', 'neighbors', 'payments')).toBe('So: PlantPal, for neighbors, without payments. Yes?');
    expect(lines.approve()).toBe('Hmm. ...I will stage it.');
    expect(lines.hmm('Who?')).toBe('Hmm. Who?');
  });
});
