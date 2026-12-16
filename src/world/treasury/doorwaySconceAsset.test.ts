import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_BRONZE_ARTIFACTS_GLB,
} from './bronzeArtifactsAsset';
import {
  stripLegacyShellSconceCollar,
  TREASURY_DOORWAY_SCONCE_GLB,
  TREASURY_DOORWAY_SCONCE_MESH_NAMES,
} from './doorwaySconceAsset';

function parseGlbMeshes(glbRelPath: string): THREE.Group {
  const buf = readFileSync(resolve(process.cwd(), 'public', glbRelPath.replace(/^\//, '')));
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    meshes?: Array<{ name?: string; primitives?: Array<{ indices?: number; attributes?: Record<string, number> }> }>;
    accessors?: Array<{ count: number }>;
  };
  const root = new THREE.Group();
  for (const m of gltf.meshes ?? []) {
    const prim = m.primitives?.[0];
    const posCount = gltf.accessors?.[prim!.attributes!.POSITION!]?.count ?? 0;
    const idxCount = prim!.indices !== undefined ? (gltf.accessors?.[prim!.indices]?.count ?? 0) : posCount;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posCount * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posCount * 2), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(idxCount), 1));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    mesh.name = m.name ?? 'mesh';
    root.add(mesh);
  }
  return root;
}

describe('treasury doorway & sconce wall mount GLB asset (Ruling 538ch)', () => {
  it('replaces all three code-built doorway/sconce stand-ins with non-stand-in GLB meshes, lifts sconce light above cup rim, and disposes cleanly', async () => {
    const textures: THREE.Texture[] = [];
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_BRONZE_ARTIFACTS_GLB || url === TREASURY_DOORWAY_SCONCE_GLB) {
          return parseGlbMeshes(url);
        }
        throw new Error(`not mocked: ${url}`);
      },
      loadTexture: async (url) => {
        if (
          url.startsWith('/assets/treasury/bronze_artifacts_') ||
          url.startsWith('/assets/treasury/doorway_sconce_')
        ) {
          const buf = readFileSync(resolve(process.cwd(), 'public', url.replace(/^\//, '')));
          expect(buf.readUInt32BE(0)).toBe(0x89504e47);
          const tex = new THREE.Texture();
          tex.name = url;
          textures.push(tex);
          vi.spyOn(tex, 'dispose');
          return tex;
        }
        throw new Error(`not mocked: ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;

    for (const name of TREASURY_DOORWAY_SCONCE_MESH_NAMES) {
      let count = 0;
      let found: THREE.Object3D | null = null;
      unit.group.traverse((o) => {
        if (o.name === name) {
          count++;
          found = o;
        }
      });
      expect(count).toBe(1);
      expect(found).not.toBeNull();
      expect((found as unknown as THREE.Mesh).userData.isStandIn).toBe(false);
      expect((found as unknown as THREE.Mesh).userData.standin).toBe(false);
    }

    const sconceLight = unit.group.getObjectByName('treasury_wall_sconce_light');
    expect(sconceLight).toBeDefined();
    expect(sconceLight!.position.y).toBeGreaterThanOrEqual(-1.64);

    unit.dispose();
    unit.dispose();
    for (const t of textures) expect(t.dispose).toHaveBeenCalledTimes(1);
  });

  it('strips only the legacy duplicate sconce collar triangles from a treasury shell mesh', () => {
    const group = new THREE.Group();
    // Build a synthetic shell mesh with >= 1000 wall triangles + 2 legacy sconce collar triangles
    const wallTris = 1000;
    const collarTris = 2;
    const totalTris = wallTris + collarTris;
    const positions = new Float32Array(totalTris * 3 * 3);
    const indices = new Uint16Array(totalTris * 3);
    for (let t = 0; t < wallTris; t++) {
      const base = t * 9;
      positions[base] = 5.6; positions[base + 1] = -2.5; positions[base + 2] = -40.0;
      positions[base + 3] = 5.6; positions[base + 4] = -2.4; positions[base + 5] = -40.0;
      positions[base + 6] = 5.6; positions[base + 7] = -2.4; positions[base + 8] = -40.1;
      indices[t * 3] = t * 3;
      indices[t * 3 + 1] = t * 3 + 1;
      indices[t * 3 + 2] = t * 3 + 2;
    }
    for (let c = 0; c < collarTris; c++) {
      const t = wallTris + c;
      const base = t * 9;
      positions[base] = 5.95; positions[base + 1] = -1.865; positions[base + 2] = -38.60;
      positions[base + 3] = 6.12; positions[base + 4] = -1.865; positions[base + 5] = -38.55;
      positions[base + 6] = 6.08; positions[base + 7] = -1.865; positions[base + 8] = -38.65;
      indices[t * 3] = t * 3;
      indices[t * 3 + 1] = t * 3 + 1;
      indices[t * 3 + 2] = t * 3 + 2;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setIndex(new THREE.BufferAttribute(indices, 1));
    const shell = new THREE.Mesh(geom, new THREE.MeshBasicMaterial());
    shell.name = 'treasury';
    group.add(shell);

    const removed = stripLegacyShellSconceCollar(group);
    expect(removed).toBe(collarTris);
    expect(shell.geometry.getIndex()!.count).toBe(wallTris * 3);
    // Second call is a no-op
    expect(stripLegacyShellSconceCollar(group)).toBe(0);
    geom.dispose();
    (shell.material as THREE.Material).dispose();
  });
});
