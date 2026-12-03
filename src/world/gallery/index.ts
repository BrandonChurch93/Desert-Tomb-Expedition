// Phase 3 look-sample builder for Area 7 (The gallery of kings).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import { buildGalleryArchitecture } from './architecture';
import { countGeometryTriangles, makeTransform, mergeGeometryParts, type GeometryPart } from './geometry';
import { buildGalleryKings } from './kings';
import { createGalleryMaterials } from './materials';
import {
  GALLERY_AREA_ID,
  GALLERY_BOUNDS,
  GALLERY_BUDGET,
  GALLERY_DEFAULT_SEED,
  GALLERY_SCORPION_REST,
  GALLERY_UNIT,
  LOOK_SAMPLE_TORCHES_LIT,
} from './spec';
import { createGalleryTextureAtlas } from './textures';
import { buildGalleryTorches } from './torches';
import { hideBay1CodeStaging } from './bay1/hideStaging';
import { loadGalleryBay1, type LoadedGalleryBay1 } from './bay1/loader';
import { hideKing7CodeStaging, loadKing7, type LoadedKing7 } from './kings/king7'; // King 7 (right 1), in work

const DEG2RAD = Math.PI / 180;

export interface GalleryBuildOptions {
  readonly seed?: number;
  /** Initial lit state for the 16 wall torches (defaults to the 6-torch LOOK/S08 look-sample state). */
  readonly initialTorchesLit?: readonly boolean[];
}

export interface GalleryStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
}

export interface GalleryBuildResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly scorpionMesh: THREE.Mesh;
  readonly stats: GalleryStats;
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly setLookSampleLighting: () => void;
  readonly bay1Ready: Promise<LoadedGalleryBay1 | null>;
  readonly king7Ready: Promise<LoadedKing7 | null>; // King 7 (right 1), in work
  readonly dispose: () => void;
}

/** Builds a low-draw-call sculpted chitin scorpion mesh for Area 7's dark end bay (moves with mechanisms). */
function buildScorpionMesh(material: THREE.MeshStandardMaterial): {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
} {
  const parts: GeometryPart[] = [];
  // Carapace & segmented abdomen centred in local space fitting [1.6, 1.2, 3.0]
  parts.push({
    geometry: new THREE.BoxGeometry(0.86, 0.42, 1.35),
    matrix: makeTransform(0, 0.0, 0.1),
  });
  parts.push({
    geometry: new THREE.SphereGeometry(0.42, 8, 6),
    matrix: makeTransform(0, 0.02, -0.58, 0, 0, 0, 1.0, 0.6, 1.0),
  });
  // Arched segmented tail + stinger
  parts.push({
    geometry: new THREE.CylinderGeometry(0.14, 0.18, 0.56, 8),
    matrix: makeTransform(0, 0.24, 0.88, -0.65, 0, 0),
  });
  parts.push({
    geometry: new THREE.CylinderGeometry(0.11, 0.14, 0.54, 8),
    matrix: makeTransform(0, 0.56, 1.04, 0.15, 0, 0),
  });
  parts.push({
    geometry: new THREE.ConeGeometry(0.08, 0.34, 6),
    matrix: makeTransform(0, 0.72, 0.82, -1.2, 0, 0),
  });
  // Two front pincers
  for (const s of [-1, 1]) {
    parts.push({
      geometry: new THREE.CylinderGeometry(0.09, 0.11, 0.62, 6),
      matrix: makeTransform(s * 0.48, -0.02, -0.82, Math.PI / 2, s * 0.3, 0),
    });
    parts.push({
      geometry: new THREE.ConeGeometry(0.14, 0.44, 6),
      matrix: makeTransform(s * 0.56, -0.02, -1.24, -Math.PI / 2, -s * 0.2, 0),
    });
    // Four jointed legs per side
    for (let leg = 0; leg < 4; leg++) {
      const lz = -0.35 + leg * 0.3;
      parts.push({
        geometry: new THREE.CylinderGeometry(0.045, 0.04, 0.62, 6),
        matrix: makeTransform(s * 0.58, -0.22, lz, 0, 0, -s * 0.85),
      });
    }
  }

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'gallery_giant_scorpion';
  mesh.position.set(
    GALLERY_SCORPION_REST.centre[0],
    GALLERY_SCORPION_REST.centre[1],
    GALLERY_SCORPION_REST.centre[2],
  );
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = GALLERY_SCORPION_REST.turnYDeg * DEG2RAD;
  mesh.userData = {
    standin: false,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: 'Giant scorpion at rest in the dark end bay',
    kind: 'prop',
    moves: true,
  };
  return { mesh, geometry };
}

