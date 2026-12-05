// Smooth grey clay view override (Task 63).
//
// Why we do not use a single `scene.overrideMaterial`:
// In Three.js, a single `scene.overrideMaterial` is compiled once per material/program cache entry;
// if the first geometry compiled against it carries no `normal` attribute (for example a THREE.Points
// cloud or a normal-less mesh such as `gallery_king3_rubble`, `gallery_ceiling_opening_stone`,
// `gallery_ceiling_opening_lip`, or `ramp_day_shafts_baked`), Three.js compiles the shader with
// `#define FLAT_SHADED` and keeps flat face shading for every subsequent mesh in the scene.
//
// Keeping point clouds / non-mesh primitives out of the clay mesh override and splitting meshes
// between two dedicated clay materials (`smoothMat` only for meshes with a `normal` attribute,
// `flatMat` only for normal-less meshes) guarantees smooth shading on every mesh with normals
// regardless of traversal or compilation order, with zero changes to any unit's files.

import * as THREE from 'three';

export interface ClayMaterials {
  readonly smooth: THREE.MeshStandardMaterial;
  readonly flat: THREE.MeshStandardMaterial;
}

export interface ClayOverrideStats {
  smoothMeshCount: number;
  flatMeshCount: number;
  hiddenNonMeshCount: number;
  flatMeshNames: string[];
  hiddenNonMeshNames: string[];
}

export interface ClayOverrideHandle {
  readonly stats: ClayOverrideStats;
  restore(): void;
}

/** Create the dedicated smooth and flat grey clay materials (never shared across normal-less geometry). */
export function createClayMaterials(): ClayMaterials {
  const smooth = new THREE.MeshStandardMaterial({
    name: 'engine_clay_smooth',
    color: 0x9c9c9c,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
    flatShading: false,
  });
  const flat = new THREE.MeshStandardMaterial({
    name: 'engine_clay_flat',
    color: 0x9c9c9c,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  return { smooth, flat };
}

/** True iff the mesh geometry carries a non-empty `normal` vertex attribute. */
export function meshHasNormals(mesh: THREE.Mesh): boolean {
  const geom = mesh.geometry as THREE.BufferGeometry | undefined;
  const normalAttr = geom?.attributes?.normal;
  return Boolean(normalAttr && normalAttr.count > 0);
}

/**
 * Apply per-object grey clay overrides to `root` without touching `scene.overrideMaterial`.
 * - Every `THREE.Mesh` with a `normal` attribute receives `materials.smooth` (`flatShading: false`).
 * - Every `THREE.Mesh` without a `normal` attribute receives `materials.flat` (`flatShading: true`).
 * - Point clouds (`THREE.Points`), lines, and sprites are hidden during the clay pass so they never
 *   compile against `materials.smooth` or clutter the form-only clay view.
 * Call `restore()` in a `finally` block to restore every original material and visibility flag.
 */
export function applyClayOverrides(
  root: THREE.Object3D,
  materials: ClayMaterials,
): ClayOverrideHandle {
  const savedMaterials: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];
  const savedVisibility: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
  const flatMeshNames: string[] = [];
  const hiddenNonMeshNames: string[] = [];
  let smoothMeshCount = 0;

  root.traverse((obj) => {
    const anyObj = obj as THREE.Object3D & {
      isMesh?: boolean;
      isPoints?: boolean;
      isLine?: boolean;
      isSprite?: boolean;
    };
    if (anyObj.isPoints || anyObj.isLine || anyObj.isSprite) {
      savedVisibility.push({ obj, visible: obj.visible });
      obj.visible = false;
      hiddenNonMeshNames.push(obj.name || obj.type);
      return;
    }
    if (anyObj.isMesh) {
      const mesh = obj as THREE.Mesh;
      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const isTransparentVfx =
        matList.length > 0 &&
        matList.every((m) => Boolean(m && (m.transparent || m.depthWrite === false)));
      if (isTransparentVfx) {
        savedVisibility.push({ obj, visible: obj.visible });
        obj.visible = false;
        hiddenNonMeshNames.push(mesh.name || 'transparent_vfx');
        return;
      }
      savedMaterials.push({ mesh, material: mesh.material });
      if (meshHasNormals(mesh)) {
        mesh.material = materials.smooth;
        smoothMeshCount++;
      } else {
        mesh.material = materials.flat;
        flatMeshNames.push(mesh.name || 'unnamed_mesh');
      }
    }
  });

  let restored = false;
  return {
    stats: {
      smoothMeshCount,
      flatMeshCount: flatMeshNames.length,
      hiddenNonMeshCount: hiddenNonMeshNames.length,
      flatMeshNames,
      hiddenNonMeshNames,
    },
    restore() {
      if (restored) return;
      restored = true;
      for (const entry of savedMaterials) {
        entry.mesh.material = entry.material;
      }
      for (const entry of savedVisibility) {
        entry.obj.visible = entry.visible;
      }
    },
  };
}
