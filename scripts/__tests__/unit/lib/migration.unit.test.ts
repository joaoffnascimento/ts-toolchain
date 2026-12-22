import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createTempProject, removeTempProjects } from '../../../../src/__tests__/helpers/temp-project.ts';
import { checkTestLayout, parseLevel } from '../../../../src/test-layout/index.ts';
import { migrateTestLayout } from '../../../lib/migration.ts';
import { planMoves } from '../../../lib/plan-moves.ts';

const SERVER = 'apps/server';
const UNIT = `${SERVER}/src/domain/clamp.unit.test.ts`;
const MOVED_UNIT = `${SERVER}/src/__tests__/unit/domain/clamp.unit.test.ts`;

const TREE = {
  [`${SERVER}/src/domain/clamp.ts`]: 'export const clamp = 1;\n',
  [UNIT]: "import { clamp } from './clamp.ts';\nimport { aClamp } from '../../test/builders/clamp.builder.ts';\n",
  [`${SERVER}/src/domain/clamp.int.test.ts`]: "const s = await import('./clamp.ts');\n",
  [`${SERVER}/test/builders/clamp.builder.ts`]: "export { clamp as aClamp } from '../../src/domain/clamp.ts';\n",
  [`${SERVER}/test/component/api.component.test.ts`]: "const main = new URL('../../src/main.ts', import.meta.url);\n",
  [`${SERVER}/test/component/harness.ts`]: 'export const harness = 1;\n',
  [`${SERVER}/test/memory/upload.memory.test.ts`]: '',
  [`${SERVER}/test/support/streams.ts`]: '',
  [`${SERVER}/tsconfig.json`]: '{ "include": ["src", "test"] }\n',
};

const MAPPING = [
  ['test/support', 'helpers'],
  ['test/component/harness.ts', 'helpers/harness.ts'],
] as const;

function read(root: string, path: string): string {
  return readFileSync(join(root, path), 'utf8');
}

afterEach(removeTempProjects);

describe('migrateTestLayout', () => {
  it('should leave a tree that passes the check when every file has a destination', () => {
    const root = createTempProject(TREE);

    migrateTestLayout(root, { mapping: MAPPING });

    expect(checkTestLayout(root, [parseLevel('memory=.memory.test.ts')])).toEqual([]);
  });

  it('should rewrite the imports of a moved test when its subjects stay or move', () => {
    const root = createTempProject(TREE);

    migrateTestLayout(root);

    expect(read(root, MOVED_UNIT)).toBe(
      "import { clamp } from '../../../domain/clamp.ts';\nimport { aClamp } from '../../builders/clamp.builder.ts';\n",
    );
  });

  it('should list what has no obvious destination when no mapping is given', () => {
    const root = createTempProject(TREE);

    const { undecided, levels } = migrateTestLayout(root);

    expect(undecided).toEqual([`${SERVER}/test/component/harness.ts`, `${SERVER}/test/support/streams.ts`]);
    expect(levels).toEqual(['memory']);
  });

  it('should ask for a review of run-time and configuration paths', () => {
    const root = createTempProject(TREE);

    const { review } = migrateTestLayout(root);

    expect(review.map((entry) => entry.path)).toEqual([
      `${SERVER}/src/__tests__/component/api.component.test.ts`,
      `${SERVER}/tsconfig.json`,
    ]);
  });

  it('should write nothing when it is a dry run', () => {
    const root = createTempProject(TREE);

    const { moves } = migrateTestLayout(root, { isDryRun: true });

    expect(moves).not.toHaveLength(0);
    expect(existsSync(join(root, UNIT))).toBe(true);
    expect(existsSync(join(root, MOVED_UNIT))).toBe(false);
  });
});

describe('migrateTestLayout on a folder with files at two depths', () => {
  it('should remove every emptied folder when the parent empties after its child', () => {
    const root = createTempProject({ [`${SERVER}/test/fakes.ts`]: '', [`${SERVER}/test/builders/a.ts`]: '' });

    migrateTestLayout(root, { mapping: [['test/fakes.ts', 'fakes/fakes.ts']] });

    expect(existsSync(join(root, `${SERVER}/test`))).toBe(false);
  });
});

describe('planMoves', () => {
  it('should mirror scripts under their own root', () => {
    const { moves } = planMoves(['scripts/assets.unit.test.ts', 'apps/studio/scripts/a/b.int.test.ts']);

    expect(moves.map((move) => move.to)).toEqual([
      'scripts/__tests__/unit/assets.unit.test.ts',
      'apps/studio/scripts/__tests__/integration/a/b.int.test.ts',
    ]);
  });

  it('should refuse to overwrite a file when two destinations collide', () => {
    const files = ['apps/a/src/__tests__/helpers/x.ts', 'apps/a/test/helpers/x.ts'];

    expect(() => planMoves(files)).toThrow('Two files would move to');
  });
});
