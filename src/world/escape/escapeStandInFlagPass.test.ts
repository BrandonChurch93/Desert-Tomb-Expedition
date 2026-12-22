import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildEscapeUnit } from './index';
import { applyEscapeHeroAsset, detachDisabledEscapeStandIns, type LoadedEscapeHeroAsset } from './heroLoader';
import { EscapeNightAtmosphereController } from './nightSky';
import { EscapeGalleryCollapseController } from './galleryCollapseFx';
import {
  syncStandInFlags,
  collectMeshInventory,
  isDrawnAsStandIn,
  resolveObjectPartId,
} from '../../parts/register';

function makeLoadedImageTexture(): THREE.Texture {
  const tex = new THREE.Texture();
  (tex as unknown as { image: { width: number; height: number; src: string } }).image = {
    width: 64,
    height: 64,
    src: '/assets/escape/maps/toppling_column_albedo.png',
  };
  return tex;
}

describe('Roll call 538ra: Escape stand-in flag pass (hollow king, disabled daylight shafts, night outside, collapse torches)', () => {
  it('removes escape_fallen_king_hollow from unit.group once toppling_column loads so escape.king-lying-broken-across-the-aisle has 0 stand-in rows even when hidden', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    const fallenKingMesh = unit.group.getObjectByName('escape_fallen_king') as THREE.Mesh;
    expect(unit.group.getObjectByName('escape_fallen_king_hollow')).toBeDefined();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 2));
    const mat = new THREE.MeshStandardMaterial({ map: makeLoadedImageTexture() });

    const loaded: LoadedEscapeHeroAsset = {
      spec: {
        id: 'toppling_column',
        glb: 'toppling_column.glb',
        albedo: 'maps/toppling_column_albedo.png',
        normal: 'maps/toppling_column_normal.png',
        orm: 'maps/toppling_column_orm.png',
      },
      geometry: geo,
      material: mat,
      dispose: () => {
        geo.dispose();
        mat.dispose();
      },
    };

    applyEscapeHeroAsset(
      {
        group: unit.group,
        brokenLintelsMesh: unit.group.getObjectByName('escape_broken_lintels') as THREE.Mesh,
        ceilingChunksMesh: unit.group.getObjectByName('escape_falling_ceiling_chunks') as THREE.InstancedMesh,
        rubbleBlocksMesh: unit.group.getObjectByName('escape_falling_rubble_blocks') as THREE.InstancedMesh,
        doorwayHeapMesh: unit.doorwayHeapMesh,
        sandConesMesh: unit.group.getObjectByName('escape_sand_cones') as THREE.Mesh,
        fallingKingMesh: unit.fallingKingMesh,
        fallenKingMesh,
      },
      loaded,
    );

    expect(unit.group.getObjectByName('escape_fallen_king_hollow')).toBeUndefined();

    // Even when both king meshes are hidden (e.g. before kingsToppled >= 1), the row must not be flagged.
    unit.fallingKingMesh.visible = false;
    fallenKingMesh.visible = false;
    syncStandInFlags(unit.group);
    const kingRow = collectMeshInventory(unit.group).find(
      (r) => r.resolvedPartId === 'escape.king-lying-broken-across-the-aisle',
    );
    expect(kingRow).toBeDefined();
    expect(kingRow!.isStandIn).toBe(false);
    expect(kingRow!.standInCount).toBe(0);

    loaded.dispose();
    unit.dispose();
  });

  it('keeps escape_fallen_king_hollow in the scene until the real fallen-king model is mounted on screen so no frame shows neither (Ruling 538rc)', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    unit.setActive(true);
    unit.setEscapeProgress(0.5);

    const fallenKingMesh = unit.group.getObjectByName('escape_fallen_king') as THREE.Mesh;
    const hollowBefore = unit.group.getObjectByName('escape_fallen_king_hollow') as THREE.Mesh;
    expect(fallenKingMesh).toBeDefined();
    expect(hollowBefore).toBeDefined();
    expect(hollowBefore.parent).toBe(unit.group);
    expect(hollowBefore.visible).toBe(true);

    // Before toppling_column loads (or when another asset loads first), the hollow stand-in remains in the scene.
    const dummyGeo = new THREE.BufferGeometry();
    dummyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    dummyGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 2));
    const dummyMat = new THREE.MeshStandardMaterial({ map: makeLoadedImageTexture() });
    const otherLoaded: LoadedEscapeHeroAsset = {
      spec: {
        id: 'falling_blocks',
        glb: 'falling_blocks.glb',
        albedo: 'maps/falling_blocks_albedo.png',
        normal: 'maps/falling_blocks_normal.png',
        orm: 'maps/falling_blocks_orm.png',
      },
      geometry: dummyGeo,
      material: dummyMat,
      dispose: () => {
        dummyGeo.dispose();
        dummyMat.dispose();
      },
    };
    const targets = {
      group: unit.group,
      brokenLintelsMesh: unit.group.getObjectByName('escape_broken_lintels') as THREE.Mesh,
      ceilingChunksMesh: unit.group.getObjectByName('escape_falling_ceiling_chunks') as THREE.InstancedMesh,
      rubbleBlocksMesh: unit.group.getObjectByName('escape_falling_rubble_blocks') as THREE.InstancedMesh,
      doorwayHeapMesh: unit.doorwayHeapMesh,
      sandConesMesh: unit.group.getObjectByName('escape_sand_cones') as THREE.Mesh,
      fallingKingMesh: unit.fallingKingMesh,
      fallenKingMesh,
    };

    applyEscapeHeroAsset(targets, otherLoaded);
    expect(unit.group.getObjectByName('escape_fallen_king_hollow')).toBe(hollowBefore);
    expect(hollowBefore.visible).toBe(true);

    // Track the exact moment hollow is removed: the real model must already have the loaded material & be visible.
    const origMat = fallenKingMesh.material;
    let realModelReadyAtRemoval = false;
    const origRemove = hollowBefore.removeFromParent.bind(hollowBefore);
    hollowBefore.removeFromParent = () => {
      realModelReadyAtRemoval =
        fallenKingMesh.parent === unit.group &&
        fallenKingMesh.visible === true &&
        fallenKingMesh.material !== origMat &&
        fallenKingMesh.userData.isStandIn === false;
      return origRemove();
    };

    const kingLoaded: LoadedEscapeHeroAsset = {
      spec: {
        id: 'toppling_column',
        glb: 'toppling_column.glb',
        albedo: 'maps/toppling_column_albedo.png',
        normal: 'maps/toppling_column_normal.png',
        orm: 'maps/toppling_column_orm.png',
      },
      geometry: dummyGeo,
      material: dummyMat,
      dispose: () => {},
    };
    applyEscapeHeroAsset(targets, kingLoaded);

    expect(realModelReadyAtRemoval).toBe(true);
    expect(unit.group.getObjectByName('escape_fallen_king_hollow')).toBeUndefined();
    expect(fallenKingMesh.visible).toBe(true);
    expect(fallenKingMesh.userData.isStandIn).toBe(false);

    otherLoaded.dispose();
    unit.dispose();
  });

  it('detaches permanently disabled daylight shaft cones from unit.group in live play so they never enter warmup or stand-in inventory', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    expect(unit.group.getObjectByName('escape_daylight_shaft_outer')).toBeDefined();
    expect(unit.group.getObjectByName('escape_daylight_shaft_core')).toBeDefined();

    detachDisabledEscapeStandIns(unit.group);

    expect(unit.group.getObjectByName('escape_daylight_shaft_outer')).toBeUndefined();
    expect(unit.group.getObjectByName('escape_daylight_shaft_core')).toBeUndefined();

    const shaftRows = collectMeshInventory(unit.group).filter(
      (r) => r.rawLabel.includes('daylight_shaft'),
    );
    expect(shaftRows).toEqual([]);

    unit.dispose();
  });

  it('tags all night-outside meshes (sky dome, starfield, exterior framing) with built Escape rows so 0 rows are flagged', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const night = new EscapeNightAtmosphereController(1);
    night.apply(anchor, 1.0, 1.0);

    const checked: string[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
        checked.push(obj.name || 'unnamed');
        const resolved = resolveObjectPartId(obj);
        expect(resolved, `${obj.name} missing PARTS.json row`).not.toBeNull();
        expect(isDrawnAsStandIn(obj, resolved), `${obj.name} flagged by Rule 56`).toBe(false);
        expect(obj.userData.isStandIn, `${obj.name} userData.isStandIn`).toBe(false);
      }
    });
    expect(checked.length).toBeGreaterThanOrEqual(10);

    syncStandInFlags(scene);
    const flagged = collectMeshInventory(scene).filter((r) => r.isStandIn);
    expect(flagged).toEqual([]);

    night.dispose();
  });

  it('tags escape_torch_flames and escape_torch_wall_glow with a built Escape row so 0 gallery collapse FX rows are flagged', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const fx = new EscapeGalleryCollapseController(1);
    fx.apply(anchor, true, 0.5);

    const flames = scene.getObjectByName('escape_torch_flames');
    const glow = scene.getObjectByName('escape_torch_wall_glow');
    expect(flames).toBeDefined();
    expect(glow).toBeDefined();

    for (const obj of [flames!, glow!]) {
      const resolved = resolveObjectPartId(obj);
      expect(resolved, `${obj.name} missing PARTS.json row`).not.toBeNull();
      expect(isDrawnAsStandIn(obj, resolved), `${obj.name} flagged by Rule 56`).toBe(false);
      expect(obj.userData.isStandIn, `${obj.name} userData.isStandIn`).toBe(false);
    }

    syncStandInFlags(scene);
    const flagged = collectMeshInventory(scene).filter((r) => r.isStandIn);
    expect(flagged).toEqual([]);

    fx.dispose();
  });
});
