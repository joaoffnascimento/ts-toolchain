#!/usr/bin/env node
import { runCommand } from './run.ts';

try {
  const { exitCode, lines } = runCommand(process.cwd(), process.argv.slice(2));
  const stream = exitCode === 0 ? process.stdout : process.stderr;
  stream.write(`${lines.join('\n')}\n`);
  process.exitCode = exitCode;
} catch (error) {
  process.stderr.write(`ts-toolchain: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
