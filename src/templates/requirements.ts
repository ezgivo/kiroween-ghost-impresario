import type { Script } from '../engine/types';

// EARS: WHEN <event> THE system SHALL <response>. One requirement per feature, per criterion, plus boundaries.
export const requirements = (s: Script): string => `# Requirements: ${s.name}

${s.pitch}

Audience: ${s.audience}

## Feature requirements
${s.features.map((f, i) => `${i + 1}. WHEN a user needs this, THE system SHALL support: ${f}`).join('\n')}

## Acceptance requirements
${s.criteria.map((c, i) => `${i + 1}. WHEN the work is finished, THE system SHALL satisfy: ${c}`).join('\n')}

## Boundaries
1. WHERE a request falls outside the project scope, THE system SHALL NOT do it. Out of scope: ${s.boundaries}

## Data
1. WHILE the system is running, THE system SHALL keep its data as follows: ${s.props}
`;
