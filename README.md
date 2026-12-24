# @joaoffnascimento/ts-toolchain

Shared tooling configuration for TypeScript projects on Node.js 26: Biome, TypeScript, Vitest, Stryker, Playwright, commitlint and semantic-release. Configuration only: no runtime code.

Why it exists and what it changes in the earlier decisions: [ADR-0017](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/adr/0017-share-tooling-configuration-through-a-versioned-package.md).

## Entries

| Entry | What it gives | What stays in the project |
|---|---|---|
| `./biome` | Formatter and lint rules | Extra ignored paths, folders where `console` is allowed |
| `./tsconfig/*.json` | `base`, `node`, `browser`, `core` | `include`, `exclude`, local compiler options |
| `./vitest` | `unit`, `component`, `int` projects, coverage, mutation config | Coverage folders and gates, aliases, extra projects |
| `./stryker` | Runner, plugins, thresholds 90/80/70 | What to mutate |
| `./playwright` | Browsers, fake media, reporters, no retries | Servers, ports, timeouts, journeys |
| `./commitlint` | Conventional Commits | Nothing |
| `./release` | semantic-release on `main` with changelog | Nothing |

The tools themselves stay in the project's `devDependencies` (they are optional peer dependencies). The commitlint preset and the semantic-release plugins come with this package.

### Biome

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
  "extends": ["@joaoffnascimento/ts-toolchain/biome"],
  "files": { "includes": ["!vendor", "!spikes"] },
  "overrides": [{ "includes": ["apps/cli/**"], "linter": { "rules": { "suspicious": { "noConsole": "off" } } } }]
}
```

Biome 2.6.11 resolves `extends` by package name. It **concatenates** `files.includes` and `overrides`, so list only your own negations and overrides. Adding `"**"` again re-includes what the base ignores, and Biome reports `noBiomeFirstException`. Paths are relative to the project that extends.

The base allows `console` nowhere: a project opens `scripts/**`, `spikes/**` or CLI folders with its own override. It turns the function size and parameter limits off in tests, e2e and spikes, skips Markdown and generated folders, and honours `.gitignore`.

### TypeScript

```json
{ "extends": "@joaoffnascimento/ts-toolchain/tsconfig/node.json", "include": ["src"] }
```

| File | `lib` | `types` |
|---|---|---|
| `base.json` | ES2024 | none |
| `node.json` | ES2024 | `node` |
| `browser.json` | ES2024, DOM, DOM.Iterable | `vite/client` |
| `core.json` | ES2024 | none: same as `base.json`, so DOM and Node globals do not compile |

All use strict flags, erasable syntax only, `NodeNext` modules and `noEmit`. Projects bundled by Vite may override `module` with `ESNext` and `moduleResolution` with `Bundler`.

### Vitest

```ts
// vitest.config.ts
import { createVitestConfig, ENTRY_POINT_COVERAGE_EXCLUDE, TEST_GLOBS } from '@joaoffnascimento/ts-toolchain/vitest';

export default createVitestConfig({
  include: { unit: [...TEST_GLOBS.unit, 'tools/__tests__/unit/**/*.unit.test.ts'] },
  coverage: {
    include: ['apps/server/src/**/*.ts'],
    exclude: [...ENTRY_POINT_COVERAGE_EXCLUDE, '**/thumbnail.worker.ts'],
    thresholds: { lines: 85, branches: 85, 'apps/server/src/{domain,application}/**': { lines: 95, branches: 95 } },
  },
});
```

```ts
// vitest.mutation.config.ts
import { createMutationVitestConfig } from '@joaoffnascimento/ts-toolchain/vitest';

export default createMutationVitestConfig();
```

- Defaults are strict: gates of **100%** lines and branches, and only `**/__tests__/**`, `**/*.test.ts` and `**/*.d.ts` excluded. A project states a lower gate, and passes `ENTRY_POINT_COVERAGE_EXCLUDE` (`**/main.ts`, `**/configurations/telemetry.ts`) if it does not measure its wiring.
- Each level is read from `__tests__/` under `apps/*/src`, `packages/*/src`, `apps/*/scripts`, `scripts` and `src`: every test `test-layout` accepts is run. `int` tests time out after 30 s.
- `include` **replaces** the globs of a level. `exclude` adds to the defaults; `thresholds` override the global gate and add folder gates.
- `alias` resolves a workspace package to its sources, so Stryker runs the mutated copy. Pass it to both configs.
- `extraProjects` adds levels such as browser mode or memory tests. Set `extends: true` on them.

### Stryker

```js
// stryker.config.mjs
import { createStrykerConfig } from '@joaoffnascimento/ts-toolchain/stryker';

export default createStrykerConfig(['apps/server/src/domain/**/*.ts']);
```

It reads `vitest.mutation.config.ts` and excludes test files. Spread the result to add options such as `ignorePatterns`. Delete `stryker.config.json`: it wins over the `.mjs` file.

### Playwright

```ts
// playwright.config.ts
import { createPlaywrightConfig } from '@joaoffnascimento/ts-toolchain/playwright';
import { defineConfig } from '@playwright/test';

const base = createPlaywrightConfig({
  baseURL: 'http://localhost:8080',
  webServer: { command: 'pnpm start', url: 'http://localhost:8080/health', reuseExistingServer: false },
  chromiumArgs: ['--autoplay-policy=no-user-gesture-required'],
});

