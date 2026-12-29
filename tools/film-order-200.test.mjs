// Order 200: a shot-map row may ask the film's fill light and a part of its camera's move; the recorder's flags for both.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPieceRecord, filmCameraIds, loadPlan, planFilm } from './film-run.mjs';
import { moveT, parseMovePart, partT, planCuts, planFrames } from './record-walk.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const cutList = readJson('cut/cut-list.json');
const config = readJson('config/showcase.json');
const shotMap = readJson('tools/film-shot-map.json');
const cameraIds = filmCameraIds(readFileSync(join(ROOT, 'src/capture/filmShots.ts'), 'utf8'));
const fileCameraIds = readJson(shotMap.cameraFile).cameras.map((c) => c.id);
const withMap = (change) => { const m = JSON.parse(JSON.stringify(shotMap)); change(m); return planFilm({ cutList, config, shotMap: m, cameraIds, fileCameraIds }); };
const failed = (p) => p.checks.filter((c) => !c.ok).map((c) => c.name);
const valueOf = (command, flag) => (command.includes(flag) ? command[command.indexOf(flag) + 1] : null);

describe('the part of a move (--move-part)', () => {
  it('reads a:b and refuses what is no part', () => {
    expect(parseMovePart('0:0.5')).toEqual([0, 0.5]);
    expect(parseMovePart('0.4:1')).toEqual([0.4, 1]);
    for (const bad of ['0.5:0.5', '0.6:0.5', '0:1.5', '-0.1:1', 'a:b', '0.5']) expect(() => parseMovePart(bad)).toThrow(/--move-part/);
  });
  it('lays a piece over its part; without a part t is untouched', () => {
    expect(partT(null, 0.37)).toBe(0.37);
    expect(partT([0, 0.5], 0)).toBe(0);
    expect(partT([0, 0.5], 1)).toBe(0.5);
    expect(partT([0.5, 1], 0)).toBe(0.5);
    expect(partT([0.5, 1], 1)).toBe(1);
  });
  it('two pieces that share a move meet: the first ends where the second starts', () => {
    const piece = (fromTick) => { const plan = planFrames({ ticks: 360, fps: 60, tickHz: 60, fromTick }); return { plan, cut: planCuts({ plan, camera: 'S02', cuts: undefined })[0] }; };
    const a = piece(4400); const b = piece(4760);
    expect(partT([0, 0.5], moveT(a.cut, a.plan[a.plan.length - 1]))).toBe(partT([0.5, 1], moveT(b.cut, b.plan[0])));
  });
});

describe('the shot map\'s fill light and move parts in the plan', () => {
  it('the map as it stands passes, and each row\'s asks reach its recorder command and nothing else\'s', () => {
    const p = loadPlan();
    expect(failed(p)).toEqual([]);
    for (const x of p.pieces) {
      const row = shotMap.shots.find((r) => r.shot === x.shot);
      expect(valueOf(x.command, '--film-fill')).toBe(row.fill === undefined ? null : String(row.fill));
      expect(valueOf(x.command, '--move-part')).toBe(row.movePart === undefined ? null : `${row.movePart[0]}:${row.movePart[1]}`);
      expect(x.fill).toBe(row.fill ?? null);
      expect(x.movePart).toEqual(row.movePart ?? null);
    }
  });
  it('the shots of one camera that share a move cover it once, end to end', () => {
    const rows = shotMap.shots.filter((r) => r.movePart !== undefined);
    const byEye = new Map(); for (const r of rows) byEye.set(r.eye, [...(byEye.get(r.eye) ?? []), r.movePart]);
    for (const [, parts] of byEye) {
      expect(parts[0][0]).toBe(0);
      expect(parts[parts.length - 1][1]).toBe(1);
      for (let i = 1; i < parts.length; i++) expect(parts[i][0]).toBe(parts[i - 1][1]);
    }
  });
  it('refuses a fill that is no strength and a part that is no part, or one asked of the walker\'s eye', () => {
    const name = 'every fill and move part asked by a row is well formed (Order 200)';
    expect(failed(withMap((m) => { m.shots[17].fill = 0; }))).toContain(name);
    expect(failed(withMap((m) => { m.shots[17].fill = 'bright'; }))).toContain(name);
    expect(failed(withMap((m) => { m.shots[7].movePart = [0.5, 0.5]; }))).toContain(name);
    expect(failed(withMap((m) => { m.shots[7].eye = 'walker'; m.shots[7].movePart = [0, 0.5]; }))).toContain(name);
  });
  it('a piece drawn without the row\'s fill or part does not pass, and one drawn with them does', () => {
    const p = withMap((m) => { m.shots[17].fill = 0.4; m.shots[17].movePart = [0, 0.5]; });
    const piece = p.pieces[17];
    const base = { framesAsked: piece.frames, framesWritten: piece.frames, pageErrors: [], firstFrameTick: piece.firstTick, lastFrameTick: piece.lastFrameTick, eyes: [{ name: piece.eye }], fps: p.fps, tickHz: p.tickHz, size: p.size, tier: p.tier };
    expect(checkPieceRecord(piece, { ...base, filmFill: { strength: 0.4 }, movePart: { from: 0, to: 0.5 } }, p)).toEqual([]);
    expect(checkPieceRecord(piece, base, p).length).toBe(2);
    expect(checkPieceRecord(piece, { ...base, filmFill: 'none: lit as the game lights it', movePart: 'the whole move' }, p).length).toBe(2);
    expect(checkPieceRecord(piece, { ...base, filmFill: { strength: 0.9 }, movePart: { from: 0, to: 0.5 } }, p).length).toBe(1);
    const plain = p.pieces[0];
    const old = { ...base, framesAsked: plain.frames, framesWritten: plain.frames, firstFrameTick: plain.firstTick, lastFrameTick: plain.lastFrameTick, eyes: [{ name: plain.eye }] };
    expect(checkPieceRecord(plain, old, p)).toEqual([]);
    expect(checkPieceRecord(plain, { ...old, filmFill: { strength: 0.4 } }, p).length).toBe(1);
  });
});
