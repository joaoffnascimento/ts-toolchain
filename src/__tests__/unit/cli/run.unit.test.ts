import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runCommand } from '../../../cli/run.ts';

const run = (...argv: string[]) => runCommand('/nowhere', argv);

describe('runCommand', () => {
  it.each([[['--help']], [['-h']], [['test-layout', '--help']]])('should print the usage for %j', (argv) => {
    const { exitCode, lines } = run(...argv);

    expect(exitCode).toBe(0);
    expect(lines.join()).toContain('Usage:');
  });

  it.each(['--version', '-v'])('should print the version of the package for %s', (flag) => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));

    expect(run(flag)).toEqual({ exitCode: 0, lines: [version] });
  });

  it.each([[[]], [['unknown']], [['tech-guide', 'unknown']]])('should fail with the usage for %j', (argv) => {
    const { exitCode, lines } = run(...argv);

    expect(exitCode).toBe(1);
    expect(lines.join()).toContain('Usage:');
  });
});
