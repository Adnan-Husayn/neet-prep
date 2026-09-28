import { VitePWA } from 'vite-plugin-pwa';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

// NOTE: vitest config lives in vitest.config.ts. Importing defineConfig from
// 'vitest/config' here would pull vitest's bundled vite types and clash with
// the plugin types below.

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Offline-first: precache the app shell so it loads with no network
      // after the first visit. Updates apply automatically on next launch.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'],
      manifest: {
        name: 'NEET Prep — Personal Command Center',
        short_name: 'NEET Prep',
        description:
          'A local-first, offline-ready NEET-UG preparation operating system: syllabus, practice, PYQs, mocks, revision, flashcards and analytics.',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#faf9f6',
        theme_color: '#2563eb',
        categories: ['education'],
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // SPA: serve the app shell for client-side routes when offline.
        navigateFallback: 'index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Dexie/IndexedDB data never leaves the device, so no runtime
        // caching of API responses is needed — everything is static.
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
