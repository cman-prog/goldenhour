import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    viewport: { width: 360, height: 640 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
});
