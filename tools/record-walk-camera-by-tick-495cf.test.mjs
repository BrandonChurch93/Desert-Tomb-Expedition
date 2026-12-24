// Order 495cf(a), Ruling 538zy: the recorder places a film camera by tick, never by frame number. The move is a
// function of the tick over the stretch's span at film.fps and holds its end on the ticks after it, so a tick shows
// the same camera at 30 and at 60 frames a second, and a 30-frames-a-second piece is what it was, bit for bit.
// No browser, no file written.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moveT, planCuts, planFrames, planMoveTicks, sampleFileCamera } from './record-walk.mjs';
import { filmCameraIds, planFilm } from './film-run.mjs';
import { readKingsSchedule } from './lib/film-kings.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const cutList = readJson('cut/cut-list.json');
const config = readJson('config/showcase.json');
const shotMap = readJson('tools/film-shot-map.json');
const cameraIds = filmCameraIds(readFileSync(join(ROOT, 'src/capture/filmShots.ts'), 'utf8'));
const fileCameras = readJson(shotMap.cameraFile).cameras;
const kingsSchedule = readKingsSchedule(join(ROOT, shotMap.kingsSchedule));
const planAt = (fps) => planFilm({ cutList, config, shotMap, cameraIds, fileCameraIds: fileCameras.map((c) => c.id), kingsSchedule, fps });
const tickHz = config.clock.tickHz; const filmFps = config.film.fps;

/** The stretches of a piece as the recorder's main lays them out. */
function stretches({ fromTick, ticks, fps, camera, cuts, moveFps = filmFps }) {
  const plan = planFrames({ ticks, fps, tickHz, fromTick });
  const movePlan = moveFps === fps ? plan : planMoveTicks({ ticks, moveFps, tickHz, fromTick });
  return { plan, cuts: planCuts({ plan, camera, cuts, movePlan }) };
}
/** The rule the recorder had: by frame number. */
const oldMoveT = (cut, k) => (cut.lastFrame > cut.firstFrame ? (k - cut.firstFrame) / (cut.lastFrame - cut.firstFrame) : 0);

