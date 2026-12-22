import { devices, type PlaywrightTestProject } from '@playwright/test';

export const FAKE_MEDIA_ARGS: ReadonlyArray<string> = [
  '--use-fake-ui-for-media-stream',
  '--use-fake-device-for-media-stream',
];

const FIREFOX_FAKE_MEDIA_PREFS = {
  'media.navigator.streams.fake': true,
  'media.navigator.permission.disabled': true,
};

export function createChromiumProject(extraArgs: ReadonlyArray<string> = []): PlaywrightTestProject {
  const launchOptions = { args: [...FAKE_MEDIA_ARGS, ...extraArgs] };
  return { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions } };
}

export function createOtherBrowserProjects(): PlaywrightTestProject[] {
  const launchOptions = { firefoxUserPrefs: FIREFOX_FAKE_MEDIA_PREFS };
  return [
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ];
}
