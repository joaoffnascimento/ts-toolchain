// Every folder where `test-layout` accepts a test has to be matched here, or that test never runs.
export const TEST_GLOBS = {
  unit: [
    'apps/*/src/__tests__/unit/**/*.unit.test.ts',
    'packages/*/src/__tests__/unit/**/*.unit.test.ts',
    'apps/*/scripts/__tests__/unit/**/*.unit.test.ts',
    'scripts/__tests__/unit/**/*.unit.test.ts',
    'src/__tests__/unit/**/*.unit.test.ts',
  ],
  component: [
    'apps/*/src/__tests__/component/**/*.component.test.ts',
    'packages/*/src/__tests__/component/**/*.component.test.ts',
    'apps/*/scripts/__tests__/component/**/*.component.test.ts',
    'scripts/__tests__/component/**/*.component.test.ts',
    'src/__tests__/component/**/*.component.test.ts',
  ],
  int: [
    'apps/*/src/__tests__/integration/**/*.int.test.ts',
    'packages/*/src/__tests__/integration/**/*.int.test.ts',
    'apps/*/scripts/__tests__/integration/**/*.int.test.ts',
    'scripts/__tests__/integration/**/*.int.test.ts',
    'src/__tests__/integration/**/*.int.test.ts',
  ],
} as const satisfies Record<string, ReadonlyArray<string>>;

export type ETestLevel = keyof typeof TEST_GLOBS;
