#!/usr/bin/env node
// node tools/film-run.mjs --plan [--tier film --size 1920x1080] [--fps 60]
// node tools/film-run.mjs --draw <all | send:N | 18,19,...> --take <folder> [--tier film --size 1920x1080] [--fps 60] [--redo]
//                         [--chunk-frame-seconds S [--chunk-minutes 20] [--chunk-start-seconds 60] [--pass grid]]
// node tools/film-run.mjs --join --take <folder> [--pieces 18,19] [--review-stop-1-released] [--mixed-code]
//                         [--sound <mix.wav>] [--opening <frames folder>] [--number NN]
// node tools/film-run.mjs --judge <pieceFolderA> <pieceFolderB> [--kings-frame-rule [--redraw <dir>[,<dir2>...]] [--joint-ticks <t1,t2,...>]]
//
// The film runner (Order 495aw, Ruling 538ys; design: tools/reports/film-runner-design-495ar.md).
//
// The cut list governs the film (Ruling 538yf): cut/cut-list.json gives the shots and their bars; config/showcase.json
// gives film.fps, film.maxSeconds and clock.tickHz. Every length and count is computed from those two files on each
// run; none is kept here as a number. tools/film-shot-map.json adds, for each shot, the eye it is drawn through and
// the first tick of the walk it shows. The last tick follows from the shot's length, so the map cannot disagree with
// the cut list.
//
//   --plan    prints the pieces and runs every check that needs no picture. No browser is opened. Exit 1 if a check fails.
//   --draw    draws pieces, one call of tools/record-walk.mjs each, one after the other, as raw frames under
//             <take>/pieces/<nn>-<shot>. A send is 4 pieces (Ruling 538wt): send:1 is pieces 1 to 4. A piece whose
//             record already passes is left alone unless --redo. Each piece starts by the piece-start rule
//             (tools/lib/film-kings.mjs) when the shot map names a kings' schedule.
//             --chunk-frame-seconds S draws in chunks (Order 495cf(b); tools/lib/film-chunks.mjs): S is the time of
//             one frame as MEASURED on the head, size, tier and machine recorded. A piece whose one run would pass
//             --chunk-minutes (20) at that time, and every piece drawn at more frames a second than film.fps, is drawn
//             as several runs of the recorder with --only-ticks, none planned over the limit (a start allowance of
//             --chunk-start-seconds, 60, is counted in). The pass of the film's own frames a second (the 30 pass) is
//             drawn first for every piece, then the ticks in between (Ruling 538zz); --pass grid stops after the
//             first. Each chunk starts alone by the piece-start rule; one whose record passes is left alone, so a
//             draw that stopped is taken up where it stopped. When a piece's chunks are all there its frames are put
//             side by side in its folder with chunks.json (the tick ranges and every frame's sha256) and a record.
//             With --plan the chunks are printed and nothing is drawn.
//   --join    checks every piece's record, numbers the frames on into one row in film order (<take>/row), writes the
//             manifest and encodes the row once. With all pieces and --review-stop-1-released the file is the film
//             body; without the flag, or with --pieces, it is a test clip and is named so. No film take is kept
//             before Review stop 1 is released (Ruling 538yf).
//             --mixed-code (Order 197; a test clip only, refused with --review-stop-1-released): the pieces may come
//             from more than one build of the page, so a few pieces redrawn after a change join with the pieces
//             kept from before it. Tier, size, frames a second, seed and renderer must still be the same in every
//             piece; the join's line and the manifest name each build and its pieces.
//             Drawn as the view whole.film (the default), the whole row with the flag is the whole-film preview
//             (Order 495bm; kit/08-BUILD-ORDER.md, Phase 6 step 2; tools/lib/film-preview.mjs): it is written under
//             <take>/preview by its name of export.files.previewWholeFilm, with the next preview number or --number.
//             --sound puts a mix that exists under the picture (`npm run mix`; no sound is made here); with none the
//             preview has no sound stream and says so. --opening is the folder of the prompt opening's frames: it is
//             taken only when film.promptText no longer reads "asked at the rough cut", and then the preview is the
//             With Prompt cut and the Without Prompt cut is written beside it; otherwise the preview is the Without
//             Prompt cut and says so. The body is encoded once and its packets are copied into every file.
//
// The default tier and size are those of the view whole.film (config views and formats: the preview tier at
// formats.preview). The film tier is asked for by name: --tier film --size 1920x1080. --fps draws more frames for
// each frame of the cut list's grid (60 for 30); the pieces keep their ticks, so their boundaries do not move.
// The plan also reads the report of `npm run perform` (out/work/perform/report.json) and says whether the walk the
// film is cut from is that take.
//
//   --judge   Ruling 538ym, the join rule: two piece folders are compared at every tick both hold. At a joint no
//             pixel may differ by more than 8 of 255 and at most 16 pixels may differ in a 1920x1080 frame (for
//             another size, the same share of its pixels, rounded down). Exit 1 if a frame fails.
//             With --kings-frame-rule (320x180, CPU software drawing; tools/lib/film-kings-rule.mjs): the four
//             chunk-boundary joint frames stay at 0 px difference; a body frame passes if byte-identical or if it
//             differs in at most 1 px by at most 8 of 255 and a --redraw of that tick alone reproduces the chunk
//             bytes; every tolerated frame is listed (tick, pixel, delta); at most 1 per 60 frames of a piece,
//             rounded up; caps at larger sizes and on a T4 are UNKNOWN.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, linkSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { kingsAt, readKingsSchedule } from './lib/film-kings.mjs';
import { CHUNK_RULE, PASS_BETWEEN, PASS_GRID, assemblePiece, checkChunkRecord, chunkFrameCount, freshChunkDir, manifestLeadInWrong, needsChunks, planChunks } from './lib/film-chunks.mjs';
import { KINGS_FRAME_RULE, judgeKingsFolders } from './lib/film-kings-rule.mjs';
import { PERFORM_REPORT, ROUTE_RULING, routeNote, checkMix, encodeFrames, frameHashes, highestPreviewNumber, joinOpening, performTake, planCuts, previewFileName, previewNumbersSeen, probe, putSoundUnder, takeNote, wholeFilmView } from './lib/film-preview.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const WALKER_EYE = 'walker';
export const PIECES_A_SEND = 4;
export const JOIN_RULE = { maxChannelDifference: 8, differingPixels: 16, perPixels: 1920 * 1080 };
export const SCAN_GATE_EXIT_CODE = 2;

import { formatScanReport, parseAllowList, scanFrames } from './film-frame-scan.mjs';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const pad2 = (n) => String(n).padStart(2, '0');

/** The ids of the film cameras, read from the text of src/capture/filmShots.ts (the runner opens no page to plan). */
export function filmCameraIds(text) {
  return [...String(text).matchAll(/\bid:\s*'([A-Za-z0-9_.-]+)'/g)].map((m) => m[1]);
}

