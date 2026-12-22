import { describe, expect, it } from 'vitest';
import { localizeName, matchesName } from '../../../tech-guide/page/names.ts';

const PAIR = { en: 'Fakes over mocks', pt: 'Fakes em vez de mocks' };

describe('localizeName', () => {
  it.each([
    ['en', PAIR.en],
    ['pt', PAIR.pt],
  ] as const)('should show the %s name of a pair', (lang, expected) => {
    expect(localizeName(lang, PAIR)).toBe(expected);
  });

  it('should show a plain name in both languages', () => {
    expect([localizeName('en', 'Fastify'), localizeName('pt', 'Fastify')]).toEqual(['Fastify', 'Fastify']);
  });
});

describe('matchesName', () => {
  it.each(['over', 'EM VEZ ', ''])('should match a pair when the term "%s" is in either language', (term) => {
    expect(matchesName(PAIR, term)).toBe(true);
  });

  it('should not match when the term is in neither language', () => {
    expect(matchesName(PAIR, 'stubs')).toBe(false);
  });
});
