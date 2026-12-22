import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { IDecision } from './model.ts';

const DECISION_FILE = /^(\d{4})-.+\.md$/;
const TEMPLATE_ID = '0000';

function readDecision(directory: string, file: string): IDecision {
  const source = readFileSync(join(directory, file), 'utf8');
  const heading = /^# (?:ADR-\d{4}:\s*)?(.+)$/m.exec(source)?.[1]?.trim();
  const status = /^[-*\s]*\**Status:?\**:?\s*(.+)$/im.exec(source)?.[1]?.replaceAll('*', '').trim();
  return { id: file.slice(0, 4), title: heading ?? file, status: status ?? '', file };
}

export function readDecisions(root: string): IDecision[] {
  const directory = join(root, 'docs/adr');
  if (!existsSync(directory)) {
    return [];
  }
  return readdirSync(directory)
    .filter((file) => DECISION_FILE.test(file) && !file.startsWith(TEMPLATE_ID))
    .sort()
    .map((file) => readDecision(directory, file));
}
