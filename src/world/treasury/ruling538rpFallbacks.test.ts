import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildTreasuryUnit } from './index';
import { TREASURY_FALLEN_FIGURE_REPLACES } from './fallenFigureAsset';

const DEAD_CODE_FALLBACK_NAMES = [
  'treasury_floor_limestone',
  'treasury_ceiling_rock',
  'treasury_wall_carved',
  'treasury_wall_dust_veil',
  'treasury_walls_and_pedestal',
  'treasury_doorway_wall',
  'treasury_doorway_arch',
  'treasury_sconce_mount',
  'treasury_clay_jars',
  'treasury_amphora_dust_drifts',
  'treasury_hero_chest_body',
  'treasury_hero_chest_lid',
  'treasury_chest_lining_cloth',
  'treasury_scorpion_jewel_gold',
  'treasury_scorpion_jewel_lapis',
  'treasury_closed_chests',
  'treasury_gold_heap_base',
  'treasury_gold_bangles_and_coins',
  'treasury_gold_coins_and_rings',
  'treasury_lapis_beads',
  'treasury_bronze_artifacts',
  'treasury_spoked_wheel',
  'treasury_toppled_statue',
  'treasury_cobwebs',
  'treasury_small_scorpions',
  'treasury_scarabs',
] as const;

const LIVE_VFX_HOST_NAMES = [
  'treasury_sconce_flame_core',
  'treasury_sconce_flame_outer',
  'treasury_dust_motes',
] as const;

function makeMockGlbRoot(url: string): THREE.Group {
  const root = new THREE.Group();
  root.name = `mock_${url}`;
  const addMesh = (name: string): void => {
    const geom = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const mat = new THREE.MeshStandardMaterial({ color: 0xc8a464 });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = name;
    root.add(mesh);
  };

  if (url.includes('treasury_dust_mote_card')) {
    addMesh('treasury_dust_mote_card');
  } else if (url.includes('hero_chest')) {
    addMesh('treasury_hero_chest_lid');
    addMesh('treasury_hero_chest_rim_cloth');
  } else if (url.includes('scorpion_jewel')) {
    addMesh('scorpion_jewel_gold');
    addMesh('scorpion_jewel_lapis');
  } else if (url.includes('doorway_sconce')) {
    addMesh('treasury_doorway_threshold');
    addMesh('treasury_doorway_reveal');
    addMesh('treasury_sconce_wall_mount');
  } else if (url.includes('bronze_artifacts')) {
    addMesh('treasury_bronze_artifacts');
  } else {
    addMesh('mesh_0');
  }
  return root;
}

function makeFakeIo(failPattern?: RegExp): BlenderAssetIo {
  return {
    loadGlb: async (url: string) => {
      if (failPattern && failPattern.test(url)) {
        throw new Error(`simulated refusal: ${url}`);
      }
      return makeMockGlbRoot(url);
    },
    loadTexture: async (url: string) => {
      if (failPattern && failPattern.test(url)) {
        throw new Error(`simulated texture refusal: ${url}`);
      }
      return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    },
  };
}

