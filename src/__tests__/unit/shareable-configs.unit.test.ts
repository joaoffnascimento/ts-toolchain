import { describe, expect, it } from 'vitest';
import manifest from '../../../package.json' with { type: 'json' };
import commitlint from '../../commitlint/index.ts';
import release from '../../release/index.ts';

const dependencies = Object.keys(manifest.dependencies);

describe('shareable configs', () => {
  it('should ship every commitlint preset as a dependency when it is referenced', () => {
    expect(dependencies).toEqual(expect.arrayContaining(commitlint.extends));
  });

  it('should ship every release plugin as a dependency when it is referenced', () => {
    const plugins = release.plugins.map((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin));

    expect(dependencies).toEqual(expect.arrayContaining(plugins));
  });
});
