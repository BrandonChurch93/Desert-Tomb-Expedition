// Job 494xa (measure only), Lead Order 324 (Dec 29): the cause profile of every long frame of a headset session.
// Used by run-with-probe.mjs in a frame-profile run (DTE_FP=1 with DTE_CAUSE=1 and DTE_LT=1). Nothing of the game is touched.
// From the browser's own trace (main-thread CPU samples, timeline events, and the events of the GPU process) it gives, for
// every presenting frame longer than opt.minMs: where the main thread's sampled time lies (emulator, WebGL call by call
// name, game and library code, garbage collection, idle), the functions with the most self time, the trace events of the
// main thread, and what every thread of the GPU process and of the page's process was doing during that frame.

/** The text of the named pass-through functions put into the page before the probe (see probe.mjs, FP): one per WebGL call
 * that is timed, so that the CPU profile books the browser's time inside that call under a name of its own (gl_<call>). */
export const FP_CALLS = {
  tex: ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'compressedTexImage3D', 'compressedTexSubImage3D', 'texStorage2D', 'texStorage3D', 'generateMipmap', 'copyTexImage2D', 'copyTexSubImage2D'],
  buf: ['bufferData', 'bufferSubData'],
  sh: ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog'],
  gp: ['getParameter'],
  read: ['getError', 'readPixels', 'checkFramebufferStatus', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getAttribLocation', 'getUniformBlockIndex', 'getActiveUniformBlockParameter', 'getActiveUniformBlockName', 'getActiveUniforms', 'getUniform', 'clientWaitSync', 'getSyncParameter', 'getQueryParameter', 'finish', 'getBufferSubData', 'getFramebufferAttachmentParameter', 'getInternalformatParameter', 'getShaderPrecisionFormat', 'getTexParameter', 'getExtension', 'getSupportedExtensions', 'getContextAttributes', 'isContextLost'],
};
export const fpCallScript = () => {
  const names = [...new Set(Object.values(FP_CALLS).flat())];
  return 'window.__P494_FP__ = { kinds: ' + JSON.stringify(FP_CALLS) + ', call: {\n' + names.map((n) => `  ${n}: function gl_${n}(f, s, a) { return f.apply(s, a); },`).join('\n') + '\n} };\n';
};

const r1 = (v) => Math.round(v / 100) / 10; // microseconds -> ms with one decimal

/** Turns the kept trace events into what frameProfiles needs. `keep` holds the sync mark, the metadata events and every
 * complete event (ph X) kept by the reader; begin/end pairs were already joined into complete events by the reader. */
