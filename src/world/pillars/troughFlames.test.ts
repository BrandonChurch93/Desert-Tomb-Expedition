// The flames of the hall's two oil troughs, drawn the Blade Bridge way (Ruling 538mj item 3). Checked by code on the
// built unit: what the two flame meshes are drawn with, their stand-in flag, their row, and that the race of the fire
// and the troughs' on and off are as before. No picture is opened.

import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildPillarsUnit } from './index';
import {
  HALL_TROUGH_FLAME_CORE_U, HALL_TROUGH_FLAME_OUTER_U, HALL_TROUGH_FLAME_PLUME_URL,
} from './troughFlamesLoader';
import { BRIDGE_FLAME_PLUME_URL } from '../bridge/braziersFlamesLoader';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';

const ROW = 'ramp.braziers-and-fire-bowls';
const NAMES = ['pillars_flames_core', 'pillars_flames_outer'] as const;

function mockIo(plume: 'loads' | 'fails', asked: string[] = []) {
  return {
    loadGlb: async (): Promise<THREE.Object3D> => {
      throw new Error('no glb in this test');
    },
    loadTexture: async (url: string): Promise<THREE.Texture> => {
      asked.push(url);
      if (url === HALL_TROUGH_FLAME_PLUME_URL && plume === 'fails') throw new Error('refused');
      const tex = new THREE.Texture();
      (tex as THREE.Texture & { image: unknown }).image = { width: 512, height: 256 };
      return tex;
    },
  };
}
function flames(unit: ReturnType<typeof buildPillarsUnit>): THREE.InstancedMesh[] {
  return NAMES.map((n) => unit.group.getObjectByName(n) as THREE.InstancedMesh);
}
function uRange(mesh: THREE.InstancedMesh): [number, number] {
  const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute;
  let lo = Infinity; let hi = -Infinity;
  for (let i = 0; i < uv.count; i++) { lo = Math.min(lo, uv.getX(i)); hi = Math.max(hi, uv.getX(i)); }
  return [lo, hi];
}
function cardHeights(mesh: THREE.InstancedMesh): number[] {
  const mat = new THREE.Matrix4(); const col = new THREE.Vector3();
  const out: number[] = [];
  for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, mat); out.push(col.setFromMatrixColumn(mat, 1).length()); }
  return out;
}
/**
 * The hall's row of the part as the page reports it. In these tests no .glb is read, so the two code-built meshes
 * of the bowls and stands (`pillars_braziers_standin`, `pillars_bronze_stands_and_braziers`) stay in the count.
 */
function row(unit: ReturnType<typeof buildPillarsUnit>) {
  syncStandInFlags(unit.group);
  const rows = collectMeshInventory(unit.group).filter((r) => r.resolvedPartId === ROW);
  expect(rows).toHaveLength(1);
  return rows[0];
}
const BOWLS_AND_STANDS = 2;

