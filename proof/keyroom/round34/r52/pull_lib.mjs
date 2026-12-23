/**
 * Job 494tn item 2 (lead, 12:46 AM MT Dec 23), for job 494tj under ruling 538sf: shared reading for the pull rows.
 * Nothing here edits a file of the game. Everything is read from the page by code. No picture is saved or opened.
 *
 * SOUND, read on the page: the page's own calls to start a sound are noted (AudioBufferSourceNode.start: its place in
 * the pack and its length). The cue is named from audio/packs.json (the pack and the take's start).
 * SET BY THE TEST (said in every log): the page's requests for /audio/pack_*.mp3 are answered with a few seconds of
 * SILENCE made here, because the four packs are not in dist/audio (404; with Sound, ruling 538rn; not chased). Each
 * pack gets its own length of silence, so that the pack of a started sound is known from its buffer's length.
 * SILENT_PACK=0 leaves the requests alone (then no sound is started and the M35 row says NOT REACHED).
 */
import { readFileSync } from 'node:fs';

export const PACKS = JSON.parse(readFileSync(new URL('../../../audio/packs.json', import.meta.url), 'utf8'));
export const GEARS = [-2.875, -2.1, -69];
export const JAM_STAND = [-1.9, -68.8];
const PACK_NAMES = Object.keys(PACKS.packs);
const silenceS = (name) => 2 + 0.5 * PACK_NAMES.indexOf(name);

/** N seconds of silence: 8-bit mono PCM at 8000 Hz in a WAV wrapper. */
function silentWav(seconds) {
  const n = Math.round(seconds * 8000);
  const b = Buffer.alloc(44 + n, 0x80);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

export const fed = [];
/** Call before the page is opened. */
export async function instrument(page) {
  // both calls leave at once, in this order, before the page's first request (the caller may not wait for this)
  const jobs = [];
  if (process.env.SILENT_PACK !== '0') {
    jobs.push(page.route(/\/audio\/pack_[a-z_]+\.mp3(\?.*)?$/, (route) => {
      const name = /\/audio\/(pack_[a-z_]+)\.mp3/.exec(route.request().url())[1];
      fed.push(name);
      return route.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav(silenceS(name)) });
    }));
  }
  jobs.push(page.addInitScript(() => {
    if (!window.__WORDS_LOG__) {
      const log = []; window.__WORDS_LOG__ = log; const all = []; window.__WORDS_ALL__ = all; const stamped = []; window.__PULL_WORDS__ = stamped;
      for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
        if (!C) continue;
        const f = C.prototype.fillText;
        C.prototype.fillText = function (t, ...a) { try { if (/pull|free/i.test(String(t))) { let tick = null; let drop = null; try { const st = window.__DTE__.state(); tick = st.tick; drop = st.mechanisms.keyRoomDoorDropProgress; } catch { /* unread */ } stamped.push({ t: String(t), tick, drop }); if (stamped.length > 4000) stamped.splice(0, 2000); } log.push(String(t)); if (log.length > 6000) log.splice(0, 3000); all.push(String(t)); if (all.length > 6000) all.splice(0, 3000); } catch { /* the note only */ } return f.call(this, t, ...a); };
      }
    }
    const snd = []; window.__SOUND_LOG__ = snd; const ctxs = []; window.__SOUND_CTX__ = ctxs;
    const tickNow = () => { try { const s = window.__DTE__ && window.__DTE__.state && window.__DTE__.state(); return s ? s.tick : null; } catch { return null; } };
    const S = globalThis.AudioBufferSourceNode;
    if (S) {
      const st = S.prototype.start;
      S.prototype.start = function (when, offset, duration) {
        try { snd.push({ tick: tickNow(), offset: offset ?? 0, duration: duration ?? null, bufS: this.buffer ? this.buffer.duration : null, loop: !!this.loop }); } catch { /* the note only */ }
        return st.call(this, when, offset, duration);
      };
    }
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      const A = globalThis[name];
      if (!A) continue;
      globalThis[name] = new Proxy(A, { construct(T, args) { const c = new T(...args); ctxs.push(c); return c; } });
    }
  }));
  await Promise.all(jobs);
}

