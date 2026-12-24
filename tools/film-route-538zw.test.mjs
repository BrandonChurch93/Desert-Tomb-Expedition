// Ruling 538zw: the film keeps the page's built-in route; the take of npm run perform is not used for the film.
// The plan says so in a note, the preview's record carries it, and the note names where that take would plug in.
// No browser, no file written.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filmCameraIds, planFilm } from './film-run.mjs';
import { ROUTE_RULING, routeNote } from './lib/film-preview.mjs';
import { readKingsSchedule } from './lib/film-kings.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const cutList = readJson('cut/cut-list.json');
const config = readJson('config/showcase.json');
const shotMap = readJson('tools/film-shot-map.json');
const cameraIds = filmCameraIds(readFileSync(join(ROOT, 'src/capture/filmShots.ts'), 'utf8'));
const fileCameraIds = readJson(shotMap.cameraFile).cameras.map((c) => c.id);
const kingsSchedule = readKingsSchedule(join(ROOT, shotMap.kingsSchedule));
const planAt = (more) => planFilm({ cutList, config, shotMap, cameraIds, fileCameraIds, kingsSchedule, ...more });
const take = () => {
  const pass = (ticks) => ({ finished: true, endStateId: 'escape_canyon_mouth', totalTicks: ticks, durationSeconds: ticks / 60, setBackCount: 0 });
  return { seed: config.seed, tickHz: config.clock.tickHz, wholeTake: { firstPass: pass(29349), fallbackApplied: true, fallback: pass(39763), activePass: 'fallback' } };
};

describe('Ruling 538zw: the film keeps the page\'s built-in route', () => {
  it('the shot map as it stands names no other walk, and its last moving tick is the built-in route\'s', () => {
    expect(shotMap.walk).toBeUndefined();
    expect(shotMap.walkLastMovingTick).toBe(24533);
  });
  it('the note says yes for the built-in route, names the ruling and the last moving tick', () => {
    const n = routeNote(shotMap);
    expect(ROUTE_RULING).toBe('538zw');
    expect(n).toMatchObject({ ok: true, route: 'built-in' });
    expect(n.name).toMatch(/built-in route \(Ruling 538zw\)/);
    expect(n.detail).toMatch(/last moving tick 24533/);
    expect(n.detail).toMatch(/npm run perform is not used for the film/);
  });
  it('the note names where the take would plug in if Brandon overrules', () => {
    const d = routeNote(shotMap).detail;
    expect(d).toMatch(/if Brandon overrules/);
    expect(d).toMatch(/one engine call that starts it at tick 0/);
    expect(d).toMatch(/src\/capture\/interface\.ts/);
    expect(d).toMatch(/--walk perform/);
    expect(d).toMatch(/all 32 first ticks and the kings' schedule picked again/);
  });
  it('the note says no for a shot map that names the perform walk', () => {
    const n = routeNote({ ...shotMap, walk: 'perform' });
    expect(n).toMatchObject({ ok: false, route: 'perform' });
    expect(n.detail).toMatch(/Ruling 538zw does not allow/);
  });
  it('every plan carries the note and the route, with or without a report of the take, and the plan still holds', () => {
    for (const more of [{}, { performReport: null }, { performReport: take() }, { fps: 60 }]) {
      const p = planAt(more);
      expect(p.ok).toBe(true);
      expect(p.route).toBe('built-in');
      expect(p.notes.filter((n) => /Ruling 538zw/.test(n.name))).toHaveLength(1);
    }
  });
  it('the take\'s own answer stays the last note and stays no', () => {
    const p = planAt({ performReport: take() });
    expect(p.notes[p.notes.length - 1].name).toMatch(/cut from the take of npm run perform/);
    expect(p.cutFromPerformTake).toBe(false);
    expect(planAt({}).cutFromPerformTake).toBe(null);
  });
});
