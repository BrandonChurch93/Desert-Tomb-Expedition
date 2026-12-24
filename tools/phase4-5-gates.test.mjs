import { describe, it, expect } from 'vitest';
import {
  checkPartsZeroStandins,
  evaluateQualityClock,
  findEscapeTestRecord,
} from './gates/phase-4.mjs';
import {
  evaluateLedgerCsv,
  extractOpenItemsSection,
  hasSoundCreditsLine,
} from './gates/phase-5.mjs';

describe('tools/gates/phase-4.mjs helpers', () => {
  it('checks zero stand-ins across config.units', () => {
    const cfg = { units: { keyroom: {}, burial: {} } };
    expect(
      checkPartsZeroStandins(
        { units: { keyroom: { parts: [{ id: 'k.1', state: 'built' }] }, burial: { parts: [{ id: 'b.1', state: 'built' }] } } },
        cfg,
      ).ok,
    ).toBe(true);
    const bad = checkPartsZeroStandins(
      { units: { keyroom: { parts: [{ id: 'k.1', state: 'stand-in' }] }, burial: { parts: [{ id: 'b.1', state: 'built' }] } } },
      cfg,
    );
    expect(bad.ok).toBe(false);
    expect(bad.standIns).toEqual(['k.1']);
  });

  it('evaluates quality clock usedHours against half of base + added hours', () => {
    const cfg = { quality: { hours: 36 } };
    const over = evaluateQualityClock({ quality: { hours: 36, added: [{ hours: 36 }], usedHours: 50 } }, cfg);
    expect(over.totalHours).toBe(72);
    expect(over.halfHours).toBe(36);
    expect(over.ok).toBe(false);

    const under = evaluateQualityClock({ quality: { hours: 36, added: [{ hours: 36 }], usedHours: 30 } }, cfg);
    expect(under.ok).toBe(true);
  });

  it('detects escape test record with numbers in kit/PROGRESS.md', () => {
    expect(findEscapeTestRecord('- Escape sand falling test: 24 fps, 180 frames.').found).toBe(true);
    expect(findEscapeTestRecord('- Gallery floor check only.').found).toBe(false);
  });
});

describe('tools/gates/phase-5.mjs helpers', () => {
  it('validates audio/LEDGER.csv arithmetic and cap', () => {
    const csv = [
      'time_mt,cue_id,file_num,model,seconds,loop,planned_credits,charged_credits,running_total,note',
      '"12/02/2026, 21:38:54",P09,1,eleven_text_to_sound_v3,1.5,false,17,17,17,price_test',
      '"12/02/2026, 21:39:14",A07,1,eleven_text_to_sound_v3,10,true,110,110,127,model_test',
    ].join('\n');
    const ok = evaluateLedgerCsv(csv, { elevenlabs: { cap: 3000, heldForNotes: 600 } });
    expect(ok.ok).toBe(true);
    expect(ok.totalCharged).toBe(127);

    const overCap = evaluateLedgerCsv(csv, { elevenlabs: { cap: 100, heldForNotes: 20 } });
    expect(overCap.ok).toBe(false);
  });

  it('extracts Open items section and detects sound credit lines', () => {
    const prog = '## Status\n- ok\n## Open items\n- Rows 2-5 and row 6 samplers wait for approval.\n## Done\n- x';
    const sec = extractOpenItemsSection(prog);
    expect(sec.found).toBe(true);
    expect(sec.items.length).toBe(1);

    expect(hasSoundCreditsLine('## Sound\n- ElevenLabs SFX').found).toBe(true);
    expect(hasSoundCreditsLine('## Visuals\n- Poly Haven CC0').found).toBe(false);
  });
});

import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import phase4 from './gates/phase-4.mjs';

function makeCollector() {
  const entries = [];
  return {
    entries,
    pass: (m) => entries.push({ status: 'PASS', message: m }),
    fail: (m) => entries.push({ status: 'FAIL', message: m }),
    look: (m) => entries.push({ status: 'LOOK', message: m }),
    unknown: (m) => entries.push({ status: 'UNKNOWN', message: m }),
    note: (m) => entries.push({ status: 'NOTE', message: m }),
    add: (s, m) => entries.push({ status: s, message: m }),
  };
}

