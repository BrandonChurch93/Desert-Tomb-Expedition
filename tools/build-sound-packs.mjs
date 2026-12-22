#!/usr/bin/env node
// Builds grouped MP3 sound packs from audio/private/sfx/ship/*.wav into
// audio/private/packs/ and public/audio/, and writes text-only audio/packs.json.
// Obeys kit/12-SOUND.md §10 (no single-sound packs, public repo keeps text index only,
// total game sound strictly under 6,000,000 B).
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHIP_DIR = join(ROOT, 'audio', 'private', 'sfx', 'ship');
const PRIVATE_PACKS_DIR = join(ROOT, 'audio', 'private', 'packs');
const PUBLIC_AUDIO_DIR = join(ROOT, 'public', 'audio');
const INDEX_PATH = join(ROOT, 'audio', 'packs.json');
const CUES_PATH = join(ROOT, 'sound', 'cues.json');
const MAX_TOTAL_BYTES = 6_000_000;
const PAD_SECONDS = 0.25;

const PACK_GROUPS = {
  pack_core: { sections: new Set(['F', 'H', 'P', 'U']), channels: 1, bitrate: '96k' },
  pack_beds: { sections: new Set(['A']), channels: 2, bitrate: '128k' },
  pack_mechanisms: { sections: new Set(['M']), channels: 1, bitrate: '96k' },
  pack_creatures_escape: { sections: new Set(['C', 'L', 'E']), channels: 1, bitrate: '96k' },
};

function probeDuration(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', filePath],
    { encoding: 'utf8' },
  ).trim();
  const d = Number(out);
  if (!Number.isFinite(d) || d <= 0) throw new Error(`Invalid duration for ${filePath}: ${out}`);
  return d;
}

function main() {
  if (!existsSync(SHIP_DIR)) {
    throw new Error(`Private ship directory missing: ${SHIP_DIR}`);
  }
  const cuesJson = JSON.parse(readFileSync(CUES_PATH, 'utf8'));
  const cueMeta = new Map(cuesJson.cues.map((c) => [c.id, c]));

  const wavFiles = readdirSync(SHIP_DIR)
    .filter((f) => f.endsWith('.wav'))
    .sort();

  const buckets = new Map(Object.keys(PACK_GROUPS).map((name) => [name, []]));
  for (const file of wavFiles) {
    const cueId = file.split('.')[0];
    const meta = cueMeta.get(cueId);
    if (!meta) continue;
    const packName = Object.entries(PACK_GROUPS).find(([, cfg]) => cfg.sections.has(meta.section))?.[0];
    if (!packName) continue;
    buckets.get(packName).push({ file, cueId, meta, path: join(SHIP_DIR, file) });
  }

  mkdirSync(PRIVATE_PACKS_DIR, { recursive: true });
  mkdirSync(PUBLIC_AUDIO_DIR, { recursive: true });

  const packsOut = {};
  const cuesOut = {};
  let totalBytes = 0;

  for (const [packName, items] of buckets.entries()) {
    if (items.length < 2) {
      throw new Error(`Pack ${packName} has ${items.length} file(s); kit/12-SOUND.md §10 forbids single-sound packs.`);
    }
    const cfg = PACK_GROUPS[packName];
    const outFile = `${packName}.mp3`;
    const privatePath = join(PRIVATE_PACKS_DIR, outFile);
    const publicPath = join(PUBLIC_AUDIO_DIR, outFile);

    // Build concat filter: [pad][cue0][pad][cue1]...[pad]
    const inputs = [];
    const filterParts = [];
    const concatRefs = [];
    let cursorS = 0;

    // Leading silence pad so MP3 encoder priming never clips cue 0
    filterParts.push(`aevalsrc=0:c=${cfg.channels === 2 ? 'stereo' : 'mono'}:s=48000:d=${PAD_SECONDS}[pad_lead]`);
    concatRefs.push('[pad_lead]');
    cursorS += PAD_SECONDS;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const dur = probeDuration(it.path);
      inputs.push('-i', it.path);
      const chLayout = cfg.channels === 2 ? 'stereo' : 'mono';
      filterParts.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=${chLayout},asetpts=PTS-STARTPTS[s${i}]`);
      concatRefs.push(`[s${i}]`);

      if (!cuesOut[it.cueId]) {
        cuesOut[it.cueId] = {
          pack: packName,
          type: it.meta.type,
          channels: cfg.channels,
          takes: [],
        };
      }
      cuesOut[it.cueId].takes.push({
        startS: Number(cursorS.toFixed(4)),
        durationS: Number(dur.toFixed(4)),
      });
      cursorS += dur;

      filterParts.push(`aevalsrc=0:c=${chLayout}:s=48000:d=${PAD_SECONDS}[p${i}]`);
      concatRefs.push(`[p${i}]`);
      cursorS += PAD_SECONDS;
    }

    const filterComplex = `${filterParts.join(';')};${concatRefs.join('')}concat=n=${concatRefs.length}:v=0:a=1[out]`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        ...inputs,
        '-filter_complex',
        filterComplex,
        '-map',
        '[out]',
        '-c:a',
        'libmp3lame',
        '-b:a',
        cfg.bitrate,
        '-ar',
        '48000',
        '-ac',
        String(cfg.channels),
        privatePath,
      ],
      { stdio: 'inherit' },
    );

    copyFileSync(privatePath, publicPath);
    const bytes = statSync(privatePath).size;
    totalBytes += bytes;
    packsOut[packName] = {
      file: `audio/${outFile}`,
      bytes,
      channels: cfg.channels,
      bitrate: cfg.bitrate,
      cueCount: items.length,
      durationS: Number(cursorS.toFixed(3)),
    };
  }

  if (totalBytes >= MAX_TOTAL_BYTES) {
    throw new Error(`Total pack size ${totalBytes} B exceeds limit ${MAX_TOTAL_BYTES} B!`);
  }

  const index = {
    version: 1,
    format: 'mp3',
    sampleRate: 48000,
    totalBytes,
    cueCount: Object.keys(cuesOut).length,
    packs: packsOut,
    cues: cuesOut,
  };
  writeFileSync(INDEX_PATH, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  console.log(`Built ${Object.keys(packsOut).length} packs (${index.cueCount} cues, ${totalBytes} B / ${MAX_TOTAL_BYTES} B limit):`);
  for (const [k, v] of Object.entries(packsOut)) {
    console.log(`  ${k}: ${v.cueCount} cues, ${v.durationS}s, ${v.bytes} B (${v.channels}ch ${v.bitrate})`);
  }
}

main();
