#!/usr/bin/env node
// npm run review
//
// Builds and validates the public review page from the tracked source under review/
// into out/work/review/ (gitignored) per kit/08-BUILD-ORDER.md (Phase 7, step 4)
// and kit/shared/HOUSE-RULES.md (Portfolio Live link).
//
// Optionally copies a rendered final film (--film <mp4>) and poster (--poster <png>)
// into the output folder and wires the <video> element into the top FILM_SLOT.
// Performs no network calls, no browser launches, no paid calls, and no deploys.

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const FILM_SLOT_RE = /<!--\s*FILM_SLOT_START\s*-->[\s\S]*?<!--\s*FILM_SLOT_END\s*-->/;

const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Validates the public review page HTML and CSS against kit & House Rules. */
export function validateReviewSource(html, css = '') {
  const errors = [];
  const src = String(html ?? '');
  const style = String(css ?? '');

  if (!src.includes('Desert Tomb Expedition')) {
    errors.push('Missing project title "Desert Tomb Expedition".');
  }
  if (/perplexity\.ai/i.test(src) || /perplexity\.ai/i.test(style)) {
    errors.push('Contains forbidden perplexity.ai host reference.');
  }
  if (/unpkg\.com|cdn\.jsdelivr|fonts\.googleapis/i.test(src) || /unpkg\.com|cdn\.jsdelivr|fonts\.googleapis/i.test(style)) {
    errors.push('Contains forbidden external CDN reference.');
  }
  if (/<script\b/i.test(src)) {
    errors.push('Contains forbidden <script> tag.');
  }
  if (/noindex/i.test(src)) {
    errors.push('Public review page must not carry noindex meta directive.');
  }
  if (!FILM_SLOT_RE.test(src)) {
    errors.push('Missing FILM_SLOT_START / FILM_SLOT_END markers at top of page.');
  }
  const filmIdx = src.indexOf('id="film"');
  const journeyIdx = src.indexOf('id="journey"');
  if (filmIdx < 0 || (journeyIdx >= 0 && filmIdx > journeyIdx)) {
    errors.push('Film section (id="film") must appear at the top, before process sections.');
  }
  if (/href=["']https?:\/\/[^"']*mode=autopilot/i.test(src)) {
    errors.push('Public review page must not link to a live pre-loader version of the film.');
  }

  return { ok: errors.length === 0, errors };
}

/** Builds the public review page output directory from review/. */
export function buildPublicReviewPage({
  root = ROOT,
  srcDir = join(root, 'review'),
  outDir = join(root, 'out', 'work', 'review'),
  filmPath = null,
  posterPath = null,
} = {}) {
  const indexPath = join(srcDir, 'index.html');
  const cssPath = join(srcDir, 'styles.css');
  if (!existsSync(indexPath)) throw new Error(`Missing review source: ${indexPath}`);
  if (!existsSync(cssPath)) throw new Error(`Missing review stylesheet: ${cssPath}`);

  let html = readFileSync(indexPath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');
  const check = validateReviewSource(html, css);
  if (!check.ok) {
    throw new Error(`Review source validation failed:\n- ${check.errors.join('\n- ')}`);
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  let wiredFilm = null;
  let wiredPoster = null;

  if (filmPath) {
    const absFilm = resolve(filmPath);
    if (!existsSync(absFilm) || !statSync(absFilm).isFile()) {
      throw new Error(`Film file not found: ${absFilm}`);
    }
    const filmName = basename(absFilm);
    copyFileSync(absFilm, join(outDir, filmName));
    wiredFilm = { name: filmName, bytes: statSync(absFilm).size };

    let posterAttr = '';
    if (posterPath) {
      const absPoster = resolve(posterPath);
      if (!existsSync(absPoster) || !statSync(absPoster).isFile()) {
        throw new Error(`Poster file not found: ${absPoster}`);
      }
      const posterName = basename(absPoster);
      copyFileSync(absPoster, join(outDir, posterName));
      wiredPoster = { name: posterName, bytes: statSync(absPoster).size };
      posterAttr = ` poster="${escAttr(posterName)}"`;
    }

    const videoTag = `<!-- FILM_SLOT_START -->\n        <video controls playsinline preload="metadata"${posterAttr}>\n          <source src="${escAttr(filmName)}" type="video/mp4">\n        </video>\n        <!-- FILM_SLOT_END -->`;
    html = html.replace(FILM_SLOT_RE, videoTag);
  }

  const outIndex = join(outDir, 'index.html');
  const outCss = join(outDir, 'styles.css');
  writeFileSync(outIndex, html);
  writeFileSync(outCss, css);

  const postCheck = validateReviewSource(html, css);
  if (!postCheck.ok) {
    throw new Error(`Built review page validation failed:\n- ${postCheck.errors.join('\n- ')}`);
  }

  const manifest = {
    sourceDir: srcDir,
    outDir,
    files: {
      html: { path: outIndex, bytes: Buffer.byteLength(html, 'utf8') },
      css: { path: outCss, bytes: Buffer.byteLength(css, 'utf8') },
      film: wiredFilm,
      poster: wiredPoster,
    },
    validation: postCheck,
  };
  writeFileSync(join(outDir, 'review-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

function parseArgs(argv) {
  const opts = { outDir: join(ROOT, 'out', 'work', 'review'), filmPath: null, posterPath: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--out') opts.outDir = resolve(argv[++i]);
    else if (a === '--film') opts.filmPath = argv[++i];
    else if (a === '--poster') opts.posterPath = argv[++i];
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

const isCli = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: npm run review -- [--out out/work/review] [--film <final.mp4>] [--poster <poster.png>]');
    console.log('Builds and validates the public review page from review/ without deploying.');
    process.exit(0);
  }
  const m = buildPublicReviewPage({ outDir: opts.outDir, filmPath: opts.filmPath, posterPath: opts.posterPath });
  console.log(
    `Public review page built: ${m.files.html.path} (${m.files.html.bytes} B) + styles.css (${m.files.css.bytes} B)` +
      (m.files.film ? ` + film ${m.files.film.name} (${m.files.film.bytes} B)` : ' (film slot pending final 4K render)'),
  );
}
