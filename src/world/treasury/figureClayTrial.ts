// Distinct clay loader trial for the fallen gold treasury figure (MPFB v2.0.18 CC0 base).
// Kept strictly on a trial branch (never installed on main). Replaces only the stand-in
// `treasury_toppled_statue` when loaded; leaves chests, jars, walk, and gallery kings untouched.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const TREASURY_FIGURE_CLAY_URL = '/assets/pillars_treasury/treasury_statue_clay.glb';

/**
 * Fixed anchor & S05 diagonal side-lean placement in Area 4a (treasury).
 * Floor y = -3.500 m; carved north wall z = -42.250 m; spoked wheel [8.832, -3.0, -41.95].
 * Mid-stature (0.80 m) lands at the layout fixed anchor [9.224, -2.700, -41.710] (+0.19 m Z wall clearance),
 * leaning diagonally toward the north-left wall beside the spoked wheel as in S05.
 */
export const TREASURY_FIGURE_CLAY_POSE = {
  footPivot: [9.62, -3.50, -41.60] as const,
  rotationOrder: 'YXZ' as const,
  pitchXDeg: -12, // leans back gently toward carved north wall (z = -42.25)
  yawYDeg: -16,   // turns slightly toward treasury.s05 camera at [6.0, -2.124, -38.004]
  rollZDeg: 26,   // diagonal side lean to viewer's left (-X) toward spoked wheel & wall
} as const;

export interface LoadedTreasuryFigureClay {
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export async function attachTreasuryFigureClayTrial(
  group: THREE.Group,
): Promise<LoadedTreasuryFigureClay | null> {
  if (typeof document === 'undefined') return null;
  let loaded: THREE.Object3D;
  try {
    const loader = new GLTFLoader();
    loaded = (await loader.loadAsync(TREASURY_FIGURE_CLAY_URL)).scene;
  } catch (err) {
    console.warn(`[treasury] Clay figure trial not loaded: ${String(err)}`);
    return null;
  }

  // Neutral sculptural matte clay material so silhouette, face, hands, crown, and folds read cleanly
  const material = new THREE.MeshStandardMaterial({
    name: 'treasury_figure_clay_trial',
    color: new THREE.Color('#b8b0a3'),
    roughness: 0.72,
    metalness: 0.0,
  });

  const geometries: THREE.BufferGeometry[] = [];
  loaded.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      partId: 'treasury.small-gold-statue-with-a-rayed-crown-toppled-aga',
      clayTrial: true,
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    geometries.push(mesh.geometry);
  });

  if (geometries.length === 0) {
    material.dispose();
    return null;
  }

  // Hide stand-in statue only after clean load
  group.traverse((o) => {
    if (o.name === 'treasury_toppled_statue') {
      o.visible = false;
    }
  });

  const DEG2RAD = Math.PI / 180;
  loaded.name = 'treasury_figure_clay_trial';
  loaded.position.set(...TREASURY_FIGURE_CLAY_POSE.footPivot);
  loaded.rotation.order = TREASURY_FIGURE_CLAY_POSE.rotationOrder;
  loaded.rotation.set(
    TREASURY_FIGURE_CLAY_POSE.pitchXDeg * DEG2RAD,
    TREASURY_FIGURE_CLAY_POSE.yawYDeg * DEG2RAD,
    TREASURY_FIGURE_CLAY_POSE.rollZDeg * DEG2RAD,
  );
  group.add(loaded);

  return {
    object: loaded,
    material,
    dispose: () => {
      group.remove(loaded);
      for (const g of geometries) g.dispose();
      material.dispose();
    },
  };
}
