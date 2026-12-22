export interface ICheck {
  readonly name: string;
  readonly command: ReadonlyArray<string>;
  /** Files written for this check only, to prove that a rule rejects what it should. */
  readonly files?: Readonly<Record<string, string>>;
  readonly removed?: ReadonlyArray<string>;
  readonly cwd?: string;
  readonly stdin?: string;
  readonly shouldFail?: boolean;
  readonly output?: ReadonlyArray<string>;
}

const RULE_VIOLATIONS = `export function broken(a: any, b: number, c: number, d: number): number {
  if (a) return b;
  console.log(a!);
  return c + d;
}
`;

const LONG_FUNCTION = `export function long(a: number, b: number, c: number, d: number): number {
  let total = a + b + c + d;
${'  total += 1;\n'.repeat(20)}  return total;
}
`;

const RELEASE_CHECK = 'load-release-config.ts';

const biomeChecks: ICheck[] = [
  { name: 'biome ci accepts the fixture', command: ['biome', 'ci', '.'] },
  {
    name: 'biome ci rejects rule violations',
    command: ['biome', 'ci', '.'],
    files: { 'apps/server/src/broken.ts': RULE_VIOLATIONS, 'apps/server/src/long.ts': LONG_FUNCTION },
    shouldFail: true,
    output: [
      'noExplicitAny',
      'useBlockStatements',
      'noConsole',
      'noNonNullAssertion',
      'useMaxParams',
      'noExcessiveLinesPerFunction',
    ],
  },
  {
    name: 'biome ci rejects console in scripts until the project allows it',
    command: ['biome', 'ci', '.'],
    files: { 'scripts/print.ts': "console.log('not allowed by the base');\n" },
    shouldFail: true,
    output: ['noConsole'],
  },
  {
    name: 'biome ci relaxes size limits in tests',
    command: ['biome', 'ci', '.'],
    files: { 'apps/server/src/__tests__/helpers/long.ts': LONG_FUNCTION },
  },
];

const MISPLACED_FILES = {
  'apps/server/src/domain/clamp.unit.test.ts': '',
  'apps/server/src/__tests__/contracts/clock.contract.ts': '',
  'apps/server/src/__tests__/unit/domain/clamp.int.test.ts': '',
  'apps/server/src/__tests__/component/harness.ts': '',
  'apps/server/src/__tests__/builders/clamp.unit.test.ts': '',
  'apps/server/src/__tests__/unit/gone/clamp.unit.test.ts': '',
  'apps/server/src/leak.ts': "export * from './__tests__/component/clamp.component.test.ts';\n",
  'apps/server/src/journey.e2e.ts': '',
};

const layoutChecks: ICheck[] = [
  {
    name: 'test-layout accepts the fixture tree',
    command: ['ts-toolchain', 'test-layout'],
    output: ['test layout ok'],
  },
  {
    name: 'test-layout reports every kind of violation',
    command: ['ts-toolchain', 'test-layout'],
    files: MISPLACED_FILES,
    shouldFail: true,
    output: [
      'outside-tree',
      'unknown-folder',
      'suffix-mismatch',
      'support-in-level',
      'test-in-support',
      'missing-mirror',
      'production-import',
      'e2e-location',
    ],
  },
];

const GUIDE_PROJECT = 'guide-project';
const GUIDE_CHECK = ['ts-toolchain', 'tech-guide', 'check'];
const UNEXPLAINED = '{ "name": "@trailnotes/server", "dependencies": { "left-pad": "1.0.0" } }\n';

const guideChecks: ICheck[] = [
  { name: 'tech-guide builds the page', command: ['ts-toolchain', 'tech-guide', 'build'], cwd: GUIDE_PROJECT },
  { name: 'tech-guide check passes after a build', command: GUIDE_CHECK, cwd: GUIDE_PROJECT },
  {
    name: 'tech-guide check fails on a cited file that does not exist',
    command: GUIDE_CHECK,
    cwd: GUIDE_PROJECT,
    removed: ['guide-project/apps/server/src/main.ts'],
    shouldFail: true,
    output: ['is not a file of the project'],
  },
  {
    name: 'tech-guide check fails on an unexplained dependency',
    command: GUIDE_CHECK,
    cwd: GUIDE_PROJECT,
    files: { 'guide-project/apps/server/package.json': UNEXPLAINED },
    shouldFail: true,
    output: ['dependency "left-pad" is unexplained'],
  },
  {
    name: 'tech-guide check fails on an outdated page',
    command: GUIDE_CHECK,
    cwd: GUIDE_PROJECT,
    files: { 'guide-project/docs/tech-guide/index.html': 'stale' },
    shouldFail: true,
    output: ['out of date'],
  },
  {
    name: 'biome ci leaves the generated page alone',
    command: ['biome', 'ci', '.'],
    files: { 'docs/tech-guide/index.html': '<!doctype html><html><body><script>var a=1</script></body></html>' },
  },
];

const typeChecks: ICheck[] = [
  { name: 'tsc node', command: ['tsc', '--noEmit', '-p', 'tsconfig.json'] },
  { name: 'tsc browser', command: ['tsc', '--noEmit', '-p', 'apps/web/tsconfig.json'] },
  { name: 'tsc core', command: ['tsc', '--noEmit', '-p', 'apps/web/tsconfig.core.json'] },
  {
    name: 'tsc core rejects DOM and Node globals',
    command: ['tsc', '--noEmit', '-p', 'apps/web/tsconfig.core.json'],
    files: { 'apps/web/src/core/leak.ts': 'export const leak = [document.title, process.pid];\n' },
    shouldFail: true,
    output: ["Cannot find name 'document'", "Cannot find name 'process'"],
  },
];

const toolChecks: ICheck[] = [
  {
    name: 'vitest runs the three levels with coverage',
    command: ['vitest', 'run', '--coverage', '--reporter=verbose'],
    output: ['|unit|', '|component|', '|int|'],
  },
  {
    name: 'vitest measures entry points against the 100% default',
    command: ['vitest', 'run', '--coverage'],
    files: { 'apps/server/src/main.ts': 'export function start(): number {\n  return 8080;\n}\n' },
    shouldFail: true,
    output: ['does not meet global threshold', 'main.ts'],
  },
  { name: 'vitest mutation config', command: ['vitest', 'run', '-c', 'vitest.mutation.config.ts'] },
  { name: 'stryker dry run', command: ['stryker', 'run', '--dryRunOnly'], output: ['Initial test run succeeded'] },
  { name: 'playwright loads the config', command: ['playwright', 'test', '--list'], output: ['[chromium]'] },
  { name: 'commitlint accepts a conventional message', command: ['commitlint'], stdin: 'feat: add clamp\n' },
  {
    name: 'commitlint rejects a free-form message',
    command: ['commitlint'],
    stdin: 'added some stuff\n',
    shouldFail: true,
    output: ['type-empty'],
  },
  {
    name: 'semantic-release loads config and plugins',
    command: ['node', RELEASE_CHECK],
    output: ['branches=main', 'plugins=5'],
  },
];

export const CHECKS: ReadonlyArray<ICheck> = [
  ...biomeChecks,
  ...layoutChecks,
  ...guideChecks,
  ...typeChecks,
  ...toolChecks,
];
export const HELPER_FILES: ReadonlyArray<string> = [RELEASE_CHECK];
