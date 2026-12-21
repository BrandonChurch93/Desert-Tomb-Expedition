// Unit tests for the Entry Ramp's made dust-mote card (part ramp.dust-motes, Ruling 538mi item 5):
// the shipped card and map hold what ../shared/softMotes.ts made in code, to the number, and the motes that
// carry them read as built, not as a stand-in.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { createSoftMoteGeometry, softenMoteMaterial } from '../shared/softMotes';
import {
  MADE_MOTE_CORE_GAIN,
  RAMP_DUST_MOTES_PART_ID,
  RAMP_DUST_MOTE_CARD_GLB_URL,
  RAMP_DUST_MOTE_CARD_NODE,
  RAMP_DUST_MOTE_MAP_URL,
  adoptMadeMoteCard,
  adoptRampDustMoteMade,
  madeMoteCardFrom,
  prepareMadeMoteMap,
} from './dustMoteCard';
import { buildRampUnit } from './index';

// pngjs ships no type file; the tools use it from plain .mjs. Here it is asked for by name and given the one
// shape this test reads (8-bit RGBA, row by row from the top).
const { PNG } = createRequire(import.meta.url)('pngjs') as {
  PNG: { sync: { read(file: Buffer): { width: number; height: number; data: Uint8Array } } };
};

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${RAMP_DUST_MOTE_CARD_GLB_URL}`);
const MAP = resolve(ROOT, `public${RAMP_DUST_MOTE_MAP_URL}`);
/** src/world/ramp/geometry.ts: createSoftMoteGeometry(0.0058). */
const RAMP_MOTE_RADIUS = 0.0058;

interface Glb {
  json: {
    nodes: { name: string; mesh?: number }[];
    meshes: { name: string; primitives: { attributes: Record<string, number>; indices: number }[] }[];
    accessors: { bufferView: number; componentType: number; count: number; type: string }[];
    bufferViews: { byteOffset: number; byteLength: number }[];
  };
  bin: Buffer;
}

function readGlb(path: string): Glb {
  const buf = readFileSync(path);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  return { json, bin: buf.subarray(binStart, binStart + buf.readUInt32LE(20 + jsonLen)) };
}

function accessorValues(glb: Glb, index: number): number[] {
  const acc = glb.json.accessors[index];
  const view = glb.json.bufferViews[acc.bufferView];
  const per = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type] ?? 1;
  const out: number[] = [];
  for (let i = 0; i < acc.count * per; i++) {
    out.push(
      acc.componentType === 5126
        ? glb.bin.readFloatLE(view.byteOffset + i * 4)
        : glb.bin.readUInt16LE(view.byteOffset + i * 2),
    );
  }
  return out;
}

function madeCard(): THREE.BufferGeometry {
  const glb = readGlb(GLB);
  const prim = glb.json.meshes[0].primitives[0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(accessorValues(glb, prim.attributes.POSITION), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(accessorValues(glb, prim.attributes.NORMAL), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(accessorValues(glb, prim.attributes.TEXCOORD_0), 2));
  g.setIndex(accessorValues(glb, prim.indices));
  return g;
}

function loadedMap(): THREE.Texture {
  return prepareMadeMoteMap(new THREE.Texture({ width: 64, height: 64 } as unknown as HTMLImageElement));
}

/** The shader text of a material after its own `onBeforeCompile`, from the stock basic-material chunks. */
function compiled(material: THREE.Material): { vertexShader: string; fragmentShader: string } {
  const shader = {
    vertexShader: THREE.ShaderLib.basic.vertexShader,
    fragmentShader: THREE.ShaderLib.basic.fragmentShader,
  };
  (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
  return shader;
}

describe('src/world/ramp/dustMoteCard (the made dust-mote card, Ruling 538mi)', () => {
  it('ships one card: the four points, UVs and two triangles the code made', () => {
    const glb = readGlb(GLB);
    expect(glb.json.nodes.map((n) => n.name)).toEqual([RAMP_DUST_MOTE_CARD_NODE]);
    expect(glb.json.meshes).toHaveLength(1);
    const prim = glb.json.meshes[0].primitives[0];
    expect(Object.keys(prim.attributes).sort()).toEqual(['NORMAL', 'POSITION', 'TEXCOORD_0']);

    const code = createSoftMoteGeometry(RAMP_MOTE_RADIUS);
    const pos = accessorValues(glb, prim.attributes.POSITION);
    const want = Array.from(code.getAttribute('position').array as Float32Array);
    expect(pos).toHaveLength(4 * 3);
    // both are float32: the same bits
    expect(pos).toEqual(want);
    expect(accessorValues(glb, prim.attributes.NORMAL)).toEqual(Array.from(code.getAttribute('normal').array));
    expect(accessorValues(glb, prim.attributes.TEXCOORD_0)).toEqual(Array.from(code.getAttribute('uv').array));
    expect(accessorValues(glb, prim.indices)).toEqual(Array.from(code.getIndex()!.array));
    // side = radius x 2 x 2.4
    expect(pos[3] - pos[0]).toBeCloseTo(0.02784, 6);
    code.dispose();
  });

  it('ships a 64 x 64 map equal, value for value, to the falloff the shader worked out', () => {
    const png = PNG.sync.read(readFileSync(MAP));
    expect([png.width, png.height]).toEqual([64, 64]);
    let different = 0;
    let brightest = 0;
    let thickestAtEdge = 0;
    for (let y = 0; y < 64; y++) {
      const my = ((y + 0.5) / 64) * 2 - 1;
      for (let x = 0; x < 64; x++) {
        const mx = ((x + 0.5) / 64) * 2 - 1;
        const r2 = mx * mx + my * my;
        const t = Math.min(1, Math.max(0, (r2 - 0.55) / (1 - 0.55)));
        const alpha = Math.exp(-r2 * 4.5) * (1 - t * t * (3 - 2 * t));
        const gain = 1 + 0.6 * Math.exp(-r2 * 16);
        const grey = Math.round((255 * gain) / MADE_MOTE_CORE_GAIN);
        const want = [grey, grey, grey, Math.round(255 * alpha)];
        const i = (y * 64 + x) * 4;
        for (let c = 0; c < 4; c++) if (png.data[i + c] !== want[c]) different++;
        brightest = Math.max(brightest, png.data[i]);
        if (x === 0 || y === 0 || x === 63 || y === 63) thickestAtEdge = Math.max(thickestAtEdge, png.data[i + 3]);
      }
    }
    expect(different).toBe(0);
    // nothing reaches the card's edge, so no square shows
    expect(thickestAtEdge).toBe(0);
    expect(brightest).toBeGreaterThan(250);
  });

  it('reads as a stand-in while the card is made in code, and as built once the made card and map are on', () => {
    const material = softenMoteMaterial(new THREE.MeshBasicMaterial({ color: 0xe4b668, opacity: 0.14 }));
    const motes = new THREE.InstancedMesh(createSoftMoteGeometry(RAMP_MOTE_RADIUS), material, 4);
    motes.name = 'ramp_dust_motes';
    motes.userData = { unit: 'ramp', areaId: '3' };
    expect(resolveObjectPartId(motes)).toBeNull();
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(true);

    const colourBefore = material.color.clone();
    const made = { geometry: madeCard(), map: loadedMap() };
    adoptRampDustMoteMade(motes, made);

    expect(motes.geometry).toBe(made.geometry);
    expect(motes.geometry.type).toBe('BufferGeometry');
    expect(motes.geometry.getAttribute('position').count).toBe(4);
    expect(motes.geometry.getAttribute('uv').count).toBe(4);
    expect(motes.count).toBe(4);
    expect(material.map).toBe(made.map);
    expect(made.map.colorSpace).toBe(THREE.NoColorSpace);
    expect(made.map.generateMipmaps).toBe(false);
    expect(made.map.minFilter).toBe(THREE.LinearFilter);
    expect(motes.userData.unit).toBe('ramp');
    expect(resolveObjectPartId(motes)).toBe(RAMP_DUST_MOTES_PART_ID);
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(false);

    // the colour is raised by the core gain once, however often the card is put on
    expect(material.color.r).toBeCloseTo(colourBefore.r * MADE_MOTE_CORE_GAIN, 6);
    adoptRampDustMoteMade(motes, made);
    expect(material.color.r).toBeCloseTo(colourBefore.r * MADE_MOTE_CORE_GAIN, 6);
    expect(material.color.g).toBeCloseTo(colourBefore.g * MADE_MOTE_CORE_GAIN, 6);
    expect(material.color.b).toBeCloseTo(colourBefore.b * MADE_MOTE_CORE_GAIN, 6);
    // what softMotes.ts set stays: see-through, adds light, both faces, writes no depth
    expect(material.transparent).toBe(true);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    expect(material.depthWrite).toBe(false);
    expect(material.side).toBe(THREE.DoubleSide);
    expect(material.opacity).toBeCloseTo(0.14, 6);
  });

  it('keeps the card facing the eye and takes the falloff out of the shader', () => {
    const soft = softenMoteMaterial(new THREE.MeshBasicMaterial());
    const before = compiled(soft);
    expect(before.fragmentShader).toContain('exp(-moteR2 * 4.5)');

    const material = softenMoteMaterial(new THREE.MeshBasicMaterial());
    const motes = new THREE.InstancedMesh(createSoftMoteGeometry(RAMP_MOTE_RADIUS), material, 1);
    adoptMadeMoteCard(motes, { geometry: madeCard(), map: loadedMap() }, 'some.other-room-motes');
    const after = compiled(material);

    // the fragment shader is the stock one: the map does the work
    expect(after.fragmentShader).toBe(THREE.ShaderLib.basic.fragmentShader);
    expect(after.fragmentShader).not.toContain('moteR2');
    // the vertex code that turns the card to the eye is the same as before, less the line the falloff needed
    const turn = (src: string): string =>
      src
        .slice(src.indexOf('vec4 moteCentre'), src.indexOf('gl_Position = projectionMatrix * mvPosition;'))
        .replace(/\s+/g, ' ');
    expect(turn(after.vertexShader)).toBe(turn(before.vertexShader));
    expect(turn(after.vertexShader)).toContain('mvPosition.xy += position.xy * moteScale;');
    expect(after.vertexShader).not.toContain('vMoteUv');
    // its own program, one for every room that uses a made card
    expect(material.customProgramCacheKey()).not.toBe(soft.customProgramCacheKey());
    // the room's own row id is written on the motes (the register answers only for rows it holds)
    expect(motes.userData.partId).toBe('some.other-room-motes');
  });

  it('finds the card in a loaded file by name and refuses a file without it', () => {
    const scene = new THREE.Group();
    const other = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    other.name = 'something_else';
    scene.add(other);
    expect(() => madeMoteCardFrom(scene, RAMP_DUST_MOTE_CARD_NODE)).toThrow(/no mesh named/);
    const bare = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    bare.name = RAMP_DUST_MOTE_CARD_NODE;
    scene.add(bare);
    expect(() => madeMoteCardFrom(scene, RAMP_DUST_MOTE_CARD_NODE)).toThrow(/no points or no UVs/);
    scene.remove(bare);
    const card = new THREE.Mesh(madeCard(), new THREE.MeshBasicMaterial());
    card.name = RAMP_DUST_MOTE_CARD_NODE;
    scene.add(card);
    expect(madeMoteCardFrom(scene, RAMP_DUST_MOTE_CARD_NODE)).toBe(card.geometry);
  });

  it('takes the card out of the shipped file as the real GLTF loader hands it over', async () => {
    const buf = readFileSync(GLB);
    const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
    // the loader gives the scene the name first, so the mesh comes back as <node>_1 with the file's name beside it
    const names: string[] = [];
    gltf.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) names.push(`${o.name}|${String(o.userData.name)}`);
    });
    expect(names).toEqual([`${RAMP_DUST_MOTE_CARD_NODE}_1|${RAMP_DUST_MOTE_CARD_NODE}`]);
    const card = madeMoteCardFrom(gltf.scene, RAMP_DUST_MOTE_CARD_NODE);
    expect(card.type).toBe('BufferGeometry');
    expect(Array.from(card.getAttribute('position').array)).toEqual(Array.from(madeCard().getAttribute('position').array));
    expect(Array.from(card.getAttribute('uv').array)).toEqual(Array.from(madeCard().getAttribute('uv').array));
    expect(card.getIndex()?.count).toBe(6);
  });

  it('leaves the card made in code standing where the files cannot load, and lists the files in the part row', () => {
    // no window here, so the ramp loads nothing: the staging card stays and stays counted as a stand-in
    const unit = buildRampUnit({ tier: 'rough' });
    let motes: THREE.InstancedMesh | null = null;
    unit.group.traverse((o) => {
      if (o.name === 'ramp_dust_motes') motes = o as THREE.InstancedMesh;
    });
    const staging = motes as THREE.InstancedMesh | null;
    expect(staging).not.toBeNull();
    expect(staging!.geometry.type).toBe('PlaneGeometry');
    expect(isDrawnAsStandIn(staging!, resolveObjectPartId(staging!))).toBe(true);
    unit.dispose();

    const index = readFileSync(resolve(ROOT, 'src/world/ramp/index.ts'), 'utf8');
    expect(index).toContain('loadRampDustMoteMade().catch(() => null)');
    expect(index).toContain('adoptRampDustMoteMade(geom.dustMotes, loadedMote);');

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<string, { parts: { id: string; state: string; method: string; files: { path: string; sha256: string; bytes: number }[] }[] }>;
    };
    const row = parts.units.ramp.parts.find((p) => p.id === RAMP_DUST_MOTES_PART_ID);
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.files.map((f) => f.path)).toEqual([
      `public${RAMP_DUST_MOTE_CARD_GLB_URL}`,
      `public${RAMP_DUST_MOTE_MAP_URL}`,
    ]);
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
    }
  });
});
