// Rulings 538rl item 7 / 538ro part B item 1:
// The 4 code-made hand items that count as stand-ins (src/hands/models.ts:754, 907, 1043, 1671 —
// T-A_torch, T-B_prybar, T-C_sundisc, and torch_holder_{wall,stake,standing}):
// 1. In live play (sectionLoadRetry set), none of the 4 draws any visible stand-in mesh at
//    construction time or while GLB downloads are pending/retrying (without toggling torch.light.visible).
// 2. After upgradeToolRootWithHero, zero stand-in meshes remain under torch/prybar/disc (including
//    torch_ember_bed removed) and root.userData.standin / isStandIn are cleared to false.
// 3. In capture/film/test mode (sectionLoadRetry null), procedural meshes stay visible as before.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildPitchTorch,
  buildPryBar,
  buildSunDisc,
  buildTorchHolderMesh,
  type TorchHolderVariant,
} from './models';
import {
  HERO_TOOL_SPECS,
  upgradeToolRootWithHero,
  type LoadedHeroTool,
} from './heroLoader';
import { setSectionLoadRetry } from '../core/sectionLoadRetry';

function countVisibleStandInMeshes(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    if (obj.userData?.isStandIn !== true && obj.userData?.standin !== true) return;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return;
      cur = cur.parent;
    }
    count++;
  });
  return count;
}

function makeFakeLoadedHero(id: 'torch' | 'prybar' | 'disc'): LoadedHeroTool {
  const spec = HERO_TOOL_SPECS.find((s) => s.id === id)!;
  const root = new THREE.Group();
  root.name = `hero_tool_${id}`;
  const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
  const mat = new THREE.MeshStandardMaterial({ color: 0x886644 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `${id}_glb_mesh`;
  mesh.userData = {
    unit: 'hands',
    toolId: id,
    builtBy: 'blender',
    heroTool: true,
    isStandIn: false,
    standin: false,
  };
  root.add(mesh);

  const geometrySwaps =
    id === 'torch'
      ? new Map<string, THREE.BufferGeometry>([
          ['torch_flame_outer', new THREE.BoxGeometry(0.02, 0.05, 0.02)],
          ['torch_flame_core', new THREE.BoxGeometry(0.01, 0.03, 0.01)],
          ['torch_smoke_plume', new THREE.BoxGeometry(0.02, 0.06, 0.02)],
          ['torch_sparks', new THREE.BoxGeometry(0.005, 0.005, 0.005)],
        ])
      : undefined;

  return {
    spec,
    root,
    material: mat,
    ...(geometrySwaps ? { geometrySwaps } : {}),
    dispose: () => {
      geo.dispose();
      mat.dispose();
      if (geometrySwaps) {
        for (const g of geometrySwaps.values()) g.dispose();
      }
    },
  };
}

afterEach(() => {
  setSectionLoadRetry(null);
});

describe('Ruling 538ro part B: 4 code-made hand stand-ins (torch, prybar, disc, torch_holder)', () => {
  it('1. draws 0 visible stand-in meshes in live play (sectionLoadRetry set) at construction time without touching torch.light.visible', () => {
    setSectionLoadRetry({
      sleep: () => new Promise(() => {}),
      keepGoing: () => true,
    });

    const torch = buildPitchTorch({ seed: 1 });
    const prybar = buildPryBar({ seed: 1 });
    const disc = buildSunDisc({ seed: 1 });
    const variants: TorchHolderVariant[] = ['wall', 'stake', 'standing'];
    const holders = variants.map((variant) => buildTorchHolderMesh({ seed: 1, variant }));

    expect(countVisibleStandInMeshes(torch.root)).toBe(0);
    expect(torch.light.visible).toBe(true);
    expect(countVisibleStandInMeshes(prybar.root)).toBe(0);
    expect(countVisibleStandInMeshes(disc.root)).toBe(0);
    for (const h of holders) {
      expect(countVisibleStandInMeshes(h.root)).toBe(0);
    }

    torch.dispose();
    prybar.dispose();
    disc.dispose();
    for (const h of holders) h.dispose();
  });

  it('2. removes all stand-in meshes (including torch_ember_bed) and clears root standin flags after upgradeToolRootWithHero', () => {
    const torch = buildPitchTorch({ seed: 1 });
    const prybar = buildPryBar({ seed: 1 });
    const disc = buildSunDisc({ seed: 1 });

    const loadedTorch = makeFakeLoadedHero('torch');
    const loadedPrybar = makeFakeLoadedHero('prybar');
    const loadedDisc = makeFakeLoadedHero('disc');

    upgradeToolRootWithHero(torch.root, loadedTorch);
    upgradeToolRootWithHero(prybar.root, loadedPrybar);
    upgradeToolRootWithHero(disc.root, loadedDisc);

    for (const root of [torch.root, prybar.root, disc.root]) {
      expect(root.userData.standin).toBe(false);
      expect(root.userData.isStandIn).toBe(false);
      let remainingStandInMeshes = 0;
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && (obj.userData?.standin === true || obj.userData?.isStandIn === true)) {
          remainingStandInMeshes++;
        }
      });
      expect(remainingStandInMeshes).toBe(0);
    }
    expect(torch.root.getObjectByName('torch_ember_bed')).toBeUndefined();

    loadedTorch.dispose();
    loadedPrybar.dispose();
    loadedDisc.dispose();
    torch.dispose();
    prybar.dispose();
    disc.dispose();
  });
});
