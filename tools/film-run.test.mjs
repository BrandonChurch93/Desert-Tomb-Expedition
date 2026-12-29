// Order 495aw: the film runner's plan, the piece-start rule and the join rule, with no browser.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILM_SHOTS } from '../src/capture/filmShots';
import { JOIN_RULE, PIECES_A_SEND, buildsOf, checkPieceRecord, checkSameAcross, filmCameraIds, frameTicks, judgeFrames, loadPlan, planFilm } from './film-run.mjs';
import { checkKingsSchedule, kingsAt, kingsMismatch, nextModel, readKingsSchedule } from './lib/film-kings.mjs';
import { planFrames } from './record-walk.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const cutList = readJson('cut/cut-list.json');
const config = readJson('config/showcase.json');
const shotMap = readJson('tools/film-shot-map.json');
const cameraIds = filmCameraIds(readFileSync(join(ROOT, 'src/capture/filmShots.ts'), 'utf8'));
const fileCameraIds = readJson(shotMap.cameraFile).cameras.map((c) => c.id);
const plan = () => loadPlan();
const withMap = (change) => { const m = JSON.parse(JSON.stringify(shotMap)); change(m); return planFilm({ cutList, config, shotMap: m, cameraIds, fileCameraIds }); };
const failed = (p) => p.checks.filter((c) => !c.ok).map((c) => c.name);

describe('the film plan, from the cut list, the config and the shot map', () => {
  it('holds: one piece for each shot, and the totals are the cut list\'s own', () => {
    const p = plan();
    expect(failed(p)).toEqual([]);
    expect(p.ok).toBe(true);
    expect(p.pieces.length).toBe(cutList.shots.length);
    expect(p.pieces.map((x) => x.shot)).toEqual(cutList.shots.map((s) => s.id));
    expect(p.totals.seconds).toBe(cutList.totals.seconds);
    expect(p.totals.frames).toBe(cutList.totals.frames);
    expect(p.totals.frames).toBe(p.totals.seconds * config.film.fps);
    expect(p.totals.seconds).toBeLessThanOrEqual(config.film.maxSeconds);
  });

  it('gives each piece the length of its shot and the recorder the same count of frames', () => {
    for (const x of plan().pieces) {
      const shot = cutList.shots.find((s) => s.id === x.shot);
      expect(x.seconds).toBe(shot.bars * cutList.grid.secondsPerBar);
      expect(x.frames).toBe(x.seconds * config.film.fps);
      expect(x.ticks).toBe(x.seconds * config.clock.tickHz);
      const frames = planFrames({ ticks: x.ticks, fps: config.film.fps, tickHz: config.clock.tickHz, fromTick: x.firstTick });
      expect(frames.length).toBe(x.frames);
      expect(frames[0]).toBe(x.firstTick);
      expect(frames[frames.length - 1]).toBe(x.lastFrameTick);
      expect(x.command.slice(0, 5)).toEqual(['tools/record-walk.mjs', '--from-tick', String(x.firstTick), '--ticks', String(x.ticks)]);
      // Order 197: every film piece is drawn without the game's floating words, and the flag eats no other flag's value.
      expect(x.command).toContain('--no-words');
      expect(x.command[x.command.indexOf('--no-words') + 1].startsWith('--')).toBe(true);
    }
  });

  it('sends at most four pieces at a time', () => {
    const p = plan();
    expect(PIECES_A_SEND).toBe(4);
    expect(p.totals.sends).toBe(Math.ceil(p.pieces.length / 4));
    for (let s = 1; s <= p.totals.sends; s++) expect(p.pieces.filter((x) => x.send === s).length).toBeLessThanOrEqual(4);
  });

  it('reads the film cameras\' names as the page has them, and every eye is one of them, a camera of the file, or the walker', () => {
    expect(cameraIds).toEqual(FILM_SHOTS.map((s) => s.id));
    const known = new Set(['walker', ...cameraIds, ...fileCameraIds]);
    for (const x of plan().pieces) expect(known.has(x.eye)).toBe(true);
    for (const x of plan().pieces) expect(x.command.includes('--camera-file')).toBe(fileCameraIds.includes(x.eye));
  });

  it('keeps every shot on the walk, and T-G at 240 ticks (Ruling 538yn)', () => {
    const p = plan();
    for (const x of p.pieces) expect(x.lastTick).toBeLessThanOrEqual(shotMap.walkLastMovingTick);
    expect(p.pieces.find((x) => x.eye === 'T-G').ticks).toBe(240);
  });

  it('fails when a row is missing, an eye is unknown, a shot runs off the walk or the eye is not the shot\'s picture', () => {
    expect(failed(withMap((m) => { m.shots.pop(); }))).toContain('every shot has exactly one row in the shot map, in film order, and the map has no other row');
    expect(failed(withMap((m) => { [m.shots[0], m.shots[1]] = [m.shots[1], m.shots[0]]; }))).toContain('every shot has exactly one row in the shot map, in film order, and the map has no other row');
    expect(failed(withMap((m) => { m.shots[3].eye = 'S99'; }))).toContain('every eye named exists');
    expect(failed(withMap((m) => { m.shots[3].eye = 'S02'; }))).toContain('every eye is the cut list\'s picture for its shot, or the walker\'s eye');
    expect(failed(withMap((m) => { m.shots[5].firstTick = 24500; }))).toContain('no shot runs past the walk\'s last moving tick, except the held one');
    expect(failed(withMap((m) => { m.shots[5].firstTick = 10.5; }))).toContain('every first tick is a whole number and every shot is a whole number of ticks and frames');
    expect(failed(withMap((m) => { m.shots[18].eye = 'walker'; }))).not.toContain('every eye is the cut list\'s picture for its shot, or the walker\'s eye');
  });

  it('fails when the cut list no longer adds up or runs over the cap', () => {
    const longer = JSON.parse(JSON.stringify(cutList)); longer.shots[0].bars += 1;
    expect(failed(planFilm({ cutList: longer, config, shotMap, cameraIds, fileCameraIds }))).toContain('the shots add up to the cut list\'s own totals');
    const tight = JSON.parse(JSON.stringify(config)); tight.film.maxSeconds = 170;
    expect(failed(planFilm({ cutList, config: tight, shotMap, cameraIds, fileCameraIds }))).toContain('the film is at most film.maxSeconds, the prompt opening included');
  });
});

