import { describe, expect, it } from 'vitest';
import { contrast, readableAccent, textOnAccent } from '../../../tech-guide/accent.ts';

const ACCENTS = ['#ff8c00', '#5eead4', '#0b2a6f'];
// The surfaces of the two themes with the least contrast left for text.
const BACKGROUNDS = ['#f3f2ef', '#1f2328'];
const CASES = ACCENTS.flatMap((accent) => BACKGROUNDS.map((background) => [accent, background] as const));

describe('readableAccent', () => {
  it.each(CASES)('should reach 4.5:1 for %s on %s', (accent, background) => {
    expect(contrast(readableAccent(accent, background), background)).toBeGreaterThanOrEqual(4.5);
  });

  it('should keep the accent when it is already readable', () => {
    expect(readableAccent('#0b2a6f', '#f3f2ef')).toBe('#0b2a6f');
  });
});

describe('textOnAccent', () => {
  it.each(ACCENTS)('should reach 4.5:1 on a label filled with %s', (accent) => {
    expect(contrast(textOnAccent(accent), accent)).toBeGreaterThanOrEqual(4.5);
  });
});
