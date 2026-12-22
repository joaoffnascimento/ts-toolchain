import { createPlaywrightConfig } from '@joaoffnascimento/ts-toolchain/playwright';
import { defineConfig } from '@playwright/test';

const base = createPlaywrightConfig({
  baseURL: 'http://localhost:5173',
  webServer: { command: 'pnpm preview', url: 'http://localhost:5173', reuseExistingServer: false },
});

export default defineConfig(base, { timeout: 60_000 });
