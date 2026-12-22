// Installs the packed tarball in a throwaway project: the only proof that the exports work from node_modules.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { CHECKS, HELPER_FILES, type ICheck } from '../e2e/consumer/checks.ts';
import manifest from '../package.json' with { type: 'json' };

const ROOT = resolve(import.meta.dirname, '..');
const TARBALL = `joaoffnascimento-ts-toolchain-${manifest.version}.tgz`;

interface IRun {
  readonly status: number | null;
  readonly output: string;
}

function run(directory: string, command: ReadonlyArray<string>, input = ''): IRun {
  const [program = '', ...args] = command;
  const env = { ...process.env, CI: '', NO_COLOR: '1', VITEST_MAX_WORKERS: '4' };
  const result = spawnSync(program, args, { cwd: directory, env, input, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

function writeManifest(directory: string): void {
  // The consumer pins the same tool versions this repository develops against.
  const devDependencies = { ...manifest.devDependencies, [manifest.name]: `file:vendor/${TARBALL}` };
  const consumer = { name: 'consumer-fixture', private: true, type: 'module', devDependencies };
  writeFileSync(join(directory, 'package.json'), `${JSON.stringify(consumer, null, 2)}\n`);
}

function copyFixture(directory: string): void {
  cpSync(join(ROOT, 'e2e/consumer/fixture'), directory, { recursive: true });
  // Stored under other names so that this repository's own tools do not pick them up.
  renameSync(join(directory, 'gitignore'), join(directory, '.gitignore'));
  renameSync(join(directory, 'biome.fixture.json'), join(directory, 'biome.json'));
}

function createProject(directory: string): void {
  copyFixture(directory);
  cpSync(join(ROOT, 'e2e/sample-project'), join(directory, 'guide-project'), { recursive: true });
  cpSync(join(ROOT, 'artifacts', TARBALL), join(directory, 'vendor', TARBALL));
  for (const helper of HELPER_FILES) {
    cpSync(join(ROOT, 'e2e/consumer', helper), join(directory, helper));
  }
  writeManifest(directory);
}

function install(directory: string): void {
  const { status, output } = run(directory, ['pnpm', 'install', '--prefer-offline']);
  if (status !== 0) {
    throw new Error(`pnpm install of the tarball failed:\n${output}`);
  }
}

function findProblem(check: ICheck, { status, output }: IRun): string | undefined {
  const hasFailed = status !== 0;
  if (hasFailed !== Boolean(check.shouldFail)) {
    return `exit code ${status}`;
  }
  const missing = (check.output ?? []).filter((text) => !output.includes(text));
  return missing.length > 0 ? `missing in the output: ${missing.join(', ')}` : undefined;
}

type IBackup = ReadonlyArray<readonly [string, string | undefined]>;

// Returns what was there before, so that a check never leaks into the next one.
function arrange(directory: string, check: ICheck): IBackup {
  const paths = [...Object.keys(check.files ?? {}), ...(check.removed ?? [])];
  return paths.map((name) => {
    const path = join(directory, name);
    const previous = existsSync(path) ? readFileSync(path, 'utf8') : undefined;
    const content = check.files?.[name];
    mkdirSync(dirname(path), { recursive: true });
    if (content === undefined) {
      rmSync(path);
    } else {
      writeFileSync(path, content);
    }
    return [path, previous] as const;
  });
}

function restore(backup: IBackup): void {
  for (const [path, previous] of backup) {
    if (previous === undefined) {
      rmSync(path);
    } else {
      writeFileSync(path, previous);
    }
  }
}

function runCheck(directory: string, check: ICheck): boolean {
  const backup = arrange(directory, check);
  const [program = '', ...args] = check.command;
  const binary = program === 'node' ? program : join(directory, 'node_modules/.bin', program);
  const result = run(join(directory, check.cwd ?? ''), [binary, ...args], check.stdin);
  restore(backup);
  const problem = findProblem(check, result);
  process.stdout.write(problem ? `FAIL ${check.name}: ${problem}\n${result.output}\n` : `ok   ${check.name}\n`);
  return problem === undefined;
}

function main(): number {
  if (!existsSync(join(ROOT, 'artifacts', TARBALL))) {
    throw new Error(`artifacts/${TARBALL} is missing: run "pnpm pack:tarball" first.`);
  }
  const directory = mkdtempSync(join(tmpdir(), 'ts-toolchain-consumer-'));
  try {
    createProject(directory);
    install(directory);
    const failures = CHECKS.filter((check) => !runCheck(directory, check));
    process.stdout.write(`${CHECKS.length - failures.length}/${CHECKS.length} consumer checks passed\n`);
    return failures.length === 0 ? 0 : 1;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

process.exitCode = main();
