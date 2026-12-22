# ADR-0018: Keep tests in a dedicated tree inside each package

- **Status:** Accepted
- **Date:** 2026-12-22
- **Scope:** shared

## Context

ADR-0008 defines the test levels. The first layout put unit and integration tests next to the file they cover and component tests in `test/component`. After the seven projects were implemented, a source folder held, on average, as many test files as production files (50 to 74 co-located test files per project). Reading a use case folder meant skipping every second file, the levels lived in two different places, and test support code (fakes, builders, fixtures) had no single home.

## Decision

Every workspace package keeps all of its tests under `src/__tests__/`, in one fixed shape:

```text
apps/server/src/
  application/use-cases/uploads/start-upload.use-case.ts
  adapters/out/s3/s3-file-storage.adapter.ts
  __tests__/
    unit/application/use-cases/uploads/start-upload.use-case.unit.test.ts
    component/uploads.component.test.ts
    integration/adapters/out/s3/s3-file-storage.adapter.int.test.ts
    fakes/        in-memory implementations of ports used only by tests
    builders/     test data builders
    fixtures/     static data
    helpers/      shared setup
apps/web/e2e/upload-drag-and-drop.e2e.ts
```

- One folder per level (`unit`, `component`, `integration`, plus a level only one project has, such as `memory` or `browser`). The file suffix matches the folder: `.unit.test.ts`, `.component.test.ts`, `.int.test.ts`.
- Under `unit/` and `integration/` the folders mirror `src/`: the test of `src/a/b/c.ts` is `src/__tests__/unit/a/b/c.unit.test.ts`. A test about a whole folder sits in the mirror of that folder.
- Support code lives in `fakes/`, `builders/`, `fixtures/` or `helpers/`, never under a level folder and never with a `.test.ts` suffix.
- Production code never imports from `__tests__`, and neither do scripts. An in-memory adapter that the composition root can select at run time is production code and stays in `adapters/out/`. Configuration files and end-to-end journeys may import test support.
- Tests of scripts follow the same shape under `scripts/__tests__/`.
- End-to-end journeys stay in `apps/web/e2e/`: they drive the built application from outside and were never mixed with the source.
- `__tests__` is excluded from coverage, from mutation and from the production image.
- A check that is part of `pnpm verify` fails when a test file is outside the tree, when a suffix does not match its level folder, when a mirrored folder does not exist in `src/`, or when production code imports from `__tests__`. The check and the default globs come from the shared tooling package (ADR-0017).

This **replaces** section 5 of the testing strategy (tests next to the code). Levels, doubles, gates and commands of ADR-0008 do not change.

## Consequences

**Positive**
- A source folder shows only production code; the hexagon is readable at a glance.
- One place per level and one place for support code, the same in the seven projects.
- The layout is enforced by a command, not by review.

**Negative / trade-offs**
- A test is no longer one click away from its subject; the mirrored path is the link.
- Renaming or moving a source file means moving its test by hand; the check catches the folder, not the file name.
- Relative imports in tests are longer.

## Alternatives considered

| Option | Why not |
|---|---|
| Keep tests next to the code | It is what made source folders hard to read |
| A top-level `test/` folder per package, outside `src/` | Longer imports, a second TypeScript root, and component tests would still need a rule of their own |
| One `__tests__` folder next to each source folder | Still scatters tests through the tree and gives support code no home |

## References

- ADR-0008, ADR-0017
- `docs/testing-strategy.md`, section 5
