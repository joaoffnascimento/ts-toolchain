import { posix } from 'node:path';
import { SUPPORT_FOLDERS } from '../../src/test-layout/levels.ts';

export interface IMove {
  readonly from: string;
  readonly to: string;
}

export interface IPlan {
  readonly moves: ReadonlyArray<IMove>;
  readonly undecided: ReadonlyArray<string>;
  readonly levels: ReadonlyArray<string>;
}

export class MoveCollisionError extends Error {
  constructor(destination: string) {
    super(`Two files would move to "${destination}". Rename one of them or give it another --map destination.`);
    this.name = 'MoveCollisionError';
  }
}

const SOURCE_ROOT = /^((?:(?:apps|packages)\/[^/]+\/)?)(src|scripts)\/(.+)$/;
const LEGACY_ROOT = /^((?:(?:apps|packages)\/[^/]+\/)?)test\/(.+)$/;
const LEVEL_OF_SUFFIX: ReadonlyArray<readonly [string, string]> = [
  ['.unit.test.ts', 'unit'],
  ['.component.test.ts', 'component'],
  ['.int.test.ts', 'integration'],
];

type IMapping = ReadonlyArray<readonly [string, string]>;

interface IScope {
  readonly files: ReadonlyArray<string>;
  readonly mapping: IMapping;
}

/** Destination chosen with `--map`; keys are relative to the project or to one of its packages. */
function mappedDestination(path: string, mapping: IMapping): string | undefined {
  const [, workspace = '', local = path] = /^((?:apps|packages)\/[^/]+\/)?(.*)$/.exec(path) ?? [];
  for (const [from, to] of mapping) {
    const source = [path, local].find((candidate) => candidate === from || candidate.startsWith(`${from}/`));
    if (source) {
      return posix.join(`${workspace}src/__tests__`, to, source.slice(from.length));
    }
  }
  return undefined;
}

function colocatedDestination(path: string): string | undefined {
  const [, workspace = '', root = '', inside = ''] = SOURCE_ROOT.exec(path) ?? [];
  const level = LEVEL_OF_SUFFIX.find(([suffix]) => path.endsWith(suffix))?.[1];
  if (!root || !level || inside.startsWith('__tests__/')) {
    return undefined;
  }
  return `${workspace}${root}/__tests__/${level}/${inside}`;
}

// A folder such as test/memory, holding only *.memory.test.ts, is a level of its own.
function isProjectLevel(folder: string, scope: IScope): boolean {
  const name = posix.basename(folder);
  const tests = scope.files.filter((file) => file.startsWith(`${folder}/`) && file.endsWith('.test.ts'));
  return tests.length > 0 && tests.every((file) => file.endsWith(`.${name}.test.ts`));
}

function legacyDestination(path: string, scope: IScope): string | undefined {
  const [, workspace = '', inside = ''] = LEGACY_ROOT.exec(path) ?? [];
  const [folder = '', ...rest] = inside.split('/');
  if (rest.length === 0) {
    return undefined;
  }
  const isComponentTest = folder === 'component' && path.endsWith('.component.test.ts');
  const isSupport = SUPPORT_FOLDERS.includes(folder) && !path.endsWith('.test.ts');
  const isLevelTest = path.endsWith(`.${folder}.test.ts`) && isProjectLevel(`${workspace}test/${folder}`, scope);
  const isObvious = isComponentTest || isSupport || isLevelTest;
  return isObvious ? `${workspace}src/__tests__/${inside}` : undefined;
}

function destinationOf(path: string, scope: IScope): string | undefined {
  return mappedDestination(path, scope.mapping) ?? legacyDestination(path, scope) ?? colocatedDestination(path);
}

function needsDecision(path: string): boolean {
  const isAlreadyPlaced = path.includes('/__tests__/');
  return !isAlreadyPlaced && (LEGACY_ROOT.test(path) || /\/src\/testing\/|\.test\.tsx?$/.test(path));
}

function projectLevels(moves: ReadonlyArray<IMove>): string[] {
  const standard = new Set([...LEVEL_OF_SUFFIX.map(([, level]) => level), ...SUPPORT_FOLDERS]);
  const folders = moves.map((move) => /__tests__\/([^/]+)\//.exec(move.to)?.[1] ?? '');
  return [...new Set(folders)].filter((folder) => folder && !standard.has(folder)).sort();
}

function assertNoCollision(moves: ReadonlyArray<IMove>, files: ReadonlyArray<string>): void {
  const taken = new Set(files);
  for (const { to } of moves) {
    if (taken.has(to)) {
      throw new MoveCollisionError(to);
    }
    taken.add(to);
  }
}

export function planMoves(files: ReadonlyArray<string>, mapping: IMapping = []): IPlan {
  const scope = { files, mapping };
  const planned = files.map((from) => ({ from, to: destinationOf(from, scope) }));
  const moves = planned.filter((entry): entry is IMove => entry.to !== undefined && entry.to !== entry.from);
  assertNoCollision(moves, files);
  return {
    moves,
    undecided: planned.filter((entry) => !entry.to && needsDecision(entry.from)).map((entry) => entry.from),
    levels: projectLevels(moves),
  };
}
