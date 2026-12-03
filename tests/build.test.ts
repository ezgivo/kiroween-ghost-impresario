import { describe, it, expect } from 'vitest';
import { buildPackage } from '../src/package/build';
import type { Script } from '../src/engine/types';

const script: Script = {
  name: 'PlantPal',
  pitch: 'Neighbors water each other\'s plants.',
  slug: 'plantpal',
  audience: 'Apartment residents who travel',
  features: ['Post a trip', 'Send photo check-ins', 'Ping a backup neighbor'],
  boundaries: 'No payments, no chat',
  props: 'Trips and photos in browser storage',
  criteria: ['A missed check-in pings the backup within 1 hour', 'A trip can be posted in under 3 taps'],
};
const files = buildPackage(script);
const get = (p: string) => files.find((f) => f.path === p)!.content;

describe('buildPackage', () => {
  it('returns the 8 exact paths in order', () => {
    expect(files.map((f) => f.path)).toEqual([
      '.kiro/specs/plantpal/requirements.md',
      '.kiro/specs/plantpal/design.md',
      '.kiro/specs/plantpal/tasks.md',
      'tests/acceptance.feature',
      'PASS_CRITERIA.md',
      'STATUS.md',
      '.kiro/steering/next.md',
      'HOW_TO_USE.md',
    ]);
  });
  it('uses EARS keywords', () => {
    const r = get('.kiro/specs/plantpal/requirements.md');
    expect(r).toMatch(/WHEN .* THE system SHALL/);
    expect(r).toContain('WHILE');
    expect(r).toContain('WHERE');
  });
  it('has one scenario per feature and criterion', () => {
    const n = get('tests/acceptance.feature').match(/^\s*Scenario:/gm)!.length;
    expect(n).toBe(script.features.length + script.criteria.length);
  });
  it('marks every Act 2 task [parallel]', () => {
    const act2 = get('.kiro/specs/plantpal/tasks.md').split('## Act 3')[0].split('## Act 2')[1];
    const lines = act2.split('\n').filter((l) => l.startsWith('- ['));
    expect(lines).toHaveLength(script.features.length);
    lines.forEach((l) => expect(l).toContain('[parallel]'));
  });
  it('defines /next and the quick start', () => {
    expect(get('.kiro/steering/next.md')).toContain('/next');
    expect(get('HOW_TO_USE.md')).toContain('conductor');
  });
});
