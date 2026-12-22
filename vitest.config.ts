import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/__tests__/unit/**/*.unit.test.ts', 'scripts/__tests__/unit/**/*.unit.test.ts'],
    maxWorkers: 4,
  },
});
