// Job 494xa (measure only): a frame-time probe put into the page by the test's browser before the page's own
// code runs. It is in no file of the site and changes nothing in the game: it only listens.
// One requestAnimationFrame loop of its own records the gap between consecutive frames of the page. The emulated
// headset (iwer) drives the session's frames from the same window requestAnimationFrame, so the gap is the
// session's frame time while presenting, and the desktop page's frame time otherwise.
// Each frame carries the area and state the walker stood in (read from window.__DTE__.state() at most every
// 100 ms, and again right after any frame of 250 ms or more), so frames can be counted by area afterwards.
export const PROBE_SCRIPT = `(() => {
  if (window.__P494__) return;
  const rows = [];           // [tMs, gapMs, sampleIndex, workMs, programs linked in the frame, ms inside shader build calls in the frame]
  // frame-profile run (Order 324): after the six cause-run counts [6..11] come [12] texture calls, [13] ms in them, [14] KB handed over, [15] buffer calls, [16] ms, [17] KB, [18] ms in getParameter, [19] ms in other read-backs, [20] ms in shader-build calls
  const samples = [];        // { t, a: areaId, s: stateId, z, x, p: presenting, esc: escapeActive, mask: mask location, mw: mask waiting message up, tick }
  const marks = [];          // { t, label, ... } events the probe saw
  let last = 0, lastSampleT = -1e9, cur = -1, frames = 0, work = 0, presenting = false, xrWrapped = null;
  let maskWaitSeen = false, maskHandSeen = false, maskShownSeen = false, maskLook = 0;
  // The time spent inside the page's own frame callbacks (the game's stepping and drawing calls), frame by frame:
  // every callback given to requestAnimationFrame is timed as it runs. The callback itself is not changed.
  const raf0 = window.requestAnimationFrame.bind(window);
  // Split run only (window.__P494_SPLIT__ = 'query' or 'finish', env DTE_SPLIT): the GPU's own time for the commands of
  // a frame. 'query': a timer query (EXT_disjoint_timer_query_webgl2, TIME_ELAPSED) is opened before each of the page's
  // frame callbacks and closed after it; the GPU reports later how long those commands took it (summed per frame).
  // 'sync': after a callback that drew, the probe sets a fence (fenceSync) behind the frame's commands and looks, task
  // by task, for the moment the GPU has passed it: the time from the end of the script to the GPU being done, an upper
  // bound (the look can come late when the next frame's script is already running). Chrome's finish() is only a flush,
  // so it is not used. The context is the one the page itself draws with (taken at its draw calls); the page is unchanged.
  const SPLIT = window.__P494_SPLIT__ || '';
  const G = { prog: 0, tex: 0, buf: 0, vao: 0, draws: 0, tris: 0 };
  let glMain = null, tq = null, tqActive = false, finMs = 0, syncBusy = false;
  const ch = SPLIT === 'sync' ? new MessageChannel() : null;
  const tqPending = []; const gpu = []; const splitInfo = { mode: SPLIT, timerQuery: null, disjoint: 0, lost: 0, queries: 0 };
  window.requestAnimationFrame = (cb) => raf0((ts) => {
    const t0 = performance.now(); let q = null; const d0 = G.draws;
    if (tq && !tqActive && tqPending.length < 300) { try { q = glMain.createQuery(); glMain.beginQuery(tq.TIME_ELAPSED_EXT, q); tqActive = true; } catch (e) { q = null; } }
    if (DR && DR.begin) DR.begin(t0);
    try { return cb(ts); } finally {
      if (DR && DR.end) DR.end(t0);
      if (q) { try { glMain.endQuery(tq.TIME_ELAPSED_EXT); } catch (e) { /* context lost */ } tqActive = false; tqPending.push([frames, q]); splitInfo.queries++; }
      const t1 = performance.now(); work += t1 - t0;
      if (ch && glMain && !syncBusy && G.draws > d0 && glMain.fenceSync) {
        try {
          const s = glMain.fenceSync(glMain.SYNC_GPU_COMMANDS_COMPLETE, 0); glMain.flush(); syncBusy = true; const f = frames; splitInfo.queries++;
          ch.port1.onmessage = () => {
            let st; try { st = glMain.clientWaitSync(s, 0, 0); } catch (e) { st = glMain.WAIT_FAILED; }
            if (st === glMain.TIMEOUT_EXPIRED && performance.now() - t1 < 3000) { ch.port2.postMessage(0); return; }
            syncBusy = false; try { glMain.deleteSync(s); } catch (e) { /* gone */ }
            if (st === glMain.ALREADY_SIGNALED || st === glMain.CONDITION_SATISFIED) gpu.push([f, Math.round((performance.now() - t1) * 100) / 100]); else splitInfo.lost++;
          };
          ch.port2.postMessage(0);
        } catch (e) { syncBusy = false; }
      }
    }
  });
  // Frame-profile run only (window.__P494_FP__ set by the test before this script, env DTE_FP=1; Lead Order 324): the WebGL
  // calls that hand texture or buffer data to the GPU side, build shading programs or read back from the GPU side are
  // passed on through a function with a name of its own (gl_<call>, see fp324.mjs), so that the CPU profile books the
  // browser's time inside each call under that name. Per frame: texture calls, ms in them, KB handed over; the same for
  // buffer calls; ms inside getParameter; ms inside the other read-back calls; ms inside the shader-build calls.
  // This layer is put on first, so it is the innermost one. Every call is passed on unchanged.
  const FPX = window.__P494_FP__ || null; const F = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  if (FPX) {
    const size = (a) => { let n = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v && typeof v === 'object') { if (v.byteLength != null) n = Math.max(n, v.byteLength); else if (v.width && v.height) n = Math.max(n, (v.videoWidth || v.naturalWidth || v.width) * (v.videoHeight || v.naturalHeight || v.height) * 4); } } return n; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C || !C.prototype) continue; const P = C.prototype;
      const wrap = (name, k, bytes) => { const f0 = P[name]; const call = FPX.call[name]; if (typeof f0 !== 'function' || !call) return; P[name] = function (...a) { const t0 = performance.now(); try { return call(f0, this, a); } finally { F[k + 1] += performance.now() - t0; if (bytes) { F[k]++; try { F[k + 2] += bytes(a); } catch (e) { /* count only */ } } } }; };
      for (const n of FPX.kinds.tex) wrap(n, 0, size);
      wrap('bufferData', 3, (a) => (typeof a[1] === 'number' ? a[1] : size(a))); wrap('bufferSubData', 3, size);
      for (const n of FPX.kinds.gp) wrap(n, 5, null);
      for (const n of FPX.kinds.read) wrap(n, 6, null);
      for (const n of FPX.kinds.sh) wrap(n, 7, null);
    }
  }
  // Shading-program builds, counted frame by frame: every call that compiles, links or asks for the link result of a
  // shading program is counted and timed as it runs (WebGL 1 and 2). The calls themselves are passed on unchanged.
  let links = 0, shMs = 0;
  const GP = { n: 0, ms: 0, max: 0, over: [] };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C || !C.prototype) continue;
    for (const name of ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog']) {
      const f0 = C.prototype[name];
      if (typeof f0 !== 'function') continue;
      C.prototype[name] = function (...a) { if (name === 'linkProgram') links++; const t0 = performance.now(); try { return f0.apply(this, a); } finally { shMs += performance.now() - t0; } };
    }
    // Order 277 (b): getParameter is timed too (it is passed on unchanged). The emulator reads three clear values with it
    // at the start of every headset frame, and each read waits for the GPU side. Every call over 20 ms is kept as
    // [page ms at its start, pname as hex, ms]; the count and the sum of all calls are kept as well.
    const gp0 = C.prototype.getParameter;
    if (typeof gp0 === 'function') C.prototype.getParameter = function (p) { const t0 = performance.now(); try { return gp0.call(this, p); } finally { const d = performance.now() - t0; GP.n++; GP.ms += d; if (d > GP.max) GP.max = d; if (d > 20 && GP.over.length < 3000) GP.over.push([Math.round(t0 * 10) / 10, '0x' + Number(p).toString(16), Math.round(d * 10) / 10]); } };
  }
  // Cause run only: WHICH shading program each link call builds. three.js writes the material's name and its switches
  // as #define lines at the head of each shader text; they are read here from the texts the page itself hands to
  // WebGL (shaderSource, attachShader, linkProgram are passed on unchanged). Per link: page time, SHADER_NAME, the
  // switches that differ from the last program built under the same name (added, removed), and a short hash of the
  // two texts, so a program with the same switches but another body shows too.
  // Job 494yh: also the count of point lights the program is written for (link row [8]), read from the size of the
  // pointLights array in the fragment text (three.js writes the count into the text, not into a #define); 0 = none.
  const linkList = [];
  // Cause run only: is a built program ever drawn with afterwards? Per program: [link number, link time, draw calls
  // in all, first draw, last draw, {framebuffer number: draw calls within one second of the link},
  // {framebuffer number: draw calls later}]. Framebuffer 0 is the page's own canvas; the others are numbered in the
  // order the page first binds them. useProgram, bindFramebuffer and the draw calls are passed on unchanged.
  const useAll = []; let curUse = null; let curFb = 0;
  // 'calls' run with a cause run (Lead order file 67, Dec 28): the link number of a program object, for the slow-frame split below.
  let progNo = () => 0;
  if (window.__P494_CAUSE__) {
    const srcOf = new WeakMap(); const shadersOf = new WeakMap(); const lastDefs = {}; let nth = 0;
    const useOf = new WeakMap(); const fbIds = new WeakMap(); let fbN = 0;
    progNo = (pr) => { try { const u = useOf.get(pr); return u ? u[0] : 0; } catch { return 0; } };
    const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i += 7) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + t.length; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C || !C.prototype) continue;
      const ss0 = C.prototype.shaderSource; const at0 = C.prototype.attachShader; const lk0 = C.prototype.linkProgram;
      C.prototype.shaderSource = function (sh, text) { try { srcOf.set(sh, String(text)); } catch { /* not ours */ } return ss0.call(this, sh, text); };
      C.prototype.attachShader = function (pr, sh) { try { let l = shadersOf.get(pr); if (!l) { l = []; shadersOf.set(pr, l); } l.push(sh); } catch { /* not ours */ } return at0.call(this, pr, sh); };
      const up0 = C.prototype.useProgram; const bf0 = C.prototype.bindFramebuffer;
      // Job 8 d: was the program built through three.js's compileAsync (the page's warm-up path)? Only that path asks the
      // driver "is the build done yet" (COMPLETION_STATUS_KHR, 0x91B1); the draw path never does. Per program: the count
      // of such asks (use row [7]) and the page time of the first one (use row [8]). The call is passed on unchanged.
      const gp0 = C.prototype.getProgramParameter;
      C.prototype.getProgramParameter = function (pr, pname) { if (pname === 0x91B1) { const u = useOf.get(pr); if (u) { u[7] = (u[7] || 0) + 1; if (!u[8]) u[8] = Math.round(performance.now()); } } return gp0.call(this, pr, pname); };
      C.prototype.useProgram = function (pr) { curUse = pr ? (useOf.get(pr) || null) : null; return up0.call(this, pr); };
      C.prototype.bindFramebuffer = function (target, fb) { if (target !== 0x8CA8) { if (!fb) curFb = 0; else { let id = fbIds.get(fb); if (!id) { id = ++fbN; fbIds.set(fb, id); } curFb = id; } } return bf0.call(this, target, fb); };
      C.prototype.linkProgram = function (pr) {
        try {
          const defs = new Set(); let sname = ''; let stype = '?'; const hs = []; let nPoint = null;
          for (const sh of shadersOf.get(pr) || []) {
            const text = srcOf.get(sh) || ''; const side = text.includes('gl_Position') ? 'v' : 'f'; hs.push(side + hash(text)); if (side === 'f') { const pl = /uniform\\s+PointLight\\s+pointLights\\[\\s*(\\d+)\\s*\\]/.exec(text); nPoint = pl ? Number(pl[1]) : 0; }
            const lines = text.split('\\n', 260);
            for (const ln of lines) { const m = /^\\s*#define\\s+(\\S+)\\s*(.*)$/.exec(ln); if (!m) continue; if (m[1] === 'SHADER_NAME') sname = m[2].trim(); else if (m[1] === 'SHADER_TYPE') stype = m[2].trim(); else defs.add(side + ' ' + m[1] + (m[2] ? ' ' + m[2].trim() : '')); }
          }
          const name = (sname ? sname + ' / ' : '') + stype;
          const prev = lastDefs[name]; const added = []; const removed = [];
          if (prev) { for (const d of defs) if (!prev.has(d)) added.push(d); for (const d of prev) if (!defs.has(d)) removed.push(d); }
          lastDefs[name] = defs;
          linkList.push([Math.round(performance.now()), ++nth, name, prev ? 0 : 1, defs.size, added.slice(0, 24), removed.slice(0, 24), hs.join(' '), nPoint]);
          const u = [nth, Math.round(performance.now()), 0, 0, 0, {}, {}]; useOf.set(pr, u); useAll.push(u);
        } catch { /* the count above still holds */ }
        return lk0.call(this, pr);
      };
    }
  }
  // Cause run only (window.__P494_CAUSE__ set by the test, env DTE_CAUSE=1): what the page holds on the GPU and what it
  // draws, counted at the WebGL calls themselves: programs, textures, buffers and vertex arrays alive (create minus
  // delete), draw calls and triangles per frame. And, once a second and right after a long frame, the count of meshes
  // in the scene from the page's own window.__DTE__.meshInventory(). The calls are passed on unchanged.
  const CAUSE = !!window.__P494_CAUSE__;
  // Prompt run only (window.__P494_PROMPTS__ set by the test, env DTE_PROMPTS=1; Lead order file 91): which floating
  // world messages stand in the scene while the headset session presents. The text of each message canvas is noted
  // when the page draws it (fillText is passed on unchanged); the scene is read through the three.js library's own
  // "observe" event (the scene hook), at most as often as the state is read. Listening only.
  const PROMPTS = !!window.__P494_PROMPTS__; const promptSeen = {}; const promptDrawn = [];
  let promptN = 0, promptGroup = null, promptLookT = -1e9, promptReads = 0, promptErr = null;
  if (PROMPTS) {
    try {
      const ft0 = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...a) {
        try { const c0 = this.canvas; if (c0) { if (!c0.__p494L) c0.__p494L = []; if (c0.__p494L.length < 8) c0.__p494L.push(String(text).slice(0, 200)); } } catch (e) { /* listening only */ }
        try { const c = this.canvas; if (c && c.__p494t !== String(text)) { c.__p494t = String(text); if (promptDrawn.length < 600) promptDrawn.push([Math.round(performance.now()), String(text).slice(0, 200), presenting ? 1 : 0]); } } catch (e) { /* listening only */ }
        return ft0.call(this, text, ...a);
      };
      // Order 325: a message wrapped onto two lines is drawn as two texts after one wipe of its canvas; the lines since the last wipe are kept.
      const cr0 = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...a) {
        try { if (this.canvas) this.canvas.__p494L = []; } catch (e) { /* listening only */ }
        return cr0.apply(this, a);
      };
    } catch (e) { promptErr = String(e && e.message || e).slice(0, 120); }
  }
  // Still run only (window.__P494_STILLWANT__ set by the test, env DTE_STILLWANT=camp+gallery+burial; Lead order file 92):
  // the probe says when a wanted moment of the headset session is reached, and the test then takes one unmarked still of
  // the page. camp: 1 s after the session began, in Area 1. gallery: in Area 7, when a wall torch is lit, or 1.5 s into
  // the scorpion fight. burial: in Area 8, 1 s after the lid stands open (the mask lies in sight). Never in the escape.
  const STILLW = Array.isArray(window.__P494_STILLWANT__) ? window.__P494_STILLWANT__ : null; const stillDone = {};
  let swKey = '', swT = 0, sessT = -1;
  let gtT1 = -1; let gtT16 = -1;
  // Lead order file 101 (Dec 28, 10:50 PM): since when a world message stands visible (prompt run), and its text.
  let pvSince = -1; let pvText = '';
  const wantStill = (t, rec) => {
    if (!STILLW || !presenting) return;
    try {
      if (sessT < 0) { for (const m of marks) if (m.label === 'session_start') sessT = m.t; }
      const key = rec.a + '|' + rec.s; if (key !== swKey) { swKey = key; swT = t; }
      const dwell = t - swT;
      // Lead order file 96 (Dec 28, ~9:47 PM), names pillars+fight+escape: pillars: Area 4, 1 s after the mirrors stand aligned.
      // fight: Area 7, 1.5 s into the scorpion fight. escape: outside in the escape, 1.5 s into the Tomb Front run (or 0.7 s at the canyon mouth).
      if (rec.esc) {
        if (!stillDone.escape && STILLW.includes('escape') && ((rec.a === '2' && rec.s === 'escape_tomb_front' && dwell >= 1500) || (rec.a === '1' && rec.s === 'escape_canyon_mouth' && dwell >= 700))) { stillDone.escape = 1; marks.push({ t: Math.round(t), label: 'still_wanted_escape', tick: rec.tick, s: rec.s }); if (typeof window.__p494still === 'function') window.__p494still('escape', Math.round(t)); }
        return;
      }
      const fire = (name) => { stillDone[name] = 1; marks.push({ t: Math.round(t), label: 'still_wanted_' + name, tick: rec.tick, s: rec.s }); if (typeof window.__p494still === 'function') window.__p494still(name, Math.round(t)); };
      if (!stillDone.camp && STILLW.includes('camp') && rec.a === '1' && sessT >= 0 && t - sessT >= 1000) fire('camp');
      if (!stillDone.gallery && STILLW.includes('gallery') && rec.a === '7' && (rec.gt >= 1 || (rec.s === 'gallery_scorpion_fight' && dwell >= 1500))) fire('gallery');
      // Lead order file 93 (Dec 28, 9:08 PM): one still 1.5 s after the first Gallery wall torch lights, one 1.5 s after the 16th.
      if (rec.gt >= 1 && gtT1 < 0) gtT1 = t;
      if (rec.gt >= 16 && gtT16 < 0) gtT16 = t;
      if (!stillDone.torchfirst && STILLW.includes('torchfirst') && gtT1 >= 0 && t - gtT1 >= 1500) fire('torchfirst');
      if (!stillDone.torchall && STILLW.includes('torchall') && gtT16 >= 0 && t - gtT16 >= 1500) fire('torchall');
      if (!stillDone.pillars && STILLW.includes('pillars') && rec.a === '4' && rec.s === 'pillars_mirrors_aligned' && dwell >= 1000) fire('pillars');
      if (!stillDone.fight && STILLW.includes('fight') && rec.a === '7' && rec.s === 'gallery_scorpion_fight' && dwell >= 1500) fire('fight');
      // Lead order file 101: fightprompt: in the scorpion fight, 0.3 s after a world message stands visible (prompt run only).
      // fightlate: 4.5 s into the fight. torchclose and others: asked by the drive with the mark still:<name> (see mark below).
      if (!stillDone.fightprompt && STILLW.includes('fightprompt') && rec.a === '7' && rec.s === 'gallery_scorpion_fight' && pvSince >= 0 && t - pvSince >= 300) { fire('fightprompt'); marks.push({ t: Math.round(t), label: 'prompt_at_still', text: String(pvText).slice(0, 80) }); }
      if (!stillDone.fightlate && STILLW.includes('fightlate') && rec.a === '7' && rec.s === 'gallery_scorpion_fight' && dwell >= 4500) fire('fightlate');
      if (!stillDone.burial && STILLW.includes('burial') && rec.a === '8' && rec.s === 'burial_lid_open' && dwell >= 1000) fire('burial');
    } catch (e) { /* listening only */ }
  };
  const readPrompts = (t, rec) => {
    if (!PROMPTS || !presenting) return;
    try {
      if (!promptGroup) {
        if (t - promptLookT < 1000) return;
        promptLookT = t;
        const S = window.__P494_SCENE__; if (!S) return;
        for (const sc of S.scenes) { const g = sc.getObjectByName('world-messages'); if (g) { promptGroup = g; break; } }
        if (!promptGroup) return;
      }
      promptReads++;
      let vis = 0;
      for (const c of promptGroup.children) {
        if (!c.visible) continue;
        const m = c.material; const img = m && m.map && m.map.image; const text = img && img.__p494t ? img.__p494t : '(text not read)';
        const op = m && typeof m.opacity === 'number' ? m.opacity : 1;
        vis++; pvText = text;
        let e = promptSeen[text];
        if (!e) { if (promptN >= 400) continue; promptN++; e = promptSeen[text] = { t: Math.round(t), a: rec.a, s: rec.s, tick: rec.tick, n: 0, op: 0, lastT: 0 }; }
        e.n++; if (op > e.op) e.op = Math.round(op * 100) / 100; e.lastT = Math.round(t);
      }
      if (vis > 0) { if (pvSince < 0) pvSince = t; } else pvSince = -1;
    } catch (e) { promptErr = String(e && e.message || e).slice(0, 120); }
  };
  
  const inv = [];            // [tMs, meshes in the scene, cost of the read in ms]
  let lastInvT = -1e9;
  if (CAUSE || SPLIT) {
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C || !C.prototype) continue;
      const count = (name, key, by) => { const f0 = C.prototype[name]; if (typeof f0 !== 'function') return; C.prototype[name] = function (...a) { G[key] += by; return f0.apply(this, a); }; };
      count('createProgram', 'prog', 1); count('deleteProgram', 'prog', -1);
      count('createTexture', 'tex', 1); count('deleteTexture', 'tex', -1);
      count('createBuffer', 'buf', 1); count('deleteBuffer', 'buf', -1);
      count('createVertexArray', 'vao', 1); count('deleteVertexArray', 'vao', -1);
      const draw = (name, countAt, instAt) => { const f0 = C.prototype[name]; if (typeof f0 !== 'function') return; C.prototype[name] = function (...a) { if (SPLIT && glMain !== this && this.createQuery) { glMain = this; tq = null; if (SPLIT === 'query') { try { tq = this.getExtension('EXT_disjoint_timer_query_webgl2'); } catch (e) { tq = null; } splitInfo.timerQuery = !!tq; } } G.draws++; if (curUse) { const u = curUse; u[2]++; if (!u[3]) u[3] = Math.round(last); u[4] = Math.round(last); const m = last - u[1] <= 1000 ? u[5] : u[6]; m[curFb] = (m[curFb] || 0) + 1; } const n = a[countAt] | 0; const k = instAt < 0 ? 1 : (a[instAt] | 0); G.tris += (a[0] === 4 ? Math.floor(n / 3) : a[0] === 5 || a[0] === 6 ? Math.max(0, n - 2) : 0) * k; return f0.apply(this, a); }; };
      draw('drawElements', 1, -1); draw('drawArrays', 2, -1); draw('drawElementsInstanced', 1, 4); draw('drawArraysInstanced', 2, 3); draw('drawRangeElements', 3, -1);
    }
    if (CAUSE) { try { performance.mark('p494sync:' + performance.now()); } catch (e) { /* no mark, no trace match */ } }
  }
  // Cause run only (Lead Order 242 item 2, Dec 29): an ESTIMATE of the bytes of every texture alive, kept at the WebGL
  // calls that give a texture its size (texStorage2D/3D, texImage2D/3D, compressedTexImage2D/3D, copyTexImage2D,
  // generateMipmap, deleteTexture). Every call is passed on unchanged; the bookkeeping is inside try/catch. Sized by
  // the internal format (compressed: bytes of the data handed over, or blocks of 4x4), a mipmap chain made by the card
  // counted as one third more. Render buffers are not textures and are not counted. What the driver really holds is
  // not known to a page, so this is an estimate.
  const TX = { live: new Map(), bytes: 0, peak: { t: 0, n: 0, bytes: 0 }, peakParts: null, series: [], lastT: -1e9, unknown: {}, err: 0, calls: 0, ctx: new WeakMap() };
  const txOf = (r) => (r.st != null ? r.st : (() => { let sum = 0, base = 0; for (const [k, v] of r.lv) { sum += v; if (k.endsWith(':0')) base += v; } return r.mip ? Math.max(sum, base * 4 / 3) : sum; })());
  const txParts = () => { const by = {}; const top = []; for (const r of TX.live.values()) { const b = txOf(r); const k = Number(r.fmt || 0).toString(16); const e = (by[k] ||= [0, 0]); e[0]++; e[1] += b; top.push([Math.round(b / 10485.76) / 100, r.w || 0, r.h || 0, k, r.levels || (r.mip ? 'mip' : r.lv.size), r.cube ? 6 : (r.d || 1)]); } top.sort((x, y) => y[0] - x[0]); for (const k of Object.keys(by)) by[k][1] = Math.round(by[k][1] / 10485.76) / 100; return { byFormat: by, top: top.slice(0, 16) }; };
  // The split at the peak is taken at the last moment the peak still stands: just before a texture is deleted, or at the read-out.
  const txPeakSnap = () => { if (!TX.dirty) return; TX.dirty = false; try { TX.peakParts = txParts(); TX.peakParts.t = TX.peak.t; TX.peakParts.bytes = TX.bytes; } catch (e) { TX.err++; } };
  if (CAUSE) {
    const BLOCK = { 0x83f0: 8, 0x83f1: 8, 0x83f2: 16, 0x83f3: 16, 0x8c4c: 8, 0x8c4d: 8, 0x8c4e: 16, 0x8c4f: 16, 0x8dbb: 8, 0x8dbc: 8, 0x8dbd: 16, 0x8dbe: 16, 0x8e8c: 16, 0x8e8d: 16, 0x8e8e: 16, 0x8e8f: 16, 0x9270: 8, 0x9271: 8, 0x9272: 16, 0x9273: 16, 0x9274: 8, 0x9275: 8, 0x9276: 8, 0x9277: 8, 0x9278: 16, 0x9279: 16, 0x8d64: 8, 0x93b0: 16, 0x93d0: 16 };
    const BPP = { 0x8058: 4, 0x8c43: 4, 0x8051: 4, 0x8c41: 4, 0x8229: 1, 0x822b: 2, 0x881a: 8, 0x881b: 8, 0x8814: 16, 0x8815: 16, 0x822d: 2, 0x822e: 4, 0x822f: 4, 0x8230: 8, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x8c3a: 4, 0x8c3d: 4, 0x8d62: 2, 0x8056: 2, 0x8057: 2, 0x8059: 4, 0x822a: 2, 0x822c: 4, 0x805b: 8, 0x8231: 1, 0x8232: 1, 0x8233: 2, 0x8234: 2, 0x8235: 4, 0x8236: 4, 0x8d7c: 4, 0x8d8e: 4, 0x8d76: 8, 0x8d88: 8, 0x8d70: 16, 0x8d82: 16 };
    const COMP = { 0x1908: 4, 0x1907: 4, 0x1909: 1, 0x1906: 1, 0x190a: 2, 0x1902: 1, 0x84f9: 1 };
    const bpp = (f, type) => { if (BPP[f]) return BPP[f]; if (COMP[f]) { const per = type === 0x1406 || type === 0x1405 || type === 0x84fa ? 4 : (type === 0x140b || type === 0x8d61 || type === 0x1403 ? 2 : 1); return type === 0x8033 || type === 0x8034 || type === 0x8363 ? 2 : COMP[f] * per; } TX.unknown[Number(f).toString(16)] = (TX.unknown[Number(f).toString(16)] || 0) + 1; return 4; };
    const lvl = (f, type, w, h) => (BLOCK[f] ? Math.ceil(w / 4) * Math.ceil(h / 4) * BLOCK[f] : w * h * bpp(f, type));
    const note = () => { const t = performance.now(); if (TX.bytes > TX.peak.bytes) { TX.peak = { t: Math.round(t), n: TX.live.size, bytes: TX.bytes }; TX.dirty = true; } if (t - TX.lastT >= 250) { TX.lastT = t; if (TX.series.length < 6000) TX.series.push([Math.round(t), TX.live.size, Math.round(TX.bytes / 104857.6) / 10]); } };
    const st = (gl) => { let c = TX.ctx.get(gl); if (!c) { c = { unit: 0x84c0, b: {} }; TX.ctx.set(gl, c); } return c; };
    const cur = (gl, target) => { const c = st(gl); const tg = target >= 0x8515 && target <= 0x851a ? 0x8513 : target; const tex = c.b[c.unit + ':' + tg]; return tex ? TX.live.get(tex) : null; };
    const upd = (gl, target, f) => { try { TX.calls++; const r = cur(gl, target); if (!r) return; const b0 = txOf(r); f(r); TX.bytes += txOf(r) - b0; note(); } catch (e) { TX.err++; } };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C || !C.prototype) continue;
      const P = C.prototype;
      const hook = (name, before, after) => { const f0 = P[name]; if (typeof f0 !== 'function') return; P[name] = function (...a) { if (before) { try { before(this, a); } catch (e) { TX.err++; } } const r = f0.apply(this, a); if (after) { try { after(this, a, r); } catch (e) { TX.err++; } } return r; }; };
      hook('createTexture', null, (gl, a, r) => { if (r) TX.live.set(r, { st: null, lv: new Map(), mip: false, fmt: 0, w: 0, h: 0 }); });
      hook('deleteTexture', (gl, a) => { const r = a[0] && TX.live.get(a[0]); if (r) { txPeakSnap(); TX.bytes -= txOf(r); TX.live.delete(a[0]); note(); } });
      hook('activeTexture', null, (gl, a) => { st(gl).unit = a[0]; });
      hook('bindTexture', null, (gl, a) => { const c = st(gl); c.b[c.unit + ':' + a[0]] = a[1] || null; });
      hook('texStorage2D', null, (gl, a) => upd(gl, a[0], (r) => { let sum = 0; for (let i = 0; i < a[1]; i++) sum += lvl(a[2], 0x1401, Math.max(1, a[3] >> i), Math.max(1, a[4] >> i)); r.cube = a[0] === 0x8513; r.st = sum * (r.cube ? 6 : 1); r.fmt = a[2]; r.w = a[3]; r.h = a[4]; r.levels = a[1]; }));
      hook('texStorage3D', null, (gl, a) => upd(gl, a[0], (r) => { let sum = 0; for (let i = 0; i < a[1]; i++) sum += lvl(a[2], 0x1401, Math.max(1, a[3] >> i), Math.max(1, a[4] >> i)) * (a[0] === 0x806f ? Math.max(1, a[5] >> i) : a[5]); r.st = sum; r.fmt = a[2]; r.w = a[3]; r.h = a[4]; r.d = a[5]; r.levels = a[1]; }));
      hook('texImage2D', null, (gl, a) => upd(gl, a[0], (r) => { let w, h, type; if (a.length >= 9) { w = a[3]; h = a[4]; type = a[7]; } else { const src = a[5] || {}; w = src.videoWidth || src.naturalWidth || src.displayWidth || src.width || 0; h = src.videoHeight || src.naturalHeight || src.displayHeight || src.height || 0; type = a[4]; } r.lv.set(a[0] + ':' + a[1], lvl(a[2], type, w, h)); if (a[1] === 0) { r.fmt = a[2]; r.w = w; r.h = h; r.cube = a[0] >= 0x8515 && a[0] <= 0x851a; } }));
      hook('texImage3D', null, (gl, a) => upd(gl, a[0], (r) => { r.lv.set(a[0] + ':' + a[1], lvl(a[2], a[8], a[3], a[4]) * a[5]); if (a[1] === 0) { r.fmt = a[2]; r.w = a[3]; r.h = a[4]; r.d = a[5]; } }));
      hook('compressedTexImage2D', null, (gl, a) => upd(gl, a[0], (r) => { const d = a[6]; const n = typeof d === 'number' ? d : (d && d.byteLength != null ? (a[8] ? a[8] * (d.BYTES_PER_ELEMENT || 1) : d.byteLength) : lvl(a[2], 0x1401, a[3], a[4])); r.lv.set(a[0] + ':' + a[1], n); if (a[1] === 0) { r.fmt = a[2]; r.w = a[3]; r.h = a[4]; r.cube = a[0] >= 0x8515 && a[0] <= 0x851a; } }));
      hook('compressedTexImage3D', null, (gl, a) => upd(gl, a[0], (r) => { const d = a[7]; const n = typeof d === 'number' ? d : (d && d.byteLength != null ? d.byteLength : lvl(a[2], 0x1401, a[3], a[4]) * a[5]); r.lv.set(a[0] + ':' + a[1], n); if (a[1] === 0) { r.fmt = a[2]; r.w = a[3]; r.h = a[4]; r.d = a[5]; } }));
      hook('copyTexImage2D', null, (gl, a) => upd(gl, a[0], (r) => { r.lv.set(a[0] + ':' + a[1], lvl(a[2], 0x1401, a[5], a[6])); if (a[1] === 0) { r.fmt = a[2]; r.w = a[5]; r.h = a[6]; } }));
      hook('generateMipmap', null, (gl, a) => upd(gl, a[0], (r) => { r.mip = true; }));
    }
    try { performance.setResourceTimingBufferSize(8000); } catch (e) { /* the default buffer of 250 stays */ }
  }
  // Cause run only (Lead order file 74, Dec 28): for every frame of 500 ms or more the JS heap in use at the end of the
  // frame before and at its own end (performance.memory; exact only with --enable-precise-memory-info, env DTE_HEAP=1),
  // the browser's own long-task entries of 500 ms or more, and the page time and cost of every read the test makes
  // of this probe (take), so that a long frame can be set against garbage collection and against the test's own work.
  const longF = []; const longT = []; const longA = []; const pulls = []; let heapPrev = null;
  const heapNow = () => { try { return performance.memory ? performance.memory.usedJSHeapSize : null; } catch (e) { return null; } };
  if (CAUSE && window.PerformanceObserver) {
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (longA.length < 20000) longA.push([Math.round(e.startTime * 10) / 10, Math.round(e.duration * 10) / 10]); if (e.duration >= 400 && longT.length < 300) longT.push([Math.round(e.startTime), Math.round(e.duration), e.name, (e.attribution && e.attribution[0] && e.attribution[0].containerType) || '']); } }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* no long-task entries in this browser */ }
  }
  // 'calls' run only (DTE_SPLIT=calls): where the script time of a frame goes. Every WebGL2 and 2D-canvas call of the
  // page is timed as it runs and summed by call name, per area (key: p or n for presenting or not, the area id, e for
  // the escape). The timing itself costs a little per call, so the frame times of such a run are not rows.
  const callsBy = {}; const callsFrames = {}; let callsCur = {};
  // Slow-frame split (Lead order file 67, Dec 28): for every frame of 250 ms or more of a 'calls' run, the ten calls
  // that took the most time in it [name, ms, count], the time inside all timed calls, and each single call of 20 ms or
  // more [name, ms, link number of the program in use, link number of the program passed as first argument, second
  // argument if it is a text (a uniform name) or the first if it is a number]. Link numbers are 0 outside a cause run.
  const callsSlow = []; let callsLong = [];
  const callsKey = () => { const s = samples[cur]; return (s && s.p ? 'p' : 'n') + (s && s.a != null ? s.a : '?') + (s && (s.esc || /^escape_/.test(String(s.s))) ? 'e' : ''); };
  if (SPLIT === 'calls') {
    const wrapAll = (proto, tag) => {
      if (!proto) return;
      for (const name of Object.getOwnPropertyNames(proto)) {
        const d = Object.getOwnPropertyDescriptor(proto, name);
        if (!d || typeof d.value !== 'function' || name === 'constructor') continue;
        const f0 = d.value;
        // Summed for the running frame first; kept only if the frame turns out steady (see the frame end below).
        // The state reads (getParameter) are kept apart by what they read, as a hex number.
        proto[name] = function (...a) { const t0 = performance.now(); try { return f0.apply(this, a); } finally { const dt = performance.now() - t0; const key = name === 'getParameter' ? 'getParameter:' + Number(a[0]).toString(16) : tag + name; const e = (callsCur[key] ||= [0, 0]); e[0] += dt; e[1]++; if (dt >= 20 && callsLong.length < 16) callsLong.push([key, Math.round(dt * 10) / 10, curUse ? curUse[0] : 0, a[0] && typeof a[0] === 'object' ? progNo(a[0]) : 0, typeof a[1] === 'string' ? a[1].slice(0, 48) : (typeof a[0] === 'number' ? a[0] : '')]); } };
      }
    };
    wrapAll(window.WebGL2RenderingContext && window.WebGL2RenderingContext.prototype, '');
    wrapAll(window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype, '2d.');
  }
  // 'draws' run only (DTE_SPLIT=draws, with DTE_CAUSE=1; Lead order files 66-69, Dec 28): WHICH queued draw the GPU
  // process is slow on. The 'calls' run showed the long frames waiting in the emulator's own first state read of a
  // frame (getParameter(COLOR_CLEAR_VALUE)), that is for the GPU process to work off what earlier frames queued. Here
  // the probe asks that same question itself (the same read, taken before any wrapping; it changes no state): after
  // every draw during the 3 s after any linkProgram, after every 32nd draw otherwise, and once at the end of every
  // frame callback that drew. Each ask is timed. Kept per frame callback when the emulator's own first read, the ask
  // at the end or any single ask after a draw took 50 ms or more, or the callback took 150 ms or more (the first run,
  // 3:29 PM Dec 28, kept every callback whose asks summed to 20 ms and filled its 800 places 74 s in): [page time at its start, callback ms, draws, programs
  // linked in it, 1 if every draw was asked, ms of the emulator's first read (-1 = none), ms of all asks after draws,
  // ms of the ask at the end, asks, [[draw index, ms, link number of the program in use, framebuffer number, call
  // name] for each ask of 5 ms or more]]. tot: [callbacks, asks, ms of asks after draws, ms of asks at the end, ms of
  // the emulator's first reads, callbacks with every draw asked]. The asks slow the walk: its frame times are not rows.
  const DR = SPLIT === 'draws' ? { kept: [], tot: [0, 0, 0, 0, 0, 0], cb: null, hotUntil: 0 } : null;
  if (DR) {
    const P = window.WebGL2RenderingContext && window.WebGL2RenderingContext.prototype;
    if (P) {
      const gp1 = P.getParameter; const lk1 = P.linkProgram;
      const ask = (gl) => { const t0 = performance.now(); try { gp1.call(gl, 0x0C22); } catch (e) { /* context lost */ } return performance.now() - t0; };
      P.linkProgram = function (pr) { DR.hotUntil = performance.now() + 3000; if (DR.cb) DR.cb.links++; return lk1.call(this, pr); };
      P.getParameter = function (pn) { const c = DR.cb; if (pn === 0x0C22 && c && c.first < 0) { const t0 = performance.now(); try { return gp1.call(this, pn); } finally { c.first = performance.now() - t0; } } return gp1.call(this, pn); };
      for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
        const f0 = P[name]; if (typeof f0 !== 'function') continue;
        P[name] = function (...a) {
          const r = f0.apply(this, a); const c = DR.cb;
          if (c) {
            c.gl = this; c.draws++; if (DR.hotUntil > c.t) c.hot = 1;
            if (c.hot || c.draws % 32 === 0) { const dt = ask(this); c.sum += dt; c.asks++; if (dt > c.top) c.top = dt; if (dt >= 5 && c.list.length < 60) c.list.push([c.draws, Math.round(dt * 10) / 10, curUse ? curUse[0] : 0, curFb, name]); }
          }
          return r;
        };
      }
      DR.begin = (t0) => { DR.cb = { t: t0, hot: 0, links: 0, draws: 0, first: -1, sum: 0, asks: 0, top: 0, list: [], gl: null }; };
      DR.end = (t0) => {
        const c = DR.cb; DR.cb = null; if (!c) return;
        let end = 0; if (c.gl && c.draws) { end = ask(c.gl); c.asks++; }
        const ms = performance.now() - t0; const T = DR.tot; T[0]++; T[1] += c.asks; T[2] += c.sum; T[3] += end; if (c.first > 0) T[4] += c.first; if (c.hot) T[5]++;
        if ((c.first >= 50 || end >= 50 || c.top >= 50 || ms >= 150) && DR.kept.length < 1500) DR.kept.push([Math.round(t0), Math.round(ms * 10) / 10, c.draws, c.links, c.hot, Math.round(c.first * 10) / 10, Math.round(c.sum * 10) / 10, Math.round(end * 10) / 10, c.asks, c.list]);
      };
    }
  }
  const readInv = (t) => { lastInvT = t; try { const t0 = performance.now(); const l = window.__DTE__.meshInventory(); inv.push([Math.round(t), Array.isArray(l) ? l.length : -1, Math.round((performance.now() - t0) * 10) / 10]); } catch (e) { inv.push([Math.round(t), -1, 0]); } };
  // Lead order file 101: the game's automatic picture step-down asks each view of a session frame for a viewport scale
  // (XRView.requestViewportScale, 0.75 when stepped down, 1 when stepped back up). Listening only: each call is counted and
  // each change of the value asked is kept with the page clock; the call itself goes on unchanged.
  const vps = { wrapped: false, calls: 0, changes: [] }; let vpsLast = null; let vpsClass = null;
  const watchVps = () => {
    const V = window.XRView;
    if (!V || V === vpsClass || !V.prototype || typeof V.prototype.requestViewportScale !== 'function') return;
    vpsClass = V; vps.wrapped = true;
    const f0 = V.prototype.requestViewportScale;
    V.prototype.requestViewportScale = function (sc) {
      vps.calls++;
      if (sc !== vpsLast) { vpsLast = sc; const tn = Math.round(performance.now()); if (vps.changes.length < 400) vps.changes.push([tn, sc]); marks.push({ t: tn, label: 'viewport_scale_asked', scale: sc }); }
      return f0.call(this, sc);
    };
  };
  const watchXr = () => {
    const xr = navigator.xr;
    if (!xr || xr === xrWrapped || !xr.requestSession) return;
    xrWrapped = xr;
    const rs = xr.requestSession.bind(xr);
    xr.requestSession = async (...a) => { const session = await rs(...a); presenting = true; marks.push({ t: Math.round(performance.now()), label: 'session_start' }); session.addEventListener('end', () => { presenting = false; marks.push({ t: Math.round(performance.now()), label: 'session_end' }); }); return session; };
  };
  const sample = (t) => {
    lastSampleT = t;
    watchXr(); watchVps();
    let rec = { t: Math.round(t), a: null, s: null };
    try {
      const d = window.__DTE__;
      const st = d && d.state ? d.state() : null;
      if (st) {
        rec.a = String(st.areaId); rec.s = st.stateId; rec.tick = st.tick;
        rec.x = Math.round(st.walker.x * 100) / 100; rec.z = Math.round(st.walker.z * 100) / 100;
        rec.esc = !!(st.mechanisms && st.mechanisms.escapeActive);
        // The Gallery's own causes of a shading-program build: how many wall torches are lit, the scorpion's state.
        const mm = st.mechanisms || {};
        rec.gt = Array.isArray(mm.galleryTorchesLit) ? mm.galleryTorchesLit.filter(Boolean).length : 0;
        rec.sc = (mm.scorpionEmerged ? 1 : 0) + (mm.scorpionDefeated ? 2 : 0); rec.sh = mm.scorpionHitsTaken || 0;
        const inv = st.tools && st.tools.inventory; rec.mask = inv && inv.mask ? inv.mask.location : null;
        const msgs = st.tools && st.tools.doorSealMessages;
        rec.mw = !!(msgs && msgs.some((m) => m.thing === 'mask'));
        if (rec.mw && !maskWaitSeen) { maskWaitSeen = true; marks.push({ t: Math.round(t), label: 'mask_pickup_refused_first', tick: st.tick }); }
        if (rec.mask === 'main_hand' && !maskHandSeen) { maskHandSeen = true; marks.push({ t: Math.round(t), label: 'mask_in_hand_state', tick: st.tick }); }
      }
      rec.p = presenting;
      readPrompts(t, rec);
      wantStill(t, rec);
    } catch (e) { rec.err = String(e && e.message || e).slice(0, 80); }
    const prev = samples[cur];
    if (prev && prev.a === rec.a && prev.s === rec.s && prev.p === rec.p && prev.esc === rec.esc && prev.mask === rec.mask && prev.mw === rec.mw && prev.gt === rec.gt && prev.sc === rec.sc && prev.sh === rec.sh) { prev.z = rec.z; prev.x = rec.x; prev.tick = rec.tick; return; }
    samples.push(rec); cur = samples.length - 1;
  };
  // Once the state says the mask is in the hand: is its mesh drawn (visible, inside the eye views or the desktop view)? Read from the scene by code, a few frames only.
  const lookForMask = (t) => {
    if (!maskHandSeen || maskShownSeen || maskLook > 600) return;
    maskLook++;
    try {
      const r = window.__DTE__.sessionReport();
      const m = r && r.things ? r.things.mask : null;
      if (m && m.visible) { maskShownSeen = true; marks.push({ t: Math.round(t), label: 'mask_mesh_visible', framesLooked: maskLook, box: m.box.map((v) => Math.round(v * 100) / 100), eyes: m.inEyes.length, farM: m.inEyes.map((e) => Math.round(e.far * 100) / 100) }); }
    } catch (e) { /* next frame */ }
  };
  const tick = () => {
    const now = performance.now();
    if (last > 0) {
      const dt = now - last;
      // In the Burial Chamber and at the start of the escape the state is read every frame (it costs about 0.02 ms), so the mask marks are exact to the frame.
      const here = samples[cur]; const atMask = !SPLIT && here && (here.a === '7' || here.a === '8' || here.a === '9'); // every frame in the Gallery too (not in a split run: it can make many hundred frames a second)
      if (atMask || now - lastSampleT >= 100 || dt >= 250) sample(now);
      lookForMask(now);
      const row = [Math.round(now * 10) / 10, Math.round(dt * 100) / 100, cur, Math.round(work * 100) / 100, links, Math.round(shMs)];
      if (CAUSE || SPLIT) { row.push(G.prog, G.tex, G.buf, G.vao, G.draws, G.tris); G.draws = 0; G.tris = 0; }
      if (FPX) { const q = (v) => Math.round(v * 10) / 10; row.push(F[0], q(F[1]), Math.round(F[2] / 1024), F[3], q(F[4]), Math.round(F[5] / 1024), q(F[6]), q(F[7]), q(F[8])); F.fill(0); }
      if (CAUSE) { const h = heapNow(); if (dt >= 400 && longF.length < 300) longF.push([Math.round(now), Math.round(dt), cur, Math.round(work), links, heapPrev, h]); heapPrev = h; }
      if (CAUSE && window.__DTE__ && window.__DTE__.meshInventory && (now - lastInvT >= 1000 || dt >= 1000)) readInv(now);
      if (SPLIT) { row.push(frames, Math.round(finMs * 100) / 100); finMs = 0; }
      if (SPLIT === 'calls') {
        if (dt < 250 && links === 0) { const k = callsKey(); const f = (callsFrames[k] ||= [0, 0, 0]); f[0]++; f[1] += work; f[2] += dt; const b = (callsBy[k] ||= {}); for (const n in callsCur) { const e = (b[n] ||= [0, 0]); e[0] += callsCur[n][0]; e[1] += callsCur[n][1]; } }
        if (dt >= 250 && callsSlow.length < 400) { let sum = 0; const top = []; for (const n in callsCur) { sum += callsCur[n][0]; top.push([n, Math.round(callsCur[n][0] * 10) / 10, callsCur[n][1]]); } top.sort((p, q) => q[1] - p[1]); callsSlow.push([Math.round(now), Math.round(dt), cur, Math.round(work), links, Math.round(sum), top.slice(0, 10), callsLong]); }
        callsCur = {}; callsLong = [];
      }
      // The timer queries the GPU has answered by now (the answer comes a frame or more later).
      if (tq) {
        let k = 0;
        while (tqPending.length && k < 32) {
          const [f, q] = tqPending[0]; let ok = false;
          try { ok = glMain.getQueryParameter(q, glMain.QUERY_RESULT_AVAILABLE); } catch (e) { ok = null; }
          if (ok === false) { if (tqPending.length > 600) { tqPending.shift(); try { glMain.deleteQuery(q); } catch (e) { /* gone */ } splitInfo.lost++; continue; } break; }
          tqPending.shift(); k++;
          if (ok) { let dj = false; try { dj = glMain.getParameter(tq.GPU_DISJOINT_EXT); } catch (e) { dj = true; } if (dj) splitInfo.disjoint++; else gpu.push([f, Math.round(glMain.getQueryParameter(q, glMain.QUERY_RESULT) / 1e4) / 100]); } else splitInfo.lost++;
          try { glMain.deleteQuery(q); } catch (e) { /* gone */ }
        }
      }
      rows.push(row);
      links = 0; shMs = 0;
      frames++;
    } else sample(now);
    work = 0;
    last = now;
    raf0(tick);
  };
  raf0(tick);
  window.__P494__ = {
    mark(label) { marks.push({ t: Math.round(performance.now()), label }); if (typeof label === 'string' && label.indexOf('still:') === 0 && STILLW && typeof window.__p494still === 'function') { const n = label.slice(6); if (STILLW.includes(n) && !stillDone[n]) { stillDone[n] = 1; window.__p494still(n, Math.round(performance.now())); } } },
    /** Order file 101: every change of the viewport scale the page asked a view of a session frame for (the game's automatic step-down). */
    vps() { return vps; },
    /** Hands over what was recorded since the last call (frames are removed, samples and marks are kept by index). */
    /** Cause run: the use record of every program built (see useAll above). */
    uses() { return useAll; },
    /** Order 277 (b): the getParameter calls: count, ms in all, longest, and every call over 20 ms [page ms, pname, ms]. */
    gp() { return { calls: GP.n, ms: Math.round(GP.ms * 10) / 10, maxMs: Math.round(GP.max * 10) / 10, over20: GP.over, frameClearEnabled: (window.__EMU__ ? window.__EMU__.frameClearEnabled : null), noClearSet: window.__P494_NOCLEAR_SET__ === true }; },
    /** Cause run (Order 242): the estimate of the bytes of all textures alive: now, at its peak (with the split by internal format and the 16 largest), and its course [page ms, textures alive, MiB] at most four times a second. */
    tex() { txPeakSnap(); let now = null; try { now = txParts(); } catch (e) { now = { error: String(e.message || e) }; } const mib = (b) => Math.round(b / 10485.76) / 100; return { on: CAUSE, aliveByCount: G.tex, alive: TX.live.size, MiB: mib(TX.bytes), now, peak: { tMs: TX.peak.t, alive: TX.peak.n, MiB: mib(TX.peak.bytes) }, peakParts: TX.peakParts ? { tMs: TX.peakParts.t, MiB: mib(TX.peakParts.bytes), byFormat: TX.peakParts.byFormat, top: TX.peakParts.top } : null, series: TX.series, unknownFormats: TX.unknown, errors: TX.err, sizeCalls: TX.calls }; },
    /** Cause run (Order 242): every file the page fetched, by the browser's own resource timing: [page ms when its response ended, ms it took, bytes, last two parts of its path]. */
    res() { try { return performance.getEntriesByType('resource').map((e) => [Math.round(e.responseEnd), Math.round(e.duration), e.encodedBodySize || e.transferSize || 0, String(e.name).split('?')[0].split('/').slice(-2).join('/').slice(0, 80)]); } catch (e) { return [['error', String(e.message || e)]]; } },
    /** Prompt run: the world messages that stood in the scene while presenting, and every text the page drew to a canvas. */
    prompts() { return { on: PROMPTS, reads: promptReads, group: !!promptGroup, err: promptErr, seen: promptSeen, drawn: promptDrawn }; },
    /** Order 325: the world messages that stand visible in the scene right now, with their text (prompt run only). */
    promptsNow() {
      const o = [];
      try {
        if (!promptGroup) return { err: 'no world-messages group yet' };
        for (const c of promptGroup.children) {
          if (!c.visible) continue;
          const m = c.material; const img = m && m.map && m.map.image;
          o.push({ text: img && img.__p494L && img.__p494L.length ? img.__p494L.join(' ') : (img && img.__p494t ? img.__p494t : '(text not read)'), lines: img && img.__p494L ? img.__p494L.length : 0, opacity: m && typeof m.opacity === 'number' ? Math.round(m.opacity * 100) / 100 : 1, at: [c.position.x, c.position.y, c.position.z].map((v) => Math.round(v * 1000) / 1000) });
        }
      } catch (e) { return { err: String(e && e.message || e).slice(0, 120) }; }
      return o;
    },
    take() { const tk0 = performance.now(); if (CAUSE && pulls.length < 4000) pulls.push(Math.round(tk0)); const r = rows.splice(0); return { gcq: CAUSE ? { longF, longT, longA, pulls } : null, now: performance.now(), origin: performance.timeOrigin, frames, rows: r, samples: samples.slice(), marks: marks.slice(), inv: inv.slice(), gpu: gpu.splice(0), split: splitInfo, links: linkList.splice(0), calls: SPLIT === 'calls' ? { by: callsBy, frames: callsFrames, slow: callsSlow } : null, draws: DR ? { kept: DR.kept, tot: DR.tot } : null }; },
    /** What the test's own reads of the page cost, in ms each (they run between frames and lengthen the gaps). */
    harnessCost() { const d = window.__DTE__; const time = (f) => { const t0 = performance.now(); for (let i = 0; i < 5; i++) f(); return Math.round((performance.now() - t0) / 5 * 100) / 100; }; return { stateMs: time(() => d.state()), sessionReportMs: time(() => d.sessionReport()) }; },
  };
})();`;

