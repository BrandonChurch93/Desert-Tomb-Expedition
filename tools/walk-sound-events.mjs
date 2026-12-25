#!/usr/bin/env node
// node tools/walk-sound-events.mjs --take <folder> [--sfx-dir <dir>] [--cut-list <path>] [--shot-map <path>] [--json]
//
// Pure-Node deterministic sound-event logger for the recorded walk and 32-shot film cut (Order 495cq).
// Zero browser, zero WAV written, zero ElevenLabs calls, zero network.
//
// Runs WalkSimulation + buildFullRouteScript({ includeTreasury: true, escapeRun: true }) (matching
// src/core/engine.ts) alongside SoundEventRouter({ seed, onlyPackCues: false }) via Vite ssrLoadModule
// (same loader as tools/walk.mjs). Writes:
//   - <take>/film-events.json : 32-shot film-cut event log (directly consumable by tools/mix.mjs --events),
//                               plus missingEvents / missingByCue and the fullWalk record.
//   - <take>/walk-events.json : full recorded walk event log (directly consumable by tools/mix.mjs --events),
//                               plus missingEvents / missingByCue.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
export const REPO_ROOT = resolve(dirname(__filename), '..');
export const NOT_BOUGHT_CUES = new Set(['U01', 'U02', 'H25']);

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const round4 = (n) => Math.round(n * 10000) / 10000;

/** Matches tools/mix.mjs resolveCueWav lookup (`<cue>.1.wav` then `<cue>.wav`). */
export function resolveCueWavPath(sfxDir, cue) {
  if (!sfxDir || !cue || NOT_BOUGHT_CUES.has(cue)) return null;
  const p1 = join(sfxDir, `${cue}.1.wav`);
  if (existsSync(p1)) return p1;
  const p0 = join(sfxDir, `${cue}.wav`);
  if (existsSync(p0)) return p0;
  return null;
}

/** Pure slicer: maps full-walk shot events and loop spans onto the film cut timeline. */
export function sliceFilmCutEvents({ shotEvents, loopSpans, cutList, shotMap, tickHz }) {
  const barS = cutList.grid.secondsPerBar;
  const events = [];
  let filmCursorS = 0;

  for (const row of shotMap.shots) {
    const shot = cutList.shots.find((s) => s.id === row.shot);
    if (!shot) {
      throw new Error(`walk-sound-events: shot "${row.shot}" in shot map not found in cut list`);
    }
    const shotS = shot.bars * barS;
    const shotTicks = Math.round(shotS * tickHz);
    const firstTick = row.firstTick;
    const lastTick = firstTick + shotTicks - 1;

    for (const lp of loopSpans) {
      const ovStart = Math.max(lp.startTick, firstTick);
      const ovEnd = Math.min(lp.endTick, lastTick + 1);
      if (ovEnd > ovStart) {
        const relStartS = (ovStart - firstTick) / tickHz;
        const relEndS = (ovEnd - firstTick) / tickHz;
        events.push({
          tick: ovStart,
          walkTick: ovStart,
          shot: row.shot,
          timeS: round4(filmCursorS + relStartS),
          endTimeS: round4(filmCursorS + relEndS),
          cue: lp.cue,
          kind: 'loop',
          gain: lp.gain,
          reason: lp.reason,
          silent: lp.silent,
          areaId: lp.areaId,
          stateId: lp.stateId,
        });
      }
    }

    for (const ev of shotEvents) {
      if (ev.tick >= firstTick && ev.tick <= lastTick) {
        const relS = (ev.tick - firstTick) / tickHz;
        events.push({
          tick: ev.tick,
          walkTick: ev.tick,
          shot: row.shot,
          timeS: round4(filmCursorS + relS),
          cue: ev.cue,
          kind: 'shot',
          gain: ev.gain,
          reason: ev.reason,
          silent: ev.silent,
          areaId: ev.areaId,
          stateId: ev.stateId,
        });
      }
    }

    filmCursorS = round4(filmCursorS + shotS);
  }

  events.sort((a, b) => a.timeS - b.timeS || a.walkTick - b.walkTick || a.cue.localeCompare(b.cue));
  return { durationS: filmCursorS, shots: shotMap.shots.length, events };
}

/** Classifies events against WAV files on disk in sfxDir and lists every missing-file event. */
export function classifyMissingEvents(events, { sfxDir, cueNames = new Map() }) {
  let presentCount = 0;
  const missingEvents = [];
  const missingByCue = {};

  for (const ev of events) {
    const hasFile = !ev.silent && resolveCueWavPath(sfxDir, ev.cue) !== null;
    if (hasFile) {
      presentCount++;
      continue;
    }
    const cueName = cueNames.get(ev.cue) ?? null;
    const entry = {
      cue: ev.cue,
      cueName,
      kind: ev.kind,
      tick: ev.tick,
      ...(ev.walkTick !== undefined ? { walkTick: ev.walkTick } : {}),
      timeS: ev.timeS,
      ...(ev.endTimeS !== undefined ? { endTimeS: ev.endTimeS } : {}),
      ...(ev.shot ? { shot: ev.shot } : {}),
      areaId: ev.areaId,
      stateId: ev.stateId,
      reason: ev.reason,
    };
    missingEvents.push(entry);

    if (!missingByCue[ev.cue]) {
      missingByCue[ev.cue] = {
        cue: ev.cue,
        cueName,
        count: 0,
        firstTick: ev.walkTick ?? ev.tick,
        shots: [],
      };
    }
    missingByCue[ev.cue].count++;
    if (ev.shot && !missingByCue[ev.cue].shots.includes(ev.shot)) {
      missingByCue[ev.cue].shots.push(ev.shot);
    }
  }

  return {
    totalEvents: events.length,
    presentCount,
    missingCount: missingEvents.length,
    missingByCue,
    missingEvents,
  };
}

