import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node', // UI tests opt in with `// @vitest-environment jsdom`
    include: ['tests/**/*.test.ts'],
    exclude: ['node_modules'],
  },
});
