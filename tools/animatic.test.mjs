import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadConfig } from './lib/config.mjs';
import {
  buildDrawtextFilter,
  buildFilterComplex,
  buildRoughCutFilename,
  buildShotLabelFilter,
  formatShotLabel,
  getLabelBandHeight,
  resolveSerifFont,
  validateCutList,
} from './animatic.mjs';

const config = loadConfig({ root: ROOT, quiet: true });
const realCutList = JSON.parse(readFileSync(join(ROOT, 'cut', 'cut-list.json'), 'utf8'));

function cloneCutList() {
  return structuredClone(realCutList);
}

describe('cut/cut-list.json and tools/animatic.mjs', () => {
  it('validates the real cut list against config/showcase.json and references/approved/', () => {
    const result = validateCutList(realCutList, config, { root: ROOT, checkDisk: true });
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.summary.totalBars).toBe(82);
    expect(result.summary.totalSeconds).toBe(164);
    expect(result.summary.totalFrames).toBe(4920);
    expect(result.summary.totalSeconds).toBeLessThanOrEqual(config.film.bodySeconds);
    expect(result.summary.maxWithPromptSeconds).toBeLessThanOrEqual(config.film.maxSeconds);
    expect(realCutList.totals.shots).toBe(result.summary.shots);
    expect(realCutList.totals.bars).toBe(result.summary.totalBars);
    expect(realCutList.totals.seconds).toBe(result.summary.totalSeconds);
    expect(realCutList.totals.frames).toBe(result.summary.totalFrames);
  });

  it('covers all nine moments in order with whole bars and one pick-up message in moment 1', () => {
    const result = validateCutList(realCutList, config, { root: ROOT, checkDisk: true });
    expect(result.ok).toBe(true);
    const moments = [...new Set(result.timeline.map((s) => s.moment))];
    expect(moments).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const shot of result.timeline) {
      expect(Number.isInteger(shot.bars)).toBe(true);
      expect(shot.bars).toBeGreaterThanOrEqual(1);
      expect(shot.durationSeconds).toBeGreaterThanOrEqual(config.film.minShotSeconds);
      expect(shot.pictureFile.startsWith('references/approved/')).toBe(true);
    }
    const pickupShots = result.timeline.filter((s) => s.pickupMessage);
    expect(pickupShots).toHaveLength(1);
    expect(pickupShots[0].moment).toBe(1);
    expect(pickupShots[0].pickupMessage.text).toBe(config.messages.items[0].take);
  });

  it('rejects a cut list that exceeds film.bodySeconds', () => {
    const bad = cloneCutList();
    bad.shots[0].bars += 1; // 83 bars = 166 s > 165 s
    const result = validateCutList(bad, config, { root: ROOT, checkDisk: false });
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes('exceeding film.bodySeconds'))).toBe(true);
  });

  it('rejects fractional or zero bars', () => {
    const fractional = cloneCutList();
    fractional.shots[0].bars = 1.5;
    const r1 = validateCutList(fractional, config, { root: ROOT, checkDisk: false });
    expect(r1.ok).toBe(false);
    expect(r1.errors.some((e) => e.includes('positive whole integer'))).toBe(true);

    const zero = cloneCutList();
    zero.shots[0].bars = 0;
    const r2 = validateCutList(zero, config, { root: ROOT, checkDisk: false });
    expect(r2.ok).toBe(false);
    expect(r2.errors.some((e) => e.includes('positive whole integer'))).toBe(true);
  });

  it('rejects an invalid picture id or missing disk file', () => {
    const badKey = cloneCutList();
    badKey.shots[0].picture = 'NO_SUCH_KEY';
    const r1 = validateCutList(badKey, config, { root: ROOT, checkDisk: false });
    expect(r1.ok).toBe(false);
    expect(r1.errors.some((e) => e.includes('not a valid id in config.keys'))).toBe(true);

    const badRoot = validateCutList(realCutList, config, { root: '/nonexistent-root-dir', checkDisk: true });
    expect(badRoot.ok).toBe(false);
    expect(badRoot.errors.some((e) => e.includes('missing on disk'))).toBe(true);
  });

  it('rejects missing or out-of-order moments', () => {
    const missing = cloneCutList();
    missing.shots = missing.shots.filter((s) => s.moment !== 5);
    const r1 = validateCutList(missing, config, { root: ROOT, checkDisk: false });
    expect(r1.ok).toBe(false);
    expect(r1.errors.some((e) => e.includes('Moment 5'))).toBe(true);

    const swapped = cloneCutList();
    const m3Idx = swapped.shots.findIndex((s) => s.moment === 3);
    const m2Idx = swapped.shots.findIndex((s) => s.moment === 2);
    [swapped.shots[m2Idx], swapped.shots[m3Idx]] = [swapped.shots[m3Idx], swapped.shots[m2Idx]];
    const r2 = validateCutList(swapped, config, { root: ROOT, checkDisk: false });
    expect(r2.ok).toBe(false);
    expect(r2.errors.some((e) => e.includes('moments must be in order'))).toBe(true);
  });

  it('enforces the first pick-up message once in moment 1 with exact wording', () => {
    const none = cloneCutList();
    for (const s of none.shots) delete s.pickupMessage;
    expect(validateCutList(none, config, { root: ROOT, checkDisk: false }).ok).toBe(false);

    const twice = cloneCutList();
    twice.shots[0].pickupMessage = { thing: 'torch', text: 'Take the torch.', startOffsetSeconds: 0.5, endOffsetSeconds: 2.0 };
    expect(validateCutList(twice, config, { root: ROOT, checkDisk: false }).ok).toBe(false);

    const wrongMoment = cloneCutList();
    const msg = wrongMoment.shots[1].pickupMessage;
    delete wrongMoment.shots[1].pickupMessage;
    wrongMoment.shots[6].pickupMessage = msg;
    const r3 = validateCutList(wrongMoment, config, { root: ROOT, checkDisk: false });
    expect(r3.ok).toBe(false);
    expect(r3.errors.some((e) => e.includes('must appear in moment 1'))).toBe(true);

    const wrongText = cloneCutList();
    wrongText.shots[1].pickupMessage.text = 'Grab the torch!';
    const r4 = validateCutList(wrongText, config, { root: ROOT, checkDisk: false });
    expect(r4.ok).toBe(false);
    expect(r4.errors.some((e) => e.includes('Take the torch.'))).toBe(true);
  });

  it('builds the export rough-cut filename from config.export.files.previewRoughCut', () => {
    expect(buildRoughCutFilename(config, '01')).toBe('Desert Tomb Expedition - Preview 01 - Rough Cut - 1280x720.mp4');
    expect(buildRoughCutFilename(config, 2)).toBe('Desert Tomb Expedition - Preview 02 - Rough Cut - 1280x720.mp4');
    expect(() => buildRoughCutFilename(config, 'abc')).toThrow();
  });

  it('resolves a plain serif font and builds a no-panel floating drawtext filter', () => {
    const fontPath = resolveSerifFont();
    expect(fontPath).toMatch(/Serif/i);
    const drawtext = buildDrawtextFilter({
      text: 'Take the torch.',
      fontPath,
      startSeconds: 0.4,
      endSeconds: 2.8,
      height: 720,
    });
    expect(drawtext).toContain("text='Take the torch.'");
    expect(drawtext).toContain('box=0');
    expect(drawtext).toContain('borderw=0');
    expect(drawtext).toContain('shadowcolor=');
    expect(drawtext).toContain('fontcolor=0xF7F1E3');
    expect(drawtext).toContain("enable='between(t,0.400,2.800)'");
  });

  it('renders a small shot label strictly in the dark band under each picture, never across it', () => {
    const result = validateCutList(realCutList, config, { root: ROOT, checkDisk: true });
    const fontPath = resolveSerifFont();
    const height = config.formats.preview.height;
    const bandHeight = getLabelBandHeight(height);
    const pictureHeight = height - bandHeight;
    expect(bandHeight).toBeGreaterThanOrEqual(32);
    expect(pictureHeight).toBeLessThan(height);

    const shot = result.timeline[0];
    const labelText = formatShotLabel(shot);
    expect(labelText).toContain(shot.id);
    expect(labelText).toContain(`M${shot.moment}`);
    expect(labelText).toContain(shot.picture);

    const labelFilter = buildShotLabelFilter({ shot, fontPath, pictureHeight, bandHeight });
    expect(labelFilter).toContain(`y=${pictureHeight}+round((${bandHeight}-text_h)/2)`);
    expect(labelFilter).toContain('box=0');
    expect(labelFilter).toContain('borderw=0');
  });

  it('builds a filter graph with one under-frame shot label per shot and one pick-up message overlay', () => {
    const result = validateCutList(realCutList, config, { root: ROOT, checkDisk: true });
    const fontPath = resolveSerifFont();
    const width = config.formats.preview.width;
    const height = config.formats.preview.height;
    const bandHeight = getLabelBandHeight(height);
    const pictureHeight = height - bandHeight;
    const graph = buildFilterComplex(result.timeline, {
      width,
      height,
      fps: config.film.fps,
      fontPath,
    });
    const drawtextMatches = graph.match(/drawtext=/g) ?? [];
    expect(drawtextMatches).toHaveLength(result.timeline.length + 1);
    const pickupMatches = graph.match(/Take the torch\./g) ?? [];
    expect(pickupMatches).toHaveLength(1);
    expect(graph).toContain(`scale=${width}:${pictureHeight}:force_original_aspect_ratio=decrease`);
    expect(graph).toContain(`pad=${width}:${height}:(ow-iw)/2:(${pictureHeight}-ih)/2:0x0C0906`);
    expect(graph).toContain(`concat=n=${result.timeline.length}:v=1:a=0[vout]`);
  });
});
