import type { Script } from '../engine/types';

// One scenario per feature and per finale criterion.
export const acceptance = (s: Script): string => `Feature: ${s.name}
  ${s.pitch}

${s.features
  .map(
    (f) => `  Scenario: ${f}
    Given ${s.name} is running
    When a user uses this feature
    Then the system supports: ${f}
`,
  )
  .join('\n')}
${s.criteria
  .map(
    (c) => `  Scenario: ${c}
    Given ${s.name} is running
    When the work is finished
    Then this is true: ${c}
`,
  )
  .join('\n')}`;