describe('a drawn piece against the plan', () => {
  const p = plan(); const piece = p.pieces[17];
  const good = () => ({ framesAsked: piece.frames, framesWritten: piece.frames, pageErrors: [], firstFrameTick: piece.firstTick, lastFrameTick: piece.lastFrameTick, eyes: [{ name: piece.eye }], fps: p.fps, tickHz: p.tickHz, size: p.size, tier: p.tier, fromTick: piece.firstTick, codeHash: 'c', seed: null, renderer: 'r', pieceStart: { starts: [{ tick: piece.firstTick, wrong: [] }] }, ...(piece.fill === null ? {} : { filmFill: { strength: piece.fill } }), ...(piece.movePart === null ? {} : { movePart: { from: piece.movePart[0], to: piece.movePart[1] } }) }); // Order 200: the row's fill and part of the move
  it('passes a record that matches and names what is wrong in one that does not', () => {
    expect(checkPieceRecord(piece, good(), p, { kingsExpected: true })).toEqual([]);
    expect(checkPieceRecord(piece, { ...good(), framesWritten: piece.frames - 1 }, p).length).toBe(1);
    expect(checkPieceRecord(piece, { ...good(), pageErrors: ['x'] }, p).length).toBe(1);
    expect(checkPieceRecord(piece, { ...good(), eyes: [{ name: 'walker' }] }, p).length).toBe(1);
    expect(checkPieceRecord(piece, { ...good(), tier: 'rough' }, p).length).toBe(1);
    expect(checkPieceRecord(piece, { ...good(), pieceStart: null }, p, { kingsExpected: true }).length).toBe(1);
    expect(checkPieceRecord(piece, { ...good(), pieceStart: { starts: [{ wrong: [{ id: 'king2' }] }] } }, p, { kingsExpected: true }).length).toBe(1);
  });
  it('wants every piece of a take drawn alike', () => {
    expect(checkSameAcross([good(), good()])).toEqual([]);
    expect(checkSameAcross([good(), { ...good(), renderer: 'other' }]).length).toBe(1);
  });
  it('lets a test clip join pieces of more than one build, and nothing else that differs (Order 197)', () => {
    const other = { ...good(), codeHash: 'another-build' };
    expect(checkSameAcross([good(), other]).length).toBe(1);
    expect(checkSameAcross([good(), other], { mixedCode: true })).toEqual([]);
    expect(checkSameAcross([good(), { ...other, renderer: 'other' }], { mixedCode: true }).length).toBe(1);
    expect(buildsOf([{ n: 1 }, { n: 2 }, { n: 4 }], [other, good(), other])).toEqual([{ codeHash: 'another-build', pieces: [1, 4] }, { codeHash: good().codeHash ?? null, pieces: [2] }]);
  });
  it('gives each frame of a record its tick', () => {
    expect(frameTicks({ framesWritten: 4, fromTick: 16581, tickHz: 60, fps: 30 })).toEqual([16581, 16583, 16585, 16587]);
  });
});

