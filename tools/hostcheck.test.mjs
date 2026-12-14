import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  extractFirstLoadPaths,
  measureDist,
  evaluateSiteBudgets,
  evaluatePermissionsPolicy,
  extractLiveAddress,
  checkStaticXrConfig,
  checkXrAtLiveAddress,
  runHostcheck,
} from './hostcheck.mjs';

const SAMPLE_CONFIG = {
  budgets: {
    site: { totalMb: 400, largestFileMb: 10, firstLoadMb: 25 },
  },
  repo: { hostedFileMaxMb: 10 },
  host: { xrCheck: 'xr-spatial-tracking' },
};

describe('tools/hostcheck.mjs', () => {
  it('extracts local first-load paths from index.html and ignores external URLs', () => {
    const html = `<!doctype html>
      <html><head>
        <link rel="stylesheet" href="./assets/main.css">
        <link rel="modulepreload" href="/assets/vendor.js?v=1">
        <script type="module" src="assets/index.js"></script>
        <script src="https://example.com/ignored.js"></script>
      </head></html>`;
    expect(extractFirstLoadPaths(html)).toEqual([
      'assets/index.js',
      'assets/main.css',
      'assets/vendor.js',
      'index.html',
    ]);
  });

  it('measures dist/ total, largest file, and first-load bytes and checks config budgets', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-hostcheck-'));
    try {
      mkdirSync(join(dir, 'assets'), { recursive: true });
      writeFileSync(
        join(dir, 'index.html'),
        '<html><script type="module" src="./assets/app.js"></script></html>',
      );
      writeFileSync(join(dir, 'assets', 'app.js'), Buffer.alloc(2 * 1024 * 1024, 65));
      writeFileSync(join(dir, 'assets', 'big.bin'), Buffer.alloc(11 * 1024 * 1024, 66));

      const measured = measureDist(dir);
      expect(measured.fileCount).toBe(3);
      expect(measured.largestFile.rel).toBe('assets/big.bin');
      expect(measured.firstLoadFiles.map((f) => f.rel)).toEqual(['assets/app.js', 'index.html']);

      const evalFail = evaluateSiteBudgets(measured, SAMPLE_CONFIG);
      expect(evalFail.totalOk).toBe(true);
      expect(evalFail.firstLoadOk).toBe(true);
      expect(evalFail.largestOk).toBe(false);
      expect(evalFail.oversizedFiles.map((f) => f.rel)).toEqual(['assets/big.bin']);

      const relaxed = {
        ...SAMPLE_CONFIG,
        budgets: { site: { totalMb: 400, largestFileMb: 12, firstLoadMb: 25 } },
        repo: { hostedFileMaxMb: 12 },
      };
      expect(evaluateSiteBudgets(measured, relaxed).largestOk).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('parses Permissions-Policy / Feature-Policy for host.xrCheck', () => {
    expect(evaluatePermissionsPolicy('xr-spatial-tracking=()', 'xr-spatial-tracking').blocked).toBe(true);
    expect(evaluatePermissionsPolicy("xr-spatial-tracking 'none'", 'xr-spatial-tracking').blocked).toBe(true);
    expect(evaluatePermissionsPolicy('xr-spatial-tracking=(self)', 'xr-spatial-tracking').blocked).toBe(false);
    expect(evaluatePermissionsPolicy('camera=()', 'xr-spatial-tracking').blocked).toBe(false);
  });

  it('extracts live address from kit/PROGRESS.md', () => {
    const res = extractLiveAddress('- Live address: private https://example.com/app (Dec 4; unauthenticated access refused).');
    expect(res.url).toBe('https://example.com/app');
  });

  it('flags static XR policy block in vercel.json', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-hostcheck-xr-'));
    try {
      mkdirSync(join(dir, 'dist'), { recursive: true });
      writeFileSync(join(dir, 'dist', 'index.html'), '<html></html>');
      writeFileSync(
        join(dir, 'vercel.json'),
        JSON.stringify({
          headers: [{ source: '/(.*)', headers: [{ key: 'Permissions-Policy', value: 'xr-spatial-tracking=()' }] }],
        }),
      );
      const res = checkStaticXrConfig(dir, join(dir, 'dist'), 'xr-spatial-tracking');
      expect(res.ok).toBe(false);
      expect(res.blockedIn[0].file).toBe('vercel.json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('handles HTTPS 200 PASS, blocked header FAIL, HTTP non-HTTPS FAIL, and 401/403 UNKNOWN in XR live probe', async () => {
    const passRes = await checkXrAtLiveAddress('https://example.com/app', 'xr-spatial-tracking', {
      fetchImpl: async () => ({ status: 200, headers: new Headers({ 'permissions-policy': 'xr-spatial-tracking=(self)' }) }),
    });
    expect(passRes.status).toBe('PASS');

    const blockedRes = await checkXrAtLiveAddress('https://example.com/app', 'xr-spatial-tracking', {
      fetchImpl: async () => ({ status: 200, headers: new Headers({ 'permissions-policy': 'xr-spatial-tracking=()' }) }),
    });
    expect(blockedRes.status).toBe('FAIL');

    const httpRes = await checkXrAtLiveAddress('http://example.com/app', 'xr-spatial-tracking');
    expect(httpRes.status).toBe('FAIL');

    const authRes = await checkXrAtLiveAddress('https://example.com/app', 'xr-spatial-tracking', {
      fetchImpl: async () => ({ status: 403, headers: new Headers() }),
    });
    expect(authRes.status).toBe('UNKNOWN');
  });

  it('writes out/work/hostcheck/hostcheck.{txt,json} on runHostcheck', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-hostcheck-run-'));
    try {
      mkdirSync(join(dir, 'dist'), { recursive: true });
      writeFileSync(join(dir, 'dist', 'index.html'), '<html></html>');
      const res = await runHostcheck({
        root: dir,
        dist: join(dir, 'dist'),
        skipBuild: true,
        noNetwork: true,
        config: SAMPLE_CONFIG,
      });
      expect(res.ok).toBe(true);
      expect(res.counts.FAIL).toBe(0);
      expect(res.counts.UNKNOWN).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
