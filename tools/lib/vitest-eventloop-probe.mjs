// Test-only Vitest setup file: records the longest event-loop block per test file
// to out/work/gates/eventloop-490.jsonl. Never throws, skips, or slows tests.
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOG_PATH = join(ROOT, 'out', 'work', 'gates', 'eventloop-490.jsonl');
const BEAT_MS = 25;
// Capture real setTimeout at module load so vi.useFakeTimers() in any test cannot stall the yield.
const realSetTimeout = globalThis.setTimeout;

let maxBlockMs = 0;
let lastBeat = performance.now();
let timer = null;
let histogram = null;
let testFile = '';

function sampleBeat() {
  const now = performance.now();
  const block = Math.max(0, now - lastBeat - BEAT_MS);
  if (block > maxBlockMs) maxBlockMs = block;
  lastBeat = now;
}

function captureTestFile() {
  try {
    const p = expect.getState()?.testPath;
    if (typeof p === 'string' && p.length > 0) {
      testFile = relative(ROOT, p).split('\\').join('/');
    }
  } catch {
    // ignore
  }
}

try {
  histogram = monitorEventLoopDelay({ resolution: 10 });
  histogram.enable();
  lastBeat = performance.now();
  timer = setInterval(sampleBeat, BEAT_MS);
  if (typeof timer.unref === 'function') timer.unref();
} catch {
  // never fail a test
}

beforeAll(() => {
  captureTestFile();
});

beforeEach(() => {
  if (!testFile) captureTestFile();
});

// Yield one macrotask turn after every test so consecutive synchronous CPU-heavy tests
// (e.g. multi-scene Three.js builds) let Node's IPC loop service Vitest birpc heartbeats.
afterEach(async () => {
  await new Promise((resolve) => realSetTimeout(resolve, 0));
});

afterAll(() => {
  try {
    sampleBeat();
    if (!testFile) captureTestFile();
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    let histMaxMs = 0;
    if (histogram) {
      histogram.disable();
      if (Number.isFinite(histogram.max) && histogram.max > 0) {
        histMaxMs = histogram.max / 1e6;
      }
    }
    const recorded = Math.round(Math.max(maxBlockMs, histMaxMs));
    mkdirSync(dirname(LOG_PATH), { recursive: true });
    appendFileSync(
      LOG_PATH,
      JSON.stringify({ file: testFile || 'unknown', maxBlockMs: recorded }) + '\n',
      'utf8',
    );
  } catch {
    // never fail a test
  }
});