describe('Hall of Pillars: the trough flames, the Blade Bridge way', () => {
  it('the picture is the Blade Bridge flame picture and is in the build', () => {
    expect(HALL_TROUGH_FLAME_PLUME_URL).toBe(BRIDGE_FLAME_PLUME_URL);
    const file = new URL(`../../../public${HALL_TROUGH_FLAME_PLUME_URL}`, import.meta.url);
    expect(existsSync(file)).toBe(true);
    const buf = readFileSync(file);
    expect(buf.subarray(0, 4).toString('latin1')).toBe('RIFF');
    expect(buf.subarray(8, 12).toString('latin1')).toBe('WEBP');
    expect(buf.length).toBe(15642);
  });

  it('once the picture has loaded, both flame meshes are drawn with it and are no longer stand-ins', async () => {
    const asked: string[] = [];
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: mockIo('loads', asked) });
    try {
      await unit.blenderReady;
      expect(asked.filter((u) => u === HALL_TROUGH_FLAME_PLUME_URL)).toHaveLength(1);
      const [core, outer] = flames(unit);
      const mat = core.material as THREE.MeshBasicMaterial;
      expect(outer.material).toBe(mat);
      expect(mat).toBeInstanceOf(THREE.MeshBasicMaterial);
      // the Blade Bridge's baked flame material, value for value
      expect(mat.map).not.toBeNull();
      expect(mat.map!.colorSpace).toBe(THREE.SRGBColorSpace);
      expect([mat.map!.wrapS, mat.map!.wrapT]).toEqual([THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping]);
      expect(mat.color.getHex()).toBe(0xffffff);
      expect([mat.transparent, mat.opacity, mat.depthWrite, mat.toneMapped]).toEqual([true, 1, false, false]);
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.side).toBe(THREE.DoubleSide);
      // core in the left half of the picture, outer tongue in the right half
      expect(uRange(core)).toEqual([expect.closeTo(HALL_TROUGH_FLAME_CORE_U[0], 6), expect.closeTo(HALL_TROUGH_FLAME_CORE_U[1], 6)]);
      expect(uRange(outer)).toEqual([expect.closeTo(HALL_TROUGH_FLAME_OUTER_U[0], 6), expect.closeTo(HALL_TROUGH_FLAME_OUTER_U[1], 6)]);

      unit.update(1.0);
      syncStandInFlags(unit.group);
      for (const m of [core, outer]) {
        expect(m.visible, m.name).toBe(true);
        expect(m.userData.isStandIn, m.name).toBe(false);
      }
      const r = row(unit);
      expect([r.meshCount, r.visibleCount, r.standInCount, r.visibleStandInCount]).toEqual([
        BOWLS_AND_STANDS + 2, BOWLS_AND_STANDS + 2, BOWLS_AND_STANDS, BOWLS_AND_STANDS,
      ]);
    } finally {
      unit.dispose();
    }
  });

  it('the fires go on and off, and the race runs, as before the swap', async () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, blenderAssets: mockIo('loads') });
    const plain = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, blenderAssets: false });
    try {
      await unit.blenderReady;
      const lights = (u: typeof unit): number[] => {
        const out: number[] = [];
        u.group.traverse((o) => { if (o instanceof THREE.PointLight) out.push(o.intensity); });
        return out;
      };
      for (const u of [unit, plain]) u.update(0.5);
      for (const m of flames(unit)) expect(m.visible, m.name).toBe(false);
      expect(lights(unit)).toEqual(lights(plain));

      for (const progress of [0.1, 0.5, 1]) {
        for (const u of [unit, plain]) { u.setTroughsLit(true); u.setTroughFireProgress(progress); u.update(2.0); }
        const [a, b] = [flames(unit), flames(plain)];
        for (let k = 0; k < 2; k++) {
          expect(a[k].visible).toBe(true);
          expect(cardHeights(a[k])).toEqual(cardHeights(b[k]));
        }
        expect(lights(unit)).toEqual(lights(plain));
      }
      const h = cardHeights(flames(unit)[0]);
      expect(Math.min(...h)).toBeGreaterThan(0.2);

      for (const u of [unit, plain]) { u.setTroughsLit(false); u.update(3.0); }
      for (const m of flames(unit)) expect(m.visible, m.name).toBe(false);
    } finally {
      unit.dispose();
      plain.dispose();
    }
  });

  it('a refused picture, or no reads at all, leaves the code-drawn flames, still flagged', async () => {
    for (const io of [mockIo('fails'), false as const]) {
      const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: io });
      try {
        await unit.blenderReady;
        unit.update(1.0);
        syncStandInFlags(unit.group);
        for (const m of flames(unit)) {
          expect(m.material, m.name).toBeInstanceOf(THREE.ShaderMaterial);
          expect(uRange(m), m.name).toEqual([0, 1]);
          expect(m.userData.isStandIn, m.name).toBe(true);
        }
        const r = row(unit);
        expect([r.meshCount, r.visibleCount, r.standInCount, r.visibleStandInCount]).toEqual([
          BOWLS_AND_STANDS + 2, BOWLS_AND_STANDS + 2, BOWLS_AND_STANDS + 2, BOWLS_AND_STANDS + 2,
        ]);
      } finally {
        unit.dispose();
      }
    }
  });

  it('taking the room down puts the code-drawn flames and their whole-card uv back', async () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: mockIo('loads') });
    await unit.blenderReady;
    const meshes = flames(unit);
    expect(meshes[0].material).toBeInstanceOf(THREE.MeshBasicMaterial);
    unit.dispose();
    for (const m of meshes) {
      expect(m.material, m.name).toBeInstanceOf(THREE.ShaderMaterial);
      expect(uRange(m), m.name).toEqual([0, 1]);
    }
  });

  it('the loader writes no light and shows or hides nothing', () => {
    const src = readFileSync(new URL('./troughFlamesLoader.ts', import.meta.url), 'utf8');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(/\.visible\b/);
    expect(code).not.toMatch(/Light\b/);
    expect(code).not.toMatch(/\.intensity\b/);
  });
});
