// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadPage, stubMediaPlay } from './helpers';
import { initApp } from '../src/main';
import { plantpal } from './fixtures/plantpal';

beforeEach(() => {
  vi.useFakeTimers();
  stubMediaPlay();
  loadPage();
  window.history.pushState({}, '', '/?demo=plantpal&speed=50');
  initApp();
});

describe('demo mode ?demo=plantpal', () => {
  it('plays the fixture, shows each reaction, and reaches the result', async () => {
    const seen: string[] = [];
    // Record every reaction the ghost shows (watch the data attribute change).
    new MutationObserver(() => {
      const r = document.querySelector<HTMLImageElement>('#ghost img')!.dataset.reaction!;
      if (seen[seen.length - 1] !== r) seen.push(r);
    }).observe(document.getElementById('ghost')!, { subtree: true, attributes: true });

    document.getElementById('enter-btn')!.click();
    await vi.advanceTimersByTimeAsync(120_000);

    expect(document.getElementById('result')!.hidden).toBe(false);
    expect(document.querySelectorAll('#file-list li').length).toBe(8);
    // Each fixture reaction appears, in order, among the shown faces.
    let i = 0;
    for (const r of seen) if (r === plantpal[i]?.reaction) i++;
    expect(i).toBe(plantpal.length);
  });

  it('ignores an unknown demo value', async () => {
    window.history.pushState({}, '', '/?demo=nope&speed=50');
    document.getElementById('enter-btn')!.click();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(document.getElementById('result')!.hidden).toBe(true);
  });
});
