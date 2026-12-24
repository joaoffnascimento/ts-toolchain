import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readDecisions } from './decisions.ts';
import { formatIssues } from './issues.ts';
import type { IDecision, IPageData, ITechnology } from './model.ts';
import { type IPageAssets, renderPage } from './render.ts';
import { guideSchema, type IGuide } from './schema.ts';
import { verifyGuide } from './verify.ts';
import { type IWorkspace, readWorkspace } from './workspace.ts';

export const DATA_FILE = 'docs/tech-guide/guide.json';
export const PAGE_FILE = 'docs/tech-guide/index.html';
const STANDARD_URL = 'https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/tech-guide-standard.md';

export type IGuideResult = { readonly html: string } | { readonly problems: ReadonlyArray<string> };

type IParsed = { readonly guide: IGuide } | { readonly problems: ReadonlyArray<string> };

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function parseGuide(root: string): IParsed {
  const path = join(root, DATA_FILE);
  if (!existsSync(path)) {
    return { problems: [`${DATA_FILE} does not exist; write it as described in ${STANDARD_URL}`] };
  }
  try {
    const parsed = guideSchema.safeParse(readJson(path));
    return parsed.success ? { guide: parsed.data } : { problems: formatIssues(parsed.error) };
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return { problems: [`${DATA_FILE} is not valid JSON: ${error.message}`] };
  }
}

function toPageTechnology(entry: IGuide['technologies'][number], workspace: IWorkspace): ITechnology {
  const { packages, versionSource: _source, version, ...rest } = entry;
  return { ...rest, version: version ?? workspace.ranges.get(packages?.[0] ?? '') ?? '' };
}

function toPageData(guide: IGuide, workspace: IWorkspace, decisions: ReadonlyArray<IDecision>): IPageData {
  const { project, pains, flows } = guide;
  const technologies = guide.technologies.map((entry) => toPageTechnology(entry, workspace));
  return { project, pains, technologies, flows, decisions };
}

export function composeGuide(root: string, assets: IPageAssets): IGuideResult {
  const parsed = parseGuide(root);
  if ('problems' in parsed) {
    return parsed;
  }
  const workspace = readWorkspace(root);
  const decisions = readDecisions(root);
  const problems = verifyGuide(parsed.guide, { root, workspace, decisions });
  return problems.length > 0
    ? { problems }
    : { html: renderPage(toPageData(parsed.guide, workspace, decisions), assets) };
}

export function buildGuide(root: string, assets: IPageAssets): ReadonlyArray<string> {
  const result = composeGuide(root, assets);
  if ('problems' in result) {
    return result.problems;
  }
  mkdirSync(dirname(join(root, PAGE_FILE)), { recursive: true });
  writeFileSync(join(root, PAGE_FILE), result.html);
  return [];
}

export function checkGuide(root: string, assets: IPageAssets): ReadonlyArray<string> {
  const result = composeGuide(root, assets);
  if ('problems' in result) {
    return result.problems;
  }
  const path = join(root, PAGE_FILE);
  const isCurrent = existsSync(path) && readFileSync(path, 'utf8') === result.html;
  return isCurrent ? [] : [`${PAGE_FILE} is missing or out of date; run "ts-toolchain tech-guide build" and commit it`];
}