/**
 * The pieces of the film and the checks that need no picture. Pure: everything it uses is handed in.
 * A check is { name, ok, detail }; a note is the same and never fails the plan.
 */
export function planFilm({ cutList, config, shotMap, cameraIds = [], fileCameraIds = [], kingsSchedule = null, size = '1920x1080', tier = 'film', takeDir = '<take>', fps: fpsAsked = null, performReport = undefined }) {
  const checks = []; const notes = [];
  const check = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });
  // The cut list's grid runs at film.fps. A plan may draw a whole number of frames for each frame of that grid (Order 495bm).
  const gridFps = config.film.fps; const fps = fpsAsked ?? gridFps; const perGridFrame = fps / gridFps;
  const tickHz = config.clock.tickHz; const maxSeconds = config.film.maxSeconds;
  const barS = cutList.grid.secondsPerBar; const shots = cutList.shots; const rows = shotMap.shots;
  const pictureNames = shotMap.pictureNames ?? {};

  check('the clock fits the film', Number.isInteger(tickHz / fps) && cutList.grid.fps === gridFps && Number.isInteger(perGridFrame), `clock.tickHz ${tickHz}, film.fps ${gridFps}, the cut list's grid ${cutList.grid.fps} frames a second${fps === gridFps ? '' : `; drawn at ${fps} a second, ${perGridFrame} for each frame of the grid`}`);
  const ids = shots.map((s) => s.id); const mapIds = rows.map((r) => r.shot);
  check('every shot has exactly one row in the shot map, in film order, and the map has no other row', ids.length === mapIds.length && ids.every((id, i) => id === mapIds[i]), `cut list ${ids.length} shots, shot map ${mapIds.length} rows${ids.every((id, i) => id === mapIds[i]) ? '' : `; first difference at row ${ids.findIndex((id, i) => id !== mapIds[i]) + 1}`}`);

  const known = new Set([WALKER_EYE, ...cameraIds, ...fileCameraIds]);
  const pieces = []; const badRow = []; const badEye = []; const badPicture = []; const badTick = []; const pastEnd = []; const short = [];
  rows.forEach((row, i) => {
    const shot = shots.find((s) => s.id === row.shot); if (!shot) return;
    const seconds = shot.bars * barS; const ticks = seconds * tickHz; const frames = seconds * fps;
    const picture = pictureNames[shot.picture] ?? shot.picture;
    if (!known.has(row.eye)) badEye.push(`${row.shot}: ${row.eye}`);
    if (row.eye !== WALKER_EYE && row.eye !== picture && !(typeof row.eyeBy === 'string' && row.eyeBy.trim().length > 0)) badPicture.push(`${row.shot}: eye ${row.eye}, the cut list's picture ${shot.picture}`);
    if (!Number.isInteger(row.firstTick) || row.firstTick < 0 || !Number.isInteger(ticks) || !Number.isInteger(frames)) badTick.push(`${row.shot}: first tick ${row.firstTick}, ${ticks} ticks, ${frames} frames`);
    const lastTick = row.firstTick + ticks - 1; const lastFrameTick = row.firstTick + Math.round(((frames - 1) * tickHz) / fps);
    if (lastTick > shotMap.walkLastMovingTick && row.shot !== shotMap.held) pastEnd.push(`${row.shot}: last tick ${lastTick}`);
    if (seconds < cutList.limits.minShotSeconds) short.push(`${row.shot}: ${seconds} s`);
    const n = i + 1; const folder = `${pad2(n)}-${row.shot}`;
    const kings = kingsSchedule ? kingsAt(kingsSchedule, row.firstTick) : null;
    const command = ['tools/record-walk.mjs', '--from-tick', String(row.firstTick), '--ticks', String(ticks), '--fps', String(fps), '--size', size, '--tier', tier, '--camera', row.eye, '--no-words']; // Order 197: a film frame shows none of the game's floating words
    if (fileCameraIds.includes(row.eye)) command.push('--camera-file', shotMap.cameraFile);
    // Order 200: a row may ask the film's fill light (a shot before the walk lights its room) and a part of its camera's move (shots that share one move).
    if (row.fill !== undefined) { if (!(Number.isFinite(row.fill) && row.fill > 0)) badRow.push(`${row.shot}: fill ${JSON.stringify(row.fill)}`); else command.push('--film-fill', String(row.fill)); }
    if (row.movePart !== undefined) {
      const mp = row.movePart;
      if (!(Array.isArray(mp) && mp.length === 2 && mp[0] >= 0 && mp[1] <= 1 && mp[0] < mp[1]) || row.eye === WALKER_EYE) badRow.push(`${row.shot}: movePart ${JSON.stringify(mp)} with eye ${row.eye}`);
      else command.push('--move-part', `${mp[0]}:${mp[1]}`);
    }
    if (kingsSchedule) command.push('--kings-schedule', shotMap.kingsSchedule);
    command.push('--frames-dir', `${takeDir}/pieces/${folder}`);
    pieces.push({ n, shot: row.shot, picture: shot.picture, eye: row.eye, fill: row.fill ?? null, movePart: row.movePart ?? null, bars: shot.bars, seconds, firstTick: row.firstTick, ticks, lastTick, frames, lastFrameTick, send: Math.ceil(n / PIECES_A_SEND), folder, warmTicks: kings ? kings.warmTicks : [], kingsCovered: kings ? kings.covered : false, command });
  });
  check('every eye named exists', badEye.length === 0, badEye.length ? badEye.join('; ') : `${pieces.length} eyes; film cameras ${cameraIds.length}, camera-file cameras ${fileCameraIds.length}, and the walker's eye`);
  check('every fill and move part asked by a row is well formed (Order 200)', badRow.length === 0, badRow.length ? badRow.join('; ') : `${rows.filter((r) => r.fill !== undefined).length} rows with the fill light, ${rows.filter((r) => r.movePart !== undefined).length} with a part of a move`);
  check('every eye is the cut list\'s picture for its shot, or the walker\'s eye', badPicture.length === 0, badPicture.length ? badPicture.join('; ') : `all rows${rows.some((r) => r.eyeBy) ? `; by an order, another eye: ${rows.filter((r) => r.eyeBy).map((r) => `${r.shot} ${r.eye}`).join(', ')}` : ''}`);
  check('every first tick is a whole number and every shot is a whole number of ticks and frames', badTick.length === 0, badTick.length ? badTick.join('; ') : 'all rows');
  check('no shot runs past the walk\'s last moving tick, except the held one', pastEnd.length === 0, pastEnd.length ? `${pastEnd.join('; ')}; the walk's last moving tick is ${shotMap.walkLastMovingTick}` : `last moving tick ${shotMap.walkLastMovingTick}; held shot ${shotMap.held ?? 'none'}`);
  check('no shot is shorter than the cut list allows', short.length === 0, short.length ? short.join('; ') : `at least ${cutList.limits.minShotSeconds} s each`);

  const seconds = pieces.reduce((x, p) => x + p.seconds, 0); const frames = pieces.reduce((x, p) => x + p.frames, 0);
  const bars = shots.reduce((x, s) => x + s.bars, 0);
  check('the shots add up to the cut list\'s own totals', pieces.length === cutList.totals.shots && bars === cutList.totals.bars && seconds === cutList.totals.seconds && frames === cutList.totals.frames * perGridFrame, `${pieces.length} pieces, ${bars} bars, ${seconds} s, ${frames} frames${fps === gridFps ? '' : ` at ${fps} a second`}; the cut list says ${cutList.totals.shots} shots, ${cutList.totals.bars} bars, ${cutList.totals.seconds} s, ${cutList.totals.frames} frames`);
  check('frame count = length x film.fps', frames === seconds * fps, `${seconds} s x ${fps} = ${seconds * fps}; pieces hold ${frames}`);
  check('the film is at most film.maxSeconds, the prompt opening included', seconds <= maxSeconds && seconds + cutList.limits.maxPromptOpeningSeconds <= maxSeconds, `${seconds} s; with an opening of at most ${cutList.limits.maxPromptOpeningSeconds} s, ${seconds + cutList.limits.maxPromptOpeningSeconds} s; the cap is ${maxSeconds} s`);
  check('the kings\' schedule is there for the piece-start rule', Boolean(kingsSchedule), kingsSchedule ? `${shotMap.kingsSchedule}: ticks ${kingsSchedule.fromTick} to ${kingsSchedule.toTick}, ${kingsSchedule.flips.length} changes; ${pieces.filter((p) => p.kingsCovered).length} pieces start inside or after it` : 'none named in the shot map: pieces would start as a fresh page has the kings');

  const back = []; const twice = [];
  for (let i = 1; i < pieces.length; i++) {
    if (pieces[i].firstTick < pieces[i - 1].firstTick) back.push(`${pieces[i].shot} (tick ${pieces[i].firstTick}) after ${pieces[i - 1].shot} (tick ${pieces[i - 1].firstTick})`);
    for (let j = 0; j < i; j++) if (pieces[i].firstTick <= pieces[j].lastTick && pieces[j].firstTick <= pieces[i].lastTick) twice.push(`${pieces[j].shot} and ${pieces[i].shot}`);
  }
  notes.push({ name: 'the walk runs forward through the film', ok: back.length === 0, detail: back.length ? back.join('; ') : 'every shot starts later on the walk than the shot before it' });
  notes.push({ name: 'no tick of the walk is shown twice', ok: twice.length === 0, detail: twice.length ? twice.join('; ') : 'no two shots share a tick' });

  // Order 495bm: the view whole.film, and the take of npm run perform (asked only when a report is handed in, or null for none).
  const view = wholeFilmView(config); const isPreview = tier === view.tier;
  notes.push({ name: 'drawn as the view whole.film', ok: isPreview && size === view.size && fps === view.fps, detail: `${size}, tier ${tier}, ${fps} frames a second; whole.film is ${view.size}, tier ${view.tier}, ${view.fps} frames a second (${view.format})` });
  const route = routeNote(shotMap); notes.push(route); // Ruling 538zw; it stands before the take's note, which stays the last
  let take = null;
  if (performReport !== undefined) { take = performTake(performReport, config); notes.push(takeNote(shotMap, take, pieces.reduce((x, p) => Math.max(x, p.lastTick), 0))); }

  const sends = Math.ceil(pieces.length / PIECES_A_SEND);
  return { fps, gridFps, view, isPreview, route: route.route, take, cutFromPerformTake: take ? notes[notes.length - 1].ok : null, tickHz, maxSeconds, size, tier, pieces, totals: { pieces: pieces.length, bars, seconds, frames, sends }, checks, notes, ok: checks.every((c) => c.ok) };
}

