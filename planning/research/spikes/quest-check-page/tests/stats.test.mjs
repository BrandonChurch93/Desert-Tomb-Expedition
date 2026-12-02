// node tests/stats.test.mjs
import assert from "node:assert/strict";
import { percentile, summarize, formatText, resultCode } from "../site/js/stats.js";

const s = summarize([10, 10, 10, 10, 10, 10, 10, 10, 10, 100], 1000 / 90);
assert.equal(s.frames, 10);
assert.equal(s.medianMs, 10);
assert.equal(s.p95Ms, 100);
assert.equal(s.p99Ms, 100);
assert.equal(s.longFrames, 1); // only the 100 ms frame is longer than 1.5 x 11.1 ms
assert.ok(Math.abs(s.avgFps - 10 / 0.19) < 1e-9);
const hundred = Array.from({ length: 100 }, (_, i) => i + 1);
assert.equal(percentile(hundred, 0.95), 95);
assert.equal(percentile(hundred, 0.99), 99);
assert.equal(summarize(hundred, 10).longFrames, 85); // frames longer than 15 ms
assert.deepEqual(summarize([], 11).frames, 0);
assert.equal(summarize([], 11).avgFps, null);
const run = {
  startedIso: "2026-01-01T00:00:00.000Z", mode: "vr", complete: true,
  options: { stageSeconds: 12, warmupSeconds: 2, fbScale: 1, maxStdDev: 2.236 },
  env: { userAgent: "UA", three: "0.187.0", spark: "2.4.0", gl: "GPU" },
  xr: { frameRateBefore: 72, frameRateAfter: 90, targetFrameRateRequest: "ok", supportedFrameRates: [72, 90], eye: [1680, 1760], framebuffer: [3360, 1760], layerType: "XRProjectionLayer", defaultFoveation: 1, nativeScale: 1.2 },
  targetFps: 90, targetFpsSource: "reported by the session",
  stages: [
    { id: "S1", label: "kitchen 500k", skipped: false, fileSplats: 500000, drawnMin: 500000, drawnMax: 500000, avgFps: 71.9, medianMs: 13.9, p95Ms: 14.2, p99Ms: 27.7, longFrames: 3, frames: 719, foveation: 1, renderSize: [1680, 1760] },
    { id: "S6", label: "snow street", skipped: true, reason: "file did not load (404)" },
  ],
  errors: [],
};
const text = formatText(run);
assert.equal(resultCode(run), "VR N A72 B--");
assert.equal(resultCode({ ...run, env: { userAgent: "Mozilla/5.0 (X11; Linux x86_64; Quest 3) OculusBrowser" }, options: { fbScale: 0.5 } }), "Q3 H A72 B--");
assert.equal(resultCode({ mode: "flat", env: {}, stages: [{ medianMs: 919.8 }, { medianMs: null }] }), "FLAT A1.1 B--");
assert.match(text, /S1 kitchen 500k \| 500,000 \| 500,000 \| 71\.9 \| 13\.9 \| 14\.2 \| 27\.7 \| 3\/719 \| 1 \| 1680x1760 \| \?/);
assert.match(text, /S6 snow street \| SKIPPED: file did not load \(404\)/);
assert.match(text, /Errors: none/);
console.log("stats tests passed\n\n" + text);
