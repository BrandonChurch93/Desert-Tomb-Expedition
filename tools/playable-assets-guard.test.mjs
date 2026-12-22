import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLAYABLE_WEBP_PATHS } from '../src/core/playableWebpManifest.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const SRC_ASSETS = path.join(REPO_ROOT, 'public', 'assets');
const PLAYABLE_ASSETS = path.join(REPO_ROOT, 'public', 'assets-playable');
const HASHES_PATH = path.join(REPO_ROOT, 'tools', 'playable-webp-hashes.json');
const BLOCKOUT_PATH = path.join(REPO_ROOT, 'src', 'scenes', 'blockoutCore.ts');

const MIN_BYTES = 100_000;

function walkFiles(dir, root = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, root, out);
    } else if (entry.isFile()) {
      out.push(path.relative(root, full).split(path.sep).join('/'));
    }
  }
  return out;
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function twinRelFor(rel) {
  return rel.replace(/\.(png|webp)$/i, '.webp');
}

export function validatePlayableTwins({
  srcRoot = SRC_ASSETS,
  playableRoot = PLAYABLE_ASSETS,
  manifestPaths = PLAYABLE_WEBP_PATHS,
  hashRecord = JSON.parse(fs.readFileSync(HASHES_PATH, 'utf8')),
} = {}) {
  const skippedLarger = new Set(hashRecord.skippedLarger ?? []);
  const textures = hashRecord.textures ?? {};
  const missingTwins = [];
  const staleTwins = [];

  for (const rel of walkFiles(srcRoot).sort()) {
    if (!/\.(png|webp)$/i.test(rel)) continue;
    if (`/${rel}`.includes('/lightmaps/')) continue;
    const srcAbs = path.join(srcRoot, rel);
    const sz = fs.statSync(srcAbs).size;
    if (sz < MIN_BYTES) continue;
    if (skippedLarger.has(rel)) continue;

    const twinRel = twinRelFor(rel);
    const twinAbs = path.join(playableRoot, twinRel);
    const rec = textures[rel];

    if (!fs.existsSync(twinAbs) || !manifestPaths.has(rel) || !rec) {
      missingTwins.push(rel);
      continue;
    }

    const currentSourceSha = sha256File(srcAbs);
    const currentTwinSha = sha256File(twinAbs);
    if (rec.sourceSha256 !== currentSourceSha || rec.twinSha256 !== currentTwinSha) {
      staleTwins.push({
        rel,
        recordedSourceSha: rec.sourceSha256,
        currentSourceSha,
        recordedTwinSha: rec.twinSha256,
        currentTwinSha,
      });
    }
  }

  return { missingTwins, staleTwins };
}

/**
 * Exhaustive mapping from every runtime `.glb` under `public/assets/` to its live-mode load group
 * (`first_load`, one of the 9 deferred groups in `src/scenes/blockout.ts`, or `escape` after Door 5).
 */
