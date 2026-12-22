import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const IGNORED_FOLDERS = new Set([
  'node_modules',
  'dist',
  'dist-e2e',
  'coverage',
  'reports',
  'public',
  '.stryker-tmp',
  '.vitest',
  'test-results',
  'playwright-report',
]);

export function listFiles(root: string, folder: string): string[] {
  if (!existsSync(join(root, folder))) {
    return [];
  }
  const entries = readdirSync(join(root, folder), { withFileTypes: true });
  const found = entries.flatMap((entry) => {
    const path = folder ? `${folder}/${entry.name}` : entry.name;
    if (!entry.isDirectory()) {
      return [path];
    }
    return IGNORED_FOLDERS.has(entry.name) ? [] : listFiles(root, path);
  });
  return found.sort();
}