/** Replays the full recorded walk in pure Node (onlyPackCues: false) and slices the 32-shot film cut. */
export async function collectWalkSoundEvents({
  root = REPO_ROOT,
  sfxDir = join(REPO_ROOT, 'audio/private/sfx/ship'),
  cutListPath = join(REPO_ROOT, 'cut/cut-list.json'),
  shotMapPath = join(REPO_ROOT, 'tools/film-shot-map.json'),
} = {}) {
  const config = readJson(join(root, 'config/showcase.json'));
  const cutList = readJson(cutListPath);
  const shotMap = readJson(shotMapPath);
  const cuesDoc = readJson(join(root, 'sound/cues.json'));
  const cueNames = new Map((cuesDoc.cues ?? []).map((c) => [c.id, c.name]));

  const server = await createServer({
    root,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const { WalkSimulation, buildFullRouteScript } = await server.ssrLoadModule('/src/walk/simulation.ts');
    const { SoundEventRouter } = await server.ssrLoadModule('/src/audio/soundEvents.ts');

    const tickHz = config.clock.tickHz;
    const sim = new WalkSimulation(config.seed, tickHz);
    const router = new SoundEventRouter({ seed: config.seed, onlyPackCues: false });

    const shotEvents = [];
    const activeLoops = new Map();
    const loopSpans = [];

    const recordPlays = (snap, plays) => {
      for (const p of plays) {
        shotEvents.push({
          tick: snap.tick,
          timeS: round4(snap.elapsedSeconds),
          cue: p.cue,
          kind: 'shot',
          gain: p.gain ?? 0.85,
          reason: p.reason,
          silent: Boolean(p.silent),
          areaId: String(snap.areaId),
          stateId: snap.stateId,
        });
      }
    };

    const syncLoops = (snap, loops) => {
      const nextIds = new Set();
      for (const l of loops) {
        nextIds.add(l.id);
        const cur = activeLoops.get(l.id);
        if (!cur || cur.cue !== l.cue) {
          if (cur) {
            loopSpans.push({
              tick: cur.startTick,
              startTick: cur.startTick,
              endTick: snap.tick,
              timeS: round4(cur.startS),
              endTimeS: round4(snap.elapsedSeconds),
              cue: cur.cue,
              kind: 'loop',
              gain: cur.gain,
              reason: cur.id,
              silent: cur.silent,
              areaId: cur.areaId,
              stateId: cur.stateId,
            });
          }
          activeLoops.set(l.id, {
            id: l.id,
            cue: l.cue,
            startTick: snap.tick,
            startS: snap.elapsedSeconds,
            gain: l.gain,
            silent: Boolean(l.silent),
            areaId: String(snap.areaId),
            stateId: snap.stateId,
          });
        }
      }
      for (const [id, span] of [...activeLoops.entries()]) {
        if (!nextIds.has(id)) {
          loopSpans.push({
            tick: span.startTick,
            startTick: span.startTick,
            endTick: snap.tick,
            timeS: round4(span.startS),
            endTimeS: round4(snap.elapsedSeconds),
            cue: span.cue,
            kind: 'loop',
            gain: span.gain,
            reason: span.id,
            silent: span.silent,
            areaId: span.areaId,
            stateId: span.stateId,
          });
          activeLoops.delete(id);
        }
      }
    };

    let prev = sim.snapshot();
    const initRes = router.step(null, prev);
    recordPlays(prev, initRes.plays);
    syncLoops(prev, initRes.loops);

    const origStepOneTick = sim.stepOneTick.bind(sim);
    sim.stepOneTick = (...args) => {
      const out = origStepOneTick(...args);
      const curr = sim.snapshot();
      const res = router.step(prev, curr);
      recordPlays(curr, res.plays);
      syncLoops(curr, res.loops);
      prev = curr;
      return out;
    };

    const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
    const summary = sim.runScript(script);
    const finalTick = prev.tick;
    const finalS = round4(prev.elapsedSeconds);

    for (const [, span] of activeLoops.entries()) {
      loopSpans.push({
        tick: span.startTick,
        startTick: span.startTick,
        endTick: finalTick,
        timeS: round4(span.startS),
        endTimeS: finalS,
        cue: span.cue,
        kind: 'loop',
        gain: span.gain,
        reason: span.id,
        silent: span.silent,
        areaId: span.areaId,
        stateId: span.stateId,
      });
    }

    const walkEvents = [...loopSpans, ...shotEvents].sort(
      (a, b) => a.timeS - b.timeS || a.tick - b.tick || a.cue.localeCompare(b.cue),
    );
    const walkClass = classifyMissingEvents(walkEvents, { sfxDir, cueNames });

    const sliced = sliceFilmCutEvents({ shotEvents, loopSpans, cutList, shotMap, tickHz });
    const filmClass = classifyMissingEvents(sliced.events, { sfxDir, cueNames });

    const walkPayload = {
      what: 'Full recorded walk unfiltered sound-event log (onlyPackCues: false)',
      seed: config.seed,
      tickHz,
      finished: Boolean(summary.finished),
      totalTicks: finalTick,
      walkLastMovingTick: shotMap.walkLastMovingTick,
      durationS: finalS,
      onlyPackCues: false,
      sfxDir,
      ...walkClass,
      events: walkEvents,
    };

    const filmPayload = {
      what: '32-shot film cut unfiltered sound-event log (onlyPackCues: false)',
      seed: config.seed,
      tickHz,
      shots: sliced.shots,
      durationS: sliced.durationS,
      walkLastMovingTick: shotMap.walkLastMovingTick,
      onlyPackCues: false,
      sfxDir,
      ...filmClass,
      events: sliced.events,
      fullWalk: {
        finished: Boolean(summary.finished),
        totalTicks: finalTick,
        durationS: finalS,
        ...walkClass,
        events: walkEvents,
      },
    };

    return { film: filmPayload, walk: walkPayload };
  } finally {
    await server.close();
  }
}

export async function writeTakeSoundEvents({
  takeDir,
  root = REPO_ROOT,
  sfxDir = join(REPO_ROOT, 'audio/private/sfx/ship'),
  cutListPath = join(REPO_ROOT, 'cut/cut-list.json'),
  shotMapPath = join(REPO_ROOT, 'tools/film-shot-map.json'),
}) {
  if (!takeDir) throw new Error('walk-sound-events: --take <folder> is required');
  const { film, walk } = await collectWalkSoundEvents({ root, sfxDir, cutListPath, shotMapPath });
  const outDir = resolve(takeDir);
  mkdirSync(outDir, { recursive: true });
  const filmEventsPath = join(outDir, 'film-events.json');
  const walkEventsPath = join(outDir, 'walk-events.json');
  writeFileSync(filmEventsPath, JSON.stringify(film, null, 2) + '\n');
  writeFileSync(walkEventsPath, JSON.stringify(walk, null, 2) + '\n');
  return { filmEventsPath, walkEventsPath, film, walk };
}

export function parseArgs(argv) {
  const args = {
    take: null,
    sfxDir: join(REPO_ROOT, 'audio/private/sfx/ship'),
    cutList: join(REPO_ROOT, 'cut/cut-list.json'),
    shotMap: join(REPO_ROOT, 'tools/film-shot-map.json'),
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--take' && argv[i + 1]) args.take = argv[++i];
    else if (a === '--sfx-dir' && argv[i + 1]) args.sfxDir = resolve(argv[++i]);
    else if (a === '--cut-list' && argv[i + 1]) args.cutList = resolve(argv[++i]);
    else if (a === '--shot-map' && argv[i + 1]) args.shotMap = resolve(argv[++i]);
    else if (a === '--json') args.json = true;
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.take) {
    console.log(
      'Usage: node tools/walk-sound-events.mjs --take <folder> [--sfx-dir <dir>] [--cut-list <path>] [--shot-map <path>] [--json]',
    );
    process.exit(args.help ? 0 : 1);
  }
  const res = await writeTakeSoundEvents({
    takeDir: args.take,
    sfxDir: args.sfxDir,
    cutListPath: args.cutList,
    shotMapPath: args.shotMap,
  });
  const summary = {
    filmEventsPath: res.filmEventsPath,
    walkEventsPath: res.walkEventsPath,
    film: {
      shots: res.film.shots,
      durationS: res.film.durationS,
      totalEvents: res.film.totalEvents,
      presentCount: res.film.presentCount,
      missingCount: res.film.missingCount,
      missingCues: Object.keys(res.film.missingByCue),
    },
    walk: {
      totalTicks: res.walk.totalTicks,
      durationS: res.walk.durationS,
      totalEvents: res.walk.totalEvents,
      presentCount: res.walk.presentCount,
      missingCount: res.walk.missingCount,
      missingCues: Object.keys(res.walk.missingByCue),
    },
  };
  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(
      `walk-sound-events: wrote ${res.filmEventsPath} (${res.film.totalEvents} film events: ${res.film.presentCount} present, ${res.film.missingCount} missing [${Object.keys(res.film.missingByCue).join(', ')}])`,
    );
    console.log(
      `walk-sound-events: wrote ${res.walkEventsPath} (${res.walk.totalEvents} walk events: ${res.walk.presentCount} present, ${res.walk.missingCount} missing [${Object.keys(res.walk.missingByCue).join(', ')}])`,
    );
  }
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error(err?.stack || String(err));
    process.exit(1);
  });
}
