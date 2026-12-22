import { describe, expect, it } from 'vitest';
import {
  createMutationVitestConfig,
  createVitestConfig,
  DEFAULT_COVERAGE_EXCLUDE,
  ENTRY_POINT_COVERAGE_EXCLUDE,
  TEST_GLOBS,
} from '../../../vitest/index.ts';

const coverage = { include: ['apps/server/src/**/*.ts'] };

function projectsOf(config: ReturnType<typeof createVitestConfig>) {
  return config.test?.projects ?? [];
}

describe('createVitestConfig', () => {
  it('should declare the three levels when no extra project is given', () => {
    const config = createVitestConfig({ coverage });

    expect(projectsOf(config)).toMatchObject([
      { extends: true, test: { name: 'unit', include: TEST_GLOBS.unit } },
      { extends: true, test: { name: 'component', include: TEST_GLOBS.component } },
      { extends: true, test: { name: 'int', include: TEST_GLOBS.int, testTimeout: 30_000 } },
    ]);
  });

  it('should replace only the globs of the level given when include is set', () => {
    const config = createVitestConfig({ coverage, include: { int: ['scripts/**/*.int.test.ts'] } });

    expect(projectsOf(config)).toMatchObject([
      { test: { include: TEST_GLOBS.unit } },
      { test: { include: TEST_GLOBS.component } },
      { test: { include: ['scripts/**/*.int.test.ts'] } },
    ]);
  });

  it('should append extra projects after the levels when given', () => {
    const config = createVitestConfig({ coverage, extraProjects: [{ test: { name: 'memory' } }] });

    expect(projectsOf(config)).toHaveLength(4);
    expect(projectsOf(config)[3]).toMatchObject({ test: { name: 'memory' } });
  });

  it('should keep the default exclusions when the project adds its own', () => {
    const config = createVitestConfig({ coverage: { ...coverage, exclude: ['**/worker.ts'] } });

    expect(config.test?.coverage).toMatchObject({ exclude: [...DEFAULT_COVERAGE_EXCLUDE, '**/worker.ts'] });
  });

  it('should merge project thresholds over the default gates when given', () => {
    const thresholds = { lines: 100, 'apps/web/src/core/**': { lines: 95, branches: 95 } };

    const config = createVitestConfig({ coverage: { ...coverage, thresholds } });

    expect(config.test?.coverage).toMatchObject({ thresholds: { ...thresholds, branches: 100 } });
  });

  it('should measure the entry points and gate at 100% when the project declares nothing', () => {
    const config = createVitestConfig({ coverage });

    expect(config.test?.coverage).toMatchObject({
      exclude: ['**/__tests__/**', '**/*.test.ts', '**/*.d.ts'],
      thresholds: { lines: 100, branches: 100 },
    });
  });

  it('should exclude the entry points only when the project passes them', () => {
    const config = createVitestConfig({ coverage: { ...coverage, exclude: ENTRY_POINT_COVERAGE_EXCLUDE } });

    expect(config.test?.coverage).toMatchObject({
      exclude: [...DEFAULT_COVERAGE_EXCLUDE, '**/main.ts', '**/configurations/telemetry.ts'],
    });
  });

  it('should set the alias at the root when given', () => {
    const config = createVitestConfig({ coverage, alias: { '@app/shared': '/shared/src' } });

    expect(config.resolve?.alias).toEqual({ '@app/shared': '/shared/src' });
  });
});

describe('createMutationVitestConfig', () => {
  it('should run the unit tests only when no option is given', () => {
    const config = createMutationVitestConfig();

    expect(config.test).toEqual({ include: TEST_GLOBS.unit });
  });

  it('should use the given globs and alias when set', () => {
    const config = createMutationVitestConfig({ include: ['a/*.unit.test.ts'], alias: { x: '/x' } });

    expect(config).toMatchObject({ resolve: { alias: { x: '/x' } }, test: { include: ['a/*.unit.test.ts'] } });
  });
});
