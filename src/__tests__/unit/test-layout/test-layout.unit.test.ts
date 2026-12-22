import { posix } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkTestLayout, parseLevel } from '../../../test-layout/index.ts';
import { DEFAULT_LEVELS } from '../../../test-layout/levels.ts';
import { type ETestLevel, TEST_GLOBS } from '../../../vitest/test-globs.ts';
import { createTempProject, removeTempProjects } from '../../helpers/temp-project.ts';

const SERVER = 'apps/server/src';
const PRODUCTION = { [`${SERVER}/domain/clamp.ts`]: '' };

function rulesFor(files: Record<string, string>, levels: string[] = []) {
  const root = createTempProject({ ...PRODUCTION, ...files });
  return checkTestLayout(root, levels.map(parseLevel)).map((violation) => violation.rule);
}

afterEach(removeTempProjects);

describe('checkTestLayout', () => {
  it('should report nothing when every test is in its place', () => {
    const rules = rulesFor({
      [`${SERVER}/__tests__/unit/domain/clamp.unit.test.ts`]: "import '../../../domain/clamp.ts';",
      [`${SERVER}/__tests__/component/api.component.test.ts`]: '',
      [`${SERVER}/__tests__/integration/domain/clamp.int.test.ts`]: '',
      [`${SERVER}/__tests__/fixtures/data.json`]: '{}',
      [`${SERVER}/__tests__/helpers/contracts/clock.contract.ts`]: '',
      'scripts/__tests__/unit/assets.unit.test.ts': '',
      'apps/web/e2e/upload.e2e.ts': '',
    });

    expect(rules).toEqual([]);
  });

  it.each([
    ['outside-tree', `${SERVER}/domain/clamp.unit.test.ts`],
    ['outside-tree', 'apps/server/test/component/api.component.test.ts'],
    ['outside-tree', `${SERVER}/domain/__tests__/clamp.unit.test.ts`],
    ['unknown-folder', `${SERVER}/__tests__/contracts/clock.contract.ts`],
    ['unknown-folder', `${SERVER}/__tests__/harness.ts`],
    ['suffix-mismatch', `${SERVER}/__tests__/unit/domain/clamp.int.test.ts`],
    ['suffix-mismatch', `${SERVER}/__tests__/component/__extra__/api.test.ts`],
    ['support-in-level', `${SERVER}/__tests__/component/harness.ts`],
    ['test-in-support', `${SERVER}/__tests__/builders/clamp.unit.test.ts`],
    ['missing-mirror', `${SERVER}/__tests__/unit/gone/clamp.unit.test.ts`],
    ['missing-mirror', 'scripts/__tests__/unit/gone/assets.unit.test.ts'],
    ['e2e-location', `${SERVER}/domain/upload.e2e.ts`],
  ])('should report %s for %s', (rule, path) => {
    expect(rulesFor({ [path]: '' })).toEqual([rule]);
  });

  it('should report a production file when it imports from the test tree', () => {
    const rules = rulesFor({ [`${SERVER}/main.ts`]: "import { x } from './__tests__/fakes/clock.ts';" });

    expect(rules).toEqual(['production-import']);
  });

  it('should accept a level of the project when it is declared', () => {
    const files = { [`${SERVER}/__tests__/memory/upload.memory.test.ts`]: '' };

    expect(rulesFor(files, ['memory=.memory.test.ts'])).toEqual([]);
  });

  it('should reject a level declaration when it has no test suffix', () => {
    expect(() => parseLevel('memory')).toThrow('<folder>=<suffix>');
  });
});

const CODE_ROOTS = ['apps/server/src', 'packages/shared/src', 'scripts', 'apps/studio/scripts', 'src'];
const GLOB_LEVELS: Record<string, ETestLevel> = { unit: 'unit', component: 'component', integration: 'int' };
const ACCEPTED_PATHS = CODE_ROOTS.flatMap((root) => {
  return DEFAULT_LEVELS.map((level) => {
    return [`${root}/__tests__/${level.folder}/subject${level.suffix}`, GLOB_LEVELS[level.folder] ?? 'unit'] as const;
  });
});

describe('TEST_GLOBS against the layout check', () => {
  it.each(ACCEPTED_PATHS)('should run %s, which the check accepts', (path, level) => {
    expect(rulesFor({ [path]: '' })).toEqual([]);
    expect(TEST_GLOBS[level].some((glob) => posix.matchesGlob(path, glob))).toBe(true);
  });
});
