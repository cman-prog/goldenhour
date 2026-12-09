import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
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
        globPatterns: [],
        navigateFallback: null,
      },
    }),
  ],
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
