import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkDistBudgets,
  checkFirstDrawIndependence,
  checkPartsZeroStandins,
  evaluateDistBudgetTotals,
  evaluatePreviewProbe,
  evaluateRoughTierBudgetNote,
  findFreezeRecord,
  findRecordedPlayMinutes,
} from './gates/phase-6.mjs';

describe('tools/gates/phase-6.mjs helpers', () => {
  it('checks zero stand-ins across all config.units', () => {
    const config = { units: { camp: {}, keyroom: {} } };
    const clean = {
      units: {
        camp: { parts: [{ id: 'camp.tent', state: 'built' }] },
        keyroom: { parts: [{ id: 'keyroom.slab', state: 'built' }] },
      },
    };
    expect(checkPartsZeroStandins(clean, config).ok).toBe(true);

    const dirty = {
      units: {
        camp: { parts: [{ id: 'camp.tent', state: 'stand-in' }] },
        keyroom: { parts: [{ id: 'keyroom.slab', state: 'built' }] },
      },
    };
    const res = checkPartsZeroStandins(dirty, config);
    expect(res.ok).toBe(false);
    expect(res.standIns).toEqual(['camp.tent']);
  });

  it('evaluates whole-film ffprobe output against config.film.maxSeconds and config.film.fps', () => {
    const config = { film: { maxSeconds: 180, fps: 30 } };
    expect(
      evaluatePreviewProbe({ streams: [{ codec_type: 'video', duration: '165.0', nb_frames: '4950' }] }, config).ok,
    ).toBe(true);
    expect(
      evaluatePreviewProbe({ streams: [{ codec_type: 'video', duration: '185.0', nb_frames: '5550' }] }, config).ok,
    ).toBe(false);
    expect(
      evaluatePreviewProbe({ streams: [{ codec_type: 'video', duration: '165.0', nb_frames: '4000' }] }, config).ok,
    ).toBe(false);
  });

  it('detects freeze commit SHA in kit/PROGRESS.md', () => {
    expect(findFreezeRecord('- Freeze: frozen on commit 0cd69f7a9ded').found).toBe(true);
    expect(findFreezeRecord('- Freeze: not reached').found).toBe(false);
    expect(findFreezeRecord('- Keep uninstalled bronze a1df7c91. no retry on frozen host.').found).toBe(false);
  });

  it('compares dist/ budgets in decimal MB (1,000,000) and records rough-tier overs as NOTE', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-p6-dist-'));
    try {
      mkdirSync(join(dir, 'dist'), { recursive: true });
      writeFileSync(join(dir, 'dist', 'index.html'), '<html></html>');
      writeFileSync(join(dir, 'dist', 'big.bin'), Buffer.alloc(10_200_000, 65)); // 10.20 MB decimal (>10), 9.73 MiB (<10)
      const cfg = { budgets: { site: { totalMb: 400, largestFileMb: 10 }, rough: { triangles: 200000, drawCalls: 100, textureMb: 256 } }, repo: { hostedFileMaxMb: 10 } };
      const res = checkDistBudgets(dir, cfg);
      expect(res.ok).toBe(false);
      expect(res.largestMb).toBeCloseTo(10.2, 4);
      expect(res.largestMib).toBeLessThan(10);

      const roughNote = evaluateRoughTierBudgetNote({ triangles: 350000, drawCalls: 140, textureMb: 300 }, cfg);
      expect(roughNote.kind).toBe('NOTE');
      expect(roughNote.hasOvers).toBe(true);
      expect(roughNote.overs.length).toBe(3);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails 400 MB decimal cap at 409,706,197 bytes (390.73 MiB)', () => {
    const cfg = { budgets: { site: { totalMb: 400, largestFileMb: 10 } }, repo: { hostedFileMaxMb: 10 } };
    const res = evaluateDistBudgetTotals(409_706_197, { rel: 'a.bin', bytes: 7_703_277 }, 315, cfg);
    expect(res.totalMib).toBeLessThan(400);
    expect(res.ok).toBe(false);
    expect(res.errors[0]).toContain(' > budgets.site.totalMb');
  });

  it('passes 400 MB decimal cap at 399,999,999 bytes', () => {
    const cfg = { budgets: { site: { totalMb: 400, largestFileMb: 10 } }, repo: { hostedFileMaxMb: 10 } };
    const res = evaluateDistBudgetTotals(399_999_999, { rel: 'a.bin', bytes: 7_703_277 }, 315, cfg);
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it('reads a play length only beside a play-length phrase and never from a clock stamp', () => {
    // kit/PROGRESS.md:703 as the gate met it: a status stamp on a line that only says "performer".
    const statusLine =
      '- Dec 6, 2026, 4:59 AM MT (Status 167): the performer grips before lifting; haze stays narrow.';
    expect(findRecordedPlayMinutes(statusLine).found).toBe(false);
    // The word "performer" alone is no play-length phrase, even with a bare mm:ss beside it.
    expect(findRecordedPlayMinutes('- performer camp clip 0:16, deterministic').found).toBe(false);
    // A rule line with the phrase but only clock stamps holds no length.
    const ruleLine =
      "- Dec 2, 2026, 12:33 AM MT, changed Dec 2, 2026, 6:40 AM MT: a short play holds no gate. The performer's whole play is measured against `walk.minPlayMinutes`.";
    expect(findRecordedPlayMinutes(ruleLine).found).toBe(false);
    // Every named stamp tail is skipped, in either case and with or without a space.
    for (const tail of ['AM', 'PM', 'MT', 'MST', 'MDT', 'UTC', 'am', 'pm']) {
      expect(findRecordedPlayMinutes(`- performer whole play length read at 9:01 ${tail}`).found).toBe(false);
      expect(findRecordedPlayMinutes(`- performer whole play length read at 9:01${tail}`).found).toBe(false);
    }
    // A stamped line with a true record: the stamp is skipped and the length after it is read.
    const record = [
      '# Progress',
      statusLine,
      '- Dec 24, 2026, 9:01 AM MST: performer whole play length 8:09 on the first pass, 11:03 with the named fallback.',
    ].join('\n');
    const short = findRecordedPlayMinutes(record);
    expect(short.found).toBe(true);
    expect(short.line).toBe(3);
    expect(short.raw).toBe('8:09');
    expect(short.minutes).toBeCloseTo(8.15, 5);
    // The other phrases and the minutes form still read.
    const long = findRecordedPlayMinutes('- 10:12 PM MT: the length of the play with the fallback is 11.05 min');
    expect(long.found).toBe(true);
    expect(long.raw).toBe('11.05 min');
    expect(long.minutes).toBeCloseTo(11.05, 5);
    expect(findRecordedPlayMinutes('- Whole play: 11:03').minutes).toBeCloseTo(11.05, 5);
  });

  it('reads stamped out/work/film-first-draw-check.json without launching a browser (UNKNOWN/PASS/FAIL)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-p6-firstdraw-'));
    const hash = 'c'.repeat(64);
    try {
      expect(checkFirstDrawIndependence(dir, hash).status).toBe('UNKNOWN');
      mkdirSync(join(dir, 'out', 'work'), { recursive: true });
      const file = join(dir, 'out', 'work', 'film-first-draw-check.json');
      writeFileSync(file, JSON.stringify({ codeHash: 'd'.repeat(64), passed: true }));
      expect(checkFirstDrawIndependence(dir, hash).status).toBe('UNKNOWN');

      writeFileSync(
        file,
        JSON.stringify({
          codeHash: hash,
          passed: true,
          size: '320x180',
          tier: 'film',
          referencePage: 'from-16341',
          compareTicks: [16821, 16833],
          thresholds: { maxChannelDiff: 8, maxDifferingPixels: 1 },
          worst: { differingPixels: 0, maxChannelDiff: 0 },
          pages: [{ id: 'from-16341' }, { id: 'from-15046' }, { id: 'session-like' }],
        }),
      );
      const pass = checkFirstDrawIndependence(dir, hash);
      expect(pass.status).toBe('PASS');
      expect(pass.message).toContain('0 differing px <= 1');
      expect(pass.message).toContain('max 0/255 <= 8/255');

      writeFileSync(
        file,
        JSON.stringify({
          codeHash: hash,
          passed: false,
          size: '320x180',
          tier: 'film',
          referencePage: 'from-16341',
          compareTicks: [16821, 16833],
          thresholds: { maxChannelDiff: 8, maxDifferingPixels: 1 },
          worst: { differingPixels: 15071, maxChannelDiff: 105 },
          failedPages: ['session-like'],
          pages: [{ id: 'from-16341' }, { id: 'from-15046' }, { id: 'session-like' }],
        }),
      );
      const fail = checkFirstDrawIndependence(dir, hash);
      expect(fail.status).toBe('FAIL');
      expect(fail.message).toContain('session-like');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