/** Median, 95th percentile and worst of a list of frame gaps in ms. */
export function stats(list) {
  if (!list.length) return { frames: 0, medianMs: null, p95Ms: null, worstMs: null };
  const s = [...list].sort((a, b) => a - b);
  const at = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))];
  const r = (v) => Math.round(v * 100) / 100;
  return {
    frames: s.length, medianMs: r(at(0.5)), p95Ms: r(at(0.95)), p99Ms: r(at(0.99)), worstMs: r(s[s.length - 1]),
    over250: s.filter((v) => v >= 250).length, over500: s.filter((v) => v >= 500).length,
    over1000: s.filter((v) => v > 1000).length, from1to3s: s.filter((v) => v >= 1000 && v <= 3000).length, over3000: s.filter((v) => v > 3000).length,
    sumS: r(s.reduce((a, b) => a + b, 0) / 1000),
  };
}

export const AREA_NAMES = { 9: 'Escape start at the mask (area id 9)', 1: 'Dig Camp', 2: 'Tomb Front', 3: 'Entry Ramp', 4: 'Hall of Pillars', '4a': 'Treasury', 5: 'Blade Bridge', 6: 'Key Room', 7: 'Gallery of Kings', 8: 'Burial Chamber' };

/**
 * Sorts the recorded frames into the rows of the job. `rows` are [t, dt, sampleIndex], `samples` the probe's.
 * walk: the way in, by area. escape: every frame while the escape is active (the run back out at night), also by area.
 * A frame counts for the area and phase the walker stood in when the frame ended.
 */
