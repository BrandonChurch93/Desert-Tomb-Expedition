import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildPublicReviewPage, validateReviewSource } from './review.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const temps = [];

function makeTempDir() {
  const d = mkdtempSync(join(tmpdir(), 'dte-review-test-'));
  temps.push(d);
  return d;
}

afterEach(() => {
  while (temps.length > 0) {
    rmSync(temps.pop(), { recursive: true, force: true });
  }
});

describe('tools/review.mjs public review page builder (Order 495bl)', () => {
  it('validates the tracked review/ source cleanly with zero external or private leaks', () => {
    const html = readFileSync(join(ROOT, 'review', 'index.html'), 'utf8');
    const css = readFileSync(join(ROOT, 'review', 'styles.css'), 'utf8');
    const res = validateReviewSource(html, css);
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it('rejects scripts, perplexity.ai links, noindex, and missing film slots', () => {
    const bad = validateReviewSource(
      '<!doctype html><html><head><meta name="robots" content="noindex"></head><body><script>1</script><a href="https://perplexity.ai">x</a></body></html>',
      '',
    );
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('builds a clean standalone output folder and optionally wires a film + poster into the top slot', () => {
    const tmp = makeTempDir();
    const out1 = join(tmp, 'pending');
    const m1 = buildPublicReviewPage({ root: ROOT, outDir: out1 });
    expect(m1.validation.ok).toBe(true);
    expect(existsSync(join(out1, 'index.html'))).toBe(true);
    expect(existsSync(join(out1, 'styles.css'))).toBe(true);
    expect(existsSync(join(out1, 'review-manifest.json'))).toBe(true);
    expect(m1.files.film).toBeNull();

    const fakeFilm = join(tmp, 'Desert Tomb Expedition - Without Prompt - 3840x2160.mp4');
    const fakePoster = join(tmp, 'Desert Tomb Expedition - Portfolio Screenshot - 3840x2160.png');
    writeFileSync(fakeFilm, Buffer.from('synthetic-mp4-bytes'));
    writeFileSync(fakePoster, Buffer.from('synthetic-png-bytes'));

    const out2 = join(tmp, 'wired');
    const m2 = buildPublicReviewPage({ root: ROOT, outDir: out2, filmPath: fakeFilm, posterPath: fakePoster });
    expect(m2.validation.ok).toBe(true);
    expect(m2.files.film?.name).toBe('Desert Tomb Expedition - Without Prompt - 3840x2160.mp4');
    expect(m2.files.poster?.name).toBe('Desert Tomb Expedition - Portfolio Screenshot - 3840x2160.png');
    const wiredHtml = readFileSync(join(out2, 'index.html'), 'utf8');
    expect(wiredHtml).toContain('<video controls playsinline preload="metadata" poster="Desert Tomb Expedition - Portfolio Screenshot - 3840x2160.png">');
    expect(wiredHtml).toContain('Desert Tomb Expedition - Without Prompt - 3840x2160.mp4');
  });
});
