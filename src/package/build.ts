import type { PackageFile, Script } from '../engine/types';
import { requirements } from '../templates/requirements';
import { design } from '../templates/design';
import { tasks } from '../templates/tasks';
import { acceptance } from '../templates/acceptance';
import { passCriteria } from '../templates/passCriteria';
import { status } from '../templates/status';
import { next } from '../templates/next';
import { howToUse } from '../templates/howToUse';

// Fixed order, fixed paths (package.md).
export function buildPackage(s: Script): PackageFile[] {
  const spec = `.kiro/specs/${s.slug}`;
  return [
    { path: `${spec}/requirements.md`, content: requirements(s) },
    { path: `${spec}/design.md`, content: design(s) },
    { path: `${spec}/tasks.md`, content: tasks(s) },
    { path: 'tests/acceptance.feature', content: acceptance(s) },
    { path: 'PASS_CRITERIA.md', content: passCriteria(s) },
    { path: 'STATUS.md', content: status(s) },
    { path: '.kiro/steering/next.md', content: next(s) },
    { path: 'HOW_TO_USE.md', content: howToUse(s) },
  ];
}
