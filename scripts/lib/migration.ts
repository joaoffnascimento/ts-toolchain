import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { replaceSpecifiers } from '../../src/import-specifiers.ts';
import { listFiles } from '../../src/source-files.ts';
import { type IPlan, planMoves } from './plan-moves.ts';

export interface IReview {
  readonly path: string;
  readonly line: number;
  readonly text: string;
}

export interface IMigration extends IPlan {
  readonly rewritten: ReadonlyArray<string>;
  /** Paths built at run time or written in configuration, which only a person can judge. */
  readonly review: ReadonlyArray<IReview>;
}

export interface IMigrationOptions {
  readonly isDryRun?: boolean;
  readonly mapping?: ReadonlyArray<readonly [string, string]>;
}

const CODE_FILE = /\.[cm]?[jt]sx?$/;
const CONFIG_FILE =
  /\.config\.[\w.-]*([cm]?[jt]s|json)$|(^|\/)(package|tsconfig[\w.-]*|biome)\.json$|Dockerfile|\.dockerignore$|compose[\w.-]*\.ya?ml$|^\.github\/.*\.ya?ml$/;
const RUNTIME_PATH = /import\.meta\.(?:url|dirname|filename)/;
const LEGACY_STRING = /['"`][^'"`]*(?<![\w-])test(?:ing)?\/[^'"`]*['"`]/;
// A bare "test" folder is only meaningful in a JSON include list; in code it is usually a name or a label.
const LEGACY_FOLDER = /"test"/;
const IMPORT_LINE = /^\s*(?:import|export)\b.*from\s|^\s*\}\s*from\s/;

function listProjectFiles(root: string): string[] {
  const nested = ['apps', 'packages', 'scripts', '.github'].flatMap((folder) => listFiles(root, folder));
  const top = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isFile());
  return [...nested, ...top.map((entry) => entry.name)].sort();
}

function toSpecifier(fromFile: string, target: string): string {
  const path = posix.relative(posix.dirname(fromFile), target);
  return path.startsWith('.') ? path : `./${path}`;
}

function rewrite(path: string, source: string, moved: ReadonlyMap<string, string>): string {
  const newPath = moved.get(path) ?? path;
  return replaceSpecifiers(source, (specifier) => {
    if (!specifier.startsWith('.')) {
      return specifier;
    }
    const target = posix.join(posix.dirname(path), specifier);
    const isUntouched = newPath === path && !moved.has(target);
    return isUntouched ? specifier : toSpecifier(newPath, moved.get(target) ?? target);
  });
}

function findReviews(path: string, source: string, isMoved: boolean): IReview[] {
  if (!isMoved && !CONFIG_FILE.test(path)) {
    return [];
  }
  return source.split('\n').flatMap((text, index) => {
    const isRuntime = RUNTIME_PATH.test(text);
    const isBareFolder = path.endsWith('.json') && LEGACY_FOLDER.test(text);
    const isLegacy = isBareFolder || (LEGACY_STRING.test(text) && !IMPORT_LINE.test(text));
    return isRuntime || isLegacy ? [{ path, line: index + 1, text: text.trim() }] : [];
  });
}

function removeEmptyFolders(root: string, folders: Iterable<string>): void {
  for (const folder of [...folders].sort((first, second) => second.length - first.length)) {
    let current = folder;
    // A sibling may already have removed this folder on its way up.
    while (current !== '.' && existsSync(join(root, current)) && readdirSync(join(root, current)).length === 0) {
      rmdirSync(join(root, current));
      current = posix.dirname(current);
    }
  }
}

function applyMoves(root: string, moved: ReadonlyMap<string, string>, contents: ReadonlyMap<string, string>): void {
  for (const [from, to] of moved) {
    mkdirSync(dirname(join(root, to)), { recursive: true });
    renameSync(join(root, from), join(root, to));
  }
  for (const [path, content] of contents) {
    writeFileSync(join(root, moved.get(path) ?? path), content);
  }
  removeEmptyFolders(root, new Set([...moved.keys()].map((path) => posix.dirname(path))));
}

function scan(root: string, files: ReadonlyArray<string>, moved: ReadonlyMap<string, string>) {
  const changed = new Map<string, string>();
  const review: IReview[] = [];
  for (const path of files.filter((file) => CODE_FILE.test(file) || CONFIG_FILE.test(file))) {
    const source = readFileSync(join(root, path), 'utf8');
    const content = CODE_FILE.test(path) ? rewrite(path, source, moved) : source;
    if (content !== source) {
      changed.set(path, content);
    }
    review.push(...findReviews(moved.get(path) ?? path, content, moved.has(path)));
  }
  return { changed, review };
}

export function migrateTestLayout(root: string, options: IMigrationOptions = {}): IMigration {
  const files = listProjectFiles(root);
  const plan = planMoves(files, options.mapping);
  const moved = new Map(plan.moves.map((move) => [move.from, move.to]));
  const { changed, review } = scan(root, files, moved);
  if (!options.isDryRun) {
    applyMoves(root, moved, changed);
  }
  return { ...plan, rewritten: [...changed.keys()], review };
}
