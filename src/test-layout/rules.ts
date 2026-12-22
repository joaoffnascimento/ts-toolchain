import { posix } from 'node:path';
import { listSpecifiers } from '../import-specifiers.ts';
import { type ILevel, SUPPORT_FOLDERS } from './levels.ts';

export interface IViolation {
  readonly path: string;
  readonly rule: string;
  readonly message: string;
}

export interface ILayout {
  readonly levels: ReadonlyArray<ILevel>;
  /** Folders that hold production code. */
  readonly folders: ReadonlySet<string>;
  readonly read: (path: string) => string;
}

const CODE_ROOT = /^(?:(?:apps|packages)\/[^/]+\/src|apps\/[^/]+\/scripts|src|scripts)(?=\/)/;
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;
const CODE_FILE = /\.[cm]?[jt]sx?$/;
// Journeys, captures and tool configuration drive the code from outside, so they may reach into the test tree.
const NOT_PRODUCTION = /^apps\/[^/]+\/(?:e2e|screenshots)\/|\.config(?:\.[\w-]+)?\.[cm]?[jt]s$/;

function violation(path: string, rule: string, message: string): IViolation {
  return { path, rule, message };
}

function checkLevelFile(path: string, level: ILevel, layout: ILayout): IViolation[] {
  if (!path.endsWith(level.suffix)) {
    if (TEST_FILE.test(path)) {
      return [violation(path, 'suffix-mismatch', `files in ${level.folder}/ end in ${level.suffix}`)];
    }
    return [violation(path, 'support-in-level', `move support code to ${SUPPORT_FOLDERS.join('/, ')}/`)];
  }
  const [root = '', inside = ''] = path.split('/__tests__/');
  const mirror = posix.join(root, posix.dirname(inside).split('/').slice(1).join('/'));
  if (!level.isMirrored || mirror === root || layout.folders.has(mirror)) {
    return [];
  }
  return [violation(path, 'missing-mirror', `${mirror}/ does not exist; mirror the folder of the tested code`)];
}

function checkTreeFile(path: string, layout: ILayout): IViolation[] {
  const [, inside = ''] = path.split('/__tests__/');
  const [folder = '', ...rest] = inside.split('/');
  if (SUPPORT_FOLDERS.includes(folder) && rest.length > 0) {
    const isTest = TEST_FILE.test(path);
    return isTest ? [violation(path, 'test-in-support', `${folder}/ holds support code, not tests`)] : [];
  }
  const level = rest.length > 0 ? layout.levels.find((candidate) => candidate.folder === folder) : undefined;
  if (!level) {
    const known = [...layout.levels.map((candidate) => candidate.folder), ...SUPPORT_FOLDERS].join(', ');
    return [violation(path, 'unknown-folder', `__tests__ takes only ${known}; declare others with --level`)];
  }
  // Folders such as __snapshots__ are written by the test runner itself.
  const isRunnerOutput = rest.some((segment) => segment.startsWith('__'));
  const isIgnored = !CODE_FILE.test(path) || (isRunnerOutput && !TEST_FILE.test(path));
  return isIgnored ? [] : checkLevelFile(path, level, layout);
}

function checkProductionImports(path: string, layout: ILayout): IViolation[] {
  if (!CODE_FILE.test(path) || NOT_PRODUCTION.test(path)) {
    return [];
  }
  return listSpecifiers(layout.read(path))
    .filter((specifier) => specifier.split('/').includes('__tests__'))
    .map((specifier) => violation(path, 'production-import', `production code must not import "${specifier}"`));
}

function checkPlacement(path: string, layout: ILayout): IViolation[] {
  const root = CODE_ROOT.exec(path)?.[0];
  if (root && path.startsWith(`${root}/__tests__/`)) {
    return checkTreeFile(path, layout);
  }
  if (TEST_FILE.test(path)) {
    return [violation(path, 'outside-tree', 'tests live in <package>/src/__tests__/ or scripts/__tests__/')];
  }
  return checkProductionImports(path, layout);
}

export function checkFile(path: string, layout: ILayout): IViolation[] {
  const isMisplacedJourney = path.endsWith('.e2e.ts') && !/^apps\/[^/]+\/e2e\//.test(path);
  const journey = isMisplacedJourney ? [violation(path, 'e2e-location', 'journeys live in apps/<app>/e2e/')] : [];
  return [...journey, ...checkPlacement(path, layout)];
}
