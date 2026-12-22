import { createHash } from 'node:crypto';
import { readableAccent, textOnAccent } from './accent.ts';
import type { IPageData } from './model.ts';

export interface IPageAssets {
  readonly style: string;
  readonly script: string;
}

// The darkest light surface and the lightest dark surface of page/style.css: passing there passes everywhere.
const LIGHT_SURFACE = '#f3f2ef';
const DARK_SURFACE = '#1f2328';

function hashSource(source: string): string {
  return `'sha256-${createHash('sha256').update(source).digest('base64')}'`;
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return value.replace(/[&<>"]/g, (character) => entities[character] ?? character);
}

// "<" is escaped so that no data can close the script element.
function toDataBlock(data: IPageData): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function buildStyle(style: string, accent: string): string {
  const light = readableAccent(accent, LIGHT_SURFACE);
  const dark = readableAccent(accent, DARK_SURFACE);
  const raw = `--accent:${accent};--on-accent:${textOnAccent(accent)}`;
  return `:root{${raw};--accent-on-light:${light};--accent-on-dark:${dark}}\n${style}`;
}

/** The policy of the page allows exactly the style and script embedded in it. */
export function renderPage(data: IPageData, assets: IPageAssets): string {
  const style = buildStyle(assets.style, data.project.accent);
  const policy = [
    "default-src 'none'",
    `style-src ${hashSource(style)}`,
    `script-src ${hashSource(assets.script)}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(data.project.name)} — Technology guide</title>
<style>${style}</style>
</head>
<body>
<noscript>This guide needs JavaScript. Its content is in docs/tech-guide/guide.json.</noscript>
<script type="application/json" id="guide-data">${toDataBlock(data)}</script>
<script>${assets.script}</script>
</body>
</html>
`;
}
