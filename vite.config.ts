import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// @ts-ignore plain node module
import { codeHash, sha256 } from './tools/lib/record.mjs';
import { validateConfig, failureMessage } from './src/core/config-rules.mjs';
import { pickConfig } from './src/core/config-pick.mjs';
// @ts-ignore plain node module
import { packageRootFromId, collectShippedNotices, formatShippedNotices } from './tools/lib/notices.mjs';

const lock = JSON.parse(readFileSync(new URL('./package-lock.json', import.meta.url), 'utf8'));
const v = (name: string) => lock.packages?.[`node_modules/${name}`]?.version ?? 'UNKNOWN';
const build = {
  codeHash: process.env.DTE_BUILD_CODE_HASH || codeHash(),
  configSha256: sha256(readFileSync(new URL('./config/showcase.json', import.meta.url))),
  layoutSha256: sha256(readFileSync(new URL('./world/layout.json', import.meta.url))),
};
const versions = { '@iwsdk/core': v('@iwsdk/core'), three: `super-three ${v('three')}`, vite: v('vite'), typescript: v('typescript') };

// The page's copy of the config (src/core/config.ts imports it as 'virtual:dte-page-config').
// The whole of config/showcase.json is read here, from disk, and checked; the page is handed only the keys listed in
// src/core/config-pick.mjs. Nothing else of the file reaches dist/ (npm run dist-check reads dist/ and says so).
const PAGE_CONFIG = 'virtual:dte-page-config';
function pageConfig() {
  const file = fileURLToPath(new URL('./config/showcase.json', import.meta.url));
  // The whole file, read from disk and checked by the one validator. A config that fails throws here, naming the key.
  const readChecked = (say: boolean) => {
    const whole = JSON.parse(readFileSync(file, 'utf8'));
    const report = validateConfig(whole, {});
    if (say) for (const n of [...report.warnings.map((w) => w.message), ...report.notes]) console.info('[config] ' + n);
    if (!report.ok) throw new Error(failureMessage(report));
    return whole;
  };
  return {
    name: 'dte-page-config',
    // At the start of the build of the site and of the dev server (npm run build, npm run dev), before a page is
    // made or served: a config that fails builds no site and starts no server.
    buildStart() { readChecked(true); },
    resolveId(id: string) { return id === PAGE_CONFIG ? '\0' + PAGE_CONFIG : null; },
    load(this: any, id: string) {
      if (id !== '\0' + PAGE_CONFIG) return null;
      this.addWatchFile(file);
      return `export default ${JSON.stringify(pickConfig(readChecked(false)))};`;
    },
    // npm run dev: a change of the file makes the picked copy anew and loads the page again.
    configureServer(server: any) {
      server.watcher.add(file);
      server.watcher.on('change', (changed: string) => {
        if (changed !== file) return;
        const mod = server.moduleGraph.getModuleById('\0' + PAGE_CONFIG);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

function shippedNotices() {
  return {
    name: 'dte-shipped-notices',
    generateBundle(this: any, _options: any, bundle: Record<string, any>) {
      const dirs = new Set<string>();
      const assetNames: string[] = [];
      for (const item of Object.values(bundle)) {
        if (item.fileName) assetNames.push(item.fileName);
        if (item.type === 'chunk' && item.modules) {
          for (const id of Object.keys(item.modules)) {
            const root = packageRootFromId(id);
            if (root) dirs.add(root);
          }
        }
      }
      const records = collectShippedNotices([...dirs], { assetNames });
      this.emitFile({
        type: 'asset',
        fileName: 'THIRD-PARTY-NOTICES.txt',
        source: formatShippedNotices(records),
      });
    },
  };
}

// Static site, relative paths, no page framework (kit/05-ARCHITECTURE.md, Hosting and the live address).
export default defineConfig({
  base: './',
  plugins: [pageConfig(), shippedNotices()],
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
    include: ['src/**/*.test.ts', 'parts/**/*.test.ts', 'tools/**/*.test.mjs', 'tests/**/*.test.mjs', 'tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 120000,
  },
} as any);
