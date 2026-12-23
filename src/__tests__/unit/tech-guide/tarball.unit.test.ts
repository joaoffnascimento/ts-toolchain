import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveRange } from '../../../tech-guide/tarball.ts';
import { readWorkspace } from '../../../tech-guide/workspace.ts';
import { createTempProject, removeTempProjects } from '../../helpers/temp-project.ts';

function tarEntry(name: string, body: string): Buffer {
  const header = Buffer.alloc(512);
  header.write(name, 0);
  header.write(Buffer.byteLength(body).toString(8).padStart(11, '0'), 124);
  const content = Buffer.alloc(Math.ceil(Buffer.byteLength(body) / 512) * 512);
  content.write(body);
  return Buffer.concat([header, content]);
}

/** A project with one tarball in vendor/, holding the given files. */
function projectWith(entries: Record<string, string>, files: Record<string, string> = {}): string {
  const root = createTempProject({ 'vendor/.keep': '', ...files });
  const archive = Buffer.concat(Object.entries(entries).map(([name, body]) => tarEntry(name, body)));
  writeFileSync(join(root, 'vendor/kit-9.9.9.tgz'), gzipSync(Buffer.concat([archive, Buffer.alloc(1024)])));
  return root;
}

const PACKED = { 'package/LICENSE': 'x'.repeat(600), 'package/package.json': '{ "version": "0.3.0" }' };

afterEach(removeTempProjects);

describe('resolveRange', () => {
  it('should give the version packed inside the tarball, whatever its name says', () => {
    const root = projectWith(PACKED);

    expect(resolveRange('file:vendor/kit-9.9.9.tgz', root)).toBe('0.3.0');
  });

  it.each([
    ['there is no manifest inside', { 'package/index.js': '' }],
    ['the manifest has no version', { 'package/package.json': '{ "name": "kit" }' }],
    ['the manifest is not JSON', { 'package/package.json': '{' }],
  ])('should keep the specifier when %s', (_label, entries) => {
    const root = projectWith(entries);

    expect(resolveRange('file:vendor/kit-9.9.9.tgz', root)).toBe('file:vendor/kit-9.9.9.tgz');
  });

  it.each(['file:vendor/gone-1.0.0.tgz', 'file:vendor/.keep', 'file:../kit', '^1.2.3', 'workspace:*'])(
    'should keep %s as written',
    (range) => {
      const root = projectWith(PACKED);

      expect(resolveRange(range, root)).toBe(range);
    },
  );
});

describe('readWorkspace', () => {
  it('should resolve a tarball from the folder of the manifest that declares it', () => {
    const root = projectWith(PACKED, {
      'package.json': '{ "devDependencies": { "tool": "^2.0.0" } }',
      'apps/web/package.json': '{ "dependencies": { "kit": "file:../../vendor/kit-9.9.9.tgz" } }',
    });

    const { ranges } = readWorkspace(root);

    expect([ranges.get('kit'), ranges.get('tool')]).toEqual(['0.3.0', '^2.0.0']);
  });
});