/**
 * Builds the complete Phase 3 look-sample Gallery of Kings group.
 * Deterministic for a given seed; stays well within budgets.rough (200k tris, 100 draw calls, 256 MB textures).
 */
export function buildGalleryLookSample(options: GalleryBuildOptions = {}): GalleryBuildResult {
  const seed = options.seed ?? GALLERY_DEFAULT_SEED;
  const rng = new SeededRandom(seed);

  const atlas = createGalleryTextureAtlas(seed);
  const materials = createGalleryMaterials(atlas);
  const arch = buildGalleryArchitecture(materials, rng);
  const kings = buildGalleryKings(materials);
  const torches = buildGalleryTorches(
    materials,
    seed,
    options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT,
  );
  const scorpion = buildScorpionMesh(materials.scorpionChitin);

  const group = new THREE.Group();
  group.name = `area_${GALLERY_AREA_ID}_${GALLERY_UNIT}`;

  const meshes: THREE.Mesh[] = [
    ...arch.meshes,
    ...kings.meshes,
    ...torches.meshes,
    scorpion.mesh,
  ];
  for (const m of meshes) {
    group.add(m);
  }
  for (const l of torches.lights) {
    group.add(l);
  }

  let triangles = 0;
  for (const m of meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }

  const stats: GalleryStats = {
    triangles,
    drawCalls: meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: torches.lights.length,
  };

  const disposables: Array<{ dispose(): void }> = [
    ...arch.disposables,
    ...kings.disposables,
    ...torches.disposables,
    scorpion.geometry,
  ];

  let builtBay1: LoadedGalleryBay1 | null = null;
  let disposed = false;
  let lastBay1Lit = (options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT)[0] ?? true;

  const bay1Ready: Promise<LoadedGalleryBay1 | null> =
    typeof window !== 'undefined'
      ? loadGalleryBay1({ seed })
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            builtBay1 = loaded;
            hideBay1CodeStaging(meshes, torches.lights);
            loaded.setTorchLit(lastBay1Lit, 0);
            group.add(loaded.group);
            return loaded;
          })
          .catch((err) => {
            console.warn('[gallery.bay1] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  // King 7 (right 1), in work: the Blender figure is loaded after the first bay (so its staging hider chains on the
  // bay's), added to the group, and the code staging figure at that plinth is hidden without being deleted.
  let king7: LoadedKing7 | null = null; // King 7
  let lastKing7Lit: readonly boolean[] = options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT; // King 7
  const king7Ready: Promise<LoadedKing7 | null> = // King 7
    typeof window !== 'undefined' // King 7
      ? bay1Ready // King 7
          .then(() => loadKing7()) // King 7
          .then((loaded) => { // King 7
            if (disposed) { // King 7
              loaded.dispose(); // King 7
              return null; // King 7
            } // King 7
            king7 = loaded; // King 7
            loaded.setTorchesLit(lastKing7Lit); // King 7
            hideKing7CodeStaging(meshes); // King 7
            group.add(loaded.group); // King 7
            return loaded; // King 7
          }) // King 7
          .catch((err) => { // King 7
            console.warn('[gallery.king7] load failed:', err); // King 7
            return null; // King 7
          }) // King 7
      : Promise.resolve(null); // King 7

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    torches.setLitTorches(litFlags, timeS);
    lastKing7Lit = litFlags; // King 7
    if (king7) king7.setTorchesLit(litFlags); // King 7: each light layer follows its torch
    lastBay1Lit = litFlags[0] ?? false;
    if (builtBay1) {
      builtBay1.setTorchLit(lastBay1Lit, Math.round(timeS * 60));
    }
  };

  return {
    group,
    meshes,
    lights: torches.lights,
    scorpionMesh: scorpion.mesh,
    stats,
    setLitTorches,
    setLookSampleLighting: () => setLitTorches(LOOK_SAMPLE_TORCHES_LIT, 0),
    bay1Ready: king7Ready.then(() => bay1Ready), // King 7 (right 1), in work: capture waits on bay1Ready (src/main.ts), so it waits for this king too
    king7Ready, // King 7 (right 1), in work
    dispose: () => {
      disposed = true;
      builtBay1?.dispose();
      king7?.dispose(); // King 7 (right 1), in work
      for (const d of disposables) d.dispose();
      materials.dispose();
      atlas.dispose();
    },
  };
}

export { loadGalleryBay1 };

export {
  GALLERY_AREA_ID,
  GALLERY_BOUNDS,
  GALLERY_BUDGET,
  GALLERY_DEFAULT_SEED,
  GALLERY_UNIT,
  LOOK_SAMPLE_TORCHES_LIT,
};
