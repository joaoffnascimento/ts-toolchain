export interface ILevel {
  readonly folder: string;
  readonly suffix: string;
  /** Whether the folders below it must exist in the code root too. */
  readonly isMirrored: boolean;
}

export const DEFAULT_LEVELS: ReadonlyArray<ILevel> = [
  { folder: 'unit', suffix: '.unit.test.ts', isMirrored: true },
  { folder: 'component', suffix: '.component.test.ts', isMirrored: false },
  { folder: 'integration', suffix: '.int.test.ts', isMirrored: true },
];

export const SUPPORT_FOLDERS: ReadonlyArray<string> = ['fakes', 'builders', 'fixtures', 'helpers'];

export class InvalidLevelError extends Error {
  constructor(declaration: string) {
    super(`--level "${declaration}" is invalid. Use <folder>=<suffix>, for example memory=.memory.test.ts.`);
    this.name = 'InvalidLevelError';
  }
}

export function parseLevel(declaration: string): ILevel {
  const [folder, suffix] = declaration.split('=');
  if (!folder || !suffix?.endsWith('.test.ts')) {
    throw new InvalidLevelError(declaration);
  }
  return { folder, suffix, isMirrored: false };
}