describe('Ruling 538rp — Treasury dead-code fallback cure and zero hidden leftover rows', () => {
  afterEach(() => {
    setSectionLoadRetry(null);
    vi.restoreAllMocks();
  });

  it('constructs 0 dead-code fallback meshes in live play, leaves 0 hidden leftover rows after load, and keeps play controls working', async () => {
    let alive = true;
    const failures: Array<{ section: string; tries: number; err: unknown }> = [];
    setSectionLoadRetry({
      sleep: () => new Promise((r) => setTimeout(r, 5)),
      keepGoing: () => alive && failures.length < 1,
      onFailed: (section, tries, _waitMs, err) => {
        failures.push({ section, tries, err: String(err) });
      },
    });
    const unit = buildTreasuryUnit({
      seed: 404,
      tier: 'rough',
      blenderAssets: makeFakeIo(),
      deferTextures: false,
    });

    // Before made assets finish loading: 0 dead-code fallback meshes exist, only the 3 live VFX host meshes.
    expect(unit.meshes.map((m) => m.name).sort()).toEqual([...LIVE_VFX_HOST_NAMES].sort());
    for (const deadName of DEAD_CODE_FALLBACK_NAMES) {
      expect(unit.group.getObjectByName(deadName)).toBeUndefined();
    }

    const ready = await unit.blenderReady;
    expect(failures).toEqual([]);
    expect(ready).toBe(true);

    // After load: 0 hidden leftover rows (no invisible meshes in the scene graph) and 0 code-made fallbacks.
    const hiddenMeshes: string[] = [];
    unit.group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.visible) hiddenMeshes.push(obj.name || '(unnamed)');
    });
    expect(hiddenMeshes).toEqual([]);
    expect(unit.group.getObjectByName(TREASURY_FALLEN_FIGURE_REPLACES)).toBeUndefined();
    const reusedByMadeAsset = new Set<string>([
      'treasury_bronze_artifacts',
      'treasury_wall_dust_veil',
      'treasury_amphora_dust_drifts',
      'treasury_hero_chest_lid',
      'treasury_cobwebs',
    ]);
    for (const deadName of DEAD_CODE_FALLBACK_NAMES) {
      if (reusedByMadeAsset.has(deadName)) continue;
      expect(unit.group.getObjectByName(deadName)).toBeUndefined();
    }

    // Play & interaction controls work with 0 code-made fallbacks.
    const lidPivot = unit.group.getObjectByName('treasury_hero_chest_lid_pivot')!;
    expect(lidPivot).toBeDefined();
    const closedZ = lidPivot.rotation.z;
    unit.setChestOpen(1);
    expect(lidPivot.rotation.z).toBeLessThan(closedZ);

    unit.setJewelTaken(true);
    expect(unit.getScorpionJewelAsset()?.mesh.visible).toBe(false);
    unit.setJewelTaken(false);
    expect(unit.getScorpionJewelAsset()?.mesh.visible).toBe(true);

    unit.setWallBrushed(true);
    const veilAsset = unit.group.getObjectByName('treasury_wall_dust_veil_asset')!;
    expect(veilAsset).toBeDefined();
    expect(veilAsset.visible).toBe(false);
    unit.setWallBrushed(false);
    expect(veilAsset.visible).toBe(true);

    unit.setSconceLit(false);
    expect(unit.lights[0].visible).toBe(false);
    unit.setSconceLit(true);
    expect(unit.lights[0].visible).toBe(true);
    unit.update(1.25);

    alive = false;
    unit.dispose();
  });

  it('fails loudly and keeps retrying without falling back to code-made meshes when a made model is refused in live play', async () => {
    let alive = true;
    const failures: Array<{ section: string; tries: number; err: string }> = [];
    setSectionLoadRetry({
      sleep: () => new Promise((r) => setTimeout(r, 20)),
      keepGoing: () => alive && failures.length < 10,
      onFailed: (section, tries, _waitMs, err) => {
        failures.push({ section, tries, err: String(err) });
      },
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    let allowWallDustVeil = false;
    const baseIo = makeFakeIo();
    const gatedIo: BlenderAssetIo = {
      loadGlb: async (url: string) => {
        if (url.includes('wall_dust_veil.glb') && !allowWallDustVeil) {
          throw new Error('refused: wall_dust_veil.glb');
        }
        return baseIo.loadGlb(url);
      },
      loadTexture: baseIo.loadTexture,
    };

    const unit = buildTreasuryUnit({
      seed: 404,
      tier: 'rough',
      blenderAssets: gatedIo,
      deferTextures: false,
    });

    let resolved = false;
    void unit.blenderReady.then(() => {
      resolved = true;
    });

    // Wait for at least two retry cycles while wall_dust_veil.glb is refused.
    await new Promise((r) => setTimeout(r, 60));
    expect(resolved).toBe(false);
    expect(unit.group.getObjectByName('treasury_wall_dust_veil')).toBeUndefined();
    expect(failures.length).toBeGreaterThanOrEqual(2);
    expect(failures[0].section).toBe('pillars_treasury');
    expect(failures[0].err).toContain('wall_dust_veil');

    // Once the asset is served, live load completes cleanly with 0 hidden leftover rows.
    allowWallDustVeil = true;
    const ready = await unit.blenderReady;
    expect(ready).toBe(true);
    expect(unit.group.getObjectByName('treasury_wall_dust_veil_asset')).toBeDefined();
    alive = false;
    unit.dispose();
  });
});
