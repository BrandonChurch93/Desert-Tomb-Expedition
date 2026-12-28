import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, relative } from 'node:path';
import {
  ADDENDUM_008_LIFT_MARKER,
  REPO_ROOT,
  assertElevenLabsCallAllowed,
  elevenLabsGetJson,
  elevenLabsPostBinary,
  findCommittedAddendum008Lift,
  readConfigElevenLabsCap,
} from './lib/elevenlabs-client.mjs';

const FORBIDDEN_TOKENS = ['api.elevenlabs.io', 'ELEVENLABS_API_KEY'];

// Only the single wrapper may invoke ElevenLabs.
// tools/dist-check.mjs & tools/dist-check.test.mjs only list forbidden hosts for dist/ hygiene.
const ALLOWED_TOOLS_FILES = new Set([
  'tools/lib/elevenlabs-client.mjs',
  'tools/dist-check.mjs',
  'tools/dist-check.test.mjs',
  'tools/elevenlabs-lock.test.mjs',
]);

// Quarantined read-only Dec 28 evidence files ordered preserved unchanged by Lead (T837/T838 Item B).
// Pinned by exact path AND exact SHA-256 so any modification or any other file in out/work/ fails.
const QUARANTINED_EVIDENCE_SHA256 = new Map([
  [
    'out/work/sound_stop2_runner.mjs',
    '3485068d972ae6594bcc9921a230c9cb1c05faa9b91be789bde9b74c43fbc95a',
  ],
  [
    'out/work/sound_stop2_row5.mjs',
    '2da61f90c4a431aae231685fbb2a4a01e99ecd77cadb21722c82dc95d602c282',
  ],
]);

const SKIP_BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.ico',
  '.mp3', '.wav', '.ogg', '.flac', '.m4a', '.mp4', '.webm', '.mov',
  '.glb', '.gltf', '.bin', '.ktx2', '.wasm', '.zip', '.tar', '.gz', '.pdf',
]);

function walkTextFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTextFiles(full, out);
    } else if (entry.isFile()) {
      if (SKIP_BINARY_EXTS.has(extname(entry.name).toLowerCase())) continue;
      if (statSync(full).size > 2 * 1024 * 1024) continue;
      out.push(full);
    }
  }
  return out;
}

function sha256File(absPath) {
  return createHash('sha256').update(readFileSync(absPath)).digest('hex');
}

