// @vitest-environment jsdom
// Task 6.4: Live Kiro mode in the page, with a fake bridge client (no socket, no Kiro).
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadPage, stubMediaPlay } from './helpers';
import { initApp } from '../src/main';
import type { LiveClient } from '../src/live/client';
import type { Tag } from '../src/live/tags';

function fakeClient(found = true) {
  let line: (t: string, tag: Tag) => void = () => {};
  let files: (f: { path: string; content: string }[], m: string[]) => void = () => {};
  let fail: (r: string) => void = () => {};
  const sent: string[] = [];
  const c: LiveClient = {
    detect: () => Promise.resolve(found),
    project: () => 'my-app',
    send: (t) => void sent.push(t),
    onLine: (cb) => void (line = cb),
    onFiles: (cb) => void (files = cb),
    onFail: (cb) => void (fail = cb),
    close: () => {},
  };
  return { c, sent, line: (t: string, tag: Tag) => line(t, tag), files: (f: any[]) => files(f, []), fail: () => fail('boom') };
}

function submit(text: string) {
  const input = document.querySelector<HTMLTextAreaElement>('#answer-input')!;
  input.value = text;
  document.querySelector<HTMLFormElement>('#answer-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
const face = () => document.querySelector<HTMLImageElement>('#ghost img')!.dataset.reaction;
const bubbles = () => [...document.querySelectorAll('#history .bubble')].map((b) => b.textContent);

async function boot(fake: ReturnType<typeof fakeClient>, query = '?speed=50') {
  window.history.pushState({}, '', '/' + query);
  initApp({ client: fake.c });
  await vi.advanceTimersByTimeAsync(1); // detect() resolves
  document.getElementById('enter-btn')!.click();
}

beforeEach(() => {
  vi.useFakeTimers();
  stubMediaPlay();
  loadPage();
});

describe('Live Kiro mode', () => {
  it('shows the badge, follows Kiro tags and ends on the result screen with the real files', async () => {
    const k = fakeClient();
    await boot(k);
    const badge = document.getElementById('mode-badge')!;
    expect(badge.textContent).toBe('Live Kiro');
    expect(badge.title).toContain('my-app');

    submit('PlantPal, a plant swap app.');
    expect(k.sent).toEqual(['PlantPal, a plant swap app.']); // sent as is, not classified
    expect(face()).toBe('LISTENING');
    expect(document.getElementById('typing')!.hidden).toBe(false);

    k.line('Vague! Who sits in the seats?\n', 'vague');
    expect(face()).toBe('DISAPPOINTED');
    k.line('Hmm. And when it fails?', 'approve');
    expect(face()).toBe('APPROVE');
    k.line('So: PlantPal, for neighbors, without a server. Yes?', 'confirm');
    expect(face()).toBe('WAITING');
    k.line('Take this to Kiro.', 'done');
    await vi.advanceTimersByTimeAsync(500);
    expect(document.getElementById('result')!.hidden).toBe(true); // files not here yet
    k.files([{ path: '.kiro/specs/plantpal/requirements.md', content: 'REAL CONTENT' }]);
    await vi.advanceTimersByTimeAsync(3000); // finale (6 s / 50) then result
    expect(document.getElementById('result')!.hidden).toBe(false);
    expect(document.getElementById('file-list')!.textContent).toContain('.kiro/specs/plantpal/requirements.md');
    expect(document.getElementById('preview')!.textContent).toContain('REAL CONTENT');
  });

  it('breaks the socket mid-interview and ends in Theatre mode', async () => {
    const k = fakeClient();
    await boot(k);
    submit('PlantPal, a plant swap app.');
    k.fail();
    expect(document.getElementById('mode-badge')!.textContent).toBe('Theatre');
    await vi.advanceTimersByTimeAsync(2000);
    expect(bubbles().join('|')).toContain('The wires are cut. Back to my rules.');
    // Theatre rules answer from here on.
    submit('an app');
    expect(face()).toBe('DISAPPOINTED');
    expect(k.sent).toHaveLength(1); // nothing more goes to the bridge
  });

  it('?mode=rules and ?demo=plantpal stay Theatre even when a bridge exists', async () => {
    for (const q of ['?speed=50&mode=rules', '?speed=50&demo=plantpal']) {
      loadPage();
      const k = fakeClient();
      await boot(k, q);
      expect(document.getElementById('mode-badge')!.textContent).toBe('Theatre');
      submit('an app');
      expect(k.sent).toEqual([]);
    }
  });

  it('?mode=live without a bridge says so and plays Theatre', async () => {
    const k = fakeClient(false);
    await boot(k, '?speed=50&mode=live');
    expect(document.getElementById('mode-badge')!.textContent).toContain('no bridge found');
  });
});