export function summarise(rows, samples, { onlyPresenting = null } = {}) {
  const walk = {}; const escape = {}; const escapeAll = []; const all = [];
  const walkWork = {}; const escapeWork = {}; const allWork = [];
  const longFrames = []; const firstSeen = {}; const firstSeenEscape = {};
  for (const [t, dt, si, wk, lk, sm] of rows) {
    const s = samples[si] || {};
    if (onlyPresenting !== null && !!s.p !== onlyPresenting) continue;
    if (s.a == null) continue;
    all.push(dt);
    const isEscape = !!s.esc || /^escape_/.test(String(s.s));
    const bucket = isEscape ? escape : walk;
    (bucket[s.a] ||= []).push(dt);
    if (wk !== undefined) { ((isEscape ? escapeWork : walkWork)[s.a] ||= []).push(wk); allWork.push(wk); }
    if (isEscape) escapeAll.push(dt);
    const seen = isEscape ? firstSeenEscape : firstSeen;
    if (seen[s.a] === undefined) seen[s.a] = t;
    if (dt >= 1000) longFrames.push({ tS: Math.round(t) / 1000, ms: Math.round(dt), workMs: wk === undefined ? null : Math.round(wk), area: s.a, state: s.s, phase: isEscape ? 'escape' : 'walk', z: s.z, torchesLit: s.gt, scorpion: s.sc, scorpionHits: s.sh, programsLinked: lk, shaderCallMs: sm, sinceAreaFirstSeenS: Math.round((t - seen[s.a]) / 100) / 10 });
  }
  const short = (x) => ({ medianMs: x.medianMs, p95Ms: x.p95Ms, worstMs: x.worstMs });
  const per = (b, wb = {}) => Object.fromEntries(Object.entries(b).map(([a, l]) => [a, { name: AREA_NAMES[a] || a, ...stats(l), work: wb[a] ? short(stats(wb[a])) : null }]));
  const gal = (b) => { const l = (b['7'] || []).filter((v) => v > 1000); return { framesOver1s: l.length, longestMs: l.length ? Math.round(Math.max(...l)) : 0 }; };
  return {
    all: stats(all), allWork: short(stats(allWork)), walkByArea: per(walk, walkWork), escapeByArea: per(escape, escapeWork), escapeWhole: stats(escapeAll),
    galleryFreezes: { firstEntry: gal(walk), onReturn: gal(escape) },
    freezes1to3s: longFrames.filter((f) => f.ms <= 3000).length, freezesOver3s: longFrames.filter((f) => f.ms > 3000).length,
    longFrames,
  };
}

