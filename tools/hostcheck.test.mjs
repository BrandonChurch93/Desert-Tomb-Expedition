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
  createPrefixedDistServer,
  evaluateLoadModeResult,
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
      writeFileSync(join(dir, 'assets', 'app.js'), Buffer.alloc(2_000_000, 65));
      writeFileSync(join(dir, 'assets', 'big.bin'), Buffer.alloc(10_200_000, 66)); // 10.20 MB decimal (> 10), 9.73 MiB (< 10)

      const measured = measureDist(dir);
      expect(measured.fileCount).toBe(3);
      expect(measured.largestFile.rel).toBe('assets/big.bin');
      expect(measured.largestFile.mb).toBeCloseTo(10.2, 4);
      expect(measured.largestFile.mib).toBeLessThan(10);
      expect(measured.firstLoadFiles.map((f) => f.rel)).toEqual(['assets/app.js', 'index.html']);

      const evalFail = evaluateSiteBudgets(measured, SAMPLE_CONFIG);
      expect(evalFail.totalOk).toBe(true);
      expect(evalFail.firstLoadOk).toBe(true);
      expect(evalFail.largestOk).toBe(false);
      expect(evalFail.oversizedFiles.map((f) => f.rel)).toEqual(['assets/big.bin']);

      const relaxed = {
        ...SAMPLE_CONFIG,
        budgets: { site: { totalMb: 400, largestFileMb: 11, firstLoadMb: 25 } },
        repo: { hostedFileMaxMb: 11 },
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

  it('writes out/work/hostcheck/hostcheck.{txt,json} on runHostcheck and prints ">" on FAIL', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-hostcheck-run-'));
    try {
      mkdirSync(join(dir, 'dist'), { recursive: true });
      writeFileSync(join(dir, 'dist', 'index.html'), '<html></html>');
      writeFileSync(join(dir, 'dist', 'big.bin'), Buffer.alloc(10_200_000, 66));
      const res = await runHostcheck({
        root: dir,
        dist: join(dir, 'dist'),
        skipBuild: true,
        noNetwork: true,
        skipLoadTest: true,
        config: SAMPLE_CONFIG,
      });
      expect(res.ok).toBe(false);
      expect(res.counts.FAIL).toBe(1);
      expect(res.counts.UNKNOWN).toBe(1);
      const failLine = res.lines.find((l) => l.kind === 'FAIL');
      expect(failLine.text).toContain(' > repo.hostedFileMaxMb');
      expect(failLine.text).toContain('MB decimal');
      expect(failLine.text).toContain('MiB');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails 400 MB decimal cap at 409,706,197 bytes (390.73 MiB)', () => {
    const bytes = 409_706_197;
    const measured = {
      fileCount: 315,
      totalBytes: bytes,
      totalMb: bytes / 1_000_000,
      totalMib: bytes / (1024 * 1024),
      firstLoadBytes: 8_870_234,
      firstLoadMb: 8_870_234 / 1_000_000,
      largestFile: { rel: 'a.bin', bytes: 7_703_277, mb: 7_703_277 / 1_000_000 },
      files: [{ rel: 'a.bin', bytes: 7_703_277, mb: 7_703_277 / 1_000_000 }],
    };
    expect(measured.totalMib).toBeLessThan(400);
    const res = evaluateSiteBudgets(measured, SAMPLE_CONFIG);
    expect(res.totalOk).toBe(false);
  });

  it('passes 400 MB decimal cap at 399,999,999 bytes', () => {
    const bytes = 399_999_999;
    const measured = {
      fileCount: 315,
      totalBytes: bytes,
      totalMb: bytes / 1_000_000,
      totalMib: bytes / (1024 * 1024),
      firstLoadBytes: 8_870_234,
      firstLoadMb: 8_870_234 / 1_000_000,
      largestFile: { rel: 'a.bin', bytes: 7_703_277, mb: 7_703_277 / 1_000_000 },
      files: [{ rel: 'a.bin', bytes: 7_703_277, mb: 7_703_277 / 1_000_000 }],
    };
    const res = evaluateSiteBudgets(measured, SAMPLE_CONFIG);
    expect(res.totalOk).toBe(true);
  });

  it('evaluates root and sub-folder load results and fails on 404 or failure banner', () => {
    const pass = evaluateLoadModeResult({
      mode: 'sub',
      prefix: '/sub',
      nav: 'ok',
      responses: 490,
      okResponses: 490,
      bad: [],
      badDistinct: 0,
      requestFailed: [],
      pageErrors: [],
      banner: '',
      dteFailedUrls: 0,
    });
    expect(pass.ok).toBe(true);

    const bad404 = evaluateLoadModeResult({
      ...pass,
      okResponses: 489,
      bad: ['404 /assets/foo.webp'],
      badDistinct: 1,
    });
    expect(bad404.ok).toBe(false);

    const badBanner = evaluateLoadModeResult({
      ...pass,
      banner: '1 texture asset failed to load after 3 attempts',
    });
    expect(badBanner.ok).toBe(false);
  });

  it('serves dist under a /sub prefix and returns 404 for root-absolute /assets outside /sub', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-hostcheck-sub-'));
    try {
      mkdirSync(join(dir, 'assets'), { recursive: true });
      writeFileSync(join(dir, 'index.html'), '<html>ok</html>');
      writeFileSync(join(dir, 'assets', 'test.json'), '{"ok":true}');
      const server = createPrefixedDistServer(dir, '/sub');
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      const base = `http://127.0.0.1:${server.address().port}`;
      try {
        const subIndex = await fetch(`${base}/sub/`);
        expect(subIndex.status).toBe(200);
        const subAsset = await fetch(`${base}/sub/assets/test.json`);
        expect(subAsset.status).toBe(200);
        const rootAsset = await fetch(`${base}/assets/test.json`);
        expect(rootAsset.status).toBe(404);
      } finally {
        await new Promise((r) => server.close(r));
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('gates runHostcheck on both root and sub-folder load test results', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-hostcheck-load-'));
    try {
      mkdirSync(join(dir, 'dist'), { recursive: true });
      writeFileSync(join(dir, 'dist', 'index.html'), '<html></html>');
      const res = await runHostcheck({
        root: dir,
        dist: join(dir, 'dist'),
        skipBuild: true,
        noNetwork: true,
        config: SAMPLE_CONFIG,
        runLoadTest: async () => ({
          ok: false,
          results: [
            evaluateLoadModeResult({
              mode: 'root',
              prefix: '/',
              nav: 'ok',
              responses: 100,
              okResponses: 100,
              bad: [],
              badDistinct: 0,
              requestFailed: [],
              pageErrors: [],
              banner: '',
              dteFailedUrls: 0,
            }),
            evaluateLoadModeResult({
              mode: 'sub',
              prefix: '/sub',
              nav: 'ok',
              responses: 100,
              okResponses: 99,
              bad: ['404 /assets/miss.webp'],
              badDistinct: 1,
              requestFailed: [],
              pageErrors: [],
              banner: 'Asset "miss.webp" failed to load',
              dteFailedUrls: 1,
            }),
          ],
        }),
      });
      expect(res.ok).toBe(false);
      expect(res.lines.some((l) => l.kind === 'PASS' && l.text.includes('live load test (root /)'))).toBe(true);
      expect(res.lines.some((l) => l.kind === 'FAIL' && l.text.includes('live load test (sub /sub)'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
