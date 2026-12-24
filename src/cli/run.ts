import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { loadAssets } from '../tech-guide/assets.ts';
import { buildGuide, checkGuide, PAGE_FILE } from '../tech-guide/index.ts';
import { checkTestLayout, parseLevel } from '../test-layout/index.ts';

export interface IOutcome {
  readonly exitCode: number;
  readonly lines: ReadonlyArray<string>;
}

const USAGE = `Usage:
  ts-toolchain test-layout [--level <folder>=<suffix>]...
  ts-toolchain tech-guide build|check
  ts-toolchain --help | --version`;

// The manifest sits at the package root, two folders above this file in src/ and in dist/ alike.
function readOwnVersion(): string {
  return JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
}

function toOutcome(problems: ReadonlyArray<string>, success: string): IOutcome {
  if (problems.length === 0) {
    return { exitCode: 0, lines: [success] };
  }
  return { exitCode: 1, lines: [...problems, `${problems.length} problem(s) found`] };
}

function runTestLayout(root: string, args: string[]): IOutcome {
  const { values } = parseArgs({ args, options: { level: { type: 'string', multiple: true } } });
  const violations = checkTestLayout(root, (values.level ?? []).map(parseLevel));
  const problems = violations.map((found) => `${found.path}  [${found.rule}] ${found.message}`);
  return toOutcome(problems, 'test layout ok');
}

function runTechGuide(root: string, action: string | undefined): IOutcome {
  if (action === 'build') {
    return toOutcome(buildGuide(root, loadAssets()), `wrote ${PAGE_FILE}`);
  }
  if (action === 'check') {
    return toOutcome(checkGuide(root, loadAssets()), 'technology guide ok');
  }
  return { exitCode: 1, lines: [USAGE] };
}

export function runCommand(root: string, argv: ReadonlyArray<string>): IOutcome {
  const [command, ...args] = argv;
  if (argv.includes('--help') || argv.includes('-h')) {
    return { exitCode: 0, lines: [USAGE] };
  }
  if (command === '--version' || command === '-v') {
    return { exitCode: 0, lines: [readOwnVersion()] };
  }
  if (command === 'test-layout') {
    return runTestLayout(root, args);
  }
  if (command === 'tech-guide') {
    return runTechGuide(root, args[0]);
  }
  return { exitCode: 1, lines: [USAGE] };
}