/**
 * The cause table of a cause run (DTE_CAUSE=1): one line per frame of one second or more, with what the page held on
 * the GPU before and after it, what it drew in the frame before, in it and in the frame after, the meshes in the scene
 * before and after, and (from the browser's own trace, if given) the time of garbage collection and script compile
 * inside the frame. `rows` are the probe's frames, `inv` its mesh counts, `trace` the parsed trace events or null.
 */
export function causeTable(rows, samples, inv = [], trace = null) {
  const out = [];
  let sync = null; let main = [];
  if (trace) {
    const m = trace.find((e) => typeof e.name === 'string' && e.name.startsWith('p494sync:'));
    if (m) { sync = { ts: m.ts, now: Number(m.name.slice(9)), pid: m.pid, tid: m.tid }; main = trace.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && e.dur > 0); }
  }
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; if (r[1] < 1000 || r.length < 12) continue;
    const s = samples[r[2]] || {}; const b = rows[i - 1] || []; const n = rows[i + 1] || [];
    const before = [...inv].reverse().find((v) => v[0] <= r[0] - r[1]); const after = inv.find((v) => v[0] >= r[0]);
    const line = {
      tS: Math.round(r[0]) / 1000, ms: Math.round(r[1]), workMs: Math.round(r[3]), area: s.a, state: s.s, escape: !!s.esc || /^escape_/.test(String(s.s)),
      torchesLit: s.gt, scorpion: s.sc, scorpionHits: s.sh, mask: s.mask,
      programsLinked: r[4], shaderCallMs: r[5],
      programs: [b[6], r[6]], textures: [b[7], r[7]], buffers: [b[8], r[8]], vertexArrays: [b[9], r[9]],
      drawCalls: [b[10], r[10], n[10]], triangles: [b[11], r[11], n[11]],
      sceneMeshes: [before ? before[1] : null, after ? after[1] : null],
    };
    if (sync) {
      const t1 = sync.ts + (r[0] - sync.now) * 1000; const t0 = t1 - r[1] * 1000; const by = {};
      for (const e of main) { const o = Math.min(e.ts + e.dur, t1) - Math.max(e.ts, t0); if (o > 0) by[e.name] = (by[e.name] || 0) + o / 1000; }
      const pick = (re) => Object.fromEntries(Object.entries(by).filter(([k, v]) => re.test(k) && v >= 1).map(([k, v]) => [k, Math.round(v)]));
      // Lead order file 74: every MajorGC (Mark-Compact) or MinorGC (scavenge) that overlaps the frame, with its length and
      // the heap in use before and after it, and the last MajorGC before the frame.
      const gcs = main.filter((e) => e.name === 'MajorGC' || e.name === 'MinorGC');
      const hp = (e) => { const a = e.args || {}; return [a.usedHeapSizeBefore ?? null, a.usedHeapSizeAfter ?? null]; };
      line.gcEvents = gcs.filter((e) => Math.min(e.ts + e.dur, t1) - Math.max(e.ts, t0) > 0).map((e) => [e.name, Math.round(e.dur / 100) / 10, ...hp(e)]);
      const pm = [...gcs].reverse().find((e) => e.name === 'MajorGC' && e.ts + e.dur <= t0);
      line.lastMajorGcBefore = pm ? { agoS: Math.round((t0 - pm.ts - pm.dur) / 1e5) / 10, ms: Math.round(pm.dur / 100) / 10, heap: hp(pm) } : null;
      const pg = [...gcs].reverse().find((e) => e.ts + e.dur <= t0);
      line.lastGcBefore = pg ? { name: pg.name, agoS: Math.round((t0 - pg.ts - pg.dur) / 1e4) / 100, ms: Math.round(pg.dur / 100) / 10, heap: hp(pg) } : null;
      line.gcCount = { major: gcs.filter((e) => e.name === 'MajorGC').length, minor: gcs.filter((e) => e.name === 'MinorGC').length, longestMs: Math.round(Math.max(0, ...gcs.map((e) => e.dur)) / 100) / 10 };
      line.gcMs = pick(/gc|scaveng|mark.?compact|sweep/i); line.compileMs = pick(/compil|parse|optimi|evaluate/i);
      line.otherTraceMs = Object.fromEntries(Object.entries(by).filter(([k, v]) => v >= 50 && !/gc|scaveng|mark.?compact|sweep|compil|parse|optimi|evaluate/i.test(k)).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v)]));
    }
    out.push(line);
  }
  return out;
}