describe('Ruling 538xj: phase-4 gate validates built rows in parts/PARTS.json (rule 56)', () => {
  it('fails rule-56 check when a built row violates rule 56 (fails on old 2-arg validateBuiltParts(root, config))', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'phase4-r56-'));
    try {
      mkdirSync(join(dir, 'parts'), { recursive: true });
      const partsDoc = {
        units: {
          keyroom: {
            parts: [
              { id: 'keyroom.broken-built', unit: 'keyroom', state: 'built', files: [] },
            ],
          },
        },
      };
      writeFileSync(join(dir, 'parts', 'PARTS.json'), JSON.stringify(partsDoc, null, 2));
      const config = { units: { keyroom: {} }, keys: {}, keysPending: {}, views: {}, quality: { hours: 36 } };
      const L = makeCollector();
      await phase4({ root: dir, config, L });

      const r56Entries = L.entries.filter((e) => e.message.includes('rule-56 built-parts validation'));
      expect(r56Entries).toHaveLength(1);
      expect(r56Entries[0].status).toBe('FAIL');
      expect(r56Entries[0].message).toContain('keyroom.broken-built');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('checks all built rows from repo parts/PARTS.json (not 0 built rows)', async () => {
    const root = process.cwd();
    const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
    const partsDoc = JSON.parse(readFileSync(join(root, 'parts/PARTS.json'), 'utf8'));
    const expectedBuilt = Object.values(partsDoc.units ?? {})
      .flatMap((u) => (Array.isArray(u?.parts) ? u.parts : []))
      .filter((p) => p && p.state === 'built').length;
    expect(expectedBuilt).toBeGreaterThan(0);

    const L = makeCollector();
    await phase4({ root, config, L });

    const r56Entries = L.entries.filter((e) => e.message.includes('rule-56 built-parts validation'));
    expect(r56Entries).toHaveLength(1);
    expect(r56Entries[0].status).toBe('PASS');
    expect(r56Entries[0].message).toContain(`(${expectedBuilt} built row(s))`);
  });
});

import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';

function makeMinimalPng(width, height, fillByte = 0) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const row = Buffer.alloc(1 + width * 3, fillByte);
  row[0] = 0;
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  const idat = deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function makeMinimalJpegHeader(width, height, saltByte = 1) {
  // Valid SOI + SOF0 (width, height) + EOI for JPEG dimension parsing
  const sof = Buffer.from([
    0xff, 0xc0, 0x00, 0x0b, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x01, 0x01, 0x11, 0x00,
  ]);
  const com = Buffer.from([0xff, 0xfe, 0x00, 0x03, saltByte]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), com, sof, Buffer.from([0xff, 0xd9])]);
}

function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

