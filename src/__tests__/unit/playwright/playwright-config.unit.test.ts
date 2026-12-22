import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlaywrightConfig, FAKE_MEDIA_ARGS } from '../../../playwright/index.ts';

function namesOf(config: ReturnType<typeof createPlaywrightConfig>) {
  return config.projects?.map((project) => project.name);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('createPlaywrightConfig', () => {
  it('should run Chromium alone when outside CI', () => {
    vi.stubEnv('CI', '');

    const config = createPlaywrightConfig();

    expect(namesOf(config)).toEqual(['chromium']);
  });

  it('should add Firefox and WebKit and still not retry when in CI', () => {
    vi.stubEnv('CI', 'true');

    const config = createPlaywrightConfig();

    expect(namesOf(config)).toEqual(['chromium', 'firefox', 'webkit']);
    expect(config.retries).toBe(0);
  });

  it('should let the project decide about the other browsers when it says so', () => {
    vi.stubEnv('CI', 'true');

    const config = createPlaywrightConfig({ hasOtherBrowsers: false });

    expect(namesOf(config)).toEqual(['chromium']);
  });

  it('should append the extra arguments to the fake media flags when given', () => {
    const config = createPlaywrightConfig({ chromiumArgs: ['--autoplay-policy=no-user-gesture-required'] });

    expect(config.projects?.[0]?.use?.launchOptions?.args).toEqual([
      ...FAKE_MEDIA_ARGS,
      '--autoplay-policy=no-user-gesture-required',
    ]);
  });

  it('should replace the browser projects when the project brings its own', () => {
    const config = createPlaywrightConfig({ projects: [{ name: 'journeys' }] });

    expect(namesOf(config)).toEqual(['journeys']);
  });

  it('should set the base URL and server only when given', () => {
    const webServer = { command: 'pnpm preview', url: 'http://localhost:1' };

    const config = createPlaywrightConfig({ baseURL: 'http://localhost:1', webServer });

    expect(config).toMatchObject({ use: { baseURL: 'http://localhost:1' }, webServer });
    expect(createPlaywrightConfig()).not.toHaveProperty('webServer');
  });
});
