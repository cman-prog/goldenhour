import { defineConfig } from '@playwright/test';

const path = (process.env.GOLDENHOUR_BASE_PATH ?? '').split('/').filter(Boolean).join('/');
const localURL = 'http://127.0.0.1:4173/' + (path ? path + '/' : '');
const deployedURL = process.env.GOLDENHOUR_SITE_URL;
const baseURL = deployedURL ? deployedURL.replace(/\/?$/, '/') : localURL;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    viewport: { width: 360, height: 640 },
    trace: 'retain-on-failure',
  },
  webServer: deployedURL ? undefined : {
    command: 'vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
});
