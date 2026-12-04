// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { createWander, seededRand, SPOTS } from '../src/ui/wander';

const pos = (el: HTMLElement) => el.style.getPropertyValue('--wander-x');

describe('wander', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('does not move before 6 s, moves after', () => {
    const el = document.createElement('div');
    createWander(el, { reducedMotion: false });
    vi.advanceTimersByTime(5999);
    expect(pos(el)).toBe('');
    vi.advanceTimersByTime(1);
    expect(pos(el)).not.toBe('');
  });

  it('returns home on touch()', () => {
    const el = document.createElement('div');
    const w = createWander(el, { reducedMotion: false });
    vi.advanceTimersByTime(6000);
    w.touch();
    expect(pos(el)).toBe('0%');
    expect(el.style.getPropertyValue('--wander-ms')).toBe('1000ms');
    vi.advanceTimersByTime(5999);
    expect(pos(el)).toBe('0%');
  });

  it('repeats the same sequence for the same seed', () => {
    const run = () => {
      const el = document.createElement('div');
      createWander(el, { reducedMotion: false, rand: seededRand(7) });
      const xs: string[] = [];
      for (let i = 0; i < 6; i++) {
        vi.advanceTimersByTime(6000);
        xs.push(pos(el));
      }
      return xs;
    };
    expect(run()).toEqual(run());
  });

  it('keeps every spot inside bounds', () => {
    for (const s of SPOTS) {
      expect(Math.abs(s.x)).toBeLessThanOrEqual(35);
      expect(Math.abs(s.y)).toBeLessThanOrEqual(8);
      expect(s.scale).toBeGreaterThanOrEqual(0.94);
      expect(s.scale).toBeLessThanOrEqual(1.04);
    }
  });

  it('does nothing under reduced motion', () => {
    const el = document.createElement('div');
    const w = createWander(el, { reducedMotion: true });
    vi.advanceTimersByTime(60000);
    w.touch();
    vi.advanceTimersByTime(60000);
    expect(pos(el)).toBe('');
  });

  it('css turns animation and transition off under reduced motion', () => {
    const css = readFileSync('src/ui/wander.css', 'utf8');
    const block = css.slice(css.indexOf('prefers-reduced-motion'));
    expect(block).toMatch(/animation:\s*none/);
    expect(block).toMatch(/transition:\s*none/);
  });
});
