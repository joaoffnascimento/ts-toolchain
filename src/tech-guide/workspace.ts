import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveRange } from './tarball.ts';

const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;

type IManifest = Partial<Record<(typeof DEPENDENCY_FIELDS)[number], Record<string, string>>> & { name?: string };

export interface IWorkspace {
  /**
   * Range of every package, from the first manifest that declares it: root, then apps, then packages.
   * A local tarball is given as the version packed inside it.
   */
  readonly ranges: ReadonlyMap<string, string>;
  /** Third-party `dependencies` of apps and packages: what runs in production. */
  readonly production: ReadonlyArray<string>;
}

export function readManifest(path: string): IManifest {
  return JSON.parse(readFileSync(path, 'utf8'));
}

interface IMember {
  readonly directory: string;
  readonly manifest: IManifest;
}

function readMember(directory: string): IMember {
  return { directory, manifest: readManifest(join(directory, 'package.json')) };
}

function listMembers(root: string, group: string): IMember[] {
  if (!existsSync(join(root, group))) {
    return [];
  }
  return readdirSync(join(root, group))
    .sort()
    .map((name) => join(root, group, name))
    .filter((directory) => existsSync(join(directory, 'package.json')))
    .map(readMember);
}

// A tarball path is relative to the manifest that declares it, so it is resolved here, where that is known.
function collectRanges(members: ReadonlyArray<IMember>): Map<string, string> {
  const entries = members.flatMap(({ directory, manifest }) => {
    return DEPENDENCY_FIELDS.flatMap((field) => Object.entries(manifest[field] ?? {})).map(([name, range]) => {
      return [name, resolveRange(range, directory)] as const;
    });
  });
  // A Map keeps the last value of a repeated key, so the first declaration has to be inserted last.
  return new Map(entries.reverse());
}

export function readWorkspace(root: string): IWorkspace {
  const members = ['apps', 'packages'].flatMap((group) => listMembers(root, group));
  const own = new Set(members.map(({ manifest }) => manifest.name));
  const production = members.flatMap(({ manifest }) => Object.keys(manifest.dependencies ?? {}));
  return {
    ranges: collectRanges([readMember(root), ...members]),
    production: [...new Set(production)].filter((name) => !own.has(name)).sort(),
  };
}
