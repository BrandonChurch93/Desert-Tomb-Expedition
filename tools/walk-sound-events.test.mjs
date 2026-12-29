import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mixEventsOffline } from './mix.mjs';
import {
  REPO_ROOT,
  classifyMissingEvents,
  collectWalkSoundEvents,
  parseArgs,
  resolveCueWavPath,
  sliceFilmCutEvents,
} from './walk-sound-events.mjs';

const PRIVATE_SFX_DIR = join(REPO_ROOT, 'audio/private/sfx/ship');
const MISSING_PRIVATE_AUDIO_LINE =
  'Missing git-ignored private audio folder: audio/private/sfx/ship (absent or empty)';

function hasPrivateAudioFiles(dir) {
  if (!existsSync(dir)) return false;
  try {
    return readdirSync(dir).length > 0;
  } catch {
    return false;
  }
}

describe('Order 495cq: tools/walk-sound-events.mjs pure-Node sound-event logger', () => {
  it('parseArgs parses --take, --sfx-dir, --json, and --help', () => {
    const parsed = parseArgs(['--take', 'out/work/test-take', '--json']);
    expect(parsed.take).toBe('out/work/test-take');
    expect(parsed.json).toBe(true);
    expect(parsed.help).toBe(false);
    expect(parseArgs(['--help']).help).toBe(true);
  });

  it('sliceFilmCutEvents maps shots and overlapping loops cleanly onto film time', () => {
    const cutList = {
      grid: { secondsPerBar: 2 },
      shots: [
        { id: 's1', bars: 1 },
        { id: 's2', bars: 2 },
      ],
    };
    const shotMap = {
      shots: [
        { shot: 's1', firstTick: 100 },
        { shot: 's2', firstTick: 500 },
      ],
    };
    const shotEvents = [
      { tick: 130, timeS: 2.1667, cue: 'P03', kind: 'shot', gain: 0.8, reason: 'packing_straw', silent: true, areaId: '1', stateId: 'camp' },
      { tick: 300, timeS: 5.0, cue: 'F01', kind: 'shot', gain: 0.8, reason: 'footstep', silent: false, areaId: '1', stateId: 'camp' },
      { tick: 560, timeS: 9.3333, cue: 'M01', kind: 'shot', gain: 0.85, reason: 'seal', silent: false, areaId: '2', stateId: 'front' },
    ];
    const loopSpans = [
      { startTick: 0, endTick: 250, cue: 'A01', kind: 'loop', gain: 0.2, reason: 'bed_camp_wind', silent: false, areaId: '1', stateId: 'camp' },
    ];

    const sliced = sliceFilmCutEvents({ shotEvents, loopSpans, cutList, shotMap, tickHz: 60 });
    expect(sliced.durationS).toBe(6);
    expect(sliced.shots).toBe(2);
    expect(sliced.events.map((e) => `${e.shot}:${e.cue}@${e.timeS}`)).toEqual([
      's1:A01@0',
      's1:P03@0.5',
      's2:M01@3',
    ]);
  });

  it('collectWalkSoundEvents is deterministic, hits walkLastMovingTick, and classifies missing cues', async () => {
    const cutList = JSON.parse(readFileSync(join(REPO_ROOT, 'cut/cut-list.json'), 'utf8'));
    const shotMap = JSON.parse(readFileSync(join(REPO_ROOT, 'tools/film-shot-map.json'), 'utf8'));

    const runA = await collectWalkSoundEvents();
    const runB = await collectWalkSoundEvents();

    // Exact tick & determinism check
    expect(runA.walk.finished).toBe(true);
    expect(runA.walk.totalTicks).toBe(shotMap.walkLastMovingTick);
    expect(JSON.stringify(runA.film)).toBe(JSON.stringify(runB.film));
    expect(JSON.stringify(runA.walk)).toBe(JSON.stringify(runB.walk));

    // 32-shot cut matches cut-list totals
    expect(runA.film.shots).toBe(cutList.totals.shots);
    expect(runA.film.durationS).toBe(cutList.totals.seconds);
    expect(runA.film.onlyPackCues).toBe(false);
    expect(runA.film.totalEvents).toBe(runA.film.presentCount + runA.film.missingCount);
    expect(runA.film.missingEvents).toHaveLength(runA.film.missingCount);

    for (const ev of runA.film.events) {
      expect(ev.timeS).toBeGreaterThanOrEqual(0);
      expect(ev.timeS).toBeLessThanOrEqual(runA.film.durationS);
    }

    // Stop 2: when the git-ignored private WAV folder is present, all 174 non-silent cues have WAVs (0 missing).
    // In clean clones without audio/private/sfx/ship/, every missing cue must still classify cleanly.
    const shipDir = join(REPO_ROOT, 'audio/private/sfx/ship');
    const hasPrivateShipWavs =
      existsSync(shipDir) && readdirSync(shipDir).some((f) => /\.wav$/i.test(f));
    if (hasPrivateShipWavs) {
      expect(runA.film.missingCount).toBe(0);
      expect(runA.walk.missingCount).toBe(0);
    } else {
      expect(runA.film.missingCount).toBeGreaterThan(0);
      expect(runA.walk.missingCount).toBeGreaterThan(0);
    }
    for (const missing of runA.film.missingEvents) {
      expect(typeof missing.cue).toBe('string');
      expect(typeof missing.tick).toBe('number');
      expect(typeof missing.areaId).toBe('string');
      expect(typeof missing.stateId).toBe('string');
      expect(typeof missing.reason).toBe('string');
      expect(resolveCueWavPath(shipDir, missing.cue)).toBeNull();
    }

    // Direct in-memory mixEventsOffline compatibility (zero WAV written)
    const mixRes = mixEventsOffline({
      events: runA.film.events,
      durationS: runA.film.durationS,
      sfxDir: join(REPO_ROOT, 'audio/private/sfx/ship'),
    });
    expect(mixRes.report.mixedCount).toBe(runA.film.presentCount);
    expect(mixRes.report.silentSkippedCount).toBe(runA.film.missingCount);
    expect(mixRes.report.clippedRuns).toBe(0);
  }, 60_000);

  it('CLI --take <dir> writes film-events.json and walk-events.json with zero WAV files', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'walk-sound-events-495cq-'));
    try {
      const stdout = execFileSync(
        process.execPath,
        [resolve(REPO_ROOT, 'tools/walk-sound-events.mjs'), '--take', tmp, '--json'],
        { encoding: 'utf8', timeout: 60_000 },
      );
      const summary = JSON.parse(stdout);
      expect(existsSync(join(tmp, 'film-events.json'))).toBe(true);
      expect(existsSync(join(tmp, 'walk-events.json'))).toBe(true);

      // Zero WAV files written
      const files = readdirSync(tmp);
      expect(files.filter((f) => /\.wav$/i.test(f))).toHaveLength(0);

      const filmDoc = JSON.parse(readFileSync(join(tmp, 'film-events.json'), 'utf8'));
      const walkDoc = JSON.parse(readFileSync(join(tmp, 'walk-events.json'), 'utf8'));
      expect(filmDoc.fullWalk.totalTicks).toBe(walkDoc.totalTicks);
      expect(filmDoc.fullWalk.totalEvents).toBe(walkDoc.totalEvents);
      expect(filmDoc.missingCount).toBe(summary.film.missingCount);
      expect(walkDoc.missingCount).toBe(summary.walk.missingCount);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }, 60_000);

  it('classifyMissingEvents flags U01/U02/H25 as missing even if a WAV exists', () => {
    const check = (sfxDir) => {
      const out = classifyMissingEvents(
        [
          { cue: 'A01', kind: 'loop', tick: 0, timeS: 0, silent: false, areaId: '1', stateId: 'camp', reason: 'bed' },
          { cue: 'U01', kind: 'shot', tick: 10, timeS: 0.16, silent: false, areaId: '1', stateId: 'camp', reason: 'msg' },
        ],
        { sfxDir },
      );
      expect(out.presentCount).toBe(1);
      expect(out.missingCount).toBe(1);
      expect(out.missingEvents[0].cue).toBe('U01');
    };

    // Order 495ed: the case no longer depends on the git-ignored private folder. It runs
    // against its own temporary folder, where both names exist as empty placeholder files
    // (the lookup only asks whether a file exists), so U01 really is "missing even if a WAV exists".
    const fixture = mkdtempSync(join(tmpdir(), 'walk-sound-events-495ed-'));
    try {
      for (const name of ['A01.wav', 'U01.wav']) writeFileSync(join(fixture, name), '');
      expect(resolveCueWavPath(fixture, 'A01')).toBe(join(fixture, 'A01.wav'));
      expect(resolveCueWavPath(fixture, 'U01')).toBeNull();
      check(fixture);
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }

    // The private folder is still checked whenever it is there (as before Order 495ed),
    // and REQUIRE_PRIVATE_AUDIO=1 still fails loudly when it is not (Order 495dt).
    if (hasPrivateAudioFiles(PRIVATE_SFX_DIR)) {
      check(PRIVATE_SFX_DIR);
    } else if (process.env.REQUIRE_PRIVATE_AUDIO === '1') {
      throw new Error(MISSING_PRIVATE_AUDIO_LINE);
    }
  });
});