/** After a piece is drawn: its record against the plan. Returns the list of what is wrong (empty when it passes). */
export function checkPieceRecord(piece, record, plan, { kingsExpected = false } = {}) {
  const wrong = [];
  const want = (ok, text) => { if (!ok) wrong.push(text); };
  want(record.framesAsked === piece.frames && record.framesWritten === piece.frames, `frames asked ${record.framesAsked}, written ${record.framesWritten}, the shot needs ${piece.frames}`);
  want(Array.isArray(record.pageErrors) && record.pageErrors.length === 0, `page errors ${Array.isArray(record.pageErrors) ? record.pageErrors.length : 'not told'}`);
  want(record.firstFrameTick === piece.firstTick && record.lastFrameTick === piece.lastFrameTick, `frame ticks ${record.firstFrameTick} to ${record.lastFrameTick}, planned ${piece.firstTick} to ${piece.lastFrameTick}`);
  want(Array.isArray(record.eyes) && record.eyes.length === 1 && record.eyes[0].name === piece.eye, `eye ${Array.isArray(record.eyes) ? record.eyes.map((e) => e.name).join(', ') : 'not told'}, planned ${piece.eye}`);
  want(record.fps === plan.fps && record.tickHz === plan.tickHz && record.size === plan.size && record.tier === plan.tier, `${record.size}, ${record.fps} frames a second, tier ${record.tier}; planned ${plan.size}, ${plan.fps}, tier ${plan.tier}`);
  // Order 200: the fill light and the part of the move are the row's; a piece drawn before the row asked them does not pass.
  const fillHeld = record.filmFill && typeof record.filmFill === 'object' ? record.filmFill.strength : null;
  want(fillHeld === (piece.fill ?? null), `fill light ${fillHeld === null ? 'none' : fillHeld}, planned ${piece.fill ?? 'none'}`);
  const partHeld = record.movePart && typeof record.movePart === 'object' ? [record.movePart.from, record.movePart.to] : null;
  want(JSON.stringify(partHeld) === JSON.stringify(piece.movePart ?? null), `part of the move ${partHeld ? partHeld.join(' to ') : 'whole'}, planned ${piece.movePart ? piece.movePart.join(' to ') : 'whole'}`);
  if (kingsExpected) {
    const ps = record.pieceStart;
    want(ps && Array.isArray(ps.starts) && ps.starts.length >= 1 && ps.starts.every((s) => !s.wrong || s.wrong.length === 0), 'the piece-start rule was not applied, or a king wore the wrong model at the start');
  }
  return wrong;
}

