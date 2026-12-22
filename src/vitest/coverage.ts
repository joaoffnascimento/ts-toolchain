interface IThreshold {
  readonly lines?: number;
  readonly branches?: number;
}

export interface ICoverageThresholds {
  readonly [glob: string]: number | IThreshold | undefined;
  readonly lines?: number;
  readonly branches?: number;
}

export interface ICoverageOptions {
  readonly include: ReadonlyArray<string>;
  /** Added to the default exclusions, never replacing them. */
  readonly exclude?: ReadonlyArray<string>;
  readonly thresholds?: ICoverageThresholds;
}

export const DEFAULT_COVERAGE_EXCLUDE: ReadonlyArray<string> = ['**/__tests__/**', '**/*.test.ts', '**/*.d.ts'];

/** Process wiring. Measured unless the project passes this in `exclude`. */
export const ENTRY_POINT_COVERAGE_EXCLUDE: ReadonlyArray<string> = ['**/main.ts', '**/configurations/telemetry.ts'];

// The strictest gate any project uses, so that forgetting to declare one fails instead of lowering it.
export const DEFAULT_COVERAGE_THRESHOLDS = { lines: 100, branches: 100 } as const;

export function createCoverageConfig(options: ICoverageOptions) {
  return {
    provider: 'v8' as const,
    include: [...options.include],
    exclude: [...DEFAULT_COVERAGE_EXCLUDE, ...(options.exclude ?? [])],
    // json-summary is what the CI workflow publishes in the run summary.
    reporter: ['text', 'json-summary', 'html'],
    thresholds: { ...DEFAULT_COVERAGE_THRESHOLDS, ...options.thresholds },
  };
}
