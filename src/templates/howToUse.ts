import type { Script } from '../engine/types';

export const howToUse = (s: Script): string => `# How to use: ${s.name}

1. Drop these files into your repo.
2. Open Kiro.
3. Turn on conductor.
4. Type \`/next\`.

Kiro runs one act, tests it, updates \`STATUS.md\` and stops for your approval.
`;
