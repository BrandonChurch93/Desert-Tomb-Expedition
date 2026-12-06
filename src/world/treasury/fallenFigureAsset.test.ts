import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  TREASURY_FALLEN_FIGURE_ID,
  TREASURY_FALLEN_FIGURE_PART_ID,
  TREASURY_FALLEN_FIGURE_REPLACES,
  TREASURY_FALLEN_FIGURE_ROUGH_URL,
  TREASURY_FALLEN_FIGURE_URL,
  attachTreasuryFallenFigure,
} from './fallenFigureAsset';
import { buildTreasuryUnit } from './index';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeFakeFigureRoot(): { root: THREE.Group; geom: THREE.BufferGeometry } {
  const root = new THREE.Group();
  const geom = new THREE.BoxGeometry(0.4, 1.3, 0.3);
  const count = geom.attributes.position.count;
  geom.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(0.9), 3));
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = 'treasury_statue_gold';
  root.add(mesh);
  return { root, geom };
}

function makeTrackingIo(opts: { failFigure?: boolean; failRough?: boolean; emptyFigure?: boolean } = {}): {
  io: BlenderAssetIo;
  glbCalls: string[];
  figureGeoms: THREE.BufferGeometry[];
} {
  const glbCalls: string[] = [];
  const figureGeoms: THREE.BufferGeometry[] = [];
  const io: BlenderAssetIo = {
    async loadGlb(url) {
      glbCalls.push(url);
      if (url === TREASURY_FALLEN_FIGURE_ROUGH_URL) {
        if (opts.failRough || opts.failFigure) throw new Error('missing rough figure glb');
        if (opts.emptyFigure) return new THREE.Group();
        const { root, geom } = makeFakeFigureRoot();
        figureGeoms.push(geom);
        return root;
      }
      if (url === TREASURY_FALLEN_FIGURE_URL) {
        if (opts.failFigure) throw new Error('missing figure glb');
        if (opts.emptyFigure) return new THREE.Group();
        const { root, geom } = makeFakeFigureRoot();
        figureGeoms.push(geom);
        return root;
      }
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
      m.name = 'shell_mesh';
      g.add(m);
      return g;
    },
    async loadJson() {
      return {
        bounds_world_m: { min: [5, -3.5, -43], max: [12, 0.5, -36] },
        objects: [{ name: 'shell_mesh', verts: 24, tris: 12 }],
      };
    },
    async loadTexture() {
      return new THREE.Texture();
    },
  };
  return { io, glbCalls, figureGeoms };
}