/**
 * The split of a steady frame, per area, of a split run (DTE_SPLIT=query or finish). A steady frame is one shorter
 * than 250 ms in which no shading program was built. `rows` are the probe's frames; `gpu` its [frame number, GPU ms]
 * answers of the timer queries. Medians of: the frame gap, the script time (inside the page's frame callbacks, the
 * game's stepping and its drawing calls), the GPU time of the frame's commands (timer query), the wait in finish()
 * (finish mode), draw calls and triangles per frame.
 */
export function splitTable(rows, samples, gpu = [], { onlyPresenting = null } = {}) {
  const g = new Map(); for (const [f, ms] of gpu) g.set(f, (g.get(f) || 0) + ms); // several callbacks of one frame are summed
  const by = {};
  const med = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b); return Math.round(s[Math.floor(s.length / 2)] * 100) / 100; };
  const p95 = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * 0.95))] * 100) / 100; };
  for (const r of rows) {
    const s = samples[r[2]] || {};
    if (onlyPresenting !== null && !!s.p !== onlyPresenting) continue;
    if (s.a == null || r.length < 14) continue;
    const esc = !!s.esc || /^escape_/.test(String(s.s));
    const k = (esc ? 'escape ' : 'walk ') + s.a;
    const b = (by[k] ||= { phase: esc ? 'escape' : 'walk', area: s.a, name: AREA_NAMES[s.a] || s.a, all: 0, gap: [], work: [], gpuMs: [], fin: [], draws: [], tris: [] });
    b.all++;
    if (r[1] >= 250 || r[4] > 0) continue;
    b.gap.push(r[1]); b.work.push(r[3]); b.fin.push(r[13]); b.draws.push(r[10]); b.tris.push(r[11]);
    if (g.has(r[12])) b.gpuMs.push(g.get(r[12]));
  }
  return Object.values(by).map((b) => ({
    phase: b.phase, area: b.area, name: b.name, framesAll: b.all, framesSteady: b.gap.length,
    gapMedianMs: med(b.gap), gapP95Ms: p95(b.gap), scriptMedianMs: med(b.work), scriptP95Ms: p95(b.work),
    gpuFrames: b.gpuMs.length, gpuMedianMs: med(b.gpuMs), gpuP95Ms: p95(b.gpuMs),
    finishMedianMs: med(b.fin), finishP95Ms: p95(b.fin), drawCallsMedian: med(b.draws), trianglesMedian: med(b.tris),
    drawCallsMax: b.draws.length ? Math.max(...b.draws) : null, trianglesMax: b.tris.length ? Math.max(...b.tris) : null,
  }));
}

