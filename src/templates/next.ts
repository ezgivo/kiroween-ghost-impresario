import type { Script } from '../engine/types';

export const next = (s: Script): string => `# /next

When the user types "/next" (or "next act") on ${s.name}:

1. Run the next unfinished act in \`.kiro/specs/${s.slug}/tasks.md\`.
2. In conductor mode, hand Act 2 tasks to parallel workers. Run Act 1 and Act 3 one task at a time.
3. Run the tests.
4. Update \`STATUS.md\`.
5. Stop and show the user what was done, for approval.
`;