export function frameProfiles(keep, prof, rows, samples, opt = {}) {
  const minMs = opt.minMs ?? 100; const detailMs = opt.detailMs ?? 250; const maxFrames = opt.maxFrames ?? 400;
  const m = (keep || []).find((e) => typeof e.name === 'string' && e.name.startsWith('p494sync:'));
  if (!m) return { error: 'no sync mark in the trace', frames: [] };
  const sync = { ts: m.ts, now: Number(m.name.slice(9)) };
  const pname = {}; const tname = {};
  for (const e of keep) { if (e.ph !== 'M') continue; if (e.name === 'process_name') pname[e.pid] = (e.args && e.args.name) || ''; else if (e.name === 'thread_name') tname[e.pid + ':' + e.tid] = (e.args && e.args.name) || ''; }
  const label = (k) => { const pid = k.split(':')[0]; return `${pname[pid] || 'process ' + pid} / ${tname[k] || 'thread ' + k.split(':')[1]}`; };
  const mainKey = m.pid + ':' + m.tid;
  // The CPU samples of the page's main thread, as in probe.mjs longTaskProfiles.
  const heads = (prof || []).filter((e) => e.name === 'Profile' && e.pid === m.pid);
  const mine = heads.filter((e) => e.tid === m.tid); const use = mine.length ? mine : heads;
  const nodes = new Map(); const st = [];
  for (const h of use) {
    const chunks = prof.filter((e) => e.name === 'ProfileChunk' && e.pid === h.pid && e.id === h.id).sort((x, y) => x.ts - y.ts);
    let t = (h.args && h.args.data && h.args.data.startTime) || h.ts;
    for (const c of chunks) {
      const d = (c.args && c.args.data) || {}; const cp = d.cpuProfile || {};
      for (const n of cp.nodes || []) { const f = n.callFrame || {}; nodes.set(n.id, [n.id, f.functionName || '', f.url || '', f.lineNumber ?? -1, f.columnNumber ?? -1, n.parent ?? 0, f.codeType || '']); }
      const sm = cp.samples || []; const td = d.timeDeltas || [];
      for (let i = 0; i < sm.length; i++) { t += td[i] || 0; st.push([t, sm[i]]); }
    }
  }
  st.sort((x, y) => x[0] - y[0]);
  const lower = (arr, ts, f) => { let lo = 0; let hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (f(arr[mid]) < ts) lo = mid + 1; else hi = mid; } return lo; };
  // Complete events per thread, sorted by start (a parent before its children), with the running latest end, so that the
  // events that reach into a window from before it are found.
  const by = new Map();
  for (const e of keep) { if (e.ph !== 'X' || !(e.dur > 0)) continue; const k = e.pid + ':' + e.tid; let l = by.get(k); if (!l) { l = { ev: [], end: [] }; by.set(k, l); } l.ev.push(e); }
  for (const l of by.values()) { l.ev.sort((x, y) => x.ts - y.ts || y.dur - x.dur); let mx = -Infinity; for (const e of l.ev) { mx = Math.max(mx, e.ts + e.dur); l.end.push(mx); } }
  const inWindow = (l, t0, t1) => { let i = lower(l.ev, t0, (e) => e.ts); while (i > 0 && l.end[i - 1] > t0) i--; const out = []; for (; i < l.ev.length && l.ev[i].ts < t1; i++) { if (l.ev[i].ts + l.ev[i].dur > t0) out.push(l.ev[i]); } return out; };
  // Self time by event name of one thread inside a window: an event's time less the time of the events inside it.
  const selfBy = (evs, t0, t1) => {
    const self = {}; const stack = []; let busy = 0;
    for (const e of evs) {
      const c0 = Math.max(e.ts, t0); const c1 = Math.min(e.ts + e.dur, t1); const len = c1 - c0; if (len <= 0) continue;
      while (stack.length && stack[stack.length - 1].c1 <= c0) stack.pop();
      const cpu = e.tdur != null && e.dur > 0 ? e.tdur / e.dur : null;
      const rec = { name: e.name, c1, self: len, cpu };
      if (stack.length) stack[stack.length - 1].self -= len; else busy += len;
      stack.push(rec);
      const s = (self[e.name] ||= { n: 0, recs: [] }); s.n++; s.recs.push(rec);
    }
    const out = Object.entries(self).map(([name, s]) => { let w = 0; let c = 0; let known = true; for (const r of s.recs) { const v = Math.max(0, r.self); w += v; if (r.cpu == null) known = false; else c += v * Math.min(1, r.cpu); } return [name, r1(w), known ? r1(c) : null, s.n]; }).sort((x, y) => y[1] - x[1]);
    return { busyMs: r1(busy), top: out };
  };
  const cls = (nd) => { const fn = nd[1] || ''; const f = nd[2] || ''; if (fn === '(garbage collector)') return 'gc'; if (fn === '(idle)') return 'idle'; if (fn === '(program)') return 'program'; if (fn.startsWith('(')) return 'other'; if (f.includes('/assets/')) return 'app'; if (!f) return fn.startsWith('gl_') || fn.startsWith('C.') ? 'gl' : 'emu'; return 'other'; };
  const key = (n) => `${n[1] || '(anonymous)'}|${String(n[2]).split('/').pop()}|${n[3]}|${n[4]}`;
  const brief = (e) => { const a = e.args || {}; const d = a.data || a.beginData || a; let s = ''; try { s = JSON.stringify(d); } catch { s = ''; } return s === '{}' ? '' : s.slice(0, 160); };
  const frames = []; let skipped = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; const sm = samples[r[2]] || {};
    if (!sm.p || !(r[1] > minMs)) continue;
    if (frames.length >= maxFrames) { skipped++; continue; }
    const t1 = sync.ts + (r[0] - sync.now) * 1000; const t0 = t1 - r[1] * 1000; const detail = r[1] > detailMs;
    const c = { emu: 0, gl: 0, app: 0, gc: 0, idle: 0, program: 0, other: 0 }; const self = {}; const total = {}; const leaf = {}; const glBy = {}; let n = 0;
    for (let j = lower(st, t0, (x) => x[0]); j < st.length && st[j][0] < t1; j++) {
      const w = Math.max(0, Math.min((j + 1 < st.length ? st[j + 1][0] : t1), t1) - st[j][0]); n++;
      const nd = nodes.get(st[j][1]) || [0, '(unknown)', '', -1, -1, 0, '']; const k = cls(nd); c[k] += w;
      const kk = key(nd); self[kk] = (self[kk] || 0) + w; if (k === 'gl') glBy[nd[1]] = (glBy[nd[1]] || 0) + w;
      leaf[st[j][1]] = (leaf[st[j][1]] || 0) + w;
      const seen = new Set(); let q = nd; let guard = 0;
      while (q && guard++ < 300) { const k2 = key(q); if (!seen.has(k2)) { seen.add(k2); total[k2] = (total[k2] || 0) + w; } q = nodes.get(q[5]); }
    }
    const top = (o, k) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, k).map(([q, v]) => [r1(v), ...q.split('|')]);
    const f = {
      i, t: r[0], ms: r[1], workMs: r[3], area: sm.a, state: sm.s, x: sm.x, z: sm.z, tick: sm.tick, samples: n,
      main: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, r1(v)])), glBy: Object.fromEntries(Object.entries(glBy).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => [k, r1(v)])),
      selfTop: top(self, detail ? 25 : 8), totalTop: top(total, detail ? 25 : 6), threads: [],
    };
    if (detail) f.stacks = Object.entries(leaf).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([id, v]) => { const ch = []; let q = nodes.get(Number(id)); let g = 0; while (q && g++ < 16) { ch.push(`${q[1] || '(anonymous)'} (${String(q[2]).split('/').pop()}:${q[3]}:${q[4]})`); q = nodes.get(q[5]); } return [r1(v), ch]; });
    for (const [k, l] of by) {
      const evs = inWindow(l, t0, t1); if (!evs.length) continue;
      const s = selfBy(evs, t0, t1); if (s.busyMs < 3 && k !== mainKey) continue;
      const isGpu = /gpu/i.test(pname[k.split(':')[0]] || '');
      const th = { thread: label(k), main: k === mainKey, gpuProcess: isGpu, busyMs: s.busyMs, top: s.top.slice(0, detail || isGpu ? 14 : 6) };
      if (isGpu || k === mainKey) th.long = [...evs].sort((x, y) => y.dur - x.dur).slice(0, detail ? 12 : 6).map((e) => [e.name, r1(Math.min(e.ts + e.dur, t1) - Math.max(e.ts, t0)), r1(e.dur), e.tdur != null ? r1(e.tdur) : null, r1(e.ts - t0), brief(e)]);
      f.threads.push(th);
    }
    f.threads.sort((x, y) => y.busyMs - x.busyMs);
    frames.push(f);
  }
  // The whole headset session, per thread: self time by event name (what a thread does in ordinary frames too).
  let p0 = null; let p1 = null; for (const r of rows) { const sm = samples[r[2]]; if (sm && sm.p) { if (p0 === null) p0 = r[0] - r[1]; p1 = r[0]; } }
  const session = [];
  if (p0 !== null) {
    const a = sync.ts + (p0 - sync.now) * 1000; const b = sync.ts + (p1 - sync.now) * 1000;
    for (const [k, l] of by) { const evs = inWindow(l, a, b); if (!evs.length) continue; const s = selfBy(evs, a, b); if (s.busyMs < 50) continue; session.push({ thread: label(k), main: k === mainKey, busyMs: s.busyMs, events: evs.length, top: s.top.slice(0, 30) }); }
    session.sort((x, y) => y.busyMs - x.busyMs);
  }
  return { minMs, detailMs, frames, skipped, sessionSpanMs: p0 === null ? null : [Math.round(p0), Math.round(p1)], session, samplesAll: st.length, profiles: use.length, profileOfMainThread: mine.length > 0, processes: pname, threadsNamed: Object.keys(tname).length, threadsWithEvents: by.size };
}

