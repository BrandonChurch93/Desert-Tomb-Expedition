// Job 494uu / Ruling 538td: burial deferred group must upgrade the carried gold burial mask
// (`tool_mask`, `hands.in-the-hand-gold-burial-mask`) via `upgradeBlockoutToolsInBrowser`
// so `isToolModelDrawn('mask')` is true before `lift_mask` and no stand-in mesh can draw in hand.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildToolMesh } from './models';
import { HERO_TOOL_SPECS, isHeroToolDrawn, loadHeroTool, upgradeToolRootWithHero } from './heroLoader';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function makeStubGltfLoader(meshName: string): GLTFLoader {
  return {
    loadAsync: async () => {
      const scene = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.24, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xd4af37 }),
      );
      mesh.name = meshName;
      scene.add(mesh);
      return { scene };
    },
  } as unknown as GLTFLoader;
}

function makeStubTexLoader(): THREE.TextureLoader {
  return {
    loadAsync: async () => new THREE.DataTexture(new Uint8Array([255, 215, 0, 255]), 1, 1),
  } as unknown as THREE.TextureLoader;
}

describe('Job 494uu / Ruling 538td: carried gold burial mask browser upgrade in case burial', () => {
  it('upgrades tool_mask inside case burial in blockoutCore.ts and awaits it before burial resolves', () => {
    const src = readFileSync(new URL('../scenes/blockoutCore.ts', import.meta.url), 'utf8');
    const burialIdx = src.indexOf("case 'burial':");
    const escapeIdx = src.indexOf("case 'escape':", burialIdx);
    expect(burialIdx).toBeGreaterThan(-1);
    expect(escapeIdx).toBeGreaterThan(burialIdx);
    const burialBlock = src.slice(burialIdx, escapeIdx);

    expect(burialBlock).toContain('upgradeBlockoutToolsInBrowser(this.toolMeshes');
    expect(burialBlock).toMatch(/toolIds:\s*\[\s*'mask'\s*\]/);
    expect(burialBlock).toMatch(/await\s+Promise\.all\(\[[\s\S]*maskToolP[\s\S]*\]\)/);
  });

  it('transitions tool_mask from isHeroToolDrawn=false (7 stand-ins) to isHeroToolDrawn=true with 0 visible stand-in meshes after upgrade', async () => {
    const toolMask = buildToolMesh('mask');
    // Before upgrade: stand-in meshes present, not drawn as hero model -> canTakeTool('mask') would be false.
    expect(isHeroToolDrawn(toolMask)).toBe(false);

    const spec = HERO_TOOL_SPECS.find((s) => s.id === 'mask');
    expect(spec).toBeDefined();
    const loaded = await loadHeroTool(
      spec!,
      '/assets/burial/mask',
      makeStubGltfLoader('mask_hero_mesh'),
      makeStubTexLoader(),
    );
    upgradeToolRootWithHero(toolMask, loaded);
    expect(isHeroToolDrawn(toolMask)).toBe(true);

    let visibleStandIns = 0;
    let visibleHeroMeshes = 0;
    toolMask.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj.visible) {
        if (obj.userData?.standin === true || obj.userData?.isStandIn === true) {
          visibleStandIns += 1;
        } else {
          visibleHeroMeshes += 1;
        }
      }
    });
    expect(visibleStandIns).toBe(0);
    expect(visibleHeroMeshes).toBeGreaterThanOrEqual(1);
    loaded?.dispose();
  });
});