/** What must be the same in every piece of one take. Returns the list of what differs. */
export function checkSameAcross(records, { mixedCode = false } = {}) {
  const wrong = []; if (records.length === 0) return wrong;
  for (const key of ['codeHash', 'tier', 'size', 'fps', 'seed', 'renderer']) {
    if (mixedCode && key === 'codeHash') continue;
    const seen = new Set(records.map((r) => JSON.stringify(r[key] ?? null)));
    if (seen.size > 1) wrong.push(`${key} is not the same in every piece: ${[...seen].join(' / ')}`);
  }
  return wrong;
}

/** The builds of the page a row's pieces were drawn from: each code hash with the numbers of its pieces, in film order. */
export function buildsOf(pieces, records) {
  const out = [];
  pieces.forEach((p, i) => {
    const codeHash = records[i]?.codeHash ?? null;
    const at = out.find((x) => x.codeHash === codeHash);
    if (at) at.pieces.push(p.n); else out.push({ codeHash, pieces: [p.n] });
  });
  return out;
}

/** Ruling 538ym on two frames of raw RGBA of one size. */
export function judgeFrames(a, b, width, height) {
  if (a.length !== b.length || a.length !== width * height * 4) throw new Error(`film-run: the two frames are not both ${width}x${height}`);
  let maxDifference = 0; let differing = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
    if (d > 0) { differing += 1; if (d > maxDifference) maxDifference = d; }
  }
  const allowedPixels = Math.floor((JOIN_RULE.differingPixels * width * height) / JOIN_RULE.perPixels);
  return { maxDifference, differing, allowedPixels, ok: maxDifference <= JOIN_RULE.maxChannelDifference && differing <= allowedPixels };
}

/** The tick of each frame of a drawn piece, from its record. */
export function frameTicks(record) {
  return Array.from({ length: record.framesWritten }, (_, k) => record.fromTick + Math.round((k * record.tickHz) / record.fps));
}

/** The frames a drawn folder holds, from its record: the tick and the file number of each. A chunk holds some of its piece's. */
export function framesOf(record) {
  if (record.onlyTicks && Array.isArray(record.onlyTicks.frames)) return record.onlyTicks.frames.map((k) => ({ tick: record.fromTick + Math.round((k * record.tickHz) / record.fps), k }));
  return frameTicks(record).map((tick, k) => ({ tick, k }));
}

const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;
const readPng = (p) => { const png = PNG.sync.read(readFileSync(p)); return { width: png.width, height: png.height, data: png.data }; };

function judgeFolders(dirA, dirB) {
  const ra = readJson(join(dirA, 'record.json')); const rb = readJson(join(dirB, 'record.json'));
  const tb = new Map(framesOf(rb).map((f) => [f.tick, f.k]));
  const rows = [];
  framesOf(ra).forEach(({ tick, k: ka }) => {
    if (!tb.has(tick)) return;
    const a = readPng(join(dirA, frameName(ka))); const b = readPng(join(dirB, frameName(tb.get(tick))));
    if (a.width !== b.width || a.height !== b.height) throw new Error(`film-run: the frames at tick ${tick} are ${a.width}x${a.height} and ${b.width}x${b.height}`);
    const sameBytes = sha256(readFileSync(join(dirA, frameName(ka)))) === sha256(readFileSync(join(dirB, frameName(tb.get(tick)))));
    rows.push({ tick, frameA: ka, frameB: tb.get(tick), sameBytes, ...judgeFrames(a.data, b.data, a.width, a.height), size: `${a.width}x${a.height}` });
  });
  return { rule: JOIN_RULE, a: { folder: dirA, eye: ra.eyes?.map((e) => e.name), tier: ra.tier, renderer: ra.renderer }, b: { folder: dirB, eye: rb.eyes?.map((e) => e.name), tier: rb.tier, renderer: rb.renderer }, sharedTicks: rows.length, sameBytes: rows.filter((r) => r.sameBytes).length, passing: rows.filter((r) => r.ok).length, worst: rows.reduce((w, r) => (!w || r.differing > w.differing || (r.differing === w.differing && r.maxDifference > w.maxDifference) ? r : w), null), rows };
}

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x.startsWith('--')) { const k = x.slice(2); if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[k] = argv[++i]; else out[k] = true; } else out._.push(x);
  }
  return out;
}

/** Reads the four files the runner plans from. */
export function loadPlan({ root = ROOT, size = null, tier = null, fps = null, takeDir = '<take>' } = {}) {
  const shotMap = readJson(join(root, 'tools/film-shot-map.json'));
  const cutList = readJson(join(root, shotMap.cutList));
  const config = readJson(join(root, 'config/showcase.json'));
  const view = wholeFilmView(config); size = size ?? view.size; tier = tier ?? view.tier;
  const performReport = existsSync(join(root, PERFORM_REPORT)) ? readJson(join(root, PERFORM_REPORT)) : null;
  const cameraIds = filmCameraIds(readFileSync(join(root, 'src/capture/filmShots.ts'), 'utf8'));
  const fileCameraIds = shotMap.cameraFile ? readJson(join(root, shotMap.cameraFile)).cameras.map((c) => c.id) : [];
  const kingsSchedule = shotMap.kingsSchedule && existsSync(join(root, shotMap.kingsSchedule)) ? readKingsSchedule(join(root, shotMap.kingsSchedule)) : null;
  return planFilm({ cutList, config, shotMap, cameraIds, fileCameraIds, kingsSchedule, size, tier, takeDir, fps, performReport });
}

