import { readFileSync } from 'node:fs';
import type { IPageAssets } from './render.ts';

// Each file depends only on the ones before it.
const SCRIPT_ORDER = [
  'strings',
  'names',
  'dom',
  'route',
  'parts',
  'header',
  'pains',
  'stack',
  'diagram',
  'architecture',
];
const LATE_SCRIPTS = ['flows', 'decisions', 'main'];

const IMPORT_STATEMENT = /^import\s[^;]*;\n/gm;
const EXPORTED_NAME = /^export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/gm;
const EXPORT_KEYWORD = /^export\s+(?:\{\};\n)?/gm;

// The policy of the page allows one inline script, so the modules are joined instead of imported.
// Each keeps its own scope: two modules may use the same private name.
export function toScopedScript(source: string): string {
  const names = [...source.matchAll(EXPORTED_NAME)].map((match) => match[1]).join(', ');
  const body = source.replace(IMPORT_STATEMENT, '').replace(EXPORT_KEYWORD, '');
  if (!names) {
    return `(() => {\n${body}})();\n`;
  }
  return `const { ${names} } = (() => {\n${body}return { ${names} };\n})();\n`;
}

export function loadAssets(directory = new URL('./page/', import.meta.url)): IPageAssets {
  const read = (file: string) => readFileSync(new URL(file, directory), 'utf8');
  const modules = [...SCRIPT_ORDER, ...LATE_SCRIPTS].map((name) => toScopedScript(read(`${name}.js`)));
  return { style: read('style.css'), script: `(() => {\n'use strict';\n${modules.join('')}})();` };
}
