import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Read the workflow as plain text: no YAML dependency needed.
const wf = readFileSync('.github/workflows/deploy.yml', 'utf8');

describe('deploy workflow', () => {
  it('runs on push to main', () => {
    expect(wf).toMatch(/push:\s*\n\s*branches: \[main\]/);
  });

  it('runs npm test before npm run build', () => {
    const t = wf.indexOf('npm test');
    const b = wf.indexOf('npm run build');
    expect(t).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(t);
  });

  it('uses Node 20, npm ci, and the Pages actions', () => {
    expect(wf).toContain('actions/setup-node@v4');
    expect(wf).toMatch(/node-version: 20/);
    expect(wf).toContain('npm ci');
    expect(wf).toContain('actions/upload-pages-artifact');
    expect(wf).toContain('actions/deploy-pages');
    expect(wf).toMatch(/pages: write/);
  });
});
