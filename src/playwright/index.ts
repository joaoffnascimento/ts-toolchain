import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';
import { createChromiumProject, createOtherBrowserProjects } from './projects.ts';

export { createChromiumProject, createOtherBrowserProjects, FAKE_MEDIA_ARGS } from './projects.ts';

export interface IPlaywrightOptions {
  readonly baseURL?: string;
  readonly webServer?: PlaywrightTestConfig['webServer'];
  /** Appended to the fake media flags of the default Chromium project. */
  readonly chromiumArgs?: ReadonlyArray<string>;
  /** Firefox and WebKit. Defaults to CI only, where their binaries are installed. */
  readonly hasOtherBrowsers?: boolean;
  /** Replaces the default browser projects. */
  readonly projects?: PlaywrightTestConfig['projects'];
}

function createDefaultProjects(options: IPlaywrightOptions) {
  const hasOtherBrowsers = options.hasOtherBrowsers ?? Boolean(process.env.CI);
  const others = hasOtherBrowsers ? createOtherBrowserProjects() : [];
  return [createChromiumProject(options.chromiumArgs), ...others];
}

export function createPlaywrightConfig(options: IPlaywrightOptions = {}): PlaywrightTestConfig {
  const { baseURL, webServer, projects } = options;
  return defineConfig({
    testDir: 'apps/web/e2e',
    testMatch: '**/*.e2e.ts',
    fullyParallel: true,
    // A retry hides a flaky journey; a project that accepts one says so.
    retries: 0,
    reporter: [['html', { open: 'never' }], ['list']],
    use: { trace: 'retain-on-failure', video: 'retain-on-failure', ...(baseURL ? { baseURL } : {}) },
    projects: projects ?? createDefaultProjects(options),
    ...(webServer ? { webServer } : {}),
  });
}
