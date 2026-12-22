import type { IName } from '../model.ts';
import type { ELang } from './strings.ts';

export function localizeName(lang: ELang, name: IName): string {
  return typeof name === 'string' ? name : name[lang];
}

/** `term` is compared with both languages, whichever is on screen. */
export function matchesName(name: IName, term: string): boolean {
  const names = typeof name === 'string' ? [name] : [name.en, name.pt];
  return names.some((candidate) => candidate.toLowerCase().includes(term.trim().toLowerCase()));
}
