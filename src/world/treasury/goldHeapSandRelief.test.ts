import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TREASURY_ASSET } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_GOLD_HEAP_SAND_RELIEF_BASINS,
  relieveTreasuryGoldHeapSandPokeThrough,
} from './goldHeapSandRelief';

async function loadTreasuryGlb(): Promise<THREE.Group> {
  const buf = readFileSync(resolve(process.cwd(), 'public/assets/pillars_treasury/treasury.glb'));
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((res, rej) => {
    loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej);
  });
  return gltf.scene;
}

describe('treasury gold-heap sand ridge relief (Ruling 538cf)', () => {
  it('relieves sand ridge vertices under the central bowl and fallen goblet and restores cleanly', async () => {
    const glbScene = await loadTreasuryGlb();
    const shell = new THREE.Group();
    shell.name = TREASURY_ASSET.id;
    shell.add(glbScene);
    const root = new THREE.Group();
    root.add(shell);

    const mesh = glbScene.children.find((c): c is THREE.Mesh => c instanceof THREE.Mesh)
      ?? (() => {
        let found: THREE.Mesh | null = null;
        glbScene.traverse((o) => { if (!found && o instanceof THREE.Mesh) found = o; });
        return found!;
      })();
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const beforeYs = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) beforeYs[i] = pos.getY(i);

    const { relievedVertices, restore } = relieveTreasuryGoldHeapSandPokeThrough(root);
    expect(relievedVertices).toBeGreaterThanOrEqual(40);

    // Check every sand vertex inside each basin inner radius stays at or below basin.maxY
    // and no vertex drops below the -3.50 floor.
    let minSandY = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < beforeYs[i]! - 1e-5) {
        if (y < minSandY) minSandY = y;
        const x = pos.getX(i);
        const z = pos.getZ(i);
        for (const basin of TREASURY_GOLD_HEAP_SAND_RELIEF_BASINS) {
          if (Math.hypot(x - basin.cx, z - basin.cz) <= basin.innerRadius) {
            expect(y).toBeLessThanOrEqual(basin.maxY + 1e-4);
          }
        }
      }
    }
    expect(minSandY).toBeGreaterThanOrEqual(-3.5 - 1e-5);

    restore();
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeCloseTo(beforeYs[i]!, 6);
    }
  });
});
