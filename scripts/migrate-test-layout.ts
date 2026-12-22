// One-off migration to the test tree of ADR-0018. Run it with --dry-run first.
import { parseArgs } from 'node:util';
import { type IMigration, migrateTestLayout } from './lib/migration.ts';

const USAGE =
  'Usage: node scripts/migrate-test-layout.ts <project> [--dry-run] [--map <from>=<folder in __tests__>]...';

function toPair(entry: string): readonly [string, string] {
  const [from = '', to = ''] = entry.split('=');
  if (!from || !to) {
    throw new TypeError(`--map "${entry}" is invalid. ${USAGE}`);
  }
  return [from.replace(/\/$/, ''), to.replace(/\/$/, '')];
}

function section(title: string, lines: ReadonlyArray<string>): string {
  const body = lines.length > 0 ? lines.map((line) => `  ${line}`).join('\n') : '  none';
  return `${title} (${lines.length})\n${body}\n`;
}

function report(migration: IMigration, isDryRun: boolean): string {
  const moves = migration.moves.map((move) => `${move.from} -> ${move.to}`);
  const review = migration.review.map((entry) => `${entry.path}:${entry.line}  ${entry.text}`);
  return [
    isDryRun ? 'DRY RUN: nothing was written.\n' : '',
    section('Moved', moves),
    section('Files with rewritten imports', migration.rewritten),
    section('Undecided: choose a destination with --map, or move by hand', migration.undecided),
    section('Review by hand: run-time and configuration paths', review),
    section('Levels to declare in test:layout and Vitest', migration.levels),
  ].join('\n');
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'dry-run': { type: 'boolean', default: false }, map: { type: 'string', multiple: true } },
});
const [project] = positionals;
if (!project) {
  throw new TypeError(USAGE);
}
const options = { isDryRun: values['dry-run'], mapping: (values.map ?? []).map(toPair) };
process.stdout.write(report(migrateTestLayout(project, options), options.isDryRun));
