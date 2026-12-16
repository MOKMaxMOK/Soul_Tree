import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 1000000,
    chunkSizeWarningLimit: 1200,
  },
});
