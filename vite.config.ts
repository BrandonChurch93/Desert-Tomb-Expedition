import { defineConfig } from 'vite';

// Static site, relative paths, no page framework (kit/05-ARCHITECTURE.md, Hosting and the live address).
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 6000,
  },
  server: { host: '127.0.0.1' },
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.mjs', 'tests/**/*.test.mjs', 'tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 120000,
  },
} as any);
