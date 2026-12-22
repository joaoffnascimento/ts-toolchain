import { describe, expect, it } from 'vitest';
import { clamp } from '../../../domain/clamp.ts';

describe('clamp', () => {
  it('should cap the value when it is above the maximum', () => {
    expect(clamp(5, 3)).toBe(3);
  });

  it('should keep the value when it is below the maximum', () => {
    expect(clamp(2, 3)).toBe(2);
  });
});