describe('Order 495cf(a): a film camera is placed by tick', () => {
  it('the clock and the film give whole ticks for a frame at 30 and at 60', () => {
    expect(tickHz).toBe(60); expect(filmFps).toBe(30);
  });

  it('at film.fps every frame of every piece of the cut list gets the t it had by frame number, bit for bit', () => {
    const plan = planAt(filmFps); let compared = 0;
    expect(plan.pieces.length).toBe(32);
    for (const p of plan.pieces) {
      const { plan: frames, cuts } = stretches({ fromTick: p.firstTick, ticks: p.ticks, fps: filmFps, camera: p.eye });
      expect(cuts.length).toBe(1); expect(frames.length).toBe(p.frames);
      expect(cuts[0].moveFirstTick).toBe(cuts[0].firstTick); expect(cuts[0].moveLastTick).toBe(cuts[0].lastTick);
      for (let k = 0; k < frames.length; k++) { expect(Object.is(moveT(cuts[0], frames[k]), oldMoveT(cuts[0], k))).toBe(true); compared++; }
    }
    expect(compared).toBe(plan.totals.frames);
  });

  it('at film.fps stretches of 1 to 400 frames, with and without cuts, keep the old t bit for bit', () => {
    for (let n = 1; n <= 400; n++) {
      const { plan, cuts } = stretches({ fromTick: 16341, ticks: n * (tickHz / filmFps), fps: filmFps, camera: 'S08' });
      for (let k = 0; k < plan.length; k++) expect(Object.is(moveT(cuts[0], plan[k]), oldMoveT(cuts[0], k))).toBe(true);
    }
    const { plan, cuts } = stretches({ fromTick: 16341, ticks: 504, fps: filmFps, cuts: '16341:walker,16581:S07,16821:S08' });
    expect(cuts.map((c) => c.frames)).toEqual([120, 120, 12]);
    for (const c of cuts) for (let k = c.firstFrame; k <= c.lastFrame; k++) expect(Object.is(moveT(c, plan[k]), oldMoveT(c, k))).toBe(true);
  });

  it('at 60 frames a second a tick shared with the 30 pass shows the same camera, and the end is held on the last tick', () => {
    const at30 = planAt(30); const at60 = planAt(60); let shared = 0;
    const byId = new Map(fileCameras.map((c) => [c.id, c]));
    for (let i = 0; i < at30.pieces.length; i++) {
      const p30 = at30.pieces[i]; const p60 = at60.pieces[i];
      expect(p60.firstTick).toBe(p30.firstTick); expect(p60.frames).toBe(2 * p30.frames);
      const a = stretches({ fromTick: p30.firstTick, ticks: p30.ticks, fps: 30, camera: p30.eye });
      const b = stretches({ fromTick: p60.firstTick, ticks: p60.ticks, fps: 60, camera: p60.eye });
      expect(b.cuts[0].moveFirstTick).toBe(a.cuts[0].firstTick); expect(b.cuts[0].moveLastTick).toBe(a.cuts[0].lastTick);
      expect(b.cuts[0].lastTick).toBe(a.cuts[0].lastTick + 1);
      const t30 = new Map(a.plan.map((tick) => [tick, moveT(a.cuts[0], tick)]));
      let before = -1;
      for (const tick of b.plan) {
        const t = moveT(b.cuts[0], tick);
        expect(t).toBeGreaterThanOrEqual(before); before = t;
        if (t30.has(tick)) {
          expect(Object.is(t, t30.get(tick))).toBe(true); shared++;
          const spec = byId.get(p30.eye);
          if (spec) expect(sampleFileCamera(spec, t)).toEqual(sampleFileCamera(spec, t30.get(tick)));
        }
      }
      expect(moveT(b.cuts[0], a.cuts[0].lastTick)).toBe(1);
      expect(moveT(b.cuts[0], b.cuts[0].lastTick)).toBe(1);
      if (p30.frames > 1) expect(moveT(b.cuts[0], a.cuts[0].lastTick - 1)).toBeLessThan(1);
    }
    expect(shared).toBe(at30.totals.frames);
  });

  it('pieces 3 (T-B, the shortest move) and 12 (S04, the longest) are among the moving cameras checked', () => {
    const plan = planAt(60);
    expect(plan.pieces[2].eye).toBe('T-B'); expect(plan.pieces[11].eye).toBe('S04');
    const frames = plan.pieces.filter((p) => p.eye !== 'walker').map((p) => p.frames);
    expect(plan.pieces[2].frames).toBe(Math.min(...frames)); expect(plan.pieces[11].frames).toBe(Math.max(...frames));
  });

  it('the camera is a function of the tick alone: other frames a second read the same t at the same tick', () => {
    const a = stretches({ fromTick: 7920, ticks: 240, fps: 30, camera: 'S04' });
    for (const fps of [10, 15, 20, 60]) {
      const b = stretches({ fromTick: 7920, ticks: 240, fps, camera: 'S04' });
      expect(b.cuts[0].moveFirstTick).toBe(7920); expect(b.cuts[0].moveLastTick).toBe(8158);
      for (const tick of b.plan) expect(moveT(b.cuts[0], tick)).toBe(moveT(a.cuts[0], Math.min(tick, 8158)));
    }
  });

  it('a stretch that starts between two frames of the 30 pass holds the start until the pass reaches it', () => {
    const { cuts } = stretches({ fromTick: 100, ticks: 120, fps: 60, cuts: '100:walker,161:S04' });
    expect(cuts[1]).toMatchObject({ firstTick: 161, moveFirstTick: 162, moveLastTick: 218, lastTick: 219 });
    expect(moveT(cuts[1], 161)).toBe(0); expect(moveT(cuts[1], 162)).toBe(0);
    expect(moveT(cuts[1], 190)).toBe(0.5); expect(moveT(cuts[1], 218)).toBe(1); expect(moveT(cuts[1], 219)).toBe(1);
  });

  it('a span of one tick stands at the start, and a clip too short for one frame of the pass still has a span', () => {
    const { cuts } = stretches({ fromTick: 50, ticks: 1, fps: 60, camera: 'S04' });
    expect(cuts[0]).toMatchObject({ moveFirstTick: 50, moveLastTick: 50 });
    expect(moveT(cuts[0], 50)).toBe(0);
    expect(planMoveTicks({ ticks: 1, moveFps: 30, tickHz: 60, fromTick: 50 })).toEqual([50]);
    expect(() => planMoveTicks({ ticks: 10, moveFps: 0, tickHz: 60 })).toThrow(/--move-fps/);
  });

  it('with no move plan given a stretch spans its own frames, as the recorder did', () => {
    const plan = planFrames({ ticks: 60, fps: 30, tickHz, fromTick: 0 });
    const [cut] = planCuts({ plan, camera: 'S01' });
    expect(cut).toMatchObject({ firstTick: 0, lastTick: 58, moveFirstTick: 0, moveLastTick: 58 });
  });

  it('the recorder hands the frame\'s tick to the move, and no frame number, and writes the rule in its record', () => {
    const src = readFileSync(join(ROOT, 'tools/record-walk.mjs'), 'utf8');
    expect(src).toContain('const t = moveT(cut, plan[k]);');
    expect(src).not.toMatch(/moveT\(cut, k\)/);
    expect(src.match(/moveT\(/g).length).toBe(2);
    expect(src).toContain("cameraPlacedBy: 'tick', moveFps,");
    expect(src).toContain("a['move-fps'] ?? config.film?.fps ?? fps");
  });
});
