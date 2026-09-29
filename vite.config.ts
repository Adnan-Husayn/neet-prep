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
      // after the first visit. New builds wait for the user to click
      // "Reload" in the update banner (no silent stale/half-updated tabs).
      registerType: 'prompt',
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
        // First install takes control immediately (offline works right away);
        // later versions still wait for the Reload click (prompt mode).
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // wasm: the Anki importer's SQLite engine, so importing works offline too.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,wasm}'],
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
  build: {
    // Split third-party code into stable vendor chunks so the main entry
    // stays small and repeat visits revalidate less.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (
            /[\\/]node_modules[\\/](react-dom|react-router-dom|react-router|react|react-is|scheduler)[\\/]/.test(id)
          ) {
            return 'vendor-react';
          }
          if (id.includes('@remix-run')) return 'vendor-react';
          if (id.includes('dexie')) return 'vendor-dexie';
          if (id.includes('sql.js') || id.includes('fzstd')) return 'vendor-anki';
          if (
            id.includes('recharts') ||
            id.includes('victory-vendor') ||
            id.includes('@reduxjs') ||
            id.includes('react-redux') ||
            id.includes('reselect') ||
            id.includes('es-toolkit') ||
            id.includes('eventemitter3') ||
            id.includes('decimal.js-light') ||
            id.includes('tiny-invariant') ||
            id.includes('use-sync-external-store') ||
            id.includes('redux') ||
            id.includes('clsx') ||
            id.includes('internmap') ||
            /[\\/]node_modules[\\/]d3/.test(id)
          ) {
            return 'vendor-charts';
          }
          if (id.includes('zustand') || id.includes('immer')) return 'vendor-state';
          if (id.includes('zod')) return 'vendor-form';
          if (
            id.includes('@radix-ui') ||
            id.includes('@base-ui') ||
            id.includes('framer-motion') ||
            id.includes('lucide-react') ||
            id.includes('cmdk')
          ) {
            return 'vendor-ui';
          }
          return 'vendor';
        },
      },
    },
  },
});