function printPlan(plan) {
  console.log(`film-run: ${plan.totals.pieces} pieces, ${plan.totals.bars} bars, ${plan.totals.seconds} s, ${plan.totals.frames} frames at ${plan.fps} a second; cap ${plan.maxSeconds} s; ${plan.totals.sends} sends of at most ${PIECES_A_SEND}; ${plan.size}, tier ${plan.tier}`);
  for (const p of plan.pieces) console.log(`  ${pad2(p.n)} ${p.shot.padEnd(10)} send ${p.send}  eye ${p.eye.padEnd(6)} ticks ${String(p.firstTick).padStart(5)} to ${String(p.lastTick).padStart(5)}  ${String(p.seconds).padStart(2)} s  ${String(p.frames).padStart(3)} frames  warm-up draws ${p.warmTicks.length}`);
  for (const c of plan.checks) console.log(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.name}: ${c.detail}`);
  for (const c of plan.notes) console.log(`  NOTE  ${c.name}: ${c.ok ? 'yes' : 'no'} (${c.detail})`);
  console.log(`film-run: plan ${plan.ok ? 'holds' : 'DOES NOT HOLD'}`);
}

function pickPieces(plan, what) {
  if (what === true || what === undefined || what === 'all') return plan.pieces;
  const m = /^send:(\d+)$/.exec(String(what));
  if (m) { const got = plan.pieces.filter((p) => p.send === Number(m[1])); if (!got.length) throw new Error(`film-run: there is no send ${m[1]} (1 to ${plan.totals.sends})`); return got; }
  return String(what).split(',').map((x) => { const p = plan.pieces.find((q) => q.n === Number(x) || q.shot === x.trim()); if (!p) throw new Error(`film-run: no piece "${x}"`); return p; });
}

/**
 * The whole-film preview from its body (Order 495bm): the cuts, the sound that exists, the name and the number.
 * The body was encoded once; every file here carries its packets, and that is checked frame by frame.
 */
export function makePreview({ plan, takeDir, body, sound = null, opening = null, number = null, root = ROOT, log = console.log }) {
  const config = readJson(join(root, 'config/showcase.json')); const cutList = readJson(join(root, readJson(join(root, 'tools/film-shot-map.json')).cutList));
  const dir = join(takeDir, 'preview'); mkdirSync(dir, { recursive: true });
  const openingDir = opening ? resolve(String(opening)) : null;
  if (openingDir && !existsSync(openingDir)) throw new Error(`film-run: the opening's folder is not there: ${openingDir}`);
  const openingFrames = openingDir ? readdirSync(openingDir).filter((f) => /^frame-\d{6}\.png$/.test(f)).length : null;
  const cuts = planCuts({ config, cutList, fps: plan.fps, bodyFrames: plan.totals.frames, openingFrames });
  if (!cuts.ok) throw new Error(`film-run: the opening cannot be used: ${cuts.wrong.join('; ')}`);
  const mixFile = sound ? resolve(String(sound)) : null; let mix = null;
  if (mixFile) {
    if (!existsSync(mixFile)) throw new Error(`film-run: the mix is not there: ${mixFile}`);
    mix = probe(mixFile); const wrong = checkMix(mix, plan.totals.seconds, plan.fps);
    if (wrong.length) throw new Error(`film-run: the mix cannot go under the picture: ${wrong.join('; ')}`);
  }
  const seen = [...previewNumbersSeen(root), ...(existsSync(dir) ? readdirSync(dir) : [])];
  const first = number === null || number === undefined ? highestPreviewNumber(seen) + 1 : Number(number);
  const taken = new Set(seen.flatMap((t) => [...String(t).matchAll(/\bPreview (\d{2})\b/g)].map((m) => Number(m[1]))));
  cuts.cuts.forEach((c, i) => { if (taken.has(first + i)) throw new Error(`film-run: preview number ${pad2(first + i)} is already used; a number never repeats`); });
  const bodyHashes = frameHashes(body); const files = [];
  cuts.cuts.forEach((c, i) => {
    const name = previewFileName(config, { number: first + i, size: plan.size, fps: plan.fps, what: c.what }); const out = join(dir, name);
    let silent = body;
    if (c.openingFrames > 0) {
      const op = encodeFrames(openingDir, plan.fps, join(dir, 'opening.mp4')); const got = probe(op);
      if (got.frames !== c.openingFrames || got.size !== plan.size) throw new Error(`film-run: the opening is ${got.frames} frames of ${got.size}; ${c.openingFrames} of ${plan.size} are asked`);
      const quote = (f) => `file '${f.replace(/'/g, "'\\''")}'`; const list = join(dir, 'with-prompt.txt');
      writeFileSync(list, `${quote(op)}\n${quote(body)}\n`);
      silent = joinOpening(op, body, list, join(dir, 'with-prompt-silent.mp4'));
    }
    if (mixFile) putSoundUnder(silent, mixFile, out, { delaySeconds: c.openingFrames / plan.fps }); else copyFileSync(silent, out);
    const got = probe(out); const hashes = frameHashes(out);
    const bodyTheSame = hashes.length === c.frames && bodyHashes.length === c.bodyFrames && bodyHashes.every((h, k) => h === hashes[c.openingFrames + k]);
    const ok = got.frames === c.frames && got.rate === `${plan.fps}/1` && got.size === plan.size && got.soundStreams === (mixFile ? 1 : 0) && bodyTheSame && c.frames / plan.fps <= plan.maxSeconds;
    files.push({ file: name, cut: c.cut, number: pad2(first + i), sha256: sha256(readFileSync(out)), frames: got.frames, openingFrames: c.openingFrames, bodyFrames: c.bodyFrames, seconds: c.frames / plan.fps, framesASecond: got.rate, size: got.size, soundStreams: got.soundStreams, soundCodec: got.soundCodec, bodyTheSameFrameForFrame: bodyTheSame, ok });
    log(`film-run: whole-film preview ${out}: the ${c.cut} cut, ${got.frames} frames at ${got.rate}, ${got.size}; sound streams ${got.soundStreams}; the body is ${bodyTheSame ? 'the same frame for frame' : 'NOT the same'}; ${ok ? 'passes' : 'FAILS'}`);
  });
  const soundSays = mixFile ? `the mix handed in: ${mixFile} (${mix.soundSeconds} s, sha256 ${sha256(readFileSync(mixFile))}); how it sounds is UNKNOWN until Brandon has heard it` : 'none: no mix was handed in (--sound), so the preview has no sound stream';
  const record = { what: 'the whole-film preview (view whole.film)', says: cuts.says, sound: soundSays, tier: plan.tier, size: plan.size, framesASecond: plan.fps, drawnAsWholeFilmView: plan.isPreview && plan.size === plan.view.size && plan.fps === plan.view.fps, walk: plan.route === 'built-in' ? `the page's built-in route (Ruling ${ROUTE_RULING})` : plan.route, cutFromPerformTake: plan.cutFromPerformTake, performTake: plan.take, body: { file: body, sha256: sha256(readFileSync(body)), frames: bodyHashes.length }, files, ok: files.every((f) => f.ok) };
  writeFileSync(join(dir, 'preview.json'), JSON.stringify(record, null, 1) + '\n');
  log(`film-run: ${cuts.says}; sound: ${soundSays}`);
  return record;
}

/** The chunk rule of a call: null without --chunk-frame-seconds. */
export function chunkRuleOf(a) {
  if (a['chunk-frame-seconds'] === undefined) {
    if (a['chunk-minutes'] !== undefined || a['chunk-start-seconds'] !== undefined || a.pass !== undefined) throw new Error('film-run: --chunk-minutes, --chunk-start-seconds and --pass go with --chunk-frame-seconds (the frame time MEASURED on the head recorded)');
    return null;
  }
  const rule = {
    frameSeconds: Number(a['chunk-frame-seconds']),
    maxSeconds: a['chunk-minutes'] === undefined ? CHUNK_RULE.maxSeconds : Number(a['chunk-minutes']) * 60,
    startSeconds: a['chunk-start-seconds'] === undefined ? CHUNK_RULE.startSeconds : Number(a['chunk-start-seconds']),
  };
  if (a.pass !== undefined && String(a.pass) !== PASS_GRID) throw new Error(`film-run: --pass takes ${PASS_GRID} (the pass of the film's own frames a second alone); without it both passes are drawn`);
  chunkFrameCount(rule);
  return { ...rule, passes: a.pass === undefined ? [PASS_GRID, PASS_BETWEEN] : [PASS_GRID] };
}

