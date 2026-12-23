// Unit tests for src/world/ramp/loader.ts: the entry ramp made in Blender with baked light (in work).
// Node has no window: the loader does not run here. There is no staging in code behind the made ramp any more
// (Rulings 538rp, 538rz); the one mesh the unit still makes is its dust.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRampUnit } from './index';
import {
  RAMP_LAYER_IDS,
  RAMP_LIGHT_CHUNK_FIND,
  RAMP_CODE_MADE_MESH_NAMES,
  applyRampBakedLight,
  rampShaftProfile,
  createRampLightUniforms,
  rampLayerWeights,
  rampLightChunk,
  type RampManifest,
} from './loader';

const ASSETS = resolve(__dirname, '../../../public/assets/ramp');
const manifest = JSON.parse(readFileSync(resolve(ASSETS, 'manifest.json'), 'utf8')) as RampManifest & {
  budget: { triangles: number; textureMb: number };
  state: string;
};

function glbJson(path: string): {
  nodes: { name: string; mesh?: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[];
  accessors: { count: number }[];
} {
  const buf = readFileSync(path);
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

describe('src/world/ramp/loader (entry ramp made in Blender, baked light)', () => {
  it('loads nothing in Node: the one mesh still made in code stands, unhidden, and the lights stay', async () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    expect(await ramp.bakedReady).toBeNull();
    expect(ramp.meshes.map((m) => m.name)).toEqual([...RAMP_CODE_MADE_MESH_NAMES]);
    for (const m of ramp.meshes) {
      expect(m.visible).toBe(true);
      expect(m.parent).toBe(ramp.group);
      expect(m.userData.hiddenBy).toBeUndefined();
    }
    expect(ramp.fireLights.every((l) => l.visible && l.intensity > 0)).toBe(true);
    expect(ramp.daylightLight.intensity).toBeGreaterThan(0);
    const again = buildRampUnit({ seed: 1, tier: 'rough' });
    expect(again.fireLights.map((l) => l.intensity)).toEqual(ramp.fireLights.map((l) => l.intensity));
    ramp.dispose();
    again.dispose();
  });

  it('has no staging left to hide behind the loaded ramp: the dust is the only mesh made in code (Ruling 538rz)', () => {
    expect([...RAMP_CODE_MADE_MESH_NAMES]).toEqual(['ramp_dust_motes']);
    for (const tier of ['rough', 'preview', 'film'] as const) {
      const ramp = buildRampUnit({ seed: 1, tier });
      const under: string[] = [];
      ramp.group.traverse((o) => {
        if (o instanceof THREE.Mesh) under.push(o.name);
      });
      expect(under).toEqual([...RAMP_CODE_MADE_MESH_NAMES]);
      // nothing in the unit is marked as hidden by the made ramp, the flames or the corridors
      ramp.group.traverse((o) => expect(o.userData.hiddenBy).toBeUndefined());
      ramp.dispose();
    }
  });

  it('weighs each baked layer by its gain, its scale and how its light burns; an unlit fire gives nothing', () => {
    const lm = manifest.lightmaps;
    const w = rampLayerWeights(lm, [1, 0, 1.05, 1], 0.5);
    expect(w).toHaveLength(6);
    const layer = (id: string) => lm.layers.find((l) => l.id === id)!;
    expect(w[0]).toBeCloseTo(lm.gain * layer('fire_0').gain * layer('fire_0').scale, 6);
    expect(w[1]).toBe(0);
    expect(w[2]).toBeCloseTo(lm.gain * layer('fire_2').gain * layer('fire_2').scale * 1.05, 6);
    expect(w[4]).toBeCloseTo(lm.gain * layer('daylight').gain * layer('daylight').scale * 0.5, 6);
    expect(w[5]).toBeCloseTo(lm.gain * layer('spill').gain * layer('spill').scale * 0.5, 6);
    expect(rampLayerWeights(lm, [], Number.NaN).every((x) => x === 0)).toBe(true);
    expect(rampLayerWeights(lm, [-1, -1, -1, -1], -1).every((x) => x === 0)).toBe(true);
  });

  it("puts the sum of the layers into three's lightmap chunk", () => {
    expect(THREE.ShaderChunk.lights_fragment_maps).toContain(RAMP_LIGHT_CHUNK_FIND);
    const chunk = rampLightChunk();
    expect(chunk).not.toContain(RAMP_LIGHT_CHUNK_FIND);
    expect(chunk).toContain('uRampTint[ 5 ]');
    const uniforms = createRampLightUniforms();
    expect(uniforms.uRampTint.value).toHaveLength(RAMP_LAYER_IDS.length);
    const mat = new THREE.MeshStandardMaterial();
    const pack0 = new THREE.Texture();
    applyRampBakedLight(mat, pack0, uniforms);
    expect(mat.lightMap).toBe(pack0);
    expect(pack0.channel).toBe(1);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      fragmentShader: '#include <common>\nvoid main() {\n#include <lights_fragment_maps>\n}',
      vertexShader: '',
    };
    (mat.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.uniforms.uRampA).toBe(uniforms.uRampA);
    expect(shader.fragmentShader).toContain('uniform vec3 uRampTint[ 6 ];');
    expect(shader.fragmentShader).not.toContain('#include <lights_fragment_maps>');
  });

  it('draws the shafts of daylight soft: nothing at either edge or either end, and never negative', () => {
    for (const v of [0, 0.3, 0.6, 1]) {
      expect(rampShaftProfile(0, v)).toBeCloseTo(0, 6);
      expect(rampShaftProfile(1, v)).toBeCloseTo(0, 6);
    }
    expect(rampShaftProfile(0.5, 0)).toBe(0);
    expect(rampShaftProfile(0.5, 1)).toBe(0);
    expect(rampShaftProfile(0.5, 0.4)).toBeGreaterThan(0.2);
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        const p = rampShaftProfile(i / 20, j / 20);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
      }
    }
  });

  it('ships a manifest in work, inside budgets.rough, with every file as listed and nothing that glows', () => {
    expect(manifest.unit).toBe('ramp');
    expect(manifest.state).toBe('in work');
    expect(manifest.triangles).toBeGreaterThan(500);
    expect(manifest.triangles).toBeLessThanOrEqual(25000);
    expect(manifest.textureBytes).toBeLessThanOrEqual(15 * 1024 * 1024);
    let total = 0;
    for (const f of manifest.files) {
      const p = resolve(ASSETS, f.path);
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBe(f.bytes);
      expect(createHash('sha256').update(readFileSync(p)).digest('hex')).toBe(f.sha256);
      total += f.bytes;
    }
    expect(total).toBe(manifest.bytes);
    for (const def of Object.values(manifest.materials)) {
      expect(def.emissive).toBe(false);
      if (def.albedo) expect(manifest.files.some((f) => f.path === def.albedo)).toBe(true);
      if (def.normal) expect(manifest.files.some((f) => f.path === def.normal)).toBe(true);
    }
    expect(manifest.lightmaps.layers.map((l) => l.id)).toEqual([...RAMP_LAYER_IDS]);
    const slots = new Set(manifest.lightmaps.layers.map((l) => `${l.pack}:${l.channel}`));
    expect(slots.size).toBe(RAMP_LAYER_IDS.length);
    for (const l of manifest.lightmaps.layers) {
      expect(l.scale).toBeGreaterThan(0);
      expect(l.gain).toBeGreaterThanOrEqual(0);
      expect(l.tint).toHaveLength(3);
    }
  });

  it('ships a mesh with both nodes, a second UV set on every primitive, and the triangles the manifest gives', () => {
    const g = glbJson(resolve(ASSETS, manifest.mesh));
    const names = g.nodes.map((n) => n.name);
    expect(names).toContain(manifest.nodes.architecture);
    expect(names).toContain(manifest.nodes.trapStone);
    let tris = 0;
    for (const m of g.meshes) {
      for (const p of m.primitives) {
        expect(p.attributes.TEXCOORD_0).toBeDefined();
        expect(p.attributes.TEXCOORD_1).toBeDefined();
        tris += g.accessors[p.indices].count / 3;
      }
    }
    expect(tris).toBe(manifest.triangles);
  });

  it('ships built ramp_depth_haze.glb (56 verts, 28 tris) and 256x128 RGBA WebP atlas', () => {
    const glbPath = resolve(ASSETS, 'ramp_depth_haze.glb');
    const webpPath = resolve(ASSETS, 'ramp_depth_haze.webp');
    expect(existsSync(glbPath)).toBe(true);
    expect(existsSync(webpPath)).toBe(true);
    const g = glbJson(glbPath);
    expect(g.nodes.map((n) => n.name)).toContain('ramp_depth_haze_merged');
    expect(g.meshes).toHaveLength(1);
    const prim = g.meshes[0].primitives[0];
    expect(prim.attributes.POSITION).toBeDefined();
    expect(prim.attributes.NORMAL).toBeDefined();
    expect(prim.attributes.TEXCOORD_0).toBeDefined();
    expect(prim.attributes.COLOR_0).toBeDefined();
    expect(g.accessors[prim.attributes.POSITION].count).toBe(56);
    expect(g.accessors[prim.indices].count / 3).toBe(28);
    const webpBuf = readFileSync(webpPath);
    expect(webpBuf.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(webpBuf.subarray(8, 12).toString('ascii')).toBe('WEBP');
  });

  it('ships built sand-feather and entrance-daylight GLBs with baked WebP maps (Ruling 538bm)', () => {
    const sandGlb = glbJson(resolve(ASSETS, 'ramp_sand_feather.glb'));
    expect(sandGlb.nodes.map((n) => n.name)).toContain('ramp_sand_feather');
    const sandPrim = sandGlb.meshes[0].primitives[0];
    expect(sandPrim.attributes.POSITION).toBeDefined();
    expect(sandPrim.attributes.NORMAL).toBeDefined();
    expect(sandPrim.attributes.TEXCOORD_0).toBeDefined();
    expect(sandPrim.attributes.COLOR_0).toBeDefined();
    expect(sandGlb.accessors[sandPrim.indices].count / 3).toBe(1752);

    const dayGlb = glbJson(resolve(ASSETS, 'ramp_entrance_daylight.glb'));
    expect(dayGlb.nodes.map((n) => n.name)).toEqual([
      'ramp_entrance_daylight_plane',
      'ramp_entrance_daylight_halo',
    ]);
    expect(dayGlb.accessors[dayGlb.meshes[0].primitives[0].indices].count / 3).toBe(2);
    expect(dayGlb.accessors[dayGlb.meshes[1].primitives[0].indices].count / 3).toBe(6);

    for (const webp of [
      'ramp_sand_feather.webp',
      'ramp_entrance_daylight.webp',
      'ramp_entrance_daylight_halo.webp',
    ]) {
      const buf = readFileSync(resolve(ASSETS, webp));
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }
  });
});
