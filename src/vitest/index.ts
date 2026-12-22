import { defineConfig, type TestProjectInlineConfiguration, type ViteUserConfig } from 'vitest/config';
import { createCoverageConfig, type ICoverageOptions } from './coverage.ts';
import { type ETestLevel, TEST_GLOBS } from './test-globs.ts';

export type { ICoverageOptions, ICoverageThresholds } from './coverage.ts';
export {
  DEFAULT_COVERAGE_EXCLUDE,
  DEFAULT_COVERAGE_THRESHOLDS,
  ENTRY_POINT_COVERAGE_EXCLUDE,
} from './coverage.ts';
export { type ETestLevel, TEST_GLOBS } from './test-globs.ts';

const INTEGRATION_TIMEOUT_MS = 30_000;

export interface IMutationVitestOptions {
  readonly include?: ReadonlyArray<string>;
  /** Resolve workspace packages to their sources, so Stryker runs the mutated copy. */
  readonly alias?: Readonly<Record<string, string>>;
}

export interface IVitestOptions {
  readonly coverage: ICoverageOptions;
  /** Replaces the default globs of the levels given. */
  readonly include?: Partial<Record<ETestLevel, ReadonlyArray<string>>>;
  readonly alias?: Readonly<Record<string, string>>;
  /** Levels only one project has, such as browser mode or memory tests. */
  readonly extraProjects?: ReadonlyArray<TestProjectInlineConfiguration>;
}

function createLevel(name: ETestLevel, options: IVitestOptions): TestProjectInlineConfiguration {
  const include = [...(options.include?.[name] ?? TEST_GLOBS[name])];
  const timeout = name === 'int' ? { testTimeout: INTEGRATION_TIMEOUT_MS } : {};
  return { extends: true, test: { name, include, ...timeout } };
}

export function createVitestConfig(options: IVitestOptions): ViteUserConfig {
  const levels = (['unit', 'component', 'int'] as const).map((name) => createLevel(name, options));
  return defineConfig({
    resolve: { alias: { ...options.alias } },
    test: {
      projects: [...levels, ...(options.extraProjects ?? [])],
      coverage: createCoverageConfig(options.coverage),
    },
  });
}

/** Unit tests only: slower levels would make every mutant time out. */
export function createMutationVitestConfig(options: IMutationVitestOptions = {}): ViteUserConfig {
  return defineConfig({
    resolve: { alias: { ...options.alias } },
    test: { include: [...(options.include ?? TEST_GLOBS.unit)] },
  });
}
