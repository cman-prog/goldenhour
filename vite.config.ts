import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

const base = '/' + (process.env.GOLDENHOUR_BASE_PATH ?? '').split('/').filter(Boolean).join('/');
const releaseBase = base === '/' ? base : base + '/';

export default defineConfig({
  base: releaseBase,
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
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#faf7ef',
        theme_color: '#123e32',
        icons: [
          { src: 'icons/192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,webmanifest,png}'],
        globIgnores: ['**/worker.min-*.js', '**/tesseract-core-*.js'],
        clientsClaim: true,
        navigateFallback: releaseBase + 'index.html',
      },
    }),
  ],
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
