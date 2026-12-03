import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
// @ts-ignore plain node module
import { codeHash, sha256 } from './tools/lib/record.mjs';

const lock = JSON.parse(readFileSync(new URL('./package-lock.json', import.meta.url), 'utf8'));
const v = (name: string) => lock.packages?.[`node_modules/${name}`]?.version ?? 'UNKNOWN';
const build = {
  codeHash: codeHash(),
  configSha256: sha256(readFileSync(new URL('./config/showcase.json', import.meta.url))),
  layoutSha256: sha256(readFileSync(new URL('./world/layout.json', import.meta.url))),
};
const versions = { '@iwsdk/core': v('@iwsdk/core'), three: `super-three ${v('three')}`, vite: v('vite'), typescript: v('typescript') };

// Static site, relative paths, no page framework (kit/05-ARCHITECTURE.md, Hosting and the live address).
export default defineConfig({
  base: './',
  define: { __DTE_BUILD__: JSON.stringify(build), __DTE_VERSIONS__: JSON.stringify(versions) },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 8000,
  },
  server: { host: '127.0.0.1' },
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.mjs', 'tests/**/*.test.mjs', 'tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 120000,
  },
} as any);