describe('treasury fallen figure drop-in', () => {
  it('loads and disposes the GLB exactly once, replaces only treasury_toppled_statue, and keeps chest/jewel working', async () => {
    const { io, glbCalls, figureGeoms } = makeTrackingIo();
    const treasury = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: io });
    expect(await treasury.blenderReady).toBe(true);

    // GLB requested exactly once
    const figureLoads = glbCalls.filter((u) => u === TREASURY_FALLEN_FIGURE_URL);
    expect(figureLoads).toEqual([TREASURY_FALLEN_FIGURE_URL]);

    const loaded = treasury.getFallenFigureAsset();
    expect(loaded).not.toBeNull();
    expect(loaded!.id).toBe(TREASURY_FALLEN_FIGURE_ID);
    expect(loaded!.drawCalls).toBe(1);
    expect(loaded!.materials).toBe(1);
    expect(loaded!.triangles).toBeGreaterThan(0);
    expect(loaded!.material.emissive.getHex()).toBe(0);
    expect(loaded!.material.vertexColors).toBe(true);
    expect(loaded!.object.userData.standin).toBe(false);
    expect(loaded!.object.userData.isStandIn).toBe(false);
    expect(loaded!.object.userData.partId).toBe(TREASURY_FALLEN_FIGURE_PART_ID);

    // Only treasury_toppled_statue was hidden by the fallen-figure loader
    expect(loaded!.hidden.map((o) => o.name)).toEqual([TREASURY_FALLEN_FIGURE_REPLACES]);
    const standIn = treasury.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!;
    expect(standIn.visible).toBe(false);
    expect(standIn.userData.replacedByBlenderAsset).toBe(TREASURY_FALLEN_FIGURE_ID);

    // Working hero chest lid and scorpion jewel remain intact and functional
    const lidPivot = treasury.group.getObjectByName('treasury_hero_chest_lid_pivot')!;
    expect(lidPivot).toBeDefined();
    expect(lidPivot.visible).toBe(true);
    const closedRot = lidPivot.rotation.z;
    treasury.setChestOpen(1);
    expect(lidPivot.rotation.z).toBeLessThan(closedRot);
    treasury.setJewelTaken(true);
    treasury.setJewelTaken(false);

    // Dispose runs exactly once on geometry & material even if called twice
    const geomDispose = vi.spyOn(figureGeoms[0], 'dispose');
    const matDispose = vi.spyOn(loaded!.material, 'dispose');
    treasury.dispose();
    treasury.dispose();
    loaded!.dispose();
    expect(geomDispose).toHaveBeenCalledTimes(1);
    expect(matDispose).toHaveBeenCalledTimes(1);
    expect(treasury.getFallenFigureAsset()).toBeNull();
  });

  it('keeps the original safe fallback when the fallen-figure GLB is missing while the room shell still loads', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { io } = makeTrackingIo({ failFigure: true });
    const treasury = buildTreasuryUnit({ seed: 404, blenderAssets: io });
    expect(await treasury.blenderReady).toBe(true);

    expect(treasury.getBlenderAsset()).not.toBeNull();
    expect(treasury.getFallenFigureAsset()).toBeNull();
    const standIn = treasury.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!;
    expect(standIn.visible).toBe(true);
    expect(standIn.userData.replacedByBlenderAsset).toBeUndefined();

    treasury.dispose();
    warn.mockRestore();
  });

  it('keeps the original safe fallback when the GLB has no mesh or blenderAssets is disabled', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { io } = makeTrackingIo({ emptyFigure: true });
    const tEmpty = buildTreasuryUnit({ seed: 404, blenderAssets: io });
    expect(await tEmpty.blenderReady).toBe(true);
    expect(tEmpty.getFallenFigureAsset()).toBeNull();
    expect(tEmpty.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!.visible).toBe(true);
    tEmpty.dispose();

    const tOff = buildTreasuryUnit({ seed: 404, blenderAssets: false });
    expect(await tOff.blenderReady).toBe(false);
    expect(tOff.getFallenFigureAsset()).toBeNull();
    expect(tOff.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!.visible).toBe(true);
    tOff.dispose();
    warn.mockRestore();
  });

  it('disposes immediately if unit is disposed before async GLB load settles', async () => {
    let resolveGlb!: (o: THREE.Object3D) => void;
    const { root, geom } = makeFakeFigureRoot();
    const geomDispose = vi.spyOn(geom, 'dispose');
    const io: BlenderAssetIo = {
      loadGlb: () => new Promise<THREE.Object3D>((res) => { resolveGlb = res; }),
      loadJson: async () => ({}),
    };
    const group = new THREE.Group();
    const pending = attachTreasuryFallenFigure(group, {
      hammeredGold: { map: null, roughnessMap: null, bumpMap: null },
    } as never, io);
    resolveGlb(root);
    const loaded = await pending;
    expect(loaded).not.toBeNull();
    loaded!.dispose();
    loaded!.dispose();
    expect(geomDispose).toHaveBeenCalledTimes(1);
  });

  it('loads the rough-only GLB on tier rough while keeping film on the full-detail GLB, with safe fallback', async () => {
    const roughTrack = makeTrackingIo();
    const roughUnit = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: roughTrack.io });
    expect(await roughUnit.blenderReady).toBe(true);
    expect(roughTrack.glbCalls.filter((u) => u.includes('fallen_figure'))).toEqual([
      TREASURY_FALLEN_FIGURE_ROUGH_URL,
    ]);
    expect(roughUnit.getFallenFigureAsset()?.url).toBe(TREASURY_FALLEN_FIGURE_ROUGH_URL);
    roughUnit.dispose();

    const fallbackTrack = makeTrackingIo({ failRough: true });
    const fallbackUnit = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: fallbackTrack.io });
    expect(await fallbackUnit.blenderReady).toBe(true);
    expect(fallbackTrack.glbCalls.filter((u) => u.includes('fallen_figure'))).toEqual([
      TREASURY_FALLEN_FIGURE_ROUGH_URL,
      TREASURY_FALLEN_FIGURE_URL,
    ]);
    expect(fallbackUnit.getFallenFigureAsset()?.url).toBe(TREASURY_FALLEN_FIGURE_URL);
    fallbackUnit.dispose();

    const filmTrack = makeTrackingIo();
    const filmUnit = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: filmTrack.io });
    expect(await filmUnit.blenderReady).toBe(true);
    expect(filmTrack.glbCalls.filter((u) => u.includes('fallen_figure'))).toEqual([
      TREASURY_FALLEN_FIGURE_URL,
    ]);
    expect(filmUnit.getFallenFigureAsset()?.url).toBe(TREASURY_FALLEN_FIGURE_URL);
    filmUnit.dispose();
  });
});
