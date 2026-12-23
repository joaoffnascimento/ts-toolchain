import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

const BLOCK = 512;
// npm and pnpm put everything they pack under this folder.
const MANIFEST_ENTRY = 'package/package.json';

function readEntry(archive: Buffer, name: string): Buffer | undefined {
  for (let offset = 0; offset + BLOCK <= archive.length; ) {
    const entry = archive.toString('utf8', offset, offset + 100).replace(/\0.*$/s, '');
    // The size is an octal number at a fixed position of the tar header; content is padded to whole blocks.
    const size = Number.parseInt(archive.toString('ascii', offset + 124, offset + 136), 8) || 0;
    if (entry === name) {
      return archive.subarray(offset + BLOCK, offset + BLOCK + size);
    }
    offset += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
  }
  return undefined;
}

function readVersion(path: string): string | undefined {
  try {
    const manifest = readEntry(gunzipSync(readFileSync(path)), MANIFEST_ENTRY);
    const version: unknown = manifest ? JSON.parse(manifest.toString('utf8')).version : undefined;
    return typeof version === 'string' ? version : undefined;
  } catch {
    // A missing or damaged tarball must not break the guide: the caller then shows the specifier as written.
    return undefined;
  }
}

/** For a dependency on a local tarball, the version packed inside it; any other range is returned as is. */
export function resolveRange(range: string, directory: string): string {
  if (!range.startsWith('file:') || !range.endsWith('.tgz')) {
    return range;
  }
  return readVersion(resolve(directory, range.slice('file:'.length))) ?? range;
}