const packOfBuffer = (bufS) => PACK_NAMES.find((n) => Math.abs(silenceS(n) - bufS) < 0.05) ?? (PACK_NAMES.find((n) => Math.abs(PACKS.packs[n].durationS - bufS) < 0.6) ?? null);
const cueOf = (pack, offset) => {
  for (const [id, c] of Object.entries(PACKS.cues)) if ((pack === null || c.pack === pack) && c.takes.some((t) => Math.abs(t.startS - offset) < 0.006)) return id;
  return null;
};
/** The sounds the page started so far: [{ tick, cue, pack, loop }], and the state of its sound contexts. */
export async function soundRead(page) {
  const raw = await page.evaluate(() => ({ log: (window.__SOUND_LOG__ ?? []).slice(), ctx: (window.__SOUND_CTX__ ?? []).map((c) => c.state) }));
  const plays = raw.log.map((x) => { const pack = x.bufS === null ? null : packOfBuffer(x.bufS); return { tick: x.tick, pack, cue: cueOf(pack, x.offset) ?? `?@${x.offset}`, loop: x.loop }; });
  return { plays, ctx: raw.ctx, running: raw.ctx.includes('running'), fed: [...new Set(fed)] };
}
export const cueCount = (snd, cue, fromTick = -Infinity, toTick = Infinity) => snd.plays.filter((p) => p.cue === cue && !p.loop && (p.tick === null || (p.tick >= fromTick && p.tick <= toTick))).length;
export const soundLine = (snd, sinceTick = -Infinity) => {
  const shots = snd.plays.filter((p) => !p.loop && (p.tick === null || p.tick >= sinceTick));
  return `sound contexts ${JSON.stringify(snd.ctx)}; packs answered with silence by the TEST: ${snd.fed.length ? snd.fed.join(', ') : 'none'}; sounds the page started${sinceTick > -Infinity ? ` since tick ${sinceTick}` : ''}: ${shots.length ? shots.map((p) => `${p.cue}@${p.tick}`).join(' ') : 'none'}`;
};
/** The M35 row's verdict. `jamTick`, `pullTick`: the page's ticks at the jam and at the pull (pullTick null: no pull yet). */
export function m35Verdict(snd, jamTick, pullTick) {
  const where = PACKS.cues.M35 ? `M35 is ${PACKS.cues.M35.pack} at ${PACKS.cues.M35.takes[0].startS} s (audio/packs.json)` : 'M35 is not in audio/packs.json';
  if (!snd.running) return { verdict: 'NOT REACHED', line: `${where}; the page's sound context is not running (${JSON.stringify(snd.ctx)}): no sound can be counted` };
  if (!snd.fed.includes(PACKS.cues.M35?.pack) && !snd.plays.some((p) => p.pack === PACKS.cues.M35?.pack)) return { verdict: 'NOT REACHED', line: `${where}; that pack did not reach the page (404, with Sound, ruling 538rn) and the test did not answer it: no sound of it can be started` };
  const all = cueCount(snd, 'M35');
  const before = pullTick === null ? all : cueCount(snd, 'M35', -Infinity, pullTick - 3);
  const atJam = cueCount(snd, 'M35', jamTick - 3, jamTick + 30);
  const atPull = pullTick === null ? 0 : cueCount(snd, 'M35', pullTick - 2, pullTick + 30);
  const ok = pullTick === null ? all === 0 : all === 1 && atPull === 1 && before === 0;
  return { verdict: ok ? 'PASS' : 'FAIL', line: `${where}; M35 started ${all} time(s) in the whole run: ${atJam} within 0.5 s of the jam (tick ${jamTick}), ${before} before the pull, ${atPull} within 0.5 s of the pull (tick ${pullTick}); ticks of M35: ${snd.plays.filter((p) => p.cue === 'M35').map((p) => p.tick).join(', ') || 'none'}` };
}
/** Is the bar wedged, as far as the page says: not in a hand, not on the belt, not on the floor; and is it DRAWN at the gears. */
export function wedgeRead(report, rowsBefore, rowsNow) {
  const loc = report.tools.prybar.location;
  const th = report.things ? report.things.prybar : null;
  const centre = th && th.box ? [(th.box[0] + th.box[3]) / 2, (th.box[1] + th.box[4]) / 2, (th.box[2] + th.box[5]) / 2] : null;
  const far = centre ? Math.hypot(centre[0] - GEARS[0], centre[1] - GEARS[1], centre[2] - GEARS[2]) : null;
  const toolDrawn = Boolean(th && th.visible && far !== null && far <= 1.0);
  const newRows = [];
  if (rowsBefore && rowsNow) for (const k of Object.keys(rowsNow.by)) if (/pry|bar|wedg/i.test(k) && (rowsNow.by[k] ?? 0) > (rowsBefore.by[k] ?? 0)) newRows.push(`${k} ${rowsBefore.by[k] ?? 0}->${rowsNow.by[k]}`);
  const held = /_hand$/.test(loc); const belt = loc === 'rides_at'; const floor = loc === 'ground';
  return {
    loc, wedged: !held && !belt && !floor, drawn: toolDrawn || newRows.length > 0,
    line: `the page's place for the pry bar: "${loc}", its point [${(report.tools.prybar.position ?? []).map((v) => Number(v).toFixed(2)).join(', ')}]; the pry bar's own mesh: ${th ? `${th.visible ? 'drawn' : 'NOT drawn'}, the middle of its box [${centre.map((v) => v.toFixed(2)).join(', ')}], ${far.toFixed(2)} m from the gears' point [${GEARS.join(', ')}]` : 'no record'}; Key Room rows with pry, bar or wedge in the name that came to be drawn: ${newRows.length ? newRows.join(', ') : 'none'}`,
  };
}
export const pullWords = (texts) => [...new Set(texts)].filter((t) => /pull|free/i.test(t));

/** Texts with "pull" or "free" drawn since the last call, each stamped on the page with the tick and the slab drop of the frame it was drawn in. */
export const drainPullWords = (page) => page.evaluate(() => (window.__PULL_WORDS__ ?? []).splice(0));
/** Of the stamped texts, those drawn while the slabs were still coming up (slab drop above 0); a text whose frame could not be read counts as inside the lift. */
export const inLiftWords = (stamped) => stamped.filter((x) => x.drop === null || x.drop > 0.0005);
export const stampLine = (stamped) => { const u = new Map(); for (const x of stamped) { const k = x.t; const o = u.get(k) ?? { n: 0, first: x, last: x, maxDrop: -1 }; o.n++; o.last = x; o.maxDrop = Math.max(o.maxDrop, x.drop ?? 9); u.set(k, o); } return u.size ? [...u].map(([k, o]) => `${JSON.stringify(k)} drawn ${o.n} time(s), first at tick ${o.first.tick} with slab drop ${o.first.drop === null ? 'unread' : o.first.drop.toFixed(3)}, greatest slab drop at any drawing ${o.maxDrop === 9 ? 'unread' : o.maxDrop.toFixed(3)}`).join('; ') : 'none'; };
