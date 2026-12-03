import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { start, answer } from '../src/engine/interview';
import { toScript } from '../src/engine/script';
import type { State } from '../src/engine/types';
import { plantpal } from './fixtures/plantpal';

// Replay the first n fixture answers.
function replay(n: number): State {
  let st = start().state;
  for (const step of plantpal.slice(0, n)) st = answer(st, step.answer).state;
  return st;
}

describe('interview reducer', () => {
  it('starts on PLAY with the ghost waiting', () => {
    const r = start();
    expect(r.reaction).toBe('WAITING');
    expect(r.state.current).toBe('PLAY');
  });

  it('escalates across bad answers: vague then dodge is furious', () => {
    const a = answer(start().state, 'an app');
    expect(a.reaction).toBe('DISAPPOINTED');
    expect(answer(a.state, 'idk, you decide').reaction).toBe('FURIOUS');
  });

  it('is deterministic and never mutates the old state', () => {
    const s = start().state;
    const snapshot = JSON.stringify(s);
    expect(answer(s, 'an app')).toEqual(answer(s, 'an app'));
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it('fires a probe once per slot', () => {
    const st = replay(5); // MAIN_SCENE next
    const first = answer(st, plantpal[5].answer);
    expect(first.probeId).toBe('failure');
    expect(first.state.current).toBe('MAIN_SCENE');
    // The same weak answer again no longer fires the probe.
    expect(answer(first.state, plantpal[5].answer).verdict).toBe('CLEAR');
  });

  describe('confirmation', () => {
    const st = replay(12);
    it('asks the confirmation question', () => {
      expect(st.phase).toBe('CONFIRM');
    });
    it('"y" is a valid yes (checked before the classifier)', () => {
      expect(answer(st, 'y').state.phase).toBe('APPROVED');
    });
    it('"no" + slot name re-opens that slot', () => {
      const r = answer(st, 'no, the audience');
      expect(r.state.phase).toBe('INTERVIEW');
      expect(r.state.current).toBe('AUDIENCE');
      // Fixing it goes straight back to CONFIRM.
      const fixed = answer(r.state, 'Apartment residents who travel for work.');
      expect(fixed.state.phase).toBe('CONFIRM');
    });
    it('"no" alone asks which part', () => {
      const r = answer(st, 'no');
      expect(r.state.phase).toBe('CONFIRM');
      expect(r.line).toContain('WHICH');
    });
    it('anything else is unclear and irritated', () => {
      const r = answer(st, 'banana pudding');
      expect(r.verdict).toBe('UNCLEAR');
      expect(r.reaction).toBe('IRRITATED');
    });
  });

  it('builds the PlantPal script', () => {
    const s = toScript(replay(13));
    expect(s.name).toBe('PlantPal');
    expect(s.slug).toBe('plantpal');
    expect(s.features.length).toBeGreaterThanOrEqual(2);
    expect(s.criteria.length).toBeGreaterThan(0);
  });

  // Property 5: after any CLEAR answer, the streak is 0.
  it('property 5: streak is 0 after a CLEAR answer', () => {
    fc.assert(
      fc.property(fc.array(fc.string(), { maxLength: 6 }), (junk) => {
        let st = start().state;
        for (const j of junk) st = answer(st, j).state;
        const r = answer(st, plantpal[2].answer + ' ' + plantpal[4].answer);
        if (r.verdict === 'CLEAR') expect(r.state.streak).toBe(0);
      }),
    );
  });
});
