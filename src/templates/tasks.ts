import type { Script } from '../engine/types';

// Acts: 1 sequential foundation, 2 parallel (one task per feature), 3 sequential integration.
export const tasks = (s: Script): string => `# Tasks: ${s.name}

## Act 1: Foundation (sequential)
- [ ] 1.1 Set up the project skeleton and test runner
- [ ] 1.2 Define the data model: ${s.props}

## Act 2: Features (parallel, hand to conductor workers)
${s.features.map((f, i) => `- [ ] 2.${i + 1} [parallel] ${f}`).join('\n')}

## Act 3: Integration, tests and polish (sequential)
- [ ] 3.1 Wire the features together
- [ ] 3.2 Make \`tests/acceptance.feature\` pass
- [ ] 3.3 Check the boundaries hold: ${s.boundaries}
- [ ] 3.4 Polish and final review
`;
