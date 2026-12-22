// The Entry Ramp's batched flame (`ramp_flame_brazier_batched`, part ramp.braziers-and-fire-bowls) is drawn from
// the made tongue ramp_brazier_flame.glb. The join of its layers used to drop the file's UV set, so the lit
// flame was counted as a stand-in though it is a made model (Ruling 538mi item 4, lead order 2:33 PM Dec 21).
// These tests hold the UV set through the join, and keep the tongue shaped in code counted as a stand-in.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { createRampFlames, RAMP_FLAME_LAYERS } from './flame';

const PART_ID = 'ramp.braziers-and-fire-bowls';
const GLB = resolve(__dirname, '../../../public/assets/ramp/ramp_brazier_flame.glb');
const SPEC = [{ name: 'brazier', position: [1.85, 0.33, -5.4] as const, width: 1.12, height: 0.88 }];

/** Reads the made tongue straight from the shipped file: points, normals, UV set and triangles. */
function madeTongue(): THREE.BufferGeometry {
  const file = readFileSync(GLB);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8'));
  const bin = file.subarray(20 + jsonLength + 8);
  const read = (index: number): { values: number[]; size: number } => {
    const acc = gltf.accessors[index];
    const view = gltf.bufferViews[acc.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type as 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4'];
    const at = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const values: number[] = [];
    for (let i = 0; i < acc.count * size; i++) {
      if (acc.componentType === 5126) values.push(bin.readFloatLE(at + i * 4));
      else if (acc.componentType === 5123) values.push(bin.readUInt16LE(at + i * 2));
      else if (acc.componentType === 5125) values.push(bin.readUInt32LE(at + i * 4));
      else throw new Error(`component type ${acc.componentType} is not read here`);
    }
    return { values, size };
  };
  const prim = gltf.meshes[0].primitives[0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(read(prim.attributes.POSITION).values, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(read(prim.attributes.NORMAL).values, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(read(prim.attributes.TEXCOORD_0).values, 2));
  geo.setIndex(read(prim.indices).values);
  return geo;
}

function batchedMesh(rig: ReturnType<typeof createRampFlames>): THREE.InstancedMesh {
  const mesh = rig.group.getObjectByName('ramp_flame_brazier_batched');
  expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
  return mesh as THREE.InstancedMesh;
}

/** A map as the browser holds it once the shared flame picture has loaded (not a map drawn in code). */
function loadedMap(): THREE.Texture {
  return new THREE.Texture({ width: 256, height: 256 } as unknown as HTMLImageElement);
}

describe('ramp batched flame: the made tongue keeps its UV set (part ramp.braziers-and-fire-bowls)', () => {
  it('carries the file\'s UV set through the join, layer by layer, value for value', () => {
    const made = madeTongue();
    const madeUv = made.getAttribute('uv') as THREE.BufferAttribute;
    const madeCount = (made.getAttribute('position') as THREE.BufferAttribute).count;
    expect(madeUv.count).toBe(madeCount);

    const rig = createRampFlames(SPEC, 7, made);
    const geo = batchedMesh(rig).geometry;
    expect(geo.type).toBe('BufferGeometry');
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    expect(pos.count).toBe(madeCount * RAMP_FLAME_LAYERS.length);
    expect(uv).toBeDefined();
    expect(uv.itemSize).toBe(2);
    expect(uv.count).toBe(pos.count);
    let different = 0;
    for (let layer = 0; layer < RAMP_FLAME_LAYERS.length; layer++) {
      for (let v = 0; v < madeCount; v++) {
        const at = layer * madeCount + v;
        if (uv.getX(at) !== madeUv.getX(v) || uv.getY(at) !== madeUv.getY(v)) different++;
      }
    }
    expect(different).toBe(0);
    rig.dispose();
    made.dispose();
  });

  it('reads as the made model once the shared flame map has loaded: not a stand-in', () => {
    const made = madeTongue();
    const rig = createRampFlames(SPEC, 7, made);
    const mesh = batchedMesh(rig);
    const mat = mesh.material as THREE.ShaderMaterial;
    mat.uniforms.uFlameMap.value = loadedMap();
    expect(resolveObjectPartId(mesh)).toBe(PART_ID);
    expect(isDrawnAsStandIn(mesh, PART_ID)).toBe(false);
    rig.dispose();
    made.dispose();
  });

  it('keeps the tongue shaped in code counted as a stand-in (no made file: the failed-load case)', () => {
    const rig = createRampFlames(SPEC, 7);
    const mesh = batchedMesh(rig);
    const mat = mesh.material as THREE.ShaderMaterial;
    mat.uniforms.uFlameMap.value = loadedMap();
    expect(mesh.geometry.getAttribute('uv')).toBeUndefined();
    expect(isDrawnAsStandIn(mesh, PART_ID)).toBe(true);
    rig.dispose();
  });

  it('leaves the flame\'s shader as it was: the UV set is carried, not drawn with', () => {
    const made = madeTongue();
    const withMade = createRampFlames(SPEC, 7, made);
    const inCode = createRampFlames(SPEC, 7);
    const a = batchedMesh(withMade).material as THREE.ShaderMaterial;
    const b = batchedMesh(inCode).material as THREE.ShaderMaterial;
    expect(a.vertexShader).toBe(b.vertexShader);
    expect(a.fragmentShader).toBe(b.fragmentShader);
    expect(a.vertexShader).not.toMatch(/\buv\b/);
    withMade.dispose();
    inCode.dispose();
    made.dispose();
  });
});
