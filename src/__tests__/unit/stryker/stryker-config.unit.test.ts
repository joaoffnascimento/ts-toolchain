import { describe, expect, it } from 'vitest';
import { createStrykerConfig } from '../../../stryker/index.ts';

describe('createStrykerConfig', () => {
  it('should exclude tests from the mutated files when the project gives its globs', () => {
    const config = createStrykerConfig(['apps/server/src/domain/**/*.ts']);

    expect(config.mutate).toEqual(['apps/server/src/domain/**/*.ts', '!**/__tests__/**', '!**/*.test.ts']);
  });

  it('should gate the score at 90/80/70 when created', () => {
    const config = createStrykerConfig([]);

    expect(config.thresholds).toEqual({ high: 90, low: 80, break: 70 });
  });

  it('should name the Vitest runner plugin explicitly when created', () => {
    const config = createStrykerConfig([]);

    expect(config.plugins).toEqual(['@stryker-mutator/vitest-runner']);
  });
});