describe('Ruling 538xm: phase-4 comparison-image check tied to out/comparisons/manifest.json', () => {
  const refHashA = 'a'.repeat(64);
  const refHashB = 'b'.repeat(64);
  const baseConfig = {
    units: {},
    keys: {
      LOOK: { file: 'references/approved/LOOK.png', sha256: refHashA },
      S01: { file: 'references/approved/S01.png', sha256: refHashB },
    },
    keysPending: {},
    views: {},
    quality: { hours: 36 },
  };

  function setupValidDir() {
    const dir = mkdtempSync(join(tmpdir(), 'phase4-cmp-'));
    mkdirSync(join(dir, 'out', 'comparisons'), { recursive: true });
    const jpgA = makeMinimalJpegHeader(5440, 1530, 10);
    const pngB = makeMinimalPng(4, 2, 20);
    writeFileSync(join(dir, 'out', 'comparisons', 'compare-look-gallery.look.jpg'), jpgA);
    writeFileSync(join(dir, 'out', 'comparisons', 'compare-s01-camp.test.png'), pngB);
    const manifest = {
      code: 'cd69bad4bf8b',
      captureCommit: 'f877eea538845d6b6bc510be12cf24590f57540a',
      folder: 'out/comparisons',
      count: 2,
      items: [
        {
          id: 'LOOK',
          imagePath: 'out/comparisons/compare-look-gallery.look.jpg',
          outFile: 'compare-look-gallery.look.jpg',
          sha256: sha256Hex(jpgA),
          referenceSha256: refHashA,
          captureCommit: 'f877eea538845d6b6bc510be12cf24590f57540a',
          width: 5440,
          height: 1530,
          bytes: jpgA.length,
        },
        {
          id: 'S01',
          imagePath: 'out/comparisons/compare-s01-camp.test.png',
          outFile: 'compare-s01-camp.test.png',
          sha256: sha256Hex(pngB),
          referenceSha256: refHashB,
          captureCommit: 'f877eea538845d6b6bc510be12cf24590f57540a',
          width: 4,
          height: 2,
          bytes: pngB.length,
        },
      ],
    };
    writeFileSync(join(dir, 'out', 'comparisons', 'manifest.json'), JSON.stringify(manifest, null, 2));
    return { dir, manifest, jpgA, pngB };
  }

  it('FAILS when stray images exist in out/ without out/comparisons/manifest.json (fails on old substring check)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'phase4-stray-'));
    try {
      mkdirSync(join(dir, 'out'), { recursive: true });
      writeFileSync(join(dir, 'out', 'LOOK_draft.png'), makeMinimalPng(2, 2, 1));
      writeFileSync(join(dir, 'out', 'S01_temp.png'), makeMinimalPng(2, 2, 2));
      const L = makeCollector();
      await phase4({ root: dir, config: baseConfig, L });
      const cmp = L.entries.filter((e) => e.message.includes('comparison image'));
      expect(cmp).toHaveLength(1);
      expect(cmp[0].status).toBe('FAIL');
      expect(cmp[0].message).toContain('manifest.json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('PASSES when out/comparisons/manifest.json covers all keys 1-to-1 with valid hashes, dimensions, bytes, and captureCommit', async () => {
    const { dir } = setupValidDir();
    try {
      const L = makeCollector();
      await phase4({ root: dir, config: baseConfig, L });
      const cmp = L.entries.filter((e) => e.message.includes('comparison image'));
      expect(cmp).toHaveLength(1);
      expect(cmp[0].status).toBe('PASS');
      expect(cmp[0].message).toContain('2/2');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAILS on wrong sha256, wrong referenceSha256, duplicate sha256, path escape, mismatched dimensions, wrong bytes, bad captureCommit, or missing key', async () => {
    const cases = [
      (m) => { m.items[0].sha256 = '0'.repeat(64); },
      (m) => { m.items[0].referenceSha256 = 'f'.repeat(64); },
      (m, dir, jpgA) => {
        writeFileSync(join(dir, 'out', 'comparisons', 'compare-s01-camp.test.png'), jpgA);
        m.items[1].sha256 = sha256Hex(jpgA);
        m.items[1].bytes = jpgA.length;
      },
      (m, dir, jpgA) => {
        writeFileSync(join(dir, 'out', 'compare-look-gallery.look.jpg'), jpgA);
        m.items[0].imagePath = 'out/compare-look-gallery.look.jpg';
      },
      (m) => { m.items[0].width = 999; },
      (m) => { m.items[1].height = 999; },
      (m) => { m.items[0].bytes = 1; },
      (m) => { m.captureCommit = 'not-a-sha'; m.items[0].captureCommit = 'not-a-sha'; },
      (m) => { m.items.pop(); },
    ];
    for (const mutate of cases) {
      const { dir, manifest, jpgA } = setupValidDir();
      try {
        mutate(manifest, dir, jpgA);
        writeFileSync(join(dir, 'out', 'comparisons', 'manifest.json'), JSON.stringify(manifest, null, 2));
        const L = makeCollector();
        await phase4({ root: dir, config: baseConfig, L });
        const cmp = L.entries.filter((e) => e.message.includes('comparison image'));
        expect(cmp).toHaveLength(1);
        expect(cmp[0].status).toBe('FAIL');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });
});
