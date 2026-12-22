// Runs inside the consumer project. Resolving the config also imports every plugin it names, without needing git.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(`${process.cwd()}/package.json`);
const semanticReleaseRequire = createRequire(require.resolve('semantic-release'));
const core = await import(pathToFileURL(semanticReleaseRequire.resolve('@semantic-release/core')).href);

const context = { cwd: process.cwd(), env: process.env, stdout: process.stdout, stderr: process.stderr };
const logger = { log: () => {}, error: () => {}, success: () => {}, warn: () => {} };
const runtimeOptions = { repositoryUrl: 'https://example.invalid/fixture.git' };
const { options, plugins } = await core.resolveConfig(
  { ...context, logger: { ...logger, scope: () => logger } },
  runtimeOptions,
  { buildPlugins: true },
);

process.stdout.write(`branches=${options.branches} plugins=${options.plugins.length} steps=${Object.keys(plugins)}\n`);
