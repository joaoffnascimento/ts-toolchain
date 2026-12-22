// Builds the guide of the fictional project and photographs every view, for visual review.
import { mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { type Browser, chromium, type Page } from '@playwright/test';
import { loadAssets } from '../dist/tech-guide/assets.js';
import { buildGuide, PAGE_FILE } from '../dist/tech-guide/index.js';

const PROJECT = fileURLToPath(new URL('../e2e/sample-project', import.meta.url));
const OUTPUT = fileURLToPath(new URL('../artifacts/tech-guide-sample', import.meta.url));
const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

interface IShot {
  readonly name: string;
  readonly hash: string;
  readonly viewport?: typeof DESKTOP;
  readonly theme?: 'light' | 'dark';
  readonly locale?: string;
  readonly isPrint?: boolean;
}

const SHOTS: ReadonlyArray<IShot> = [
  { name: '01-pains', hash: '' },
  { name: '02-pain-selected', hash: '#pains/large-photos' },
  { name: '03-stack', hash: '#stack' },
  { name: '04-architecture', hash: '#architecture/adapters-in' },
  { name: '05-flows', hash: '#flows/publish-note' },
  { name: '06-decisions', hash: '#decisions' },
  { name: '07-stack-open-dark', hash: '#stack/fastify', theme: 'dark' },
  { name: '08-stack-open-390', hash: '#stack/fastify', viewport: PHONE },
  { name: '09-pains-390', hash: '#pains/large-photos', viewport: PHONE },
  { name: '10-architecture-390-dark', hash: '#architecture/domain', viewport: PHONE, theme: 'dark' },
  { name: '11-architecture-domain-pt', hash: '#architecture/domain', locale: 'pt-BR' },
  { name: '13-stack-open-pt', hash: '#stack/hexagonal-architecture', locale: 'pt-BR' },
  { name: '12-print', hash: '#stack', isPrint: true },
];

function watch(page: Page, problems: string[]): void {
  page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
  page.on('console', (message) => problems.push(`console: ${message.text()}`));
  page.on('request', (request) => {
    if (!request.url().startsWith('file:')) {
      problems.push(`network request: ${request.url()}`);
    }
  });
}

async function open(browser: Browser, shot: IShot, problems: string[]): Promise<Page> {
  const options = {
    viewport: shot.viewport ?? DESKTOP,
    colorScheme: shot.theme ?? 'light',
    locale: shot.locale ?? 'en-US',
  } as const;
  const page = await (await browser.newContext(options)).newPage();
  watch(page, problems);
  await page.goto(`file://${OUTPUT}/index.html${shot.hash}`);
  return page;
}

async function photograph(browser: Browser, problems: string[]): Promise<void> {
  for (const shot of SHOTS) {
    const page = await open(browser, shot, problems);
    await page.emulateMedia({ media: shot.isPrint ? 'print' : 'screen' });
    await page.screenshot({ path: `${OUTPUT}/${shot.name}.png`, fullPage: shot.isPrint ?? false });
    // A string, because this script is type checked without the DOM library.
    const overflow = Number(await page.evaluate('document.documentElement.scrollWidth - window.innerWidth'));
    if (overflow > 0) {
      problems.push(`${shot.name}: ${overflow}px of horizontal overflow`);
    }
    await page.context().close();
  }
}

async function main(): Promise<void> {
  const failures = buildGuide(PROJECT, loadAssets(new URL('../dist/tech-guide/page/', import.meta.url)));
  if (failures.length > 0) {
    throw new Error(failures.join('\n'));
  }
  mkdirSync(OUTPUT, { recursive: true });
  renameSync(`${PROJECT}/${PAGE_FILE}`, `${OUTPUT}/index.html`);
  const problems: string[] = [];
  const browser = await chromium.launch();
  await photograph(browser, problems);
  await browser.close();
  process.stdout.write(problems.length === 0 ? 'no problems\n' : `${problems.join('\n')}\n`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}

await main();
