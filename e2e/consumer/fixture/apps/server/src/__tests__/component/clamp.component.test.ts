import { describe, expect, it } from 'vitest';
import { clamp } from '../../domain/clamp.ts';

describe('clamp as a component', () => {
  it('should be reachable from the component level', () => {
    expect(clamp(1, 1)).toBe(1);
  });
});