describe('the join rule (Ruling 538ym)', () => {
  const frame = (w, h) => new Uint8Array(w * h * 4).fill(100);
  it('is 8 of 255 and 16 pixels in a 1920x1080 frame', () => {
    expect(JOIN_RULE).toEqual({ maxChannelDifference: 8, differingPixels: 16, perPixels: 1920 * 1080 });
    const a = frame(1920, 1080); const b = frame(1920, 1080);
    expect(judgeFrames(a, b, 1920, 1080)).toEqual({ maxDifference: 0, differing: 0, allowedPixels: 16, ok: true });
    for (let i = 0; i < 16; i++) b[i * 4 + 1] = 108;
    expect(judgeFrames(a, b, 1920, 1080)).toMatchObject({ maxDifference: 8, differing: 16, ok: true });
    b[16 * 4] = 101;
    expect(judgeFrames(a, b, 1920, 1080)).toMatchObject({ differing: 17, ok: false });
    const c = frame(1920, 1080); c[2] = 109;
    expect(judgeFrames(a, c, 1920, 1080)).toMatchObject({ maxDifference: 9, differing: 1, ok: false });
  });
  it('allows the same share of pixels at another size, rounded down', () => {
    expect(judgeFrames(frame(640, 360), frame(640, 360), 640, 360).allowedPixels).toBe(1);
    expect(judgeFrames(frame(3840, 2160), frame(3840, 2160), 3840, 2160).allowedPixels).toBe(64);
    expect(() => judgeFrames(frame(4, 4), frame(4, 2), 4, 4)).toThrow();
  });
});

