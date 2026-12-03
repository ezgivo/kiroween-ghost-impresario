import { describe, expect, it } from 'vitest';
import { classify } from '../src/engine/classifier';
import { probeFor, probeMissing } from '../src/engine/probes';
import { plantpal } from './fixtures/plantpal';
import type { Slot, Verdict } from '../src/engine/types';

const v = (t: string, s: Slot = 'PLAY', fired: string[] = []) => classify(t, s, fired).verdict;

describe('rules', () => {
  it.each(['', 'a', 'asdf', 'aaaa', 'qwerty', 'bcdfgh', 'brr hmm', '123'])('NONSENSE: %j', (t) => {
    expect(v(t)).toBe('NONSENSE');
  });
  it.each(["I don't know", 'idk', 'not sure', 'no idea', 'whatever', 'you decide', 'idk, you decide'])(
    'DODGE: %j',
    (t) => expect(v(t)).toBe('DODGE'),
  );
  it.each(['an app', 'a website', 'everyone', 'maybe stuff'])('VAGUE: %j', (t) => expect(v(t)).toBe('VAGUE'));
  it('OPEN_DOOR carries the probe, once', () => {
    const r = classify('Post a trip, a neighbor accepts.', 'MAIN_SCENE', []);
    expect(r.verdict).toBe('OPEN_DOOR');
    expect(r.probe?.id).toBe('failure');
    expect(v('Post a trip, a neighbor accepts.', 'MAIN_SCENE', ['failure'])).toBe('CLEAR');
  });
  it('accepts borderline answers', () => {
    expect(v('No payments, no chat.', 'BOUNDARIES')).toBe('CLEAR');
    expect(v('a todo list for plumbers on call', 'AUDIENCE')).toBe('CLEAR');
  });
  it('probeMissing special cases', () => {
    expect(probeMissing(probeFor('PLAY'), 'PlantPal waters neighbors plants')).toBe(false);
    expect(probeMissing(probeFor('PLAY'), 'PlantPal')).toBe(true);
    expect(probeMissing(probeFor('FINALE'), 'done in 3 steps')).toBe(false);
    expect(probeMissing(probeFor('FINALE'), 'three clicks')).toBe(false);
    expect(probeMissing(probeFor('FINALE'), 'When it works.')).toBe(true);
  });
});

// Expected verdicts per fixture step (the fixture is the truth). Replays firedProbes per slot.
const EXPECTED: Verdict[] = [
  'VAGUE', 'DODGE', 'CLEAR', 'VAGUE', 'CLEAR', 'OPEN_DOOR', 'CLEAR',
  'CLEAR', 'OPEN_DOOR', 'CLEAR', 'OPEN_DOOR', 'CLEAR',
];

describe('PlantPal', () => {
  it('every answer gets the right verdict and probe', () => {
    const fired: string[] = [];
    plantpal.filter((s) => s.asked !== 'CONFIRM').forEach((step, i) => {
      const r = classify(step.answer, step.asked as Slot, fired);
      expect(r.verdict, `step ${i + 1}`).toBe(EXPECTED[i]);
      expect(r.probe?.id, `step ${i + 1}`).toBe(step.probeId);
      if (r.probe) fired.push(r.probe.id);
    });
  });
});
