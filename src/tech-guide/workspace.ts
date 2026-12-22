import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;

type IManifest = Partial<Record<(typeof DEPENDENCY_FIELDS)[number], Record<string, string>>> & { name?: string };

export interface IWorkspace {
  /** Range of every package, from the first manifest that declares it: root, then apps, then packages. */
  readonly ranges: ReadonlyMap<string, string>;
  /** Third-party `dependencies` of apps and packages: what runs in production. */
  readonly production: ReadonlyArray<string>;
}

export function readManifest(path: string): IManifest {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function listMembers(root: string, group: string): string[] {
  if (!existsSync(join(root, group))) {
    return [];
  }
  return readdirSync(join(root, group))
    .sort()
    .map((name) => join(root, group, name, 'package.json'))
    .filter((path) => existsSync(path));
}

function collectRanges(manifests: ReadonlyArray<IManifest>): Map<string, string> {
  const entries = manifests.flatMap((manifest) => {
    return DEPENDENCY_FIELDS.flatMap((field) => Object.entries(manifest[field] ?? {}));
  });
  // A Map keeps the last value of a repeated key, so the first declaration has to be inserted last.
  return new Map(entries.reverse());
}

export function readWorkspace(root: string): IWorkspace {
  const members = ['apps', 'packages'].flatMap((group) => listMembers(root, group)).map(readManifest);
  const own = new Set(members.map((manifest) => manifest.name));
  const production = members.flatMap((manifest) => Object.keys(manifest.dependencies ?? {}));
  return {
    ranges: collectRanges([readManifest(join(root, 'package.json')), ...members]),
    production: [...new Set(production)].filter((name) => !own.has(name)).sort(),
  };
}
