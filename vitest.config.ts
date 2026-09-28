import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so vitest's bundled vite types never mix
// with the app's vite plugin types (see note in vite.config.ts).
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.{test,spec}.ts'],
  },
});
