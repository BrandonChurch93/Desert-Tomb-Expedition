// Pure frame-time statistics. No browser objects, so it can be tested with plain Node.

// Nearest-rank percentile of an ascending array. p is 0..1.
export function percentile(sorted, p) {
  const n = sorted.length;
  if (!n) return null;
  const rank = Math.ceil(p * n);
  return sorted[Math.min(n - 1, Math.max(0, rank - 1))];
}

// samplesMs: time between consecutive frames, in milliseconds.
// targetMs: the frame time the display is aiming for (for example 1000 / 90).
export function summarize(samplesMs, targetMs) {
  const n = samplesMs.length;
  if (!n) {
    return { frames: 0, seconds: 0, avgFps: null, medianMs: null, p95Ms: null, p99Ms: null, maxMs: null, longFrames: 0 };
  }
  const sorted = Float64Array.from(samplesMs).sort();
  let sum = 0;
  let longFrames = 0;
  const limit = 1.5 * targetMs;
  for (let i = 0; i < n; i++) {
    sum += sorted[i];
    if (sorted[i] > limit) longFrames++;
  }
  const mid = n >> 1;
  const medianMs = n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    frames: n,
    seconds: sum / 1000,
    avgFps: sum > 0 ? n / (sum / 1000) : null,
    medianMs,
    p95Ms: percentile(sorted, 0.95),
    p99Ms: percentile(sorted, 0.99),
    maxMs: sorted[n - 1],
    longFrames,
  };
}

const f1 = (v) => (v == null ? "-" : v >= 1000 ? Math.round(v).toString() : v.toFixed(1));
const int = (v) => (v == null ? "-" : Math.round(v).toLocaleString("en-US"));

export function stageDrawn(s) {
  if (s.drawnMin == null) return "-";
  return s.drawnMin === s.drawnMax ? int(s.drawnMax) : `${int(s.drawnMin)}-${int(s.drawnMax)}`;
}

// Short code a person can read aloud, for example "Q3 N A72 B71 C54 D36 E70 F41":
// device (Q3 = Quest 3, VR = other headset, FLAT = flat screen), resolution (N normal, H half),
// then for stages A to F the median frames per second (1000 / median frame time), rounded. "--" = stage skipped.
export function resultCode(run) {
  const parts = [];
  if (run.mode === "vr") {
    parts.push(/Quest 3/.test(run.env.userAgent || "") ? "Q3" : "VR");
    const fb = run.options && run.options.fbScale;
    parts.push(fb === 1 ? "N" : fb === 0.5 ? "H" : `R${fb}`);
  } else parts.push("FLAT");
  run.stages.forEach((s, i) => {
    const fps = s.skipped || !s.medianMs ? null : 1000 / s.medianMs;
    parts.push("ABCDEF"[i] + (fps == null ? "--" : fps >= 9.5 ? Math.round(fps) : fps.toFixed(1)));
  });
  return parts.join(" ");
}

// One compact block of text, short enough to paste into a chat.
export function formatText(run) {
  const L = [];
  const o = run.options || {};
  L.push(`Quest check ${run.startedIso} | ${run.mode === "vr" ? "VR" : "flat screen"} | ${run.complete ? "complete" : "ENDED EARLY"}`);
  L.push(`Code: ${resultCode(run)}`);
  L.push(`three ${run.env.three} | spark ${run.env.spark} | stage ${o.stageSeconds}s, first ${o.warmupSeconds}s dropped | render scale ${o.fbScale} | maxStdDev ${o.maxStdDev}`);
  L.push(`UA: ${run.env.userAgent}`);
  if (run.env.gl) L.push(`GPU: ${run.env.gl}`);
  if (run.mode === "vr" && run.xr) {
    const x = run.xr;
    L.push(`XR: headset frame rate ${x.frameRateBefore ?? "?"} -> ${x.frameRateAfter ?? "?"} (ask 90: ${x.targetFrameRateRequest}); supported ${x.supportedFrameRates ? x.supportedFrameRates.join(",") : "not reported"}`);
    L.push(`XR: per eye ${x.eye ? x.eye.join("x") : "?"} px; framebuffer ${x.framebuffer ? x.framebuffer.join("x") : "?"} (${x.layerType}); default foveation ${x.defaultFoveation ?? "not reported"}; native scale ${x.nativeScale ?? "?"}`);
  }
  L.push(`Target ${f1(run.targetFps)} fps (${run.targetFpsSource}); slow = frame longer than ${f1(1500 / run.targetFps)} ms`);
  L.push("stage | splat count in file | drawn | fps | median ms | p95 | p99 | slow/frames | fov | px | ready s");
  for (const s of run.stages) {
    if (s.skipped) {
      L.push(`${s.id} ${s.label} | SKIPPED: ${s.reason}`);
      continue;
    }
    L.push(
      `${s.id} ${s.label} | ${int(s.fileSplats)} | ${stageDrawn(s)} | ${f1(s.avgFps)} | ${f1(s.medianMs)} | ${f1(s.p95Ms)} | ${f1(s.p99Ms)} | ${s.longFrames}/${s.frames} | ${s.foveation ?? "n/a"} | ${s.renderSize ? s.renderSize.join("x") : "?"} | ${s.readySeconds ?? "?"}${s.note ? " | " + s.note : ""}`
    );
  }
  L.push(`Errors: ${run.errors.length ? run.errors.slice(0, 6).join(" ; ") + (run.errors.length > 6 ? ` ; (+${run.errors.length - 6} more)` : "") : "none"}`);
  return L.join("\n");
}

export { f1 as fmt1, int as fmtInt };
