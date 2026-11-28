/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// `npm run build:pages` / `preview:pages` use --mode pages → GitHub Pages base path.
export default defineConfig(({ mode }) => {
  const base = mode === 'pages' ? '/Foundry/' : '/';
  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'FOUNDRY',
          short_name: 'FOUNDRY',
          description: 'UPSC Prelims 2027 trainer. The factory must grow.',
          display: 'standalone',
          start_url: base,
          scope: base,
          background_color: '#121417',
          theme_color: '#121417',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
