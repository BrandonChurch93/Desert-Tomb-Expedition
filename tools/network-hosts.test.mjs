// Follow-up 7, item 1: "If a loader needs a decoder, give it the one that ships in the site, with a test."
// MEASURED here: no model file of the site needs a decoder, and the gallery's loaders make no decoder loader,
// so nothing asks the headset SDK's default place for decoders (unpkg.com, tools/dist-check.mjs ALLOWED_HOSTS).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (dir) => (existsSync(dir) ? readdirSync(dir) : []).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
/** Extensions a model file can use that need a decoder fetched at run time. */
const NEEDS_DECODER = ['KHR_draco_mesh_compression', 'KHR_texture_basisu', 'EXT_meshopt_compression'];

describe('model files and decoders (no request leaves the site while the gallery loads)', () => {
  const models = walk(join(ROOT, 'public', 'assets')).filter((p) => p.endsWith('.glb'));

  it('finds the gallery\'s model files', () => {
    expect(models.length).toBeGreaterThan(0);
  });

  it('no model file under public/assets uses an extension that needs a decoder', () => {
    const needing = [];
    for (const p of models) {
      const b = readFileSync(p);
      expect(b.toString('latin1', 0, 4)).toBe('glTF');
      const json = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
      const used = [...(json.extensionsUsed ?? []), ...(json.extensionsRequired ?? [])];
      for (const x of used) if (NEEDS_DECODER.includes(x)) needing.push(`${p.slice(ROOT.length + 1)}: ${x}`);
    }
    expect(needing).toEqual([]);
  });

  it('no loader of the site sets a decoder path or makes a Draco, KTX2 or meshopt loader of its own', () => {
    const code = walk(join(ROOT, 'src')).filter((p) => /\.(ts|tsx)$/.test(p) && !p.endsWith('.test.ts'));
    const hits = [];
    for (const p of code) {
      const text = readFileSync(p, 'utf8');
      for (const word of ['DRACOLoader', 'KTX2Loader', 'MeshoptDecoder', 'setDecoderPath', 'setTranscoderPath', 'unpkg.com']) {
        if (text.includes(word)) hits.push(`${p.slice(ROOT.length + 1)}: ${word}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
