// Unit tests for the Blade Bridge's made dust-mote card (part bridge.dust-motes, Ruling 538mi item 5): the shipped
// card and map hold what ./geometry.ts and the `dustMote` shader of ./materials.ts made in code, to the number,
// and the motes that carry them read as built, not as a stand-in.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { collectMeshInventory, isDrawnAsStandIn, resolveObjectPartId, syncStandInFlags } from '../../parts/register';
import { madeMoteCardFrom, prepareMadeMoteMap } from '../ramp/dustMoteCard';
import { createSoftMoteGeometry } from '../shared/softMotes';
import {
  BRIDGE_DUST_MOTES_PART_ID,
  BRIDGE_DUST_MOTE_CARD_GLB_URL,
  BRIDGE_DUST_MOTE_CARD_NODE,
  BRIDGE_DUST_MOTE_MAP_URL,
  BRIDGE_MOTE_CORE_GAIN,
  BRIDGE_MOTE_NEAR_FADE_M,
  adoptBridgeDustMoteMade,
  loadBridgeDustMotesAsset,
} from './dustMotesLoader';
import { buildBridgeUnit } from './index';

// pngjs ships no type file; it is asked for by name and given the one shape this test reads.
const { PNG } = createRequire(import.meta.url)('pngjs') as {
  PNG: { sync: { read(file: Buffer): { width: number; height: number; data: Uint8Array } } };
};

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${BRIDGE_DUST_MOTE_CARD_GLB_URL}`);
const MAP = resolve(ROOT, `public${BRIDGE_DUST_MOTE_MAP_URL}`);
/** ./geometry.ts: createSoftMoteGeometry(0.0062). */
const BRIDGE_MOTE_RADIUS = 0.0062;

async function shippedCard(): Promise<THREE.BufferGeometry> {
  const buf = readFileSync(GLB);
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  return madeMoteCardFrom(gltf.scene, BRIDGE_DUST_MOTE_CARD_NODE);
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
  (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, null);
  return shader;
}

/** The bridge unit as the app builds it (no window here: nothing is loaded), and its motes. */
function bridgeMotes(): { unit: ReturnType<typeof buildBridgeUnit>; motes: THREE.InstancedMesh } {
  const unit = buildBridgeUnit({ tier: 'rough' });
  let found: THREE.InstancedMesh | null = null;
  unit.group.traverse((o) => {
    if (o.name === 'bridge_dust_motes') found = o as THREE.InstancedMesh;
  });
  expect(found).not.toBeNull();
  return { unit, motes: found as unknown as THREE.InstancedMesh };
}

describe('src/world/bridge/dustMotesLoader (the made dust-mote card, Ruling 538mi item 5)', () => {
  it('ships one card: the four points, UVs and two triangles the code made', async () => {
    const card = await shippedCard();
    const code = createSoftMoteGeometry(BRIDGE_MOTE_RADIUS);
    expect(card.type).toBe('BufferGeometry');
    // both are float32: the same bits
    expect(Array.from(card.getAttribute('position').array)).toEqual(Array.from(code.getAttribute('position').array));
    expect(Array.from(card.getAttribute('uv').array)).toEqual(Array.from(code.getAttribute('uv').array));
    expect(Array.from(card.getIndex()!.array)).toEqual(Array.from(code.getIndex()!.array));
    expect(card.getAttribute('position').count).toBe(4);
    expect(card.getIndex()!.count).toBe(6);
    // side = radius x 2 x 2.4
    const pos = card.getAttribute('position').array;
    expect(pos[3] - pos[0]).toBeCloseTo(0.02976, 6);
    code.dispose();
  });

  it('ships a 64 x 64 map equal, value for value, to the falloff the bridge shader worked out', () => {
    // the numbers below are the shader's: if a line of it changes, the map must be written again
    const shared = readFileSync(resolve(ROOT, 'src/world/shared/softMotes.ts'), 'utf8');
    const own = readFileSync(resolve(ROOT, 'src/world/bridge/materials.ts'), 'utf8');
    expect(shared).toContain('diffuseColor.a *= exp(-moteR2 * 4.5) * (1.0 - smoothstep(0.55, 1.0, moteR2));');
    expect(own).toContain('diffuseColor.a *= exp(-moteR2 * 2.2) * vBridgeMoteProx;');
    expect(own).toContain('diffuseColor.rgb *= 0.86 + 0.18 * exp(-moteR2 * 10.0);');
    expect(own).toContain('vBridgeMoteProx = smoothstep(1.6, 4.4, -mvPosition.z);');
    expect(BRIDGE_MOTE_NEAR_FADE_M).toEqual([1.6, 4.4]);
    expect(BRIDGE_MOTE_CORE_GAIN).toBeCloseTo(0.86 + 0.18, 9);

    const png = PNG.sync.read(readFileSync(MAP));
    expect([png.width, png.height]).toEqual([64, 64]);
    let different = 0;
    let brightest = 0;
    let dimmest = 255;
    let thickestAtEdge = 0;
    for (let y = 0; y < 64; y++) {
      const my = ((y + 0.5) / 64) * 2 - 1;
      for (let x = 0; x < 64; x++) {
        const mx = ((x + 0.5) / 64) * 2 - 1;
        const r2 = mx * mx + my * my;
        const t = Math.min(1, Math.max(0, (r2 - 0.55) / (1 - 0.55)));
        const alpha = Math.exp(-r2 * 4.5) * (1 - t * t * (3 - 2 * t)) * Math.exp(-r2 * 2.2);
        const gain = 0.86 + 0.18 * Math.exp(-r2 * 10);
        const grey = Math.round((255 * gain) / BRIDGE_MOTE_CORE_GAIN);
        const want = [grey, grey, grey, Math.round(255 * alpha)];
        const i = (y * 64 + x) * 4;
        for (let c = 0; c < 4; c++) if (png.data[i + c] !== want[c]) different++;
        brightest = Math.max(brightest, png.data[i]);
        dimmest = Math.min(dimmest, png.data[i]);
        if (x === 0 || y === 0 || x === 63 || y === 63) thickestAtEdge = Math.max(thickestAtEdge, png.data[i + 3]);
      }
    }
    expect(different).toBe(0);
    // nothing reaches the card's edge, so no square shows
    expect(thickestAtEdge).toBe(0);
    expect(brightest).toBeGreaterThan(250);
    // far from the core the brightness falls to 0.86 of 1.04
    expect(dimmest).toBe(Math.round((255 * 0.86) / 1.04));
  });

  it('reads as a stand-in while the card is made in code, and as built once the made card and map are on', async () => {
    const { unit, motes } = bridgeMotes();
    const material = motes.material as THREE.MeshBasicMaterial;
    expect(motes.geometry.type).toBe('PlaneGeometry');
    expect(resolveObjectPartId(motes)).toBeNull();
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(true);

    const count = motes.count;
    const opacity = material.opacity;
    const colourBefore = material.color.clone();
    const made = { geometry: await shippedCard(), map: loadedMap() };
    adoptBridgeDustMoteMade(motes, made);

    expect(motes.geometry).toBe(made.geometry);
    expect(motes.count).toBe(count);
    expect(material.map).toBe(made.map);
    expect(made.map.colorSpace).toBe(THREE.NoColorSpace);
    expect(made.map.generateMipmaps).toBe(false);
    expect(motes.userData.unit).toBe('bridge');
    expect(resolveObjectPartId(motes)).toBe(BRIDGE_DUST_MOTES_PART_ID);
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(false);

    // the colour is raised by the core gain once, however often the card is put on
    adoptBridgeDustMoteMade(motes, made);
    expect(material.color.r).toBeCloseTo(colourBefore.r * BRIDGE_MOTE_CORE_GAIN, 6);
    expect(material.color.g).toBeCloseTo(colourBefore.g * BRIDGE_MOTE_CORE_GAIN, 6);
    expect(material.color.b).toBeCloseTo(colourBefore.b * BRIDGE_MOTE_CORE_GAIN, 6);
    // what ./materials.ts set stays: see-through, adds light, both faces, writes no depth, the same opacity
    expect(material.transparent).toBe(true);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    expect(material.depthWrite).toBe(false);
    expect(material.side).toBe(THREE.DoubleSide);
    expect(material.opacity).toBe(opacity);

    // the inventory lists the motes under their row, with no flagged mesh, drawn or not
    syncStandInFlags(unit.group);
    for (const shown of [false, true]) {
      motes.visible = shown;
      const row = collectMeshInventory(unit.group).find((r) => r.resolvedPartId === BRIDGE_DUST_MOTES_PART_ID);
      expect(row?.meshCount).toBe(1);
      expect(row?.visibleCount).toBe(shown ? 1 : 0);
      expect(row?.standInCount).toBe(0);
      expect(row?.visibleStandInCount).toBe(0);
      expect(row?.isStandIn).toBe(false);
    }
    made.geometry.dispose();
    made.map.dispose();
    unit.dispose();
  });

  it('keeps the card facing the eye and fading near it, and takes the falloff out of the shader', async () => {
    const { unit, motes } = bridgeMotes();
    const material = motes.material as THREE.MeshBasicMaterial;
    const before = compiled(material);
    const keyBefore = material.customProgramCacheKey();
    expect(before.fragmentShader).toContain('exp(-moteR2 * 4.5)');
    expect(before.fragmentShader).toContain('exp(-moteR2 * 2.2)');

    const made = { geometry: await shippedCard(), map: loadedMap() };
    adoptBridgeDustMoteMade(motes, made);
    const after = compiled(material);

    // no falloff is worked out any more: the map does it
    expect(after.fragmentShader).not.toContain('moteR2');
    expect(after.fragmentShader).not.toContain('exp(');
    expect(after.vertexShader).not.toContain('vMoteUv');
    // the stock fragment shader plus the one line of the near fade
    const stock = THREE.ShaderLib.basic.fragmentShader;
    const added = after.fragmentShader.replace(/\s+/g, ' ').length - stock.replace(/\s+/g, ' ').length;
    expect(after.fragmentShader).toContain('diffuseColor.a *= vBridgeMoteProx;');
    expect(added).toBeLessThan(80);
    // the vertex code that turns the card to the eye is the same as before, and so is the near fade
    const turn = (src: string): string =>
      src
        .slice(src.indexOf('vec4 moteCentre'), src.indexOf('gl_Position = projectionMatrix * mvPosition;'))
        .replace(/\s+/g, ' ');
    expect(turn(after.vertexShader)).toBe(turn(before.vertexShader));
    expect(turn(after.vertexShader)).toContain('mvPosition.xy += position.xy * moteScale;');
    expect(after.vertexShader).toContain('vBridgeMoteProx = smoothstep(1.6, 4.4, -mvPosition.z);');
    expect(before.vertexShader).toContain('vBridgeMoteProx = smoothstep(1.6, 4.4, -mvPosition.z);');
    // its own program
    expect(material.customProgramCacheKey()).not.toBe(keyBefore);
    made.geometry.dispose();
    made.map.dispose();
    unit.dispose();
  });

  it('leaves the card made in code standing where the files cannot load', async () => {
    const { unit, motes } = bridgeMotes();
    const geometry = motes.geometry;
    const material = motes.material as THREE.MeshBasicMaterial;
    const colour = material.color.clone();
    // no window and no server here: both reads fail
    expect(await loadBridgeDustMotesAsset(motes, () => false)).toBeNull();
    expect(motes.geometry).toBe(geometry);
    expect(material.map).toBeNull();
    expect(material.color.equals(colour)).toBe(true);
    expect(resolveObjectPartId(motes)).toBeNull();
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(true);
    unit.dispose();
  });

  it('is hooked into the room once, and its files are in the part row and in ASSETS.md', () => {
    const index = readFileSync(resolve(ROOT, 'src/world/bridge/index.ts'), 'utf8');
    expect(index.split('loadBridgeDustMotesAsset(geom.dustMotes, () => disposed)').length - 1).toBe(1);

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<string, { parts: { id: string; unit: string; state: string; method: string; script?: string; files: { path: string; sha256: string; bytes: number }[] }[] }>;
    };
    const row = parts.units.bridge.parts.find((p) => p.id === BRIDGE_DUST_MOTES_PART_ID);
    expect(row?.unit).toBe('bridge');
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.script).toBe('pipeline/bridge/build_dust_motes.py');
    expect(row?.files.map((f) => f.path)).toEqual([
      `public${BRIDGE_DUST_MOTE_CARD_GLB_URL}`,
      `public${BRIDGE_DUST_MOTE_MAP_URL}`,
    ]);
    const assets = readFileSync(resolve(ROOT, 'ASSETS.md'), 'utf8');
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
      expect(assets).toContain(`\`${f.path}\``);
    }
  });
});
