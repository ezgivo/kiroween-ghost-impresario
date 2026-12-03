import type { Script } from '../engine/types';

export const passCriteria = (s: Script): string => `# Pass criteria: ${s.name}

An act is closed only when every line below is true.

## Act 1: Foundation
- The project builds and the test runner starts.
- The data model exists: ${s.props}

## Act 2: Features
${s.features.map((f) => `- Works and has a passing test: ${f}`).join('\n')}

## Act 3: Integration
${s.criteria.map((c) => `- ${c}`).join('\n')}
- Nothing out of scope was added: ${s.boundaries}
- \`tests/acceptance.feature\` passes.
`;