describe('the piece-start rule for the kings', () => {
  // A small world on one line: kings stand at places, the eye walks a path; the band rule is nextModel.
  const world = (seed) => {
    let x = seed >>> 0; const rnd = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
    const kings = Array.from({ length: 6 }, (_, i) => ({ id: `k${i}`, at: rnd() * 60, switchToFullM: 10, switchToLowM: 11.5 }));
    let eye = 80; const path = [];
    for (let t = 0; t < 900; t++) { eye += (rnd() - 0.56) * 1.2; path.push(eye); }
    return { kings, path };
  };
  const runContinuous = ({ kings, path }, fromTick) => {
    const now = Object.fromEntries(kings.map((k) => [k.id, false])); const flips = [];
    for (let t = fromTick; t < path.length; t++) for (const k of kings) { const n = nextModel(now[k.id], Math.abs(path[t] - k.at), k.switchToFullM, k.switchToLowM); if (n !== now[k.id]) { now[k.id] = n; flips.push({ tick: t, id: k.id, isLow: n }); } }
    return { fromTick, toTick: path.length - 1, kings: kings.map(({ id, switchToFullM, switchToLowM }) => ({ id, switchToFullM, switchToLowM })), beforeFirstDraw: Object.fromEntries(kings.map((k) => [k.id, false])), flips };
  };
  const warmUp = ({ kings, path }, ticks) => {
    const now = Object.fromEntries(kings.map((k) => [k.id, false]));
    for (const t of ticks) for (const k of kings) now[k.id] = nextModel(now[k.id], Math.abs(path[t] - k.at), k.switchToFullM, k.switchToLowM);
    return now;
  };

  it('a fresh page with no warm-up can differ from the continuous run; with the warm-up draws it never does', () => {
    let differsWithout = 0; let changes = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = world(seed); const schedule = checkKingsSchedule(runContinuous(w, 0)); changes += schedule.flips.length;
      for (let tick = 1; tick < w.path.length; tick += 7) {
        const want = kingsAt(schedule, tick);
        expect(want.covered).toBe(true);
        expect(want.warmTicks.every((t) => t < tick)).toBe(true);
        expect(want.warmTicks.length).toBeLessThanOrEqual(w.kings.length);
        expect(warmUp(w, want.warmTicks)).toEqual(want.isLow);
        const fresh = warmUp(w, [tick]); const run = kingsAt(schedule, tick + 1).isLow;
        if (JSON.stringify(fresh) !== JSON.stringify(run)) differsWithout += 1;
      }
    }
    expect(changes).toBeGreaterThan(100);
    expect(differsWithout).toBeGreaterThan(0);
  });

  it('asks nothing of a piece that starts at or before the schedule\'s first tick', () => {
    const w = world(3); const schedule = runContinuous(w, 100);
    expect(kingsAt(schedule, 100)).toMatchObject({ covered: false, warmTicks: [], isLow: null });
    expect(kingsAt(schedule, 50).covered).toBe(false);
    expect(() => kingsAt(schedule, 1.5)).toThrow();
  });

  it('names the kings that wear the wrong model', () => {
    expect(kingsMismatch({ a: true, b: false }, [{ id: 'a', isLow: true }, { id: 'b', isLow: false }])).toEqual([]);
    expect(kingsMismatch({ a: true, b: false }, [{ id: 'a', isLow: false }, { id: 'c', isLow: false }]).map((x) => x.id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('refuses a schedule whose changes change nothing or stand out of order', () => {
    const base = { fromTick: 0, toTick: 10, kings: [{ id: 'a' }], beforeFirstDraw: { a: false } };
    expect(() => checkKingsSchedule({ ...base, flips: [{ tick: 2, id: 'a', isLow: true }, { tick: 5, id: 'a', isLow: false }] })).not.toThrow();
    expect(() => checkKingsSchedule({ ...base, flips: [{ tick: 2, id: 'a', isLow: false }] })).toThrow();
    expect(() => checkKingsSchedule({ ...base, flips: [{ tick: 5, id: 'a', isLow: true }, { tick: 2, id: 'a', isLow: false }] })).toThrow();
    expect(() => checkKingsSchedule({ ...base, flips: [{ tick: 2, id: 'b', isLow: true }] })).toThrow();
  });

  it('reads the measured schedule the shot map names: every king of the page, and pieces in the Gallery get warm-up draws', () => {
    const schedule = readKingsSchedule(join(ROOT, shotMap.kingsSchedule));
    expect(schedule.kings.length).toBeGreaterThanOrEqual(16);
    expect(schedule.sha256).toMatch(/^[0-9a-f]{64}$/);
    const p = plan();
    const gallery = p.pieces.filter((x) => x.shot.startsWith('m7-'));
    expect(gallery.every((x) => x.kingsCovered && x.warmTicks.length >= 1 && x.warmTicks.every((t) => t < x.firstTick))).toBe(true);
    expect(gallery.every((x) => x.command.includes('--kings-schedule'))).toBe(true);
    expect(p.pieces[0].kingsCovered).toBe(false);
  });
});
