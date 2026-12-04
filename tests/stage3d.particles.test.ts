// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createDust, dustCount } from '../src/stage3d/particles';
import { createFog, fogCount } from '../src/stage3d/fog';
import { NEUTRAL_MOOD } from '../src/stage3d/scene';
import { moodFor } from '../src/stage3d/reactions';

describe('count scaling', () => {
  it('uses fewer on small screens, at least 1', () => {
    expect(dustCount(390)).toBeLessThan(dustCount(1440));
    expect(fogCount(390)).toBeLessThan(fogCount(1440));
    expect(dustCount(1)).toBeGreaterThanOrEqual(1);
    expect(fogCount(1)).toBeGreaterThanOrEqual(1);
  });
});

describe('layers', () => {
  it('update and dispose are safe', () => {
    for (const l of [createDust({ width: 390 }), createFog({ width: 390 })]) {
      for (const m of [NEUTRAL_MOOD, moodFor('FURIOUS')]) expect(() => l.update(0.016, 1, m)).not.toThrow();
      expect(() => l.dispose()).not.toThrow();
    }
  });
  it('dust is deterministic and stays below the ceiling', () => {
    const a = createDust({ width: 1440 });
    const b = createDust({ width: 1440 });
    const pa = (a.object as any).geometry.attributes.position.array;
    const pb = (b.object as any).geometry.attributes.position.array;
    expect(Array.from(pa)).toEqual(Array.from(pb));
    for (let i = 0; i < 2000; i++) a.update(0.1, i / 10, NEUTRAL_MOOD);
    expect(Math.max(...Array.from<number>(pa).filter((_, i) => i % 3 === 1))).toBeLessThanOrEqual(8);
  });
  it('fog thickens with surge', () => {
    const f = createFog({ width: 1440 });
    f.update(0.016, 0, NEUTRAL_MOOD);
    const calm = ((f.object as any).children[0].material.opacity as number);
    f.update(0.016, 0, moodFor('FURIOUS'));
    expect((f.object as any).children[0].material.opacity).toBeGreaterThan(calm);
  });
});
