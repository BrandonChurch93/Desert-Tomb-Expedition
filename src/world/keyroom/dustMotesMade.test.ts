// The Key Room's made dust-mote card (part `keyroom.dust-motes`, Ruling 538mj item 4).
// The card and map are written by King 7's pipeline/ramp/build_dust_motes.py and put on by King 7's loader
// (../ramp/dustMoteCard.ts, tested value for value in ../ramp/dustMoteCard.test.ts). This file proves the Key
// Room's own pair, its part row, and that the room's motes stop reading as a stand-in once the pair is on.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import {
  MADE_MOTE_CORE_GAIN,
  RAMP_DUST_MOTE_MAP_URL,
  madeMoteCardFrom,
  prepareMadeMoteMap,
} from '../ramp/dustMoteCard';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { KEYROOM_BUILT_ASSETS } from './assetManifest';
import {
  KEYROOM_DUST_MOTES_PART_ID,
  KEYROOM_DUST_MOTE_CARD_GLB_URL,
  KEYROOM_DUST_MOTE_CARD_NODE,
  KEYROOM_DUST_MOTE_CARD_RADIUS_M,
  KEYROOM_DUST_MOTE_MAP_URL,
  adoptKeyroomDustMoteMade,
} from './dustMotesMade';
import { buildKeyroomUnit } from './index';
import { KEYROOM_TIER_CONFIG } from './spec';

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${KEYROOM_DUST_MOTE_CARD_GLB_URL}`);
const MAP = resolve(ROOT, `public${KEYROOM_DUST_MOTE_MAP_URL}`);

async function shippedCard(): Promise<THREE.BufferGeometry> {
  const buf = readFileSync(GLB);
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  return madeMoteCardFrom(gltf.scene, KEYROOM_DUST_MOTE_CARD_NODE);
}

function loadedMap(): THREE.Texture {
  return prepareMadeMoteMap(new THREE.Texture({ width: 64, height: 64 } as unknown as HTMLImageElement));
}

function roomMotes(unit: ReturnType<typeof buildKeyroomUnit>): THREE.InstancedMesh {
  const found = unit.group.getObjectByName('keyroom_dust_motes');
  expect(found).toBeInstanceOf(THREE.InstancedMesh);
  return found as THREE.InstancedMesh;
}

describe('src/world/keyroom/dustMotesMade (the made dust-mote card, Ruling 538mj item 4)', () => {
  it('ships one card: the four points, UVs and two triangles the code made', async () => {
    const card = await shippedCard();
    const code = createSoftMoteGeometry(KEYROOM_DUST_MOTE_CARD_RADIUS_M);
    expect(card.type).toBe('BufferGeometry');
    expect(code.type).toBe('PlaneGeometry');
    expect(card.getAttribute('position').count).toBe(4);
    expect(card.getIndex()?.count).toBe(6);
    expect(Array.from(card.getAttribute('position').array)).toEqual(Array.from(code.getAttribute('position').array));
    expect(Array.from(card.getAttribute('uv').array)).toEqual(Array.from(code.getAttribute('uv').array));
    expect(Array.from(card.getIndex()!.array)).toEqual(Array.from(code.getIndex()!.array));
    // side = radius x 2 x 2.4
    card.computeBoundingBox();
    expect(card.boundingBox!.max.x - card.boundingBox!.min.x).toBeCloseTo(4.8, 6);
    expect(card.boundingBox!.max.y - card.boundingBox!.min.y).toBeCloseTo(4.8, 6);
    code.dispose();
    card.dispose();
  });

  it('ships the same falloff map, byte for byte, as the ramp (whose test compares every texel with the shader)', () => {
    const mine = readFileSync(MAP);
    const ramps = readFileSync(resolve(ROOT, `public${RAMP_DUST_MOTE_MAP_URL}`));
    expect(mine.equals(ramps)).toBe(true);
  });

  it('reads as a stand-in while the card is made in code, and as built once the made card and map are on', async () => {
    // no window here, so the room loads nothing: the card made in code stands and stays counted as a stand-in
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const motes = roomMotes(unit);
    const material = motes.material as THREE.MeshBasicMaterial;
    expect(motes.geometry.type).toBe('PlaneGeometry');
    expect(motes.count).toBe(KEYROOM_TIER_CONFIG.rough.dustMoteCount);
    expect(resolveObjectPartId(motes)).toBeNull();
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(true);

    const colourBefore = material.color.clone();
    const opacityBefore = material.opacity;
    const unitBefore = motes.userData.unit;
    const made = { geometry: await shippedCard(), map: loadedMap() };
    adoptKeyroomDustMoteMade(motes, made);

    expect(motes.geometry).toBe(made.geometry);
    expect(motes.geometry.type).toBe('BufferGeometry');
    expect(motes.count).toBe(KEYROOM_TIER_CONFIG.rough.dustMoteCount);
    expect(material.map).toBe(made.map);
    expect(made.map.colorSpace).toBe(THREE.NoColorSpace);
    expect(motes.userData.unit).toBe(unitBefore);
    expect(motes.userData.isStandIn).toBe(false);
    expect(resolveObjectPartId(motes)).toBe(KEYROOM_DUST_MOTES_PART_ID);
    expect(isDrawnAsStandIn(motes, resolveObjectPartId(motes))).toBe(false);

    // same look: the colour is raised by the core gain once, however often the card is put on
    adoptKeyroomDustMoteMade(motes, made);
    expect(material.color.r).toBeCloseTo(colourBefore.r * MADE_MOTE_CORE_GAIN, 6);
    expect(material.color.g).toBeCloseTo(colourBefore.g * MADE_MOTE_CORE_GAIN, 6);
    expect(material.color.b).toBeCloseTo(colourBefore.b * MADE_MOTE_CORE_GAIN, 6);
    // what softMotes.ts set stays: see-through, adds light, both faces, writes no depth
    expect(material.opacity).toBe(opacityBefore);
    expect(material.transparent).toBe(true);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    expect(material.depthWrite).toBe(false);
    expect(material.side).toBe(THREE.DoubleSide);

    unit.dispose();
    made.geometry.dispose();
    made.map.dispose();
  });

  it('draws the one card once per mote on every tier', () => {
    for (const tier of ['rough', 'preview', 'film'] as const) {
      const unit = buildKeyroomUnit({ seed: 1, tier });
      expect(roomMotes(unit).count).toBe(KEYROOM_TIER_CONFIG[tier].dustMoteCount);
      unit.dispose();
    }
    expect([
      KEYROOM_TIER_CONFIG.rough.dustMoteCount,
      KEYROOM_TIER_CONFIG.preview.dustMoteCount,
      KEYROOM_TIER_CONFIG.film.dustMoteCount,
    ]).toEqual([64, 96, 128]);
  });

  it('is loaded with the room and listed in the part row and the room manifest', () => {
    const index = readFileSync(resolve(ROOT, 'src/world/keyroom/index.ts'), 'utf8');
    expect(index).toContain('readMadeFile(() => loadKeyroomDustMoteMade(), madeRead).catch(');
    expect(index).toContain('adoptKeyroomDustMoteMade(built.dustMotesMesh, dustMoteMade);');

    expect(KEYROOM_BUILT_ASSETS[KEYROOM_DUST_MOTES_PART_ID]).toEqual([
      KEYROOM_DUST_MOTE_CARD_GLB_URL,
      KEYROOM_DUST_MOTE_MAP_URL,
    ]);

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<
        string,
        { parts: { id: string; state: string; method: string; script?: string; files: { path: string; sha256: string; bytes: number }[] }[] }
      >;
    };
    const row = parts.units.keyroom.parts.find((p) => p.id === KEYROOM_DUST_MOTES_PART_ID);
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.script).toBe('pipeline/ramp/build_dust_motes.py');
    expect(row?.files.map((f) => f.path)).toEqual([
      `public${KEYROOM_DUST_MOTE_CARD_GLB_URL}`,
      `public${KEYROOM_DUST_MOTE_MAP_URL}`,
    ]);
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
    }
  });
});
