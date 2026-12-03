import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('smoke', () => {
  it('runs vitest', () => {
    expect(1 + 1).toBe(2);
  });

  // Act 2 UI tasks fill these ids in, so they must exist in the page skeleton.
  it('index.html has every fixed id', () => {
    const html = readFileSync('index.html', 'utf8');
    const ids = ['lobby', 'stage', 'curtain', 'ghost', 'line', 'answer-form', 'result',
      'file-list', 'preview', 'copy-btn', 'zip-btn', 'mute-btn'];
    for (const id of ids) expect(html, `#${id}`).toContain(`id="${id}"`);
  });
});