export default defineConfig(base, { timeout: 60_000 });
```

- Chromium gets a fake camera and microphone. Firefox (same, through preferences) and WebKit are added when `CI` is set; `hasOtherBrowsers` overrides that condition.
- No retries, because a retry hides a flaky journey. A project that accepts one passes `retries` in the second argument.
- `testDir` is `apps/web/e2e`, `testMatch` is `**/*.e2e.ts`, traces and videos are kept on failure.
- Anything else goes in the second argument of `defineConfig`, which merges projects by name.
- `projects` replaces the default browsers. Build them with `createChromiumProject(extraArgs)`, `createOtherBrowserProjects()` and `FAKE_MEDIA_ARGS`.

### commitlint

```js
// commitlint.config.js
export default { extends: ['@joaoffnascimento/ts-toolchain/commitlint'] };
```

### semantic-release

```json
{ "extends": "@joaoffnascimento/ts-toolchain/release" }
```

## Test tree

```bash
ts-toolchain test-layout [--level <folder>=<suffix>]...
```

Fails, with path and rule, when the tree of [ADR-0018](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/adr/0018-keep-tests-in-a-dedicated-tree.md) is broken: `outside-tree`, `unknown-folder`, `suffix-mismatch`, `support-in-level`, `test-in-support`, `missing-mirror`, `production-import` and `e2e-location`. A level only one project has is declared, for example `--level memory=.memory.test.ts`. Configuration files and `apps/*/e2e/` may import from `__tests__`.

## Technology guide

```bash
ts-toolchain tech-guide build   # writes docs/tech-guide/index.html
ts-toolchain tech-guide check   # fails on invalid data, missing files, unexplained dependencies or a stale page
```

The only file written by hand is `docs/tech-guide/guide.json`; its format is in the [technology guide standard](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/tech-guide-standard.md) ([ADR-0019](https://github.com/joaoffnascimento/ts-toolchain/blob/main/docs/adr/0019-generate-the-technology-guide-from-checked-data.md)). `name` of a technology or of an alternative is a text, or `{ "en", "pt" }` for names that need translating, such as a practice. Each technology has one source: `packages`, `version` with `versionSource`, `platform` or `practice`. The page is one file with no network requests. A complete example is in `e2e/sample-project/`; `pnpm sample:guide` builds it and photographs every view into `artifacts/tech-guide-sample/`.

## Migrate from 1.x

1. Raise the version in `package.json` and run `pnpm install`.
2. Move the tests. From a clone of this repository:

```bash
node scripts/migrate-test-layout.ts <project> --dry-run --map test/support=helpers --map test/contracts=helpers/contracts
```

   Run it again without `--dry-run`. It moves the files and rewrites relative imports. It does **not** fix paths built at run time (`import.meta.url`) or written in configuration: it lists them, together with files it could not place.
3. Update `tsconfig` includes and excludes, extra Vitest levels (`apps/*/src/__tests__/<level>/**`) and Stryker settings. Add `**/__tests__` to `.dockerignore` for production images.
4. Write `docs/tech-guide/guide.json`, then add the scripts:

```json
{
  "test:layout": "ts-toolchain test-layout",
  "docs:guide": "ts-toolchain tech-guide build",
  "docs:guide:check": "ts-toolchain tech-guide check",
  "verify": "pnpm lint && pnpm typecheck && pnpm test:layout && pnpm docs:guide:check && pnpm test:coverage"
}
```

## Outside the package

These files are used from this repository, not from the package.

**GitHub Actions** work only after this repository is pushed to GitHub and tagged `v2`. Until then, keep the workflows each project already has. They have been checked for YAML syntax only and never run.

```yaml
# a job in ci.yml
steps:
  - uses: actions/checkout@v5
  - uses: joaoffnascimento/ts-toolchain/.github/actions/setup@v2
  - run: pnpm verify
```

```yaml
# mutation.yml
on:
  schedule:
    - cron: "0 6 * * 1"
  workflow_dispatch:
jobs:
  stryker:
    uses: joaoffnascimento/ts-toolchain/.github/workflows/mutation.yml@v2
```

```yaml
# release.yml
on:
  workflow_run:
    workflows: [ci]
    branches: [main]
    types: [completed]
permissions:
  contents: write
  issues: write
  pull-requests: write
jobs:
  release:
    if: ${{ github.event.workflow_run.conclusion == 'success' }}
    uses: joaoffnascimento/ts-toolchain/.github/workflows/release.yml@v2
```

**`.gitignore`** has no `extends`: copy [`templates/gitignore.template`](https://github.com/joaoffnascimento/ts-toolchain/blob/main/templates/gitignore.template) and add project lines.

## Install

```bash
pnpm add -D @joaoffnascimento/ts-toolchain
```

It needs Node.js 26. The tools themselves are optional peer dependencies: install the ones whose entry you use, in the versions `package.json` asks for.

`@commitlint/config-conventional`, `@semantic-release/changelog` and `@semantic-release/git` come with the package and can be removed from the project's `devDependencies`.

## Try a version before publishing it

1. Here: `pnpm pack:tarball`.
2. Copy `artifacts/*.tgz` to `vendor/` in the project and depend on it with `file:vendor/<name>.tgz`.
3. In every Dockerfile stage that runs `pnpm install`, add `COPY vendor ./vendor` before it.

## Release a new version and update consumers

1. Change the code, bump `version` in `package.json`, add a `CHANGELOG.md` entry. **Never repack a version a project already uses**: its lockfile pins the tarball's checksum.
2. Run the gate below.
3. Tag the repository (`v2.x.y`) and move the `v2` tag that the workflows are referenced by.
4. Publish it: `pnpm publish`, which runs the gate again.
5. In each project: raise the version, run `pnpm install` and `pnpm verify`.

A Biome upgrade is a new version here, because the peer dependency is exact.

## Development

```bash
pnpm install
pnpm verify          # lint with this base, type check, test layout, unit tests
pnpm pack:tarball    # builds dist/ and writes artifacts/*.tgz
pnpm test:consumer   # installs the tarball in a temporary project and runs every tool
```

## License

MIT
