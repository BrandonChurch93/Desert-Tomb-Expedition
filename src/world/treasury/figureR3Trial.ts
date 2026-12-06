// Distinct Round 3 trial loader for the fallen gold treasury figure (MPFB v2.0.18 CC0 base).
// Kept strictly on a trial branch (never installed on main). Preserves R1 figureClayTrial.ts,
// R2 figureR2Trial.ts, treasury_statue_clay.glb, and treasury_statue_clay_r2.glb unchanged.
// Supports switching between:
//   - 'clay_r2' : preserved R2 clay GLB at R2 pose (before comparison)
//   - 'gold_r2' : preserved R2 GLB with R2 satin-gold material at R2 pose (before comparison)
//   - 'clay_r3' : refined R3 clay GLB at exact triangle-checked R3 load-path pose
//   - 'gold_r3' : refined R3 GLB with localized antique yellow-gold finish (COLOR_0) at R3 pose
// Uses ONLY the existing treasury room lighting (no compensating light or exposure).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { TreasuryTextureAtlas } from './textures';
import { TREASURY_FIGURE_R2_POSE, TREASURY_FIGURE_R2_URL } from './figureR2Trial';

export const TREASURY_FIGURE_R3_URL = '/assets/pillars_treasury/treasury_statue_clay_r3.glb';

export type TreasuryFigureR3Variant = 'clay_r2' | 'gold_r2' | 'clay_r3' | 'gold_r3';

/**
 * Exact triangle-checked load-path pose solved against actual `treasury.glb` triangles
 * (north carved wall z = -42.2500 m, stone floor y = -3.5000 m) and the tilted bronze
 * spoked wheel torus (`[8.832, -3.0, -41.95]`, R = 0.455 m, r = 0.045 m, tiltX = -0.18 rad):
 * - Upper back / scapula rests flush on carved wall at z = -42.2500 m (0.000 m gap, 24 verts <= 3 mm).
 * - Crown stays cleanly forward of wall (+0.0256 m clearance; never props the figure).
 * - Planted right sole rests flat on stone floor at y = -3.5000 m (0.000 m gap, 22 verts <= 3 mm,
 *   38 verts <= 6 mm, 6.88 cm heel/sole contact span).
 * - Spoked wheel torus cleared by +0.0393 m (zero rim/spoke penetration).
 */
export const TREASURY_FIGURE_R3_POSE = {
  footPivot: [9.76, -3.463, -41.8606] as const,
  rotationOrder: 'XYZ' as const,
  rotRad: [-0.22, -0.12, 0.32] as const,
} as const;

export interface LoadedTreasuryFigureR3 {
  readonly setVariant: (variant: TreasuryFigureR3Variant) => void;
  readonly getVariant: () => TreasuryFigureR3Variant;
  readonly dispose: () => void;
}

function applyMeshProps(
  obj: THREE.Object3D,
  material: THREE.Material,
  geometries: THREE.BufferGeometry[],
): void {
  obj.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      partId: 'treasury.small-gold-statue-with-a-rayed-crown-toppled-aga',
      r3Trial: true,
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    geometries.push(mesh.geometry);
  });
}

export async function attachTreasuryFigureR3Trial(
  group: THREE.Group,
  atlas: TreasuryTextureAtlas,
): Promise<LoadedTreasuryFigureR3 | null> {
  if (typeof document === 'undefined') return null;

  const loader = new GLTFLoader();
  let r2Obj: THREE.Object3D;
  let r3Obj: THREE.Object3D;
  try {
    const [r2Gltf, r3Gltf] = await Promise.all([
      loader.loadAsync(TREASURY_FIGURE_R2_URL),
      loader.loadAsync(TREASURY_FIGURE_R3_URL),
    ]);
    r2Obj = r2Gltf.scene;
    r3Obj = r3Gltf.scene;
  } catch (err) {
    console.warn(`[treasury] R3 figure trial not loaded: ${String(err)}`);
    return null;
  }

  // Neutral matte clay for apples-to-apples silhouette & load-path comparison (R2 vs R3)
  const clayMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_figure_r3_clay',
    color: new THREE.Color('#b8b0a3'),
    roughness: 0.72,
    metalness: 0.0,
  });

  // Preserved R2 gold finish for before/after comparison
  const r2GoldMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_figure_r2_satin_aged_gold_before',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.016,
    color: new THREE.Color('#f2cc64'),
    roughness: 0.38,
    metalness: 0.50,
  });

  // R3 localized antique yellow-gold finish:
  // Counteracts warm orange bias of atlas.hammeredGold.map with a cool pale yellow tint (#f4ff9c)
  // so it reads yellow-gold beside the adjacent yellow vessels under existing room light only,
  // while vertexColors: true applies the baked COLOR_0 localized finish mask (brighter burnished
  // crests on crown/collar/belt/drapery ridges, subtly cooler/dustier antique patina in recesses).
  const r3GoldMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_figure_r3_localized_yellow_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.018,
    color: new THREE.Color('#f2ff9e'),
    roughness: 0.42,
    metalness: 0.56,
    vertexColors: true,
  });

  const DEG2RAD = Math.PI / 180;
  r2Obj.name = 'treasury_figure_r2_before';
  r2Obj.position.set(...TREASURY_FIGURE_R2_POSE.footPivot);
  r2Obj.rotation.order = TREASURY_FIGURE_R2_POSE.rotationOrder;
  r2Obj.rotation.set(
    TREASURY_FIGURE_R2_POSE.pitchXDeg * DEG2RAD,
    TREASURY_FIGURE_R2_POSE.yawYDeg * DEG2RAD,
    TREASURY_FIGURE_R2_POSE.rollZDeg * DEG2RAD,
  );

  r3Obj.name = 'treasury_figure_r3_after';
  r3Obj.position.set(...TREASURY_FIGURE_R3_POSE.footPivot);
  r3Obj.rotation.order = TREASURY_FIGURE_R3_POSE.rotationOrder;
  r3Obj.rotation.set(...TREASURY_FIGURE_R3_POSE.rotRad);

  const geometries: THREE.BufferGeometry[] = [];
  applyMeshProps(r2Obj, clayMaterial, geometries);
  applyMeshProps(r3Obj, clayMaterial, geometries);

  if (geometries.length === 0) {
    clayMaterial.dispose();
    r2GoldMaterial.dispose();
    r3GoldMaterial.dispose();
    return null;
  }

  // Hide stand-in statue only after clean load
  group.traverse((o) => {
    if (o.name === 'treasury_toppled_statue') {
      o.visible = false;
    }
  });

  group.add(r2Obj);
  group.add(r3Obj);

  let currentVariant: TreasuryFigureR3Variant = 'clay_r3';

  const setVariant = (variant: TreasuryFigureR3Variant): void => {
    currentVariant = variant;
    const isR2 = variant === 'clay_r2' || variant === 'gold_r2';
    r2Obj.visible = isR2;
    r3Obj.visible = !isR2;

    if (isR2) {
      const mat = variant === 'gold_r2' ? r2GoldMaterial : clayMaterial;
      r2Obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.material = mat;
      });
    } else {
      const mat = variant === 'gold_r3' ? r3GoldMaterial : clayMaterial;
      r3Obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.material = mat;
      });
    }
  };

  setVariant('clay_r3');

  return {
    setVariant,
    getVariant: () => currentVariant,
    dispose: () => {
      group.remove(r2Obj);
      group.remove(r3Obj);
      for (const g of geometries) g.dispose();
      clayMaterial.dispose();
      r2GoldMaterial.dispose();
      r3GoldMaterial.dispose();
    },
  };
}