/**
 * Long-task run (DTE_LT=1 with DTE_CAUSE=1; Lead order file 76, Dec 28): WHAT runs inside each long task of the page
 * (the browser's own long-task entries of 0.4 s or more, read in the page by the probe). From the browser's trace
 * with JS CPU samples (categories devtools.timeline and disabled-by-default-v8.cpu_profiler). `trace` are the kept
 * trace events (the sync mark and every complete event of 1 ms or more), `prof` the Profile and ProfileChunk events,
 * `longT` the probe's entries [page ms at start, ms, name, container]. Per task: the time spent inside animation-frame
 * callbacks (frameCbMs: the rest is outside the frame callback), the functions with the most self time and the most
 * total time as [ms, function, file, line, column], self time by file, the heaviest stacks (leaf first), the longest
 * trace events of the main thread inside the task, and the raw samples [microseconds after the task began, node]
 * with the node table [id, function, file, line, column, parent] so the figures can be re-read later.
 */
export function longTaskProfiles(trace, prof, longT, opt = {}) {
  const m = (trace || []).find((e) => typeof e.name === 'string' && e.name.startsWith('p494sync:'));
  if (!m) return { error: 'no sync mark in the trace', tasks: [] };
  const sync = { ts: m.ts, now: Number(m.name.slice(9)) };
  const heads = (prof || []).filter((e) => e.name === 'Profile' && e.pid === m.pid);
  const mine = heads.filter((e) => e.tid === m.tid);
  const use = mine.length ? mine : heads;
  const nodes = new Map(); const st = []; // st: [ts, node id]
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
  const main = trace.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && e.dur > 0);
  const key = (n) => `${n[1] || '(anonymous)'}|${n[2]}|${n[3]}|${n[4]}`;
  const top = (o, k) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, k).map(([q, v]) => [Math.round(v / 100) / 10, ...q.split('|')]);
  const lower = (arr, ts, f) => { let lo = 0; let hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (f(arr[mid]) < ts) lo = mid + 1; else hi = mid; } return lo; };
  // Lead order file 78: EVERY long task of the page (50 ms or more, opt.all = [page ms at start, ms]) is split by where its
  // sampled self time lies: emu = a function of a script without a file that is not a WebGL call (the emulator, added to
  // the page as text: onDeviceFrame); gl = inside a WebGL call (the probe's wrapper C.*: the time is the browser's);
  // app = a file of the built game (assets/: game code and the three.js library); gc; other. With the time inside
  // animation-frame callbacks and the three functions with the most self time that are not of the emulator.
  const fa = main.filter((e) => e.name === 'FireAnimationFrame').sort((x, y) => x.ts - y.ts);
  const cls = (nd) => { const fn = nd[1] || ''; const f = nd[2] || ''; if (fn === '(garbage collector)') return 'gc'; if (fn.startsWith('(')) return 'other'; if (f.includes('/assets/')) return 'app'; if (!f) return fn.startsWith('C.') ? 'gl' : 'emu'; return 'other'; };
  const r1 = (v) => Math.round(v / 100) / 10;
  const all = [];
  for (const [start, dur] of opt.all || []) {
    const t0 = sync.ts + (start - sync.now) * 1000; const t1 = t0 + dur * 1000; const c = { emu: 0, gl: 0, app: 0, gc: 0, other: 0 }; const self = {};
    for (let i = lower(st, t0, (x) => x[0]); i < st.length && st[i][0] < t1; i++) {
      const w = Math.max(0, Math.min((i + 1 < st.length ? st[i + 1][0] : t1), t1) - st[i][0]); const nd = nodes.get(st[i][1]) || [0, '(unknown)', '', -1, -1, 0, '']; const k = cls(nd); c[k] += w;
      if (k === 'app' || k === 'gl' || k === 'emu') { const kk = key(nd); self[kk] = (self[kk] || 0) + w; }
    }
    let cb = 0; for (let i = Math.max(0, lower(fa, t0, (e) => e.ts) - 1); i < fa.length && fa[i].ts < t1; i++) cb += Math.max(0, Math.min(fa[i].ts + fa[i].dur, t1) - Math.max(fa[i].ts, t0));
    all.push({ startMs: start, ms: dur, frameCbMs: r1(cb), emuMs: r1(c.emu), glMs: r1(c.gl), appMs: r1(c.app), gcMs: r1(c.gc), otherMs: r1(c.other), top: top(self, 3).map((q) => [q[0], q[1], String(q[2]).split('/').pop(), q[3], q[4]]) });
  }
  // The full profile is also kept for the worst of them outside the emulator kind (by ms less the emulator's share) that
  // lie in opt.span = [page ms from, to] (while presenting), opt.extra of them, when not already in longT.
  const inSpan = (t) => !opt.span || (t.startMs >= opt.span[0] && t.startMs <= opt.span[1]);
  const more = all.filter((t) => inSpan(t) && t.ms - t.emuMs >= 50 && !(longT || []).some((q) => Math.abs(q[0] - t.startMs) < 2)).sort((x, y) => (y.ms - y.emuMs) - (x.ms - x.emuMs)).slice(0, opt.extra || 0).map((t) => [t.startMs, t.ms, 'self', 'worst outside the emulator kind']);
  const tasks = [];
  for (const [start, dur, name, container] of [...(longT || []), ...more].sort((x, y) => x[0] - y[0])) {
    const t0 = sync.ts + (start - sync.now) * 1000; const t1 = t0 + dur * 1000;
    const self = {}; const total = {}; const byFile = {}; const leaf = {}; const raw = []; const used = new Set(); let n = 0; let sampled = 0;
    for (let i = lower(st, t0, (x) => x[0]); i < st.length && st[i][0] < t1; i++) {
      const [ts, id] = st[i];
      const w = Math.max(0, Math.min((i + 1 < st.length ? st[i + 1][0] : t1), t1) - ts); n++; sampled += w;
      const nd = nodes.get(id) || [id, '(unknown)', '', -1, -1, 0, '']; const k = key(nd);
      self[k] = (self[k] || 0) + w; byFile[nd[2] || `(${nd[1] || 'no file'})`] = (byFile[nd[2] || `(${nd[1] || 'no file'})`] || 0) + w; leaf[id] = (leaf[id] || 0) + w;
      const seen = new Set(); let c = nd; let guard = 0;
      while (c && guard++ < 400) { used.add(c[0]); const kk = key(c); if (!seen.has(kk)) { seen.add(kk); total[kk] = (total[kk] || 0) + w; } c = nodes.get(c[5]); }
      if (raw.length < 9000) raw.push([Math.round(ts - t0), id]);
    }
    const stacks = Object.entries(leaf).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([id, v]) => { const ch = []; let c = nodes.get(Number(id)); let g = 0; while (c && g++ < 14) { ch.push(`${c[1] || '(anonymous)'} (${String(c[2]).split('/').pop()}:${c[3]}:${c[4]})`); c = nodes.get(c[5]); } return [Math.round(v / 100) / 10, ch]; });
    const ev = main.filter((e) => Math.min(e.ts + e.dur, t1) - Math.max(e.ts, t0) > 0);
    const cb = ev.filter((e) => e.name === 'FireAnimationFrame').reduce((a, e) => a + Math.min(e.ts + e.dur, t1) - Math.max(e.ts, t0), 0);
    const brief = (e) => { const d = (e.args && (e.args.data || e.args.beginData)) || {}; return [d.functionName, d.url || d.scriptName, d.lineNumber, d.columnNumber, d.type, d.timerId, d.id].filter((v) => v !== undefined && v !== '').map((v) => String(v).slice(-80)).join(' '); };
    tasks.push({
      startMs: start, ms: dur, name, container, frameCbMs: Math.round(cb / 100) / 10, samples: n, sampledMs: Math.round(sampled / 100) / 10,
      selfTop: top(self, 30), totalTop: top(total, 30), selfByFile: Object.entries(byFile).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([f, v]) => [Math.round(v / 100) / 10, f]),
      stacks, events: ev.sort((x, y) => y.dur - x.dur).slice(0, 40).map((e) => [e.name, Math.round((e.ts - t0) / 100) / 10, Math.round(e.dur / 100) / 10, brief(e)]),
      raw, nodes: [...used].map((id) => nodes.get(id)).filter(Boolean),
    });
  }
  return { profiles: use.length, profileOfMainThread: mine.length > 0, samplesAll: st.length, medianSampleGapUs: st.length > 2 ? st.slice(1).map((x, i) => x[0] - st[i][0]).sort((x, y) => x - y)[Math.floor((st.length - 1) / 2)] : null, tasks, all };
}

/** Walks a trace buffer (JSON, "traceEvents":[...] or a bare array) event by event without making one string of it. */
export function eachTraceEvent(buf, cb) {
  let i = buf.indexOf('['); if (i < 0) return 0;
  let depth = 0; let inStr = false; let esc = false; let a = -1; let n = 0;
  for (i += 1; i < buf.length; i++) {
    const c = buf[i];
    if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false; continue; }
    if (c === 34) inStr = true;
    else if (c === 123) { if (depth === 0) a = i; depth++; }
    else if (c === 125) { depth--; if (depth === 0 && a >= 0) { let e = null; try { e = JSON.parse(buf.toString('utf8', a, i + 1)); } catch { e = null; } if (e) { n++; cb(e); } a = -1; } }
    else if (c === 93 && depth === 0) break;
  }
  return n;
}