function makeTempRepo({ cap = 3000, spent = 1000, addendumText = null, trackAddendum = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dte-el-lock-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
  mkdirSync(join(dir, 'config'), { recursive: true });
  mkdirSync(join(dir, 'audio'), { recursive: true });
  mkdirSync(join(dir, 'kit/addenda'), { recursive: true });

  writeFileSync(
    join(dir, 'config/showcase.json'),
    JSON.stringify({ elevenlabs: { cap } }, null, 2),
    'utf8'
  );
  writeFileSync(
    join(dir, 'audio/LEDGER.csv'),
    `time_mt,cue_id,file_num,model,seconds,loop,planned_credits,charged_credits,running_total,note\n` +
      `12/28/2026,A01,1,eleven_v3,2,false,${spent},${spent},${spent},seed\n`,
    'utf8'
  );
  if (addendumText !== null) {
    writeFileSync(join(dir, 'kit/addenda/099-test-lift.md'), addendumText, 'utf8');
    if (trackAddendum) {
      execFileSync('git', ['add', 'kit/addenda/099-test-lift.md'], { cwd: dir });
    }
  }
  return dir;
}

describe('ElevenLabs client wrapper lock (T837/T838 Item D)', () => {
  it('blocks in the live repo while Addendum 008 stop is not lifted by a git-tracked addendum', () => {
    const lift = findCommittedAddendum008Lift(REPO_ROOT);
    expect(lift.lifted).toBe(false);
    let called = false;
    expect(() =>
      elevenLabsGetJson({
        credHandle: 'dummy',
        apiPath: '/v1/user/subscription',
        root: REPO_ROOT,
        plannedCredits: 0,
        transport: () => {
          called = true;
          return {};
        },
      })
    ).toThrow(/Addendum 008/i);
    expect(called).toBe(false);
  });

  it('rejects an UNTRACKED kit/addenda/ file carrying the addendum-008-lift marker', () => {
    const dir = makeTempRepo({
      cap: 5000,
      spent: 1000,
      addendumText: `Lift marker: ${ADDENDUM_008_LIFT_MARKER}\n`,
      trackAddendum: false,
    });
    try {
      let called = false;
      expect(() =>
        elevenLabsPostBinary({
          credHandle: 'dummy',
          apiPath: '/v1/sound-generation',
          bodyObj: { text: 'test' },
          outPath: join(dir, 'out.raw'),
          headerPath: join(dir, 'out.hdr'),
          root: dir,
          plannedCredits: 50,
          transport: () => {
            called = true;
            return { status: 200, headers: {} };
          },
        })
      ).toThrow(/Addendum 008/i);
      expect(called).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('aborts before HTTP when spent + planned > config/showcase.json elevenlabs.cap, ignoring env overrides', () => {
    const dir = makeTempRepo({
      cap: 3000,
      spent: 2950,
      addendumText: `Lift marker: ${ADDENDUM_008_LIFT_MARKER}\n`,
      trackAddendum: true,
    });
    const prevEnv = process.env.ELEVENLABS_CAP;
    process.env.ELEVENLABS_CAP = '999999';
    try {
      expect(readConfigElevenLabsCap(dir)).toBe(3000);
      let called = false;
      expect(() =>
        elevenLabsPostBinary({
          credHandle: 'dummy',
          apiPath: '/v1/sound-generation',
          bodyObj: { text: 'test' },
          outPath: join(dir, 'out.raw'),
          headerPath: join(dir, 'out.hdr'),
          root: dir,
          plannedCredits: 51,
          transport: () => {
            called = true;
            return { status: 200, headers: {} };
          },
        })
      ).toThrow(/exceeds config\/showcase\.json elevenlabs\.cap/i);
      expect(called).toBe(false);
    } finally {
      if (prevEnv === undefined) delete process.env.ELEVENLABS_CAP;
      else process.env.ELEVENLABS_CAP = prevEnv;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('allows mocked transport ONLY when a git-tracked addendum carries addendum-008-lift AND spent + planned <= cap', () => {
    const dir = makeTempRepo({
      cap: 3000,
      spent: 2950,
      addendumText: `Authorized: ${ADDENDUM_008_LIFT_MARKER}\n`,
      trackAddendum: true,
    });
    try {
      const check = assertElevenLabsCallAllowed({ root: dir, plannedCredits: 50 });
      expect(check.allowed).toBe(true);
      expect(check.liftFile).toBe('kit/addenda/099-test-lift.md');
      expect(check.projected).toBe(3000);

      let seenUrl = null;
      const res = elevenLabsPostBinary({
        credHandle: 'dummy',
        apiPath: '/v1/sound-generation?output_format=pcm_48000',
        bodyObj: { text: 'sand' },
        outPath: join(dir, 'out.raw'),
        headerPath: join(dir, 'out.hdr'),
        root: dir,
        plannedCredits: 50,
        transport: (_h, url) => {
          seenUrl = url;
          return { status: 200, headers: { 'character-cost': '50' } };
        },
      });
      expect(res.status).toBe(200);
      expect(seenUrl).toBe('https://api.elevenlabs.io/v1/sound-generation?output_format=pcm_48000');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('static scan: no file in tools/ or out/work/ outside the single wrapper names api.elevenlabs.io or ELEVENLABS_API_KEY', () => {
    const violations = [];
    for (const scanDir of ['tools', 'out/work']) {
      const absDir = join(REPO_ROOT, scanDir);
      for (const file of walkTextFiles(absDir)) {
        const rel = relative(REPO_ROOT, file).replace(/\\/g, '/');
        if (ALLOWED_TOOLS_FILES.has(rel)) continue;
        const text = readFileSync(file, 'utf8');
        const matched = FORBIDDEN_TOKENS.filter((tok) => text.includes(tok));
        if (matched.length === 0) continue;

        const expectedSha = QUARANTINED_EVIDENCE_SHA256.get(rel);
        if (expectedSha && sha256File(file) === expectedSha) {
          continue;
        }
        violations.push(`${rel} (${matched.join(', ')})`);
      }
    }
    expect(violations).toEqual([]);
  });
});
