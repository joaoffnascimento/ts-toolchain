# ADR-0017: Share tooling configuration through a versioned package

- **Status:** Accepted
- **Date:** 2026-12-22
- **Scope:** shared

## Context

ADR-0004 keeps one repository per project and accepts that shared tooling is repeated in seven of them, aligned by the `templates/repo` folder of the planning kit. A template is copied once: after the seven projects were implemented in parallel, `biome.json`, `vitest.config.ts`, `stryker.config.json`, `playwright.config.ts`, `ci.yml` and `.gitignore` had seven different versions each. Only `tsconfig.base.json`, `commitlint.config.js`, `.releaserc.json` and two workflows were still identical. Most differences were not decisions: ignore lists, reporters and file names had drifted.

Node.js does not strip types inside `node_modules` (ADR-0002), and nothing can be pushed or published yet.

## Decision

- A separate repository holds one package, `@joaoffnascimento/ts-toolchain`, with **configuration only**. Runtime code (errors, telemetry, server) stays in each project.
- Each project consumes it as a dev dependency, first from a committed tarball in `vendor/`, later from the npm registry. A project's configuration files extend or call the package and declare only what is its own.
- The package ships JSON and JavaScript with type declarations. It is written in TypeScript and emitted with `tsc`, not bundled: there is nothing to bundle in a set of small configuration modules. This is the published-code exception of ADR-0002.
- Tools are optional peer dependencies, so each project still pins and runs them. Presets and plugins that the shared configurations name are dependencies of the package. Biome is pinned exactly, because a new version can change what `recommended` enables.
- Reusable workflows and a composite action live in the same repository, outside the package.
- A consumer test installs the tarball in a temporary project and runs every tool against it.

This **replaces** the trade-off of ADR-0004 that shared tooling is repeated and kept aligned by the template; the rest of ADR-0004 stands. It also changes where the `biome.json` of ADR-0011 comes from. The gates of ADR-0008 and ADR-0012 do not change.

## Consequences

**Positive**
- A rule changes in one place and reaches a project through an explicit version bump.
- Differences between projects become visible: whatever is left in a project's files is its own.

**Negative / trade-offs**
- One more repository to version. Until publication, each project carries a binary tarball.
- A reviewer of one project has to follow a dependency to read the full rules.
- Each project's repository is no longer self-contained for tooling.
- Dockerfiles must copy `vendor/` before installing.

## Alternatives considered

| Option | Why not |
|---|---|
| Keep copying from `templates/repo` | It is what produced the drift |
| Git submodule | Couples checkouts and CI to submodule state, with no version contract |
| One monorepo for all seven | Rejected by ADR-0004 |
| Publish to npm right away | Publishing needs the author's explicit approval |
| Several packages, one per tool | Seven versions to coordinate for one consumer profile |
| JavaScript with JSDoc, no build | Possible, but TypeScript is the standard of these projects and `tsc` is the only extra step |

## References

- ADR-0002, ADR-0004, ADR-0008, ADR-0011, ADR-0012
