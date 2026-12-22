import { describe, expect, it } from 'vitest';
import { readClock } from '../../../../adapters/out/system-clock.ts';

describe('system clock', () => {
  it('should report a time after the epoch', () => {
    expect(readClock()).toBeGreaterThan(0);
  });
});
