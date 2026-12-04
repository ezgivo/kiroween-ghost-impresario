import { describe, expect, it } from 'vitest';
import type { Reaction } from '../src/engine/types';
import { moodFor } from '../src/stage3d/reactions';

const ALL: Reaction[] = ['WAITING', 'LISTENING', 'APPROVE', 'DISAPPOINTED', 'IRRITATED', 'FURIOUS'];

describe('moodFor', () => {
  it('gives each reaction a distinct parameter set', () => {
    const sets = new Set(ALL.map((r) => JSON.stringify(moodFor(r))));
    expect(sets.size).toBe(ALL.length);
  });

  it('FURIOUS is strongest in shake, fogSurge and flicker', () => {
    const f = moodFor('FURIOUS');
    for (const r of ALL.filter((x) => x !== 'FURIOUS')) {
      const m = moodFor(r);
      expect(f.shake).toBeGreaterThan(m.shake);
      expect(f.fogSurge).toBeGreaterThan(m.fogSurge);
      expect(f.flicker).toBeGreaterThan(m.flicker);
    }
    expect(f.lightColor).toBe(0xff2a1a);
  });

  it('matches the per-reaction rules', () => {
    expect(moodFor('APPROVE').lightColor).toBe(0xffd9a0);
    expect(moodFor('APPROVE').flicker).toBe(0);
    expect(moodFor('APPROVE').shake).toBe(0);
    expect(moodFor('DISAPPOINTED').lightIntensity).toBeCloseTo(0.45);
    expect(moodFor('IRRITATED').flicker).toBeCloseTo(0.6);
    expect(moodFor('IRRITATED').shake).toBe(0);
    expect(moodFor('LISTENING').lightIntensity).toBeGreaterThan(moodFor('WAITING').lightIntensity);
  });

  it('keeps values in documented ranges', () => {
    for (const r of ALL) {
      const m = moodFor(r);
      expect(m.lightIntensity).toBeGreaterThanOrEqual(0);
      expect(m.lightIntensity).toBeLessThanOrEqual(2);
      for (const k of ['flicker', 'shake', 'fogSurge', 'calm'] as const) {
        expect(m[k]).toBeGreaterThanOrEqual(0);
        expect(m[k]).toBeLessThanOrEqual(1);
      }
      expect(m.lightColor).toBeGreaterThanOrEqual(0);
      expect(m.lightColor).toBeLessThanOrEqual(0xffffff);
    }
  });

  it('is pure: equal output, fresh object each call', () => {
    for (const r of ALL) {
      const a = moodFor(r);
      const b = moodFor(r);
      expect(a).toEqual(b);
      expect(a).not.toBe(b);
      a.shake = 99;
      expect(moodFor(r).shake).not.toBe(99);
    }
  });
});
