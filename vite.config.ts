import { defineConfig } from 'vite';
import { readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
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
      for (const rel of ['basis/basis_transcoder.js', 'basis/basis_transcoder.wasm']) {
        if (existsSync(join(fileURLToPath(new URL('./public', import.meta.url)), rel))) {
          assetNames.push(rel);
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

// SZ-1 / Turn 476: build-config pruning of the 38 both-agree unused public files (build-record.json kept for dist-check).
// Nothing is deleted from the repository; only omitted from dist/ at build time.
const UNUSED_PUBLIC_FILES = [
  'assets/burial/mask/manifest.json',
  'assets/burial/mummy/manifest.json',
  'assets/camp/entry_ramp_hero.glb',
  'assets/camp/ramp_albedo.png',
  'assets/camp/ramp_normal.png',
  'assets/camp/ramp_orm.png',
  'assets/corridors/manifest.json',
  'assets/escape/manifest.json',
  'assets/exterior/manifest.json',
  'assets/gallery/architecture/king1/fires_left2_king1.json',
  'assets/gallery/architecture/king1/fires_left2_king1.png',
  'assets/gallery/architecture/king1/fires_left3_king1.json',
  'assets/gallery/architecture/king1/fires_left3_king1.png',
  'assets/gallery/architecture/king1/fires_left4_king1.json',
  'assets/gallery/architecture/king1/fires_left4_king1.png',
  'assets/gallery/architecture/king1/fires_right2_king1.json',
  'assets/gallery/architecture/king1/fires_right2_king1.png',
  'assets/gallery/architecture/king1/fires_right3_king1.json',
  'assets/gallery/architecture/king1/fires_right3_king1.png',
  'assets/gallery/architecture/king1/model.json',
  'assets/gallery/architecture/king1/sheets.json',
  'assets/gallery/architecture/manifest.json',
  'assets/gallery/bay1/fires_left3_king1.json',
  'assets/gallery/bay1/fires_left4_king1.json',
  'assets/gallery/bay1/fires_right2_king1.json',
  'assets/gallery/bay1/fires_right3_king1.json',
  'assets/gallery/bay1/manifest.json',
  'assets/gallery/kings/king2/manifest.json',
  'assets/gallery/kings/king3/manifest.json',
  'assets/gallery/kings/king4/manifest.json',
  'assets/gallery/kings/king5/manifest.json',
  'assets/gallery/kings/king6/manifest.json',
  'assets/gallery/kings/king7/manifest.json',
  'assets/gallery/kings/king8/manifest.json',
  'assets/hands/manifest.json',
  'assets/mechanisms/manifest.json',
  'assets/pillars_treasury/manifest.json',
  'assets/props/manifest.json',
];

// Lazy @iwsdk/core chunks never loaded with features { locomotion: false, grabbing: false, physics: false,
// sceneUnderstanding: false, spatialUI: false } and uncompressed GLBs (tools/dist-check.mjs).
const UNUSED_IWSDK_CHUNK_RE = /^assets\/(?:(?:raleway|playfairDisplay|nunito|merriweather|montserrat|inter|firaCode|workSans|roboto|poppins|sourceCodePro|openSans|inconsolata|lato|crimsonText|libreBaskerville|spaceMono|msdf-worker|physics-worker|physics-runtime|worker|dist|draco_decoder|draco_wasm_wrapper|basis_transcoder)-.+\.(?:js|wasm)|HavokPhysics-.+\.wasm)$/;

function pruneUnusedIwsdkChunks() {
  return {
    name: 'dte-prune-unused-iwsdk-chunks',
    generateBundle(_options: any, bundle: Record<string, any>) {
      for (const [key, item] of Object.entries(bundle)) {
        const isPhysicsEntry =
          item.type === 'chunk' &&
          !item.isEntry &&
          /^assets\/index-.+\.js$/.test(key) &&
          typeof item.code === 'string' &&
          item.code.includes('physics-runtime-');
        if (UNUSED_IWSDK_CHUNK_RE.test(key) || isPhysicsEntry) {
          delete bundle[key];
        }
      }
    },
  };
}

function pruneUnusedPublic() {
  const distDir = fileURLToPath(new URL('./dist', import.meta.url));
  return {
    name: 'dte-prune-unused-public',
    closeBundle() {
      for (const rel of UNUSED_PUBLIC_FILES) {
        const p = join(distDir, rel);
        if (existsSync(p)) rmSync(p);
      }
    },
  };
}

const BROWSER_TEST_FILES = [
  'tools/still-fresh.test.mjs',
  'tools/live-shader-guard.test.mjs',
  'tools/torch-collar-pixels.test.mjs',
];

const ALL_TEST_INCLUDES = [
  'src/**/*.test.ts',
  'parts/**/*.test.ts',
  'tools/**/*.test.mjs',
  'tests/**/*.test.mjs',
  'tests/**/*.test.ts',
];

// Static site, relative paths, no page framework (kit/05-ARCHITECTURE.md, Hosting and the live address).
export default defineConfig({
  base: './',
  plugins: [pageConfig(), pruneUnusedIwsdkChunks(), shippedNotices(), pruneUnusedPublic()],
  define: {
    __DTE_BUILD__: JSON.stringify(build),
    __DTE_VERSIONS__: JSON.stringify(versions),
    __DTE_PLAY_ONLY__: JSON.stringify(process.env.DTE_PLAY_ONLY === '1'),
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 8000,
  },
  server: { host: '127.0.0.1' },
  test: {
    setupFiles: ['tools/lib/vitest-eventloop-probe.mjs'],
    environment: 'node',
    testTimeout: 120000,
    pool: 'forks',
    poolOptions: {
      forks: {
        // Leave one core for the Vitest main process (birpc onTaskUpdate IPC) and OS on 4-CPU hosts.
        maxForks: 3,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ALL_TEST_INCLUDES,
          exclude: ['**/node_modules/**', '**/dist/**', '**/.{idea,git,cache,output,temp}/**', ...BROWSER_TEST_FILES],
          sequence: {
            groupOrder: 0,
          },
        },
      },
      // Browser-backed tests run after unit tests, strictly one file (one Chromium) at a time via groupOrder.
      {
        extends: true,
        test: {
          name: 'browser-torch',
          include: ['tools/torch-collar-pixels.test.mjs'],
          sequence: {
            groupOrder: 1,
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'browser-shaders',
          include: ['tools/live-shader-guard.test.mjs'],
          sequence: {
            groupOrder: 2,
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'browser-still-fresh',
          include: ['tools/still-fresh.test.mjs'],
          sequence: {
            groupOrder: 3,
          },
        },
      },
    ],
  },
} as any);
