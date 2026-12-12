import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    manifest: true,
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        prepare: fileURLToPath(new URL('./prepare.html', import.meta.url)),
        extraction: fileURLToPath(new URL('./src/extract/index.ts', import.meta.url)),
      },
      preserveEntrySignatures: 'exports-only',
    },
  },
  plugins: [
    react(),
    VitePWA({
      injectRegister: null,
      includeAssets: [],
      manifest: {
        name: 'GoldenHour',
        short_name: 'GoldenHour',
        start_url: './',
        display: 'standalone',
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,webmanifest}'],
        globIgnores: ['**/worker.min-*.js', '**/tesseract-core-*.js'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
