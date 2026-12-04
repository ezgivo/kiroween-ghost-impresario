// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { playFinale } from '../src/ui/finale';

let root: HTMLElement;
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="root"></div>';
  root = document.getElementById('root')!;
});
afterEach(() => { vi.useRealTimers(); });

const settled = (p: Promise<void>) => {
  let done = false;
  p.then(() => (done = true));
  return async () => {
    await Promise.resolve();
    await Promise.resolve();
    return done;
  };
};

describe('playFinale', () => {
  it('builds 5-7 crew nodes and a text caption', () => {
    void playFinale(root, { reducedMotion: false });
    const n = root.querySelectorAll('.finale-crew').length;
    expect(n).toBeGreaterThanOrEqual(5);
    expect(n).toBeLessThanOrEqual(7);
    expect(document.getElementById('finale-caption')!.textContent).toBe('Crew, to your desks.');
  });

  it('plays the cane tap and resolves after the time', async () => {
    const play = vi.fn();
    const done = settled(playFinale(root, { ms: 6000, play, reducedMotion: false }));
    expect(play).toHaveBeenCalledWith('sfx-cane-tap.mp3');
    vi.advanceTimersByTime(5999);
    expect(await done()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(await done()).toBe(true);
  });

  it('skips on click', async () => {
    const done = settled(playFinale(root, { reducedMotion: false }));
    (root.querySelector('#finale') as HTMLElement).click();
    expect(await done()).toBe(true);
  });

  it('skips on Escape', async () => {
    const done = settled(playFinale(root, { reducedMotion: false }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(await done()).toBe(true);
  });

  it('reduced motion shows a still for 1 s', async () => {
    const done = settled(playFinale(root, { ms: 6000, reducedMotion: true }));
    expect(root.querySelector('#finale')!.classList.contains('finale--still')).toBe(true);
    vi.advanceTimersByTime(999);
    expect(await done()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(await done()).toBe(true);
  });

  it('cleans up its nodes afterwards', async () => {
    const done = settled(playFinale(root, { ms: 100, reducedMotion: false }));
    vi.advanceTimersByTime(100);
    await done();
    expect(root.querySelectorAll('#finale, .finale-crew').length).toBe(0);
  });

  it('shows a CSS placeholder when an image fails', () => {
    void playFinale(root, { reducedMotion: false });
    const node = root.querySelector('.finale-crew')!;
    node.querySelector('img')!.dispatchEvent(new Event('error'));
    expect(node.classList.contains('finale-crew--placeholder')).toBe(true);
  });

  it('css turns animation off under reduced motion', () => {
    const css = readFileSync('src/ui/finale.css', 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/);
  });
});
