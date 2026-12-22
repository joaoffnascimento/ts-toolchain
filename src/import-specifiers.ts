// Also covers `export ... from`, `import()`, `require()` and Vitest module mocks, which all break when a file moves.
const SPECIFIER =
  /(\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bvi\.(?:mock|importActual)\s*\(\s*)(['"])([^'"\n]+)\2/g;

export function listSpecifiers(source: string): string[] {
  return [...source.matchAll(SPECIFIER)].map((match) => match[3] ?? '');
}

export function replaceSpecifiers(source: string, replace: (specifier: string) => string): string {
  return source.replace(SPECIFIER, (_whole, ...[lead, quote, specifier]: string[]) => {
    return `${lead}${quote}${replace(specifier ?? '')}${quote}`;
  });
}