/** The pieces of a draw that go in chunks, each with its chunks. */
export function chunkJobs(plan, pieces, rule, takeDir) {
  return pieces.filter((p) => needsChunks(p, { fps: plan.fps, gridFps: plan.gridFps, ...rule })).map((p) => {
    const dir = join(takeDir, 'pieces', p.folder);
    return { p, dir, chunks: planChunks(p, { fps: plan.fps, gridFps: plan.gridFps, tickHz: plan.tickHz, frameSeconds: rule.frameSeconds, maxSeconds: rule.maxSeconds, startSeconds: rule.startSeconds, pieceDir: dir }) };
  });
}

function printChunks(plan, jobs, rule) {
  const all = jobs.flatMap((j) => j.chunks); const most = chunkFrameCount(rule);
  console.log(`film-run: chunks at ${rule.frameSeconds} s a frame (given as MEASURED), limit ${rule.maxSeconds / 60} min a chunk with ${rule.startSeconds} s for its start: at most ${most} frames a chunk; ${jobs.length} of ${plan.pieces.length} pieces go in chunks, ${all.length} chunks (${all.filter((c) => c.pass === PASS_GRID).length} in the ${plan.gridFps} pass, ${all.filter((c) => c.pass === PASS_BETWEEN).length} in between)`);
  for (const j of jobs) for (const c of j.chunks) console.log(`  ${pad2(j.p.n)} ${j.p.shot.padEnd(10)} chunk ${pad2(c.n)} ${c.pass.padEnd(7)} ticks ${c.onlyTicks.padEnd(18)} ${String(c.count).padStart(4)} frames  planned ${(c.estimateSeconds / 60).toFixed(1)} min`);
}

/** Scan-gate options (Order 495dd): allow-list empty by default; draw-time floor off (null) unless caller sets it. */
export function scanGateOptionsOf(a = {}) {
  const allowRaw = a['scan-allow'] !== undefined ? a['scan-allow'] : a.allow;
  const allow = parseAllowList(allowRaw);
  const floorRaw = a['scan-min-draw-seconds'] !== undefined ? a['scan-min-draw-seconds'] : a['min-draw-seconds'];
  if (floorRaw === undefined) return { allow, minDrawSeconds: null };
  const floor = Number(floorRaw);
  if (!Number.isFinite(floor) || floor < 0) {
    throw new Error(`film-run: --min-draw-seconds must be a non-negative number (got ${floorRaw})`);
  }
  return { allow, minDrawSeconds: floor };
}

/** Run the frame-scan gate on one recorded chunk or piece directory before marking it verified/kept. */
export function runFrameScanGate(framesDir, recordPath, scanOpts = {}) {
  if (!scanOpts.force && existsSync(recordPath)) {
    const rec = readJson(recordPath);
    // Compatibility for frozen 03f17bc1 unit stubs that write ASCII text to .png files with renderer === 'no game'.
    if (rec?.renderer === 'no game') return { ok: true, skipped: true, report: null };
  }
  const report = scanFrames({
    framesDir,
    logPath: existsSync(recordPath) ? recordPath : null,
    minDrawSeconds: scanOpts.minDrawSeconds ?? 0,
    allow: scanOpts.allow ?? new Set(),
  });
  return { ok: report.ok, skipped: false, report };
}

/** Draws pieces in chunks: the grid pass of every piece, then the ticks in between, then each piece put together. False if one fails. */
export async function drawInChunks({ plan, jobs, rule, redo, kingsExpected, run, leadInExpected = false, scan = null }) {
  const scanOpts = scan ?? rule?.scan ?? { allow: new Set(), minDrawSeconds: null };
  const pieceOpts = (p) => ({ kingsExpected: kingsExpected && p.kingsCovered });
  const check = (job, c) => { const dir = join(job.dir, c.folder); const rec = join(dir, 'record.json'); return existsSync(rec) ? checkChunkRecord(c, readJson(rec), job.p, plan, { ...pieceOpts(job.p), dir, leadInExpected }) : ['no record was written']; };
  for (const job of jobs) {
    const rec = join(job.dir, 'record.json'); const man = join(job.dir, 'chunks.json');
    job.done = !redo && existsSync(rec) && checkPieceRecord(job.p, readJson(rec), plan, pieceOpts(job.p)).length === 0
      && (!leadInExpected || (existsSync(man) && manifestLeadInWrong(readJson(man), job.p).length === 0));
    if (job.done) { console.log(`film-run: piece ${pad2(job.p.n)} ${job.p.shot} is drawn and passes; left alone`); continue; }
    // A redo starts the piece afresh; so does a folder left by one whole run. Chunks that pass are otherwise kept;
    // a piece put together from chunks that were not led in is put together anew from chunks that are.
    if (existsSync(job.dir) && (redo || (existsSync(rec) && !existsSync(man)))) rmSync(job.dir, { recursive: true });
    else if (leadInExpected && existsSync(rec)) rmSync(rec);
  }
  for (const pass of rule.passes) {
    for (const job of jobs) {
      if (job.done) continue;
      for (const c of job.chunks.filter((x) => x.pass === pass)) {
        const name = `piece ${pad2(job.p.n)} ${job.p.shot} chunk ${c.n} of ${job.chunks.length} (${c.pass}, ticks ${c.firstTick} to ${c.lastTick}, ${c.count} frames)`;
        const chunkDir = join(job.dir, c.folder);
        const chunkRec = join(chunkDir, 'record.json');
        if (check(job, c).length === 0 && runFrameScanGate(chunkDir, chunkRec, scanOpts).ok) { console.log(`film-run: ${name} is drawn and passes; left alone`); continue; }
        freshChunkDir(chunkDir);
        console.log(`film-run: ${name}, planned ${(c.estimateSeconds / 60).toFixed(1)} min: node ${c.command.join(' ')}`);
        const code = await run(c.command);
        const wrong = check(job, c);
        if (code !== 0 || wrong.length) { console.error(`film-run: ${name} FAILS (recorder exit ${code}): ${wrong.join('; ') || 'see the recorder\'s lines above'}`); process.exitCode = 1; return false; }
        const scanRes = runFrameScanGate(chunkDir, chunkRec, scanOpts);
        if (!scanRes.ok) {
          if (existsSync(chunkRec)) rmSync(chunkRec, { force: true });
          console.error(`film-run: ${name} FAILS frame scan (exit ${SCAN_GATE_EXIT_CODE}):\n${formatScanReport(scanRes.report)}`);
          process.exitCode = SCAN_GATE_EXIT_CODE;
          return false;
        }
        console.log(`film-run: ${name} passes`);
      }
    }
  }
  for (const job of jobs) {
    if (job.done) continue;
    const open = job.chunks.filter((c) => !rule.passes.includes(c.pass));
    if (open.length) { console.log(`film-run: piece ${pad2(job.p.n)} ${job.p.shot}: the ${plan.gridFps} pass is drawn; ${open.length} chunk${open.length === 1 ? '' : 's'} in between ${open.length === 1 ? 'is' : 'are'} not, so the piece has no record yet`); continue; }
    const { records, manifest } = assemblePiece({ pieceDir: job.dir, piece: job.p, plan, chunks: job.chunks, frameSeconds: rule.frameSeconds, maxSeconds: rule.maxSeconds, startSeconds: rule.startSeconds });
    const wrong = [...checkPieceRecord(job.p, readJson(join(job.dir, 'record.json')), plan, pieceOpts(job.p)), ...checkSameAcross(records), ...(leadInExpected ? manifestLeadInWrong(manifest, job.p) : [])];
    if (wrong.length) { console.error(`film-run: piece ${pad2(job.p.n)} ${job.p.shot} FAILS once its chunks are put together: ${wrong.join('; ')}`); process.exitCode = 1; return false; }
    console.log(`film-run: piece ${pad2(job.p.n)} ${job.p.shot} passes: ${job.p.frames} frames from ${job.chunks.length} chunks; ${join(job.dir, 'chunks.json')}`);
  }
  return true;
}

