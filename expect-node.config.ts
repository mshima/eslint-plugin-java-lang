import { defineConfig } from 'expect-node/config';

export default defineConfig({
  files: ['src/**/*.test.ts'],
  // Every line, branch and function of the sources reached by a test: npm test fails under it.
  coverage: { include: ['src/**/*.ts'], lines: 100, branches: 100, functions: 100 },
  timeout: 10_000,
});
