// Reconcile the shipped gallery asset metadata from the actual runtime files.
// No Blender, network, GPU, install or render is needed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PREFIX = 'public/assets/gallery/architecture';
const parse = (path) => JSON.parse(readFileSync(path, 'utf8'));

export function meshTriangles(bytes, name) {
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', name);
  assert.equal(bytes.readUInt32LE(4), 2, name);
  assert.equal(bytes.readUInt32LE(8), bytes.length, name);
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON', name);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  // The actual architecture loader uses a single geometry per instance.
  assert.equal(gltf.meshes.length, 1, name);
  const primitives = gltf.meshes[0].primitives;
  assert.equal(primitives.length, 1, name);
  const p = primitives[0];
  assert.equal(p.mode ?? 4, 4, name);
  const count = gltf.accessors[p.attributes.POSITION].count;
  assert.ok(count > 0, name);
  for (const attr of ['NORMAL', 'TEXCOORD_0', 'TEXCOORD_1']) {
    assert.equal(gltf.accessors[p.attributes[attr]]?.count, count, name + ': ' + attr);
  }
  const indices = p.indices === undefined ? count : gltf.accessors[p.indices].count;
  assert.ok(indices > 0 && indices % 3 === 0, name);
  return indices / 3;
}

function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return filesUnder(path);
    assert.ok(e.isFile(), path);
    return [path];
  });
}

export function inspectGallery(root = ROOT) {
  const dir = join(root, PREFIX);
  const placement = parse(join(dir, 'placement.json'));
  const manifest = parse(join(dir, 'manifest.json'));
  const next = structuredClone(placement);
  for (const [part, def] of Object.entries(next.parts)) {
    assert.ok(/^[A-Za-z0-9_-]+\.glb$/.test(def.glb), def.glb);
    def.triangles = meshTriangles(readFileSync(join(dir, def.glb)), part);
    const maps = def.mapsOf ?? part;
    for (const kind of ['albedo', 'normal', 'orm']) {
      const b = readFileSync(join(dir, 'maps', maps + '_' + kind + '.png'));
      assert.equal(b.toString('hex', 0, 8), '89504e470d0a1a0a', part + '/' + kind);
      const size = [b.readUInt32BE(16), b.readUInt32BE(20)];
      // Some existing flat normal and packed-value maps are intentionally 4x4.
      // The albedo always carries the placement's declared dimensions.
      if (!(kind !== 'albedo' && size[0] === 4 && size[1] === 4)) {
        assert.deepEqual(size, def.maps, part + '/' + kind);
      }
    }
  }
  const triangles = next.placements.reduce((n, p) => {
    assert.ok(next.parts[p.part], p.part);
    return n + next.parts[p.part].triangles;
  }, 0);
  return { dir, placement, manifest, next, triangles };
}

export function inventory(root = ROOT) {
  const { dir, manifest, next, triangles } = inspectGallery(root);
  const known = new Map(manifest.files.map((e) => [e.path, e.kind]));
  const rows = filesUnder(dir).filter((p) => p !== join(dir, 'manifest.json')).sort().map((p) => {
    const path = relative(root, p).split('\\').join('/');
    const data = readFileSync(p);
    const kind = known.get(path);
    return { path, ...(kind ? { kind } : {}), bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };
  });
  return { ...manifest, placings: next.placements.length, triangles, bytes: rows.reduce((a, e) => a + e.bytes, 0), files: rows };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { dir, next, placement, triangles } = inspectGallery();
  const limit = parse(join(ROOT, 'config/showcase.json')).budgets.rough.triangles;
  assert.ok(triangles < limit, 'Placed architecture has ' + triangles + ' triangles; limit ' + limit);
  if (process.argv[2] === '--write') {
    if (JSON.stringify(next) !== JSON.stringify(placement)) {
      // Keep handwritten decimal precision and transforms byte-for-byte; only
      // the triangle fields are derived. Verify the resulting JSON, not just text.
      const path = join(dir, 'placement.json');
      let raw = readFileSync(path, 'utf8');
      for (const [name, def] of Object.entries(next.parts)) {
        if (placement.parts[name].triangles === def.triangles) continue;
        assert.ok(/^[A-Za-z0-9_]+$/.test(name));
        const key = new RegExp('("' + name + '"\\s*:\\s*\\{[^{}]*?"triangles"\\s*:\\s*)\\d+');
        assert.ok(key.test(raw), name);
        raw = raw.replace(key, (_, prefix) => prefix + def.triangles);
      }
      assert.deepEqual(JSON.parse(raw), next);
      writeFileSync(path, raw);
    }
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(inventory(), null, 2) + '\n');
  } else {
    assert.deepEqual(placement, next, 'placement metadata differs from GLBs');
    const actual = parse(join(dir, 'manifest.json'));
    assert.deepEqual({ ...actual, files: [...actual.files].sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0) }, inventory());
  }
  console.log('Gallery: ' + triangles + ' placed triangles; limit ' + limit + '; ' + next.placements.length + ' placements.');
}
