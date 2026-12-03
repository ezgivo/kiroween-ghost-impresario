import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node', // UI tests opt in with `// @vitest-environment jsdom`
    include: ['tests/**/*.test.ts'],
    // shortcut: e2e needs Act 2/3 modules that do not exist yet. Remove this line in Act 3 (task 3.2).
    exclude: ['node_modules', 'tests/plantpal.e2e.test.ts'],
  },
});
