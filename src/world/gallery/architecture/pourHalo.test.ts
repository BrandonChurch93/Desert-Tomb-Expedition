// Gallery Hall polish on Merge 173. Guards for ./pourHalo: the warm mist round the sand pour is one small mesh that
// fetches nothing, stands only between the sand cone and the far curtain, shows no edge of a card, is drawn with the
// hall's made floor-mist map (so it is no stand-in), and is not drawn at all while no torch burns.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../../parts/register';
import { GALLERY_SAND_CONE } from '../spec';
import {
  createPourHalo,
  createPourHaloGeometry,
  POUR_HALO,
  pourHaloEnvelope,
  pourHaloMistFromAir,
  pourHaloNearFade,
  type PourHaloKind,
} from './pourHalo';

const KINDS: readonly PourHaloKind[] = ['veil', 'sheet'];
/** The hall (world/layout.json, area 7) and the far curtain that closes the dark end (../polish.ts). */
const HALL = { halfX: 4.4, zNear: -70.2, zFar: -104.5, floorY: -3.5, curtainZ: -96.0 };
/** No card of the halo stands higher than this above the floor (m): it is a mist of the floor, not of the roof. */
const HIGHEST_M = 4.5;

/** A picture as the loader hands one over: it has a size, so the parts register takes it for a loaded image. */
const loadedMap = (): THREE.Texture => {
  const tex = new THREE.Texture();
  (tex as unknown as { image: unknown }).image = { width: 1024, height: 488 };
  return tex;
};

const STRIP = [0.384765625, 0.8565573770491803, 0.1875, 0.06557377049180328];