/** For the reader of the trace in a frame-profile run: joins begin/end pairs (ph B/E per thread; ph b/e, nestable async, per
 * category, id and name) into complete events and says which events to keep. Returns { add(e) -> event to keep or null, stats }. */
export function fpReader(minUs = 200) {
  const open = new Map(); const asyncOpen = new Map(); const stats = { all: 0, byCat: {}, byPh: {}, kept: 0, joinedBE: 0, joinedAsync: 0, unmatchedE: 0 };
  const add = (e) => {
    stats.all++; stats.byPh[e.ph] = (stats.byPh[e.ph] || 0) + 1; const cat = String(e.cat || ''); stats.byCat[cat] = (stats.byCat[cat] || 0) + 1;
    if (e.ph === 'M') return e;
    if (typeof e.name === 'string' && e.name.startsWith('p494sync:')) return e;
    if (e.ph === 'X') return (e.dur >= minUs || e.name === 'MajorGC' || e.name === 'MinorGC') ? e : null;
    if (e.ph === 'B') { const k = e.pid + ':' + e.tid; let s = open.get(k); if (!s) { s = []; open.set(k, s); } s.push(e); return null; }
    if (e.ph === 'E') { const s = open.get(e.pid + ':' + e.tid); const b = s && s.pop(); if (!b) { stats.unmatchedE++; return null; } stats.joinedBE++; const dur = e.ts - b.ts; if (dur < minUs) return null; return { ...b, ph: 'X', dur, tdur: (e.tts != null && b.tts != null) ? e.tts - b.tts : undefined, args: { ...(b.args || {}), ...(e.args || {}) } }; }
    if (e.ph === 'b' || e.ph === 'e') {
      const id = e.id2 ? JSON.stringify(e.id2) : String(e.id); const k = cat + '|' + id + '|' + e.name;
      if (e.ph === 'b') { let s = asyncOpen.get(k); if (!s) { s = []; asyncOpen.set(k, s); } s.push(e); return null; }
      const s = asyncOpen.get(k); const b = s && s.pop(); if (!b) return null; if (s.length === 0) asyncOpen.delete(k);
      stats.joinedAsync++; const dur = e.ts - b.ts; if (dur < minUs) return null;
      // An async event has no thread of its own: it is kept under a thread named after its category, in the process that wrote it.
      return { ...b, ph: 'X', dur, tid: 'async ' + cat, args: { ...(b.args || {}), ...(e.args || {}) } };
    }
    return null;
  };
  return { add, stats };
}

