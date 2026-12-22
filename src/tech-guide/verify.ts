import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import type { IDecision } from './model.ts';
import type { IGuide } from './schema.ts';
import type { IWorkspace } from './workspace.ts';

export interface IProject {
  readonly root: string;
  readonly workspace: IWorkspace;
  readonly decisions: ReadonlyArray<IDecision>;
}

type ITechnologyEntry = IGuide['technologies'][number];

function isProjectFile(root: string, path: string): boolean {
  const target = resolve(root, path);
  const isInside = !isAbsolute(path) && !relative(root, target).startsWith('..');
  return isInside && existsSync(target) && statSync(target).isFile();
}

function checkEvidence(root: string, label: string, paths: ReadonlyArray<string>): string[] {
  return paths
    .filter((path) => !isProjectFile(root, path))
    .map((path) => `${label}.evidence: "${path}" is not a file of the project; fix the path or cite another file`);
}

function checkUniqueIds(label: string, items: ReadonlyArray<{ id: string }>): string[] {
  const ids = items.map((item) => item.id);
  const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
  return [...new Set(repeated)].map((id) => `${label}: id "${id}" is repeated; rename one of them`);
}

function checkReferences(guide: IGuide): string[] {
  const known = new Set(guide.technologies.map((technology) => technology.id));
  const references = [
    ...guide.pains.flatMap((pain) => pain.solvedBy.map((id) => [`pains.${pain.id}.solvedBy`, id] as const)),
    ...guide.flows.flatMap((flow) => {
      return flow.steps.flatMap((step) => step.technologies.map((id) => [`flows.${flow.id}`, id] as const));
    }),
  ];
  return references
    .filter(([, id]) => !known.has(id))
    .map(([label, id]) => `${label}: technology "${id}" is not defined; add it or fix the id`);
}

function checkVersion(technology: ITechnologyEntry, project: IProject): string[] {
  const label = `technologies.${technology.id}`;
  if (technology.packages) {
    return technology.packages
      .filter((name) => !project.workspace.ranges.has(name))
      .map((name) => `${label}.packages: "${name}" is in no package.json of the workspace; remove it or fix the name`);
  }
  if (technology.platform || technology.practice) {
    return [];
  }
  const source = technology.versionSource ?? '';
  const isBacked = isProjectFile(project.root, source);
  if (isBacked && readFileSync(join(project.root, source), 'utf8').includes(technology.version ?? '')) {
    return [];
  }
  return [`${label}.versionSource: "${source}" does not contain "${technology.version}"; point to the file that does`];
}

function checkTechnology(technology: ITechnologyEntry, project: IProject): string[] {
  const known = new Set(project.decisions.map((decision) => decision.id));
  const missing = technology.adrs
    .filter((id) => !known.has(id))
    .map((id) => `technologies.${technology.id}.adrs: ADR ${id} is not in docs/adr; fix the number`);
  const label = `technologies.${technology.id}`;
  return [...checkEvidence(project.root, label, technology.evidence), ...checkVersion(technology, project), ...missing];
}

function checkCoveredDependencies(guide: IGuide, project: IProject): string[] {
  const explained = new Set([
    ...guide.technologies.flatMap((technology) => technology.packages ?? []),
    ...guide.uncovered.map((entry) => entry.package),
  ]);
  return project.workspace.production
    .filter((name) => !explained.has(name))
    .map((name) => `dependency "${name}" is unexplained; add it to a technology's "packages" or to "uncovered"`);
}

export function verifyGuide(guide: IGuide, project: IProject): string[] {
  return [
    ...checkUniqueIds('pains', guide.pains),
    ...checkUniqueIds('technologies', guide.technologies),
    ...checkUniqueIds('flows', guide.flows),
    ...checkReferences(guide),
    ...guide.pains.flatMap((pain) => checkEvidence(project.root, `pains.${pain.id}`, pain.evidence)),
    ...guide.technologies.flatMap((technology) => checkTechnology(technology, project)),
    ...checkCoveredDependencies(guide, project),
  ];
}