describe('the warm mist round the sand pour: what it is made of', () => {
  it('is one mesh of 5 cards and 10 triangles, with points, map coordinates and what each card is', () => {
    const rig = createPourHalo({ density: loadedMap(), densityAt: STRIP });
    expect(rig.mesh).toBeInstanceOf(THREE.Mesh);
    expect(rig.mesh.name).toBe(POUR_HALO.name);
    expect(rig.mesh.children).toHaveLength(0);
    expect(POUR_HALO.cards).toHaveLength(5);
    expect(rig.triangles).toBe(10);
    const g = rig.mesh.geometry;
    expect(g.type).toBe('BufferGeometry');
    expect(g.getIndex()!.count / 3).toBe(10);
    expect(g.getAttribute('position').count).toBe(20);
    expect(g.getAttribute('uv').count).toBe(20);
    expect(g.getAttribute('aCard').count).toBe(20);
    rig.dispose();
  });

  it('adds light only: it writes no depth, hides nothing and is drawn with the rest of the floor mist', () => {
    const rig = createPourHalo({ density: loadedMap(), densityAt: STRIP });
    const m = rig.mesh.material as THREE.ShaderMaterial;
    expect(m.blending).toBe(THREE.AdditiveBlending);
    expect(m.transparent).toBe(true);
    expect(m.depthWrite).toBe(false);
    expect(m.depthTest).toBe(true);
    expect(rig.mesh.renderOrder).toBe(7);
    rig.dispose();
  });

  it('fetches nothing and makes no picture of its own: the only map is the one handed in', () => {
    const map = loadedMap();
    const rig = createPourHalo({ density: map, densityAt: STRIP });
    const uniforms = (rig.mesh.material as THREE.ShaderMaterial).uniforms;
    const textures = Object.values(uniforms).filter((u) => u.value instanceof THREE.Texture);
    expect(textures).toHaveLength(1);
    expect(uniforms.uDensity!.value).toBe(map);
    expect((uniforms.uDensityAt!.value as THREE.Vector4).toArray()).toEqual(STRIP);
    // the code as it runs, its notes left out (they name the made map the halo is handed)
    const source = readFileSync(fileURLToPath(new URL('./pourHalo.ts', import.meta.url)), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(source.length).toBeGreaterThan(2000);
    expect(source).not.toMatch(/TextureLoader|GLTFLoader|fetch\(|DataTexture|CanvasTexture|\.png|\.glb|\.webp/);
    rig.dispose();
  });

  it('is more of the made floor mist (parts row gallery.floor-mist) and, drawn with its map, is no stand-in', () => {
    const rig = createPourHalo({ density: loadedMap(), densityAt: STRIP });
    const partId = resolveObjectPartId(rig.mesh);
    expect(partId).toBe('gallery.floor-mist');
    expect(isDrawnAsStandIn(rig.mesh, partId)).toBe(false);
    rig.dispose();
  });
});

describe('the warm mist round the sand pour: where it stands', () => {
  const geometry = createPourHaloGeometry();
  const pos = geometry.getAttribute('position');

  it('stays inside the hall, low over the floor, and in front of the far curtain', () => {
    for (let k = 0; k < pos.count; k++) {
      expect(Math.abs(pos.getX(k))).toBeLessThanOrEqual(HALL.halfX);
      expect(pos.getY(k)).toBeGreaterThanOrEqual(HALL.floorY);
      expect(pos.getY(k)).toBeLessThanOrEqual(HALL.floorY + HIGHEST_M);
      expect(pos.getZ(k)).toBeLessThan(HALL.zNear);
      expect(pos.getZ(k)).toBeGreaterThan(HALL.curtainZ);
      expect(HALL.curtainZ).toBeGreaterThan(HALL.zFar);
    }
  });

  it('stands its veils behind the sand cone, towards the dark doorway, the farther the fainter and the wider', () => {
    const veils = POUR_HALO.cards.filter((c) => c.kind === 'veil' && c.z < GALLERY_SAND_CONE.centre[2]);
    expect(veils).toHaveLength(3);
    veils.forEach((c, k) => {
      expect(c.x).toBe(GALLERY_SAND_CONE.centre[0]);
      expect(c.z).toBeLessThan(GALLERY_SAND_CONE.centre[2] - GALLERY_SAND_CONE.radius);
      if (k > 0) {
        expect(c.z).toBeLessThan(veils[k - 1]!.z);
        expect(c.gain).toBeLessThan(veils[k - 1]!.gain);
        expect(c.width).toBeGreaterThan(veils[k - 1]!.width);
      }
    });
  });

  it('stands one low veil before the cone, over the mid-aisle floor: the lowest and the faintest of the veils', () => {
    const veils = POUR_HALO.cards.filter((c) => c.kind === 'veil');
    const before = veils.filter((c) => c.z > GALLERY_SAND_CONE.centre[2]);
    expect(before).toHaveLength(1);
    const b = before[0]!;
    expect(b.x).toBe(GALLERY_SAND_CONE.centre[0]);
    expect(b.z - GALLERY_SAND_CONE.centre[2]).toBeGreaterThan(1);
    expect(b.z - GALLERY_SAND_CONE.centre[2]).toBeLessThan(5);
    for (const c of veils) {
      if (c === b) continue;
      expect(b.reach).toBeLessThan(c.reach);
      expect(b.gain).toBeLessThan(c.gain);
    }
  });

  it('lays its one sheet over the mid-aisle floor round the cone, above the floor and below the knee', () => {
    const sheets = POUR_HALO.cards.filter((c) => c.kind === 'sheet');
    expect(sheets).toHaveLength(1);
    const s = sheets[0]!;
    expect(s.z + s.reach / 2).toBeGreaterThan(GALLERY_SAND_CONE.centre[2]);
    expect(s.z - s.reach / 2).toBeLessThan(GALLERY_SAND_CONE.centre[2]);
    expect(POUR_HALO.sheetLift).toBeGreaterThan(0.05);
    expect(POUR_HALO.sheetLift).toBeLessThan(0.5);
  });

  it('gives no two cards the same wisps of the mist map', () => {
    const phases = POUR_HALO.cards.map((c) => c.phase);
    expect(new Set(phases).size).toBe(phases.length);
  });
});

describe('the warm mist round the sand pour: its shape', () => {
  it('is empty at every rim of every card, so no edge of a card can be seen', () => {
    for (const kind of KINDS) {
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        expect(pourHaloEnvelope(kind, 0, t)).toBe(0);
        expect(pourHaloEnvelope(kind, 1, t)).toBe(0);
        expect(pourHaloEnvelope(kind, t, 0)).toBe(0);
        expect(pourHaloEnvelope(kind, t, 1)).toBe(0);
      }
    }
  });

  it('never leaves 0..1 and is the same left and right of the aisle', () => {
    for (const kind of KINDS) {
      for (let a = 0; a <= 40; a++) {
        for (let b = 0; b <= 40; b++) {
          const e = pourHaloEnvelope(kind, a / 40, b / 40);
          expect(e).toBeGreaterThanOrEqual(0);
          expect(e).toBeLessThanOrEqual(1);
          expect(pourHaloEnvelope(kind, 1 - a / 40, b / 40)).toBeCloseTo(e, 12);
        }
      }
    }
  });

  it('is brightest low over the middle of a veil, fades into the floor below and thins steadily upward', () => {
    const foot = POUR_HALO.veil.foot;
    expect(pourHaloEnvelope('veil', 0.5, foot)).toBeCloseTo(1, 6);
    expect(pourHaloEnvelope('veil', 0.5, foot / 2)).toBeLessThan(1);
    let last = pourHaloEnvelope('veil', 0.5, foot);
    for (let v = foot + 0.02; v <= 1; v += 0.02) {
      const e = pourHaloEnvelope('veil', 0.5, v);
      expect(e).toBeLessThanOrEqual(last);
      last = e;
    }
    expect(pourHaloEnvelope('veil', 0.5, 0.75)).toBeLessThan(0.12);
    expect(pourHaloEnvelope('sheet', 0.5, 0.5)).toBeCloseTo(1, 6);
  });

  it('changes by small steps: no hard line inside a card', () => {
    for (const kind of KINDS) {
      for (let a = 0; a < 200; a++) {
        for (const fixed of [0.2, 0.5, 0.8]) {
          expect(Math.abs(pourHaloEnvelope(kind, (a + 1) / 200, fixed) - pourHaloEnvelope(kind, a / 200, fixed))).toBeLessThan(0.03);
          expect(Math.abs(pourHaloEnvelope(kind, fixed, (a + 1) / 200) - pourHaloEnvelope(kind, fixed, a / 200))).toBeLessThan(0.06);
        }
      }
    }
  });

  it('is gone close to the eye and whole from afar, with no jump between', () => {
    expect(pourHaloNearFade(0)).toBe(0);
    expect(pourHaloNearFade(POUR_HALO.nearFrom)).toBe(0);
    expect(pourHaloNearFade(POUR_HALO.nearTo)).toBe(1);
    expect(pourHaloNearFade(30)).toBe(1);
    for (let d = 0; d < 30; d += 0.05) {
      expect(pourHaloNearFade(d + 0.05) - pourHaloNearFade(d)).toBeGreaterThanOrEqual(0);
      expect(pourHaloNearFade(d + 0.05) - pourHaloNearFade(d)).toBeLessThan(0.02);
    }
  });

  it('stays subtle: no card adds more than 0.05 of its colour, all five together no more than 0.12', () => {
    const gains = POUR_HALO.cards.map((c) => c.gain);
    expect(Math.max(...gains)).toBeLessThanOrEqual(0.05);
    expect(gains.reduce((n, g) => n + g, 0)).toBeLessThanOrEqual(0.12);
    expect(Math.min(...gains)).toBeGreaterThan(0);
    // warm gold: red well over green, green well over blue
    expect(POUR_HALO.color[0]).toBeGreaterThanOrEqual(2 * POUR_HALO.color[1]);
    expect(POUR_HALO.color[1]).toBeGreaterThanOrEqual(2 * POUR_HALO.color[2]);
    expect(POUR_HALO.mistFloor).toBeGreaterThan(0);
    expect(POUR_HALO.mistFloor).toBeLessThan(1);
  });

  it("draws with the table's own numbers: the shader holds each of them", () => {
    const rig = createPourHalo({ density: loadedMap(), densityAt: STRIP });
    const frag = (rig.mesh.material as THREE.ShaderMaterial).fragmentShader;
    for (const n of [
      POUR_HALO.veil.spreadX,
      POUR_HALO.veil.foot,
      POUR_HALO.veil.spreadUp,
      POUR_HALO.sheet.spreadX,
      POUR_HALO.sheet.spreadZ,
      POUR_HALO.mistFloor,
      POUR_HALO.mistSpan,
      POUR_HALO.mistDrift,
      POUR_HALO.nearFrom,
      POUR_HALO.nearTo,
      POUR_HALO.edgeFrom,
      POUR_HALO.edgeTo,
    ]) {
      expect(frag).toContain(n.toFixed(4));
    }
    // every bit of light it adds is multiplied by the share of torches lit and by the card's own gain
    expect(frag).toMatch(/float a = env \* [^;]*vCard\.y \* uShare;/);
    expect(frag).toContain('gl_FragColor = vec4( uColor * a, 1.0 );');
    rig.dispose();
  });
});

describe('the warm mist round the sand pour: the dark hall stays dark', () => {
  it('is not drawn at all when it is made, nor while no torch burns', () => {
    const rig = createPourHalo({ density: loadedMap(), densityAt: STRIP });
    const m = rig.mesh.material as THREE.ShaderMaterial;
    expect(m.visible).toBe(false);
    expect(m.uniforms.uShare!.value).toBe(0);
    rig.update(12.5, 0);
    expect(m.visible).toBe(false);
    expect(m.uniforms.uShare!.value).toBe(0);
    rig.update(12.5, -3);
    expect(m.visible).toBe(false);
    expect(m.uniforms.uShare!.value).toBe(0);
    rig.dispose();
  });

  it('comes with the torches and goes with them again, never past the whole of itself', () => {
    const rig = createPourHalo({ density: loadedMap(), densityAt: STRIP });
    const m = rig.mesh.material as THREE.ShaderMaterial;
    rig.update(3, 0.5);
    expect(m.visible).toBe(true);
    expect(m.uniforms.uShare!.value).toBe(0.5);
    expect(m.uniforms.uTimeS!.value).toBe(3);
    rig.update(4, 7);
    expect(m.uniforms.uShare!.value).toBe(1);
    rig.update(5, 0);
    expect(m.visible).toBe(false);
    expect(m.uniforms.uShare!.value).toBe(0);
    rig.dispose();
  });
});

describe('the warm mist round the sand pour: the map it reads', () => {
  it("takes the density map and one bank's strip from the air as it was built", () => {
    const map = loadedMap();
    const air = new THREE.Group();
    const bank = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({ uniforms: { uDensity: { value: map }, uDensityAt: { value: new THREE.Vector4().fromArray(STRIP) } } }),
    );
    bank.name = 'gallery_floor_bank_3';
    air.add(bank);
    const mist = pourHaloMistFromAir(air);
    expect(mist.density).toBe(map);
    expect(mist.densityAt).toEqual(STRIP);
  });

  it('has no map when the air has no such card: nothing is made up in its place', () => {
    const mist = pourHaloMistFromAir(new THREE.Group());
    expect(mist.density).toBeNull();
    expect(mist.densityAt).toEqual([0, 0, 0, 0]);
  });
});
