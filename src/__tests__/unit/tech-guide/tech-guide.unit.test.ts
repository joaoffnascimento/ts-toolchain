import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { buildGuide, checkGuide, composeGuide, DATA_FILE, PAGE_FILE } from '../../../tech-guide/index.ts';
import { createTempProject, removeTempProjects } from '../../helpers/temp-project.ts';

const SAMPLE = fileURLToPath(new URL('../../../../e2e/sample-project', import.meta.url));
const ASSETS = { style: 'body{}', script: 'void 0;' };

type IRecord = Record<string, unknown>;
type IEditableGuide = IRecord & { technologies: IRecord[]; pains: IRecord[]; uncovered: IRecord[] };

function createSample(edit: (guide: IEditableGuide) => void = () => {}): string {
  const root = createTempProject({});
  cpSync(SAMPLE, root, { recursive: true });
  const guide = JSON.parse(readFileSync(join(root, DATA_FILE), 'utf8'));
  edit(guide);
  writeFileSync(join(root, DATA_FILE), JSON.stringify(guide));
  return root;
}

function problemsOf(edit: (guide: IEditableGuide) => void): string {
  const result = composeGuide(createSample(edit), ASSETS);
  return 'problems' in result ? result.problems.join('\n') : '';
}

function htmlOf(root: string): string {
  const result = composeGuide(root, ASSETS);
  return 'html' in result ? result.html : '';
}

function reverseKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(reverseKeys);
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([key, entry]) => [key, reverseKeys(entry)]),
  );
}

afterEach(removeTempProjects);

describe('composeGuide', () => {
  it('should render the sample project without problems', () => {
    expect(htmlOf(createSample())).toContain('<title>Trailnotes');
  });

  it('should render the same page when the data is reordered and reformatted', () => {
    const root = createSample();
    const original = htmlOf(root);
    const data = JSON.parse(readFileSync(join(root, DATA_FILE), 'utf8'));

    writeFileSync(join(root, DATA_FILE), JSON.stringify(reverseKeys(data), null, 4));

    expect(htmlOf(root)).toBe(original);
  });

  it('should keep data from closing the script element', () => {
    const root = createSample((guide) => {
      Object.assign(guide.technologies[0] ?? {}, { name: '</script><b>' });
    });

    expect(htmlOf(root)).toContain('\\u003c/script>\\u003cb>');
  });

  it.each([
    ['none', { packages: undefined }],
    ['two', { platform: 'node' }],
    ['a second', { practice: true }],
    ['half of one', { versionSource: '.nvmrc' }],
  ])('should reject a technology when it has %s source', (_label, change) => {
    const problems = problemsOf((guide) => {
      Object.assign(guide.technologies[3] ?? {}, change);
    });

    expect(problems).toContain('technologies[3]: declare exactly one of');
  });

  it.each([
    ['pains[0].title.pt: is empty', { title: { en: 'x', pt: '' } }],
    ['pains[0]: has unknown field(s) solved_by', { solved_by: [] }],
    ['pains.large-photos.solvedBy: technology "ghost" is not defined', { solvedBy: ['ghost'] }],
    ['pains.large-photos.evidence: "../outside.ts" is not a file', { evidence: ['../outside.ts'] }],
  ])('should say "%s" when a pain is wrong', (message, change) => {
    const problems = problemsOf((guide) => {
      Object.assign(guide.pains[0] ?? {}, change);
    });

    expect(problems).toContain(message);
  });

  it('should reject a practice when it cites no ADR', () => {
    const problems = problemsOf((guide) => {
      Object.assign(guide.technologies[0] ?? {}, { version: undefined, versionSource: undefined, adrs: [] });
      Object.assign(guide.technologies[0] ?? {}, { practice: true });
    });

    expect(problems).toContain('technologies[0].adrs: a practice needs at least one ADR');
  });

  it('should carry a name pair to the page when the data has one', () => {
    const root = createSample((guide) => {
      Object.assign(guide.technologies[0] ?? {}, { name: { en: 'Fakes over mocks', pt: 'Fakes em vez de mocks' } });
    });

    expect(htmlOf(root)).toContain('"name":{"en":"Fakes over mocks","pt":"Fakes em vez de mocks"}');
  });

  it('should reject a name pair when one language is missing', () => {
    const problems = problemsOf((guide) => {
      Object.assign(guide.technologies[0] ?? {}, { name: { en: 'Fakes over mocks' } });
    });

    expect(problems).toContain('technologies[0].name: must be a text or');
  });

  it('should report a production dependency when nothing explains it', () => {
    const problems = problemsOf((guide) => {
      guide.uncovered = [];
    });

    expect(problems).toContain('dependency "pino" is unexplained');
  });
});

describe('checkGuide', () => {
  it('should pass right after a build', () => {
    const root = createSample();

    buildGuide(root, ASSETS);

    expect(checkGuide(root, ASSETS)).toEqual([]);
  });

  it('should fail when the committed page is missing', () => {
    const root = createSample();
    rmSync(join(root, PAGE_FILE), { force: true });

    expect(checkGuide(root, ASSETS).join()).toContain('out of date');
  });
});