const MODEL_LOAD_GROUP_RULES = [
  { group: 'first_load', match: (rel) => /^(camp\/(camp_|tomb_front_hero)|exterior\/|front\/|tools\/(torch|prybar)\/|props\/brush\.glb)/.test(rel) },
  { group: 'camp_extras', match: (rel) => /^(hands\/|props\/urn_terracotta\.glb)/.test(rel) },
  { group: 'ramp_corridors', match: (rel) => /^(ramp\/|corridors\/|camp\/entry_ramp_hero\.glb)/.test(rel) },
  // Ruling 538ow: the door-hold cue's dust card, asked for by the `ramp_corridors` loader as its first step
  // (`askDoorHoldDustOnce` in `src/scenes/blockoutCore.ts`). This row matches `shared/door_hold/` and nothing else.
  { group: 'ramp_corridors', match: (rel) => /^shared\/door_hold\//.test(rel) },
  { group: 'pillars_treasury', match: (rel) => /^(pillars_treasury\/|treasury\/|tools\/disc\/|props\/(canopic_jar|offering_bowl|scarab_relic)\.glb)/.test(rel) },
  { group: 'bridge_keyroom', match: (rel) => /^(bridge_keyroom\/|keyroom\/|mechanisms\/)/.test(rel) },
  { group: 'gallery_hall', match: (rel) => /^gallery\/(air|architecture|bay1|liner)\//.test(rel) },
  { group: 'gallery_kings_near', match: (rel) => /^gallery\/kings\/king[267]\//.test(rel) },
  { group: 'gallery_kings_far', match: (rel) => /^gallery\/kings\/king[3458]\//.test(rel) },
  { group: 'gallery_scorpion', match: (rel) => /^creatures\/scorpion\//.test(rel) },
  { group: 'burial', match: (rel) => /^burial\//.test(rel) },
  { group: 'escape', match: (rel) => /^escape\//.test(rel) },
];

export function validateModelLoadGroups({
  srcRoot = SRC_ASSETS,
  modelRels = null,
  blockoutSource = fs.readFileSync(BLOCKOUT_PATH, 'utf8'),
} = {}) {
  const glbs = modelRels ?? walkFiles(srcRoot).filter((rel) => rel.endsWith('.glb')).sort();
  const ungrouped = [];
  const unwiredGroups = [];
  const byGroup = {};

  for (const rule of MODEL_LOAD_GROUP_RULES) {
    if (rule.group !== 'first_load') {
      if (!blockoutSource.includes(`'${rule.group}'`)) {
        unwiredGroups.push(rule.group);
      }
    }
  }

  for (const rel of glbs) {
    const rule = MODEL_LOAD_GROUP_RULES.find((r) => r.match(rel));
    if (!rule) {
      ungrouped.push(rel);
    } else {
      (byGroup[rule.group] ??= []).push(rel);
    }
  }

  return { totalModels: glbs.length, ungrouped, unwiredGroups, byGroup };
}

describe('playable asset twins and deferred model load-group guards (Ruling 493a)', () => {
  it('(i) has zero missing playable twins and fails loudly when a twin is missing', () => {
    const result = validatePlayableTwins();
    expect(result.missingTwins).toEqual([]);

    // Synthetic negative check: removing one entry from manifestPaths must flag it as missing
    const reducedManifest = new Set(PLAYABLE_WEBP_PATHS);
    const [sample] = reducedManifest;
    reducedManifest.delete(sample);
    const negative = validatePlayableTwins({ manifestPaths: reducedManifest });
    expect(negative.missingTwins).toContain(sample);
  });

  it('(ii) has zero stale playable twins by SHA-256 content hash (not mtime) and fails loudly on hash drift', () => {
    const result = validatePlayableTwins();
    expect(result.staleTwins).toEqual([]);

    // Synthetic negative check: altering a recorded sourceSha256 must flag it as stale
    const raw = JSON.parse(fs.readFileSync(HASHES_PATH, 'utf8'));
    const [sample] = Object.keys(raw.textures);
    raw.textures[sample] = { ...raw.textures[sample], sourceSha256: '0'.repeat(64) };
    const negative = validatePlayableTwins({ hashRecord: raw });
    expect(negative.staleTwins.map((s) => s.rel)).toContain(sample);
  });

  it('(iii) assigns every runtime .glb model under public/assets/ to a wired load group and fails on an ungrouped model', () => {
    const result = validateModelLoadGroups();
    expect(result.totalModels).toBeGreaterThanOrEqual(70);
    expect(result.unwiredGroups).toEqual([]);
    expect(result.ungrouped).toEqual([]);

    // Synthetic negative check: an ungrouped .glb must fail validation
    const negative = validateModelLoadGroups({
      modelRels: ['unknown_room/mystery_statue.glb'],
    });
    expect(negative.ungrouped).toEqual(['unknown_room/mystery_statue.glb']);
  });
});
