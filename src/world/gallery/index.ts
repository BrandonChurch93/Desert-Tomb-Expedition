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
import { hideKing3CodeStaging, loadKing3, type LoadedKing3 } from './kings/king3'; // King 3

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
  let builtKing3: LoadedKing3 | null = null; // King 3
  let lastLitFlags: readonly boolean[] = options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT; // King 3
  let lastTick = 0; // King 3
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
          .then((bay1) => // King 3: loads after the first bay, so that capture waits for both on bay1Ready
            loadKing3({ seed }) // King 3
              .then((king3) => { // King 3
                if (disposed) { king3.dispose(); return bay1; } // King 3
                builtKing3 = king3; // King 3
                hideKing3CodeStaging(kings.meshes); // King 3: the staging king at left 3 stays in the scene, hidden
                king3.setLitTorches(lastLitFlags, lastTick); // King 3
                group.add(king3.group); // King 3
                return bay1; // King 3
              }) // King 3
              .catch((err) => { console.warn('[gallery.king3] load failed:', err); return bay1; })) // King 3
      : Promise.resolve(null);

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    torches.setLitTorches(litFlags, timeS);
    lastBay1Lit = litFlags[0] ?? false;
    lastLitFlags = litFlags; lastTick = Math.round(timeS * 60); // King 3
    if (builtKing3) (builtKing3 as LoadedKing3).setLitTorches(litFlags, lastTick); // King 3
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
    bay1Ready,
    dispose: () => {
      disposed = true;
      builtBay1?.dispose();
      (builtKing3 as LoadedKing3 | null)?.dispose(); // King 3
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