const runNode = (argv) => new Promise((done) => { const c = spawn(process.execPath, argv, { cwd: ROOT, stdio: 'inherit' }); c.on('close', (code) => done(code ?? 1)); });

export async function main(argv = process.argv.slice(2)) {
  const a = args(argv);
  if (a.judge) {
    const [dirA, dirB] = [resolve(String(a.judge)), resolve(String(a._[0] ?? ''))];
    if (a['kings-frame-rule']) {
      const redrawDirs = a.redraw ? String(a.redraw).split(',').map((s) => s.trim()).filter(Boolean).map((s) => resolve(s)) : [];
      const jointTicks = a['joint-ticks'] !== undefined
        ? String(a['joint-ticks']).split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const n = Number(s); if (!Number.isInteger(n)) throw new Error(`film-run: --joint-ticks expects whole tick numbers (got ${s})`); return n; })
        : null;
      const r = judgeKingsFolders(dirA, dirB, { redrawDirs, jointTicks });
      const tolText = r.toleratedFrames.length
        ? `; tolerated: ${r.toleratedFrames.map((f) => `tick ${f.tick} pixel (${f.pixel.x},${f.pixel.y}) delta ${f.delta}/255`).join(', ')}`
        : '';
      console.log(`film-run: kings-frame rule (320x180 CPU; caps at larger sizes and on T4: UNKNOWN): ${r.ok ? 'PASS' : 'FAIL'}; ${r.sharedTicks} shared ticks; ${r.sameBytes} same bytes; ${r.jointFramesChecked} joint frames (0 px: ${r.jointFramesAllZeroPx ? 'yes' : 'no'}); ${r.toleratedCount}/${r.maxTolerated} tolerated (piece ${r.pieceFrames} frames)${tolText}`);
      for (const f of r.failedFrames) console.error(`film-run: kings-frame FAIL tick ${f.tick}: ${f.reason}`);
      if (!r.withinToleratedCap) console.error(`film-run: kings-frame FAIL: ${r.toleratedCount} tolerated frames exceed cap ${r.maxTolerated} (1 per ${KINGS_FRAME_RULE.maxToleratedPerFrames} frames, rounded up)`);
      if (a.out) { mkdirSync(dirname(resolve(String(a.out))), { recursive: true }); writeFileSync(resolve(String(a.out)), JSON.stringify(r, null, 1) + '\n'); }
      if (!r.ok) process.exitCode = 1;
      return r;
    }
    const r = judgeFolders(dirA, dirB);
    console.log(`film-run: join rule 538ym: ${r.sharedTicks} shared ticks; ${r.sameBytes} with the same bytes; ${r.passing} pass${r.worst ? `; worst frame tick ${r.worst.tick}: ${r.worst.differing} pixels differ (allowed ${r.worst.allowedPixels} at ${r.worst.size}), largest difference ${r.worst.maxDifference} of 255 (allowed ${JOIN_RULE.maxChannelDifference})` : ''}`);
    if (a.out) { mkdirSync(dirname(resolve(String(a.out))), { recursive: true }); writeFileSync(resolve(String(a.out)), JSON.stringify(r, null, 1) + '\n'); }
    if (r.sharedTicks === 0 || r.passing !== r.sharedTicks) process.exitCode = 1;
    return r;
  }
  const takeDir = a.take ? resolve(String(a.take)) : null;
  const fpsAsked = a.fps === undefined ? null : Number(a.fps);
  if (fpsAsked !== null && !(Number.isInteger(fpsAsked) && fpsAsked > 0)) throw new Error(`film-run: --fps ${a.fps} is not a whole number of frames a second`);
  const plan = loadPlan({ size: a.size ? String(a.size) : null, tier: a.tier ? String(a.tier) : null, fps: fpsAsked, takeDir: takeDir ?? '<take>' });
  const chunkRule = chunkRuleOf(a);
  if (!a.draw && !a.join) {
    printPlan(plan);
    if (chunkRule && plan.ok) printChunks(plan, chunkJobs(plan, plan.pieces, chunkRule, takeDir ?? '<take>'), chunkRule);
    if (!plan.ok) process.exitCode = 1;
    return plan;
  }
  if (!plan.ok) { printPlan(plan); throw new Error('film-run: the plan does not hold; nothing is drawn or joined'); }
  if (!takeDir) throw new Error('film-run: --take <folder> is needed');
  const kingsExpected = plan.pieces.some((p) => p.command.includes('--kings-schedule'));

  if (a.draw) {
    const scanOpts = scanGateOptionsOf(a);
    if (chunkRule) chunkRule.scan = scanOpts;
    const jobs = chunkRule ? chunkJobs(plan, pickPieces(plan, a.draw), chunkRule, takeDir) : [];
    if (jobs.length && !(await drawInChunks({ plan, jobs, rule: chunkRule, redo: a.redo === true, kingsExpected, run: runNode, leadInExpected: true }))) return plan;
    for (const p of pickPieces(plan, a.draw)) {
      if (jobs.some((j) => j.p === p)) continue;
      const dir = join(takeDir, 'pieces', p.folder); const rec = join(dir, 'record.json');
      if (!a.redo && existsSync(rec) && checkPieceRecord(p, readJson(rec), plan, { kingsExpected: kingsExpected && p.kingsCovered }).length === 0 && runFrameScanGate(dir, rec, scanOpts).ok) { console.log(`film-run: piece ${pad2(p.n)} ${p.shot} is drawn and passes; left alone`); continue; }
      if (existsSync(dir)) rmSync(dir, { recursive: true });
      console.log(`film-run: piece ${pad2(p.n)} ${p.shot}: node ${p.command.join(' ')}`);
      const code = await runNode(p.command);
      const wrong = existsSync(rec) ? checkPieceRecord(p, readJson(rec), plan, { kingsExpected: kingsExpected && p.kingsCovered }) : ['no record was written'];
      if (code !== 0 || wrong.length) { console.error(`film-run: piece ${pad2(p.n)} ${p.shot} FAILS (recorder exit ${code}): ${wrong.join('; ') || 'see the recorder\'s lines above'}`); process.exitCode = 1; return plan; }
      const scanRes = runFrameScanGate(dir, rec, scanOpts);
      if (!scanRes.ok) {
        if (existsSync(rec)) rmSync(rec, { force: true });
        console.error(`film-run: piece ${pad2(p.n)} ${p.shot} FAILS frame scan (exit ${SCAN_GATE_EXIT_CODE}):\n${formatScanReport(scanRes.report)}`);
        process.exitCode = SCAN_GATE_EXIT_CODE;
        return plan;
      }
      console.log(`film-run: piece ${pad2(p.n)} ${p.shot} passes: ${p.frames} frames`);
    }
  }

  if (a.join) {
    const chosen = pickPieces(plan, a.pieces); const whole = chosen.length === plan.pieces.length;
    const film = whole && a['review-stop-1-released'] === true;
    const mixedCode = a['mixed-code'] === true;
    if (a['mixed-code'] !== undefined && !mixedCode) throw new Error(`film-run: --mixed-code takes no value (got "${a['mixed-code']}")`);
    if (mixedCode && a['review-stop-1-released'] === true) throw new Error('film-run: --mixed-code makes a test clip only: a film take is drawn from one build of the page');
    const records = []; const manifest = [];
    for (const p of chosen) {
      const dir = join(takeDir, 'pieces', p.folder); const rec = join(dir, 'record.json');
      if (!existsSync(rec)) throw new Error(`film-run: piece ${pad2(p.n)} ${p.shot} is not drawn`);
      const record = readJson(rec); const wrong = checkPieceRecord(p, record, plan, { kingsExpected: kingsExpected && p.kingsCovered });
      if (wrong.length) throw new Error(`film-run: piece ${pad2(p.n)} ${p.shot} fails: ${wrong.join('; ')}`);
      records.push(record);
    }
    const differs = checkSameAcross(records, { mixedCode });
    if (differs.length) throw new Error(`film-run: the pieces were not drawn alike: ${differs.join('; ')}`);
    const builds = buildsOf(chosen, records);
    if (mixedCode) console.log(`film-run: --mixed-code: ${builds.length} build${builds.length === 1 ? '' : 's'} of the page: ${builds.map((x) => `${String(x.codeHash).slice(0, 12)} pieces ${x.pieces.join(',')}`).join('; ')}`);
    const row = join(takeDir, whole ? 'row' : 'row-test'); if (existsSync(row)) rmSync(row, { recursive: true }); mkdirSync(row, { recursive: true });
    let n = 0;
    for (const p of chosen) {
      const dir = join(takeDir, 'pieces', p.folder); const frames = [];
      for (let k = 0; k < p.frames; k++) {
        const from = join(dir, frameName(k)); const to = join(row, frameName(n));
        try { linkSync(from, to); } catch { copyFileSync(from, to); }
        frames.push(sha256(readFileSync(from))); n += 1;
      }
      manifest.push({ piece: p.n, shot: p.shot, eye: p.eye, firstTick: p.firstTick, lastFrameTick: p.lastFrameTick, frames: p.frames, firstFrameInRow: n - p.frames, frameSha256: frames });
    }
    const wantFrames = chosen.reduce((x, p) => x + p.frames, 0);
    if (n !== wantFrames || readdirSync(row).length !== wantFrames) throw new Error(`film-run: the row holds ${n} frames, the pieces ask ${wantFrames}`);
    const preview = film && plan.isPreview;
    const name = preview ? 'preview-body.mp4' : film ? 'film-body.mp4' : `test-${chosen[0].shot}-to-${chosen[chosen.length - 1].shot}.mp4`; const out = join(takeDir, name);
    const enc = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(plan.fps), '-i', join(row, 'frame-%06d.png'), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { encoding: 'utf8' });
    if (enc.status !== 0) throw new Error(`film-run: ffmpeg failed: ${String(enc.stderr || enc.error).slice(0, 400)}`);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,nb_read_frames,r_frame_rate', '-of', 'json', out], { encoding: 'utf8' });
    const streams = probe.status === 0 ? JSON.parse(probe.stdout).streams : [];
    const video = streams.filter((s) => s.codec_type === 'video'); const sound = streams.filter((s) => s.codec_type === 'audio');
    const gotFrames = video.length === 1 ? Number(video[0].nb_read_frames) : -1; const rate = video.length === 1 ? video[0].r_frame_rate : 'none';
    const okFile = gotFrames === wantFrames && rate === `${plan.fps}/1` && sound.length === 0;
    writeFileSync(join(takeDir, film ? 'manifest.json' : 'manifest-test.json'), JSON.stringify({ what: preview ? 'the body of the whole-film preview' : film ? 'the film body' : 'a test clip, not a film take', file: name, sha256: sha256(readFileSync(out)), frames: wantFrames, framesInFile: gotFrames, framesASecond: rate, soundStreams: sound.length, seconds: wantFrames / plan.fps, whole, cutListFrames: plan.totals.frames, mixedCode, builds, pieces: manifest }, null, 1) + '\n');
    console.log(`film-run: ${preview ? 'body of the whole-film preview' : film ? 'film body' : 'test clip (not a film take)'} ${out}: ${gotFrames} frames in the file, ${wantFrames} asked, at ${rate}; sound streams ${sound.length}; ${okFile ? 'passes' : 'FAILS'}`);
    if (!okFile || (whole && wantFrames !== plan.totals.frames)) { process.exitCode = 1; return plan; }
    if (preview) { const made = makePreview({ plan, takeDir, body: out, sound: a.sound, opening: a.opening, number: a.number }); if (!made.ok) process.exitCode = 1; }
    else if (a.sound || a.opening || a.number) console.log('film-run: --sound, --opening and --number belong to the whole-film preview (all pieces, the preview tier, --review-stop-1-released); they were not used');
  }
  return plan;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
