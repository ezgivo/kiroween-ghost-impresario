// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { Texture } from 'three';
import { createFinale3D, crewPosition, CREW_SIZE } from '../src/stage3d/finale3d';
import { playFinale } from '../src/ui/finale';

describe('finale3d', () => {
  it('crew starts and ends at home, and is away in the middle', () => {
    for (let i = 0; i < CREW_SIZE; i++) {
      const s = crewPosition(i, 0);
      const e = crewPosition(i, 1);
      const m = crewPosition(i, 0.5);
      expect(Math.hypot(s.x, s.y - 2.4)).toBeLessThan(0.01);
      expect(Math.hypot(e.x, e.y - 2.4)).toBeLessThan(0.01);
      expect(Math.hypot(m.x, m.y - 2.4)).toBeGreaterThan(1);
      expect(e.page).toBe(1); // returns with a page
    }
  });
  it('runs to the end and resolves', async () => {
    const f = createFinale3D({ ms: 1000, loadTexture: () => new Texture() });
    expect((f.object as any).children).toHaveLength(CREW_SIZE);
    for (let i = 0; i < 12; i++) f.update(0.1, i, {} as any);
    await expect(f.done).resolves.toBeUndefined();
    expect(f.progress).toBe(1);
  });
  it('dispose before the end still resolves; a throwing loader is fine', async () => {
    const f = createFinale3D({
      loadTexture: () => {
        throw new Error('missing');
      },
    });
    f.dispose();
    await expect(f.done).resolves.toBeUndefined();
  });
});

describe('playFinale with a 3D stage', () => {
  it('3D runs first and resolves; no CSS layer', async () => {
    const order: string[] = [];
    const stage3d = {
      supported: true,
      startFinale: async () => {
        order.push('3d');
      },
    };
    await playFinale(document.body, { stage3d, reducedMotion: false }).then(() => order.push('result'));
    expect(order).toEqual(['3d', 'result']);
    expect(document.getElementById('finale')).toBeNull();
  });
  it('without WebGL support the CSS finale runs', async () => {
    vi.useFakeTimers();
    const stage3d = { supported: false, startFinale: vi.fn() };
    const p = playFinale(document.body, { stage3d, ms: 500, reducedMotion: false });
    expect(document.getElementById('finale')).not.toBeNull();
    vi.advanceTimersByTime(600);
    await p;
    expect(stage3d.startFinale).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
