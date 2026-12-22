export interface IStrykerConfig {
  testRunner: 'vitest';
  plugins: string[];
  vitest: { configFile: string };
  mutate: string[];
  coverageAnalysis: 'perTest';
  reporters: string[];
  thresholds: { high: number; low: number; break: number };
}

export function createStrykerConfig(mutate: ReadonlyArray<string>): IStrykerConfig {
  return {
    testRunner: 'vitest',
    // Listed explicitly because pnpm's strict node_modules defeats Stryker's plugin discovery.
    plugins: ['@stryker-mutator/vitest-runner'],
    vitest: { configFile: 'vitest.mutation.config.ts' },
    mutate: [...mutate, '!**/__tests__/**', '!**/*.test.ts'],
    coverageAnalysis: 'perTest',
    reporters: ['html', 'clear-text', 'progress'],
    thresholds: { high: 90, low: 80, break: 70 },
  };
}
