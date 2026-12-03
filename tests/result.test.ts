// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createResult } from '../src/ui/result';

const files = [
  { path: 'a.md', content: 'AAA' },
  { path: 'b/c.md', content: '<b>BBB</b>' },
];

let root: HTMLElement;
const deps = { getPrompt: () => 'THE PROMPT', downloadZip: vi.fn() };

beforeEach(() => {
  document.body.innerHTML = `<section id="result"><ul id="file-list"></ul><pre id="preview"></pre>
    <button id="copy-btn">Copy for Kiro</button><button id="zip-btn">Download ZIP</button></section>`;
  root = document.getElementById('result')!;
  deps.downloadZip.mockClear();
  createResult(root, files, deps);
});

const setClipboard = (c: unknown) =>
  Object.defineProperty(navigator, 'clipboard', { value: c, configurable: true });
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('result view', () => {
  it('lists every file and previews the first', () => {
    const items = [...root.querySelectorAll('#file-list li')].map((l) => l.textContent);
    expect(items).toEqual(['a.md', 'b/c.md']);
    expect(root.querySelector('#preview')!.textContent).toBe('AAA');
  });

  it('shows content on click, as plain text', () => {
    (root.querySelectorAll('#file-list button')[1] as HTMLElement).click();
    expect(root.querySelector('#preview')!.textContent).toBe('<b>BBB</b>');
  });

  it('copies the prompt', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    (root.querySelector('#copy-btn') as HTMLElement).click();
    await flush();
    expect(writeText).toHaveBeenCalledWith('THE PROMPT');
    expect(root.querySelector('#copy-fallback')).toBeNull();
  });

  it('shows a textarea when the clipboard is missing', async () => {
    setClipboard(undefined);
    (root.querySelector('#copy-btn') as HTMLElement).click();
    await flush();
    const ta = root.querySelector('#copy-fallback') as HTMLTextAreaElement;
    expect(ta.value).toBe('THE PROMPT');
  });

  it('shows a textarea when the clipboard rejects', async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) });
    (root.querySelector('#copy-btn') as HTMLElement).click();
    await flush();
    expect(root.querySelector('#copy-fallback')).not.toBeNull();
  });

  it('calls downloadZip', () => {
    (root.querySelector('#zip-btn') as HTMLElement).click();
    expect(deps.downloadZip).toHaveBeenCalledTimes(1);
  });
});
