import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { buildZip } from '../src/package/zip';

describe('buildZip', () => {
  it('round-trips paths and content (uint8array; Node 16 has no Blob)', async () => {
    const files = [
      { path: '.kiro/specs/plantpal/requirements.md', content: '# Req\n```\ncode\n```\n' },
      { path: 'tests/acceptance.feature', content: 'Feature: x' },
      { path: 'STATUS.md', content: '' },
    ];
    const bytes = await buildZip(files, 'uint8array');
    const zip = await JSZip.loadAsync(bytes);
    expect(Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort()).toEqual(
      files.map((f) => f.path).sort(),
    );
    for (const f of files) expect(await zip.file(f.path)!.async('string')).toBe(f.content);
  });
});
