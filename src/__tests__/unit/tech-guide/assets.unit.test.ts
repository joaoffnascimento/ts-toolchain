import { describe, expect, it } from 'vitest';
import { toScopedScript } from '../../../tech-guide/assets.ts';

describe('toScopedScript', () => {
  it('should expose the exports and keep the rest private', () => {
    const source =
      "import { a } from './a.js';\nconst hidden = 1;\nexport function read() {\n  return a + hidden;\n}\n";

    expect(toScopedScript(source)).toBe(
      'const { read } = (() => {\nconst hidden = 1;\nfunction read() {\n  return a + hidden;\n}\nreturn { read };\n})();\n',
    );
  });

  it('should only isolate a module when it exports nothing', () => {
    expect(toScopedScript('export {};\nstart();\n')).toBe('(() => {\nstart();\n})();\n');
  });
});
