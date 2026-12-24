// Tests for tools/review3-stills.mjs (Order 495ba): the plan of Review stop 3's unit stills, the names
// config.export.files gives them, their sizes, and that the read-only Phase 6 gate finds all of them.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { ROOT, readConfig } from './lib/checks.mjs';
import phase6 from './gates/phase-6.mjs';
import { readPngDimensions } from './phase3-capture.mjs';
import { buildRowPng, planReview3Stills, unitTitle } from './review3-stills.mjs';

const config = readConfig(ROOT);
// Sizes as the config's own file names give them: the test needs no picture on disk.
const sizeFromName = (path) => {
  const m = /(\d+)x(\d+)\.png$/.exec(path);
  return { width: Number(m[1]), height: Number(m[2]) };
};
const UNITS = ['camp', 'front', 'ramp', 'pillars', 'treasury', 'bridge', 'keyroom', 'gallery', 'burial', 'escape', 'scorpion', 'hands'];

function collector() {
  const lines = [];
  const add = (kind, msg) => lines.push(`${kind} ${msg}`);
  return { lines, add, pass: (m) => add('PASS', m), fail: (m) => add('FAIL', m), note: (m) => add('NOTE', m), unknown: (m) => add('UNKNOWN', m) };
}
function stillsLine(lines) {
  return lines.find((l) => /Review stop 3 (stills found|unit still\(s\) missing)/.test(l));
}

describe('tools/review3-stills.mjs', () => {
  it('plans one still for each of the 12 units, at its test view, named and sized as the config says', () => {
    expect(Object.keys(config.units)).toEqual(UNITS);
    const plan = planReview3Stills(config, { readDims: sizeFromName });
    expect(plan.map((p) => p.unit)).toEqual(UNITS);
    expect(plan.map((p) => p.view)).toEqual(UNITS.map((u) => `${u}.test`));

    const camp = plan[0];
    expect(camp.kind).toBe('picture');
    expect(camp.beside).toEqual(['S01']);
    expect(camp.pictures).toEqual([config.keys.S01.file]);
    expect(camp.size).toEqual({ width: 2720, height: 1530 });
    expect(camp.stillFile).toBe('camp.test.film.2720x1530.png');
    expect(camp.besideFile).toBe('Desert Tomb Expedition - The Dig Camp Beside Its Picture 01 - 5440x1530.png');
    expect(camp.besideSize).toEqual({ width: 5440, height: 1530 });

    // A still beside a picture takes that picture's size, read from the picture, not a fixed one.
    const odd = planReview3Stills(config, { units: ['escape'], readDims: () => ({ width: 2752, height: 1536 }) })[0];
    expect(odd.stillFile).toBe('escape.test.film.2752x1536.png');
    expect(odd.besideFile).toBe('Desert Tomb Expedition - The Escape Beside Its Picture 10 - 5504x1536.png');

    // The two units that stand at no picture's camera sit beside their look targets, at formats.sceneStill.
    const scorpion = plan[10];
    const hands = plan[11];
    expect(scorpion.kind).toBe('lookTargets');
    expect(scorpion.beside).toEqual(config.views['scorpion.test'].lookTargets);
    expect(scorpion.size).toEqual(config.formats.sceneStill);
    expect(scorpion.besideFile).toBe('Desert Tomb Expedition - The Scorpion Beside Its Look Targets 01 - 10880x1530.png');
    expect(hands.besideFile).toBe('Desert Tomb Expedition - In Your Hands Beside Its Look Targets 02 - 8160x1530.png');

    // <NN> never repeats within one kind of file, and a later run can start past the numbers already used.
    const pictureNumbers = plan.filter((p) => p.kind === 'picture').map((p) => p.number);
    expect(pictureNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(plan.map((p) => p.besideFile)).size).toBe(12);
    const later = planReview3Stills(config, { firstNumber: 11, tier: 'rough', units: ['keyroom', 'hands'], readDims: sizeFromName });
    expect(later.map((p) => p.besideFile)).toEqual([
      'Desert Tomb Expedition - The Key Room Beside Its Picture 17 - 5440x1530.png',
      'Desert Tomb Expedition - In Your Hands Beside Its Look Targets 12 - 8160x1530.png',
    ]);
    expect(later[0].stillFile).toBe('keyroom.test.rough.2720x1530.png');

    expect(unitTitle('The canyon and the tomb front')).toBe('The Canyon And The Tomb Front');
    expect(() => planReview3Stills(config, { units: ['attic'], readDims: sizeFromName })).toThrow(/not a unit/);
    expect(() => planReview3Stills(config, {})).toThrow(/readDims/);
  });

  it('the read-only Phase 6 gate finds the planned stills for all 12 units, and names a unit whose still is gone', async () => {
    const root = mkdtempSync(join(tmpdir(), 'dte-review3-'));
    try {
      const dir = join(root, 'out', 'work', 'review3');
      mkdirSync(dir, { recursive: true });
      const plan = planReview3Stills(config, { readDims: sizeFromName });
      for (const p of plan) {
        writeFileSync(join(dir, p.stillFile), '');
        writeFileSync(join(dir, p.besideFile), '');
      }
      const all = collector();
      await phase6({ root, config, L: all });
      expect(stillsLine(all.lines)).toMatch(/^PASS out\/:1 Review stop 3 stills found for all 12 units/);

      rmSync(join(dir, plan[6].stillFile));
      rmSync(join(dir, plan[6].besideFile));
      const less = collector();
      await phase6({ root, config, L: less });
      expect(stillsLine(less.lines)).toMatch(/^FAIL out\/:1 Review stop 3 unit still\(s\) missing for 1\/12 unit\(s\): keyroom /);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('puts pictures of one height in one unmarked row and refuses unequal heights', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-review3-row-'));
    try {
      const make = (name, width, height, rgb) => {
        const png = new PNG({ width, height });
        for (let i = 0; i < width * height; i += 1) png.data.set([...rgb, 255], i * 4);
        const file = join(dir, name);
        writeFileSync(file, PNG.sync.write(png));
        return file;
      };
      const a = make('a.png', 4, 2, [200, 0, 0]);
      const b = make('b.png', 6, 2, [0, 200, 0]);
      const c = make('c.png', 2, 2, [0, 0, 200]);
      const out = join(dir, 'row.png');
      expect(await buildRowPng([a, b, c], out)).toEqual({ width: 12, height: 2 });
      expect(readPngDimensions(out)).toEqual({ width: 12, height: 2 });
      const tall = make('tall.png', 4, 3, [9, 9, 9]);
      expect(() => buildRowPng([a, tall], join(dir, 'bad.png'))).toThrow(/heights differ/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
