# Changelog

## 2.2.0

Compatible with 2.1.1.

- New: `ts-toolchain --help` and `ts-toolchain --version`.
- New: the format of `docs/tech-guide/guide.json` comes with the package, in `docs/tech-guide-standard.md`.
- Fixed: the message for a missing `guide.json` pointed to a file that the project did not have.
- Fixed: `pnpm verify` failed on a clean clone of this repository.

## 2.1.1

- Fixed: the technology guide shows the version packed inside a tarball dependency (`file:….tgz`) instead of the file path. Run `pnpm docs:guide` once after upgrading; only those cards change.

## 2.1.0

- `technologies[].name` and `alternatives[].name` in the technology guide also accept `{ "en", "pt" }`; the search matches either language. Data with plain names stays valid and renders the same, but the script embedded in the page changed: run `pnpm docs:guide` once after upgrading.

## 2.0.0

Breaking:

- Tests live in `src/__tests__/` and `scripts/__tests__/` (ADR-0018): new default `TEST_GLOBS` covering every code root and level that `test-layout` accepts, `__tests__` left out of coverage and mutation, and Biome relaxes `**/__tests__/**` instead of `**/test/**`.

New:

- `ts-toolchain test-layout` checks the test tree.
- `ts-toolchain tech-guide build|check` generates and verifies the technology guide (ADR-0019).
- Biome ignores the generated `docs/tech-guide/index.html`.
- Zod is a dependency of the package.

## 1.0.0

- Biome base configuration.
- TypeScript configurations: `base`, `node`, `browser`, `core`.
- Vitest, Stryker and Playwright configuration functions.
- Strict defaults, relaxed only by the project: coverage gates of 100% with entry points measured, no Playwright retries, `console` rejected everywhere.
- Shareable commitlint and semantic-release configurations.
- Reusable `mutation` and `release` workflows, a `setup` composite action and a `.gitignore` template (in the repository, not in the package).
