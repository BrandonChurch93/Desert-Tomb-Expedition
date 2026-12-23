import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  TREASURY_FALLEN_FIGURE_ID,
  TREASURY_FALLEN_FIGURE_MAP_URLS,
  TREASURY_FALLEN_FIGURE_PART_ID,
  TREASURY_FALLEN_FIGURE_REPLACES,
  TREASURY_FALLEN_FIGURE_ROUGH_URL,
  TREASURY_FALLEN_FIGURE_URL,
  TREASURY_STATUE_CONTACT_SHADOW_ALBEDO_URL,
  TREASURY_STATUE_CONTACT_SHADOW_URL,
  attachTreasuryFallenFigure,
} from './fallenFigureAsset';
import { isPartStandIn } from '../../parts/register';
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
    expect(loaded!.material.customProgramCacheKey()).toBe('treasury-fallen-gold-dust-v1');
    expect(loaded!.material.vertexColors).toBe(true);
    expect(loaded!.object.userData.standin).toBe(isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID));
    expect(loaded!.object.userData.isStandIn).toBe(isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID));
    expect(loaded!.object.userData.partId).toBe(TREASURY_FALLEN_FIGURE_PART_ID);

    // Ruling 538rp: treasury_toppled_statue is detached from the group (0 hidden leftover rows)
    expect(loaded!.hidden.map((o) => o.name)).toEqual([TREASURY_FALLEN_FIGURE_REPLACES]);
    expect(treasury.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)).toBeUndefined();
    const standIn = loaded!.hidden[0];
    expect(standIn.parent).toBeNull();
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

  it('releases the attached geometry exactly once even when its handle is disposed twice', async () => {
    let resolveGlb!: (o: THREE.Object3D) => void;
    const { root, geom } = makeFakeFigureRoot();
    const geomDispose = vi.spyOn(geom, 'dispose');
    const io: BlenderAssetIo = {
      loadGlb: (url) =>
        url.includes('fallen_figure')
          ? new Promise<THREE.Object3D>((res) => { resolveGlb = res; })
          : Promise.resolve(makeFakeFigureRoot().root),
      loadTexture: async () => new THREE.Texture(),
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

  it('does not attach a stale high-detail result after a tier switch, or a late result after disposal', async () => {
    const track = makeTrackingIo(), requests: ((root: THREE.Object3D) => void)[] = [];
    const io: BlenderAssetIo = { ...track.io,
      loadGlb: url => url.includes('fallen_figure') ? new Promise(resolve => requests.push(resolve)) : track.io.loadGlb(url) };
    const t = buildTreasuryUnit({seed: 404, tier:'rough', figureTier:'film', blenderAssets:io});
    const control = t.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!;
    const originalReady = t.blenderReady, roughReady = t.setFigureTier('rough');
    const stale = makeFakeFigureRoot(), active = makeFakeFigureRoot();
    const staleDispose = vi.spyOn(stale.geom,'dispose');
    requests[1](active.root); expect(await roughReady).toBe(true);
    requests[0](stale.root); await originalReady;
    expect(t.getFallenFigureAsset()?.object).toBe(active.root);
    expect(control.visible).toBe(false); expect(stale.root.parent).toBeNull();
    expect(staleDispose).toHaveBeenCalledTimes(1);
    const geometries = vi.spyOn(active.geom,'dispose');
    const lateReady = t.setFigureTier('preview');
    const sameDetail = t.setFigureTier('film');
    expect(requests).toHaveLength(3); expect(control.visible).toBe(true);
    expect(geometries).toHaveBeenCalledTimes(1);
    t.dispose(); t.dispose();
    const late = makeFakeFigureRoot(), lateDispose = vi.spyOn(late.geom,'dispose');
    requests[2](late.root); expect(await lateReady).toBe(false); expect(await sameDetail).toBe(false);
    expect(late.root.parent).toBeNull(); expect(lateDispose).toHaveBeenCalledTimes(1);
    expect(t.getFallenFigureAsset()).toBeNull(); expect(t.getBlenderAsset()).toBeNull();
    expect(t.group.getObjectByName('blender_asset_treasury')).toBeUndefined();
  });

  it('can show the separate figure when the room shell fails without hiding fallback walls or the working chest', async () => {
    const track = makeTrackingIo(), io = {...track.io, loadGlb:(u:string) =>
      u.endsWith('/treasury.glb') ? Promise.reject(new Error('missing shell')) : track.io.loadGlb(u)};
    const t=buildTreasuryUnit({seed:404,blenderAssets:io});
    expect(await t.blenderReady).toBe(false);
    expect(t.group.getObjectByName('treasury_walls_limestone')!.visible).toBe(true);
    expect(t.getFallenFigureAsset()?.hidden).toHaveLength(1);
    t.setChestOpen(1); t.setJewelTaken(false);
    expect(t.group.getObjectByName('treasury_hero_chest_lid_pivot')!.rotation.z).toBeLessThan(0);
    expect(t.group.getObjectByName('treasury_gold_scorpion_jewel')!.visible).toBe(true);
    t.dispose();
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
    ]);
    expect(fallbackUnit.getFallenFigureAsset()).toBeNull();
    expect(fallbackUnit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)?.visible).toBe(true);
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

  it('loads external lossless maps from public/assets/treasury/ (3 on film, 1 on rough), disposes them, and falls back on missing map', async () => {
    for (const rel of Object.values(TREASURY_FALLEN_FIGURE_MAP_URLS)) {
      const diskPath = join('public', rel);
      expect(existsSync(diskPath)).toBe(true);
      expect(statSync(diskPath).size).toBeGreaterThan(1000);
    }

    const filmTexCalls: string[] = [];
    const filmTextures: THREE.Texture[] = [];
    const filmTrack = makeTrackingIo();
    const filmIo: BlenderAssetIo = {
      ...filmTrack.io,
      async loadTexture(url) {
        if (url.includes('fallen_figure')) {
          filmTexCalls.push(url);
          const t = new THREE.Texture();
          filmTextures.push(t);
          return t;
        }
        return new THREE.Texture();
      },
    };
    const filmUnit = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: filmIo });
    expect(await filmUnit.blenderReady).toBe(true);
    expect(filmTexCalls).toEqual([
      TREASURY_FALLEN_FIGURE_MAP_URLS.albedo,
      TREASURY_FALLEN_FIGURE_MAP_URLS.roughness,
      TREASURY_FALLEN_FIGURE_MAP_URLS.bump,
    ]);
    const filmLoaded = filmUnit.getFallenFigureAsset()!;
    expect(filmLoaded.material.map).toBe(filmTextures[0]);
    expect(filmLoaded.material.roughnessMap).toBe(filmTextures[1]);
    expect(filmLoaded.material.bumpMap).toBe(filmTextures[2]);
    const texSpies = filmTextures.map((t) => vi.spyOn(t, 'dispose'));
    filmUnit.dispose();
    for (const spy of texSpies) expect(spy).toHaveBeenCalledTimes(1);

    const roughTexCalls: string[] = [];
    const roughTrack = makeTrackingIo();
    const roughIo: BlenderAssetIo = {
      ...roughTrack.io,
      async loadTexture(url) {
        if (url.includes('fallen_figure')) roughTexCalls.push(url);
        return new THREE.Texture();
      },
    };
    const roughUnit = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: roughIo });
    expect(await roughUnit.blenderReady).toBe(true);
    expect(roughTexCalls).toEqual([TREASURY_FALLEN_FIGURE_MAP_URLS.albedo]);
    expect(roughUnit.getFallenFigureAsset()!.material.roughnessMap).toBeNull();
    expect(roughUnit.getFallenFigureAsset()!.material.bumpMap).toBeNull();
    roughUnit.dispose();

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failTrack = makeTrackingIo();
    const failIo: BlenderAssetIo = {
      ...failTrack.io,
      async loadTexture(url) {
        if (url === TREASURY_FALLEN_FIGURE_MAP_URLS.bump) throw new Error('missing bump map');
        return new THREE.Texture();
      },
    };
    const failUnit = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: failIo });
    expect(await failUnit.blenderReady).toBe(true);
    expect(failUnit.getFallenFigureAsset()).toBeNull();
    expect(failUnit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)!.visible).toBe(true);
    failUnit.dispose();
    warn.mockRestore();
  });

  it('loads the made contact-shadow GLB and baked RGBA map instead of a code-built DataTexture stand-in (Ruling 538bl)', async () => {
    for (const rel of [TREASURY_STATUE_CONTACT_SHADOW_URL, TREASURY_STATUE_CONTACT_SHADOW_ALBEDO_URL]) {
      const diskPath = join('public', rel);
      expect(existsSync(diskPath)).toBe(true);
      expect(statSync(diskPath).size).toBeGreaterThan(500);
    }

    const track = makeTrackingIo();
    const shadowTex = new THREE.Texture();
    const texSpy = vi.spyOn(shadowTex, 'dispose');
    const io: BlenderAssetIo = {
      ...track.io,
      async loadTexture(url) {
        if (url === TREASURY_STATUE_CONTACT_SHADOW_ALBEDO_URL) return shadowTex;
        return new THREE.Texture();
      },
    };
    const unit = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: io });
    expect(await unit.blenderReady).toBe(true);
    expect(track.glbCalls).toContain(TREASURY_STATUE_CONTACT_SHADOW_URL);

    const shadowMesh = unit.group.getObjectByName(`${TREASURY_FALLEN_FIGURE_ID}_contact_shadow`) as THREE.Mesh | undefined;
    expect(shadowMesh).toBeDefined();
    const mat = shadowMesh!.material as THREE.MeshBasicMaterial;
    expect(mat.map).toBe(shadowTex);
    expect(mat.alphaMap).toBeNull();
    expect(shadowMesh!.userData.partId).toBe(TREASURY_FALLEN_FIGURE_PART_ID);
    expect(shadowMesh!.userData.isStandIn).toBe(false);

    unit.dispose();
    expect(texSpy).toHaveBeenCalledTimes(1);
  });

  it('detaches treasury_toppled_statue even when hidden beforehand by deferTextures (mode=capture, Ruling 538rp)', async () => {
    const track = makeTrackingIo();
    const unit = buildTreasuryUnit({ seed: 7, tier: 'rough', deferTextures: true, blenderAssets: track.io });
    const standInBefore = unit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES);
    expect(standInBefore).toBeDefined();
    expect(standInBefore!.visible).toBe(false);

    expect(await unit.blenderReady).toBe(true);
    expect(unit.getFallenFigureAsset()).not.toBeNull();
    expect(unit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)).toBeUndefined();
    expect(standInBefore!.parent).toBeNull();

    unit.dispose();
  });
});
