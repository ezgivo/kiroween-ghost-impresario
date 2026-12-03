// End-to-end: feed the PlantPal fixture through the pure engine (no UI),
// then check the package, the ZIP and the "Copy for Kiro" prompt.

import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { start, answer } from '../src/engine/interview';
import { toScript } from '../src/engine/script';
import { buildPackage } from '../src/package/build';
import { buildZip } from '../src/package/zip';
import { buildKiroPrompt } from '../src/package/kiroPrompt';
import { closing } from '../src/engine/lines';
import { plantpal, PLANTPAL_SLUG } from './fixtures/plantpal';

// Listed here on purpose (not imported) so the test checks the real contract.
const EXPECTED_PATHS = [
  `.kiro/specs/${PLANTPAL_SLUG}/requirements.md`,
  `.kiro/specs/${PLANTPAL_SLUG}/design.md`,
  `.kiro/specs/${PLANTPAL_SLUG}/tasks.md`,
  'tests/acceptance.feature',
  'PASS_CRITERIA.md',
  'STATUS.md',
  '.kiro/steering/next.md',
  'HOW_TO_USE.md',
];

// Replay the whole fixture once; every test below reads from this run.
function runPlantPal() {
  let state = start().state;
  const results = plantpal.map((step) => {
    const r = answer(state, step.answer);
    state = r.state;
    return r;
  });
  return { state, results };
}

describe('PlantPal end-to-end', () => {
  const { state, results } = runPlantPal();

  it('gives the exact reaction sequence', () => {
    expect(results.map((r) => r.reaction)).toEqual(plantpal.map((s) => s.reaction));
  });

  // One check per step, so a failure names the step number.
  plantpal.forEach((step, i) => {
    it(`step ${i + 1}: "${step.answer}"`, () => {
      const r = results[i];
      expect(r.asked, `step ${i + 1} asked`).toBe(step.asked);
      expect(r.reaction, `step ${i + 1} reaction`).toBe(step.reaction);
      expect(r.probeId, `step ${i + 1} probe`).toBe(step.probeId);
    });
  });

  it('ends with the script approved', () => {
    expect(state.phase).toBe('APPROVED');
    expect(toScript(state).slug).toBe(PLANTPAL_SLUG);
  });

  // Act 4: once approved, the ghost hands over the package with this exact line.
  it('the ghost says the closing line', () => {
    expect(closing()).toBe('Take this and open it in Kiro. My crew will know what to do.');
  });

  const files = buildPackage(toScript(state));

  it('builds every package file', () => {
    expect(files.map((f) => f.path)).toEqual(EXPECTED_PATHS);
    files.forEach((f) => expect(f.content.trim().length, f.path).toBeGreaterThan(0));
  });

  it('ZIP contains every package file with the same content', async () => {
    const bytes = await buildZip(files, 'uint8array');
    const zip = await JSZip.loadAsync(bytes);
    const zipPaths = Object.values(zip.files)
      .filter((e) => !e.dir)
      .map((e) => e.name);
    expect(zipPaths.sort()).toEqual([...EXPECTED_PATHS].sort());
    for (const f of files) {
      expect(await zip.file(f.path)!.async('string'), f.path).toBe(f.content);
    }
  });

  it('Copy for Kiro prompt contains every path and full content', () => {
    const prompt = buildKiroPrompt(files);
    for (const f of files) {
      expect(prompt, f.path).toContain(f.path);
      expect(prompt, `${f.path} content`).toContain(f.content);
    }
  });
});