// A trace read piece by piece (Order 324): the trace of a frame-profile run can be many hundred megabytes of text, so it is
// never held whole. push(buf) takes the next piece of the JSON text {"traceEvents":[{...},{...}],...} and calls cb(event) for
// every complete event of the list; an event cut by the end of a piece is finished by the next piece.
export function traceFeeder(cb) {
  let started = false; let done = false; let depth = 0; let inStr = false; let esc = false; let parts = []; const st = { events: 0, bytes: 0, bad: 0, done: false };
  const push = (buf) => {
    st.bytes += buf.length; if (done) return; let i = 0;
    if (!started) { i = buf.indexOf(91); if (i < 0) return; started = true; i += 1; }
    let a = depth > 0 ? 0 : -1;
    for (; i < buf.length; i++) {
      const c = buf[i];
      if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false; continue; }
      if (c === 34) inStr = true;
      else if (c === 123) { if (depth === 0) a = i; depth++; }
      else if (c === 125) {
        depth--;
        if (depth === 0 && a >= 0) {
          parts.push(buf.subarray(a, i + 1)); const text = (parts.length === 1 ? parts[0] : Buffer.concat(parts)).toString('utf8'); parts = []; a = -1;
          let e = null; try { e = JSON.parse(text); } catch { e = null; st.bad++; }
          if (e) { st.events++; cb(e); }
        }
      } else if (c === 93 && depth === 0) { done = true; st.done = true; break; }
    }
    if (depth > 0 && a >= 0) parts.push(buf.subarray(a));
  };
  return { push, stats: st };
}
