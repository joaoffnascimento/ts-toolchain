import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { listFiles } from '../source-files.ts';
import { DEFAULT_LEVELS, type ILevel } from './levels.ts';
import { checkFile, type IViolation } from './rules.ts';

export { parseLevel } from './levels.ts';
export type { IViolation } from './rules.ts';

function listFolders(files: ReadonlyArray<string>): Set<string> {
  const folders = new Set<string>();
  for (const file of files.filter((path) => !path.includes('/__tests__/'))) {
    for (let folder = posix.dirname(file); folder !== '.'; folder = posix.dirname(folder)) {
      folders.add(folder);
    }
  }
  return folders;
}

export function checkTestLayout(root: string, extraLevels: ReadonlyArray<ILevel> = []): IViolation[] {
  const files = ['apps', 'packages', 'scripts', 'src'].flatMap((folder) => listFiles(root, folder));
  const layout = {
    levels: [...DEFAULT_LEVELS, ...extraLevels],
    folders: listFolders(files),
    read: (path: string) => readFileSync(join(root, path), 'utf8'),
  };
  return files.flatMap((path) => checkFile(path, layout));
}
