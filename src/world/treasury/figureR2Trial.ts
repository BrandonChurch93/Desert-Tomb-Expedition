// Distinct Round 2 trial loader for the fallen gold treasury figure (MPFB v2.0.18 CC0 base).
// Kept strictly on a trial branch (never installed on main). Preserves R1 figureClayTrial.ts
// and treasury_statue_clay.glb unchanged. Supports switching between:
//   - 'baseline'   : preserved R1 clay GLB (matte clay)
//   - 'clay_r2'    : refined R2 clay GLB (matte clay)
//   - 'satin_gold' : refined R2 GLB with restrained satin aged-gold PBR (reuses room hammeredGold maps)
// Uses ONLY the existing treasury room lighting (no compensating light or exposure).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_FIGURE_BASELINE_URL = '/assets/pillars_treasury/treasury_statue_clay.glb';
export const TREASURY_FIGURE_R2_URL = '/assets/pillars_treasury/treasury_statue_clay_r2.glb';

export type TreasuryFigureR2Variant = 'baseline' | 'clay_r2' | 'satin_gold';

/**
 * Code-verified lean contact pose in Area 4a (treasury):
 * - Floor y = -3.5000 m -> downhill foot rests flush at min_y = -3.5000 m (zero sinking/floating).
 * - North carved wall z = -42.2500 m -> rear crown rests at min_z = -42.2400 m (1.0 cm contact gap),
 *   upper back/shoulder at min_z = -42.2147 m (3.5 cm), zero wall penetration.
 * - Spoked wheel rim cleared cleanly at footPivot.x = 9.720 (zero rim clipping).
 */
export const TREASURY_FIGURE_R2_POSE = {
  footPivot: [9.720, -3.4248, -41.7461] as const,
  rotationOrder: 'YXZ' as const,
  pitchXDeg: -14,
  yawYDeg: -14,
  rollZDeg: 26,
} as const;

export interface LoadedTreasuryFigureR2 {
  readonly setVariant: (variant: TreasuryFigureR2Variant) => void;
  readonly getVariant: () => TreasuryFigureR2Variant;
  readonly dispose: () => void;
}

function configureLoadedObject(
  obj: THREE.Object3D,
  name: string,
  material: THREE.Material,
  geometries: THREE.BufferGeometry[],
): void {
  const DEG2RAD = Math.PI / 180;
  obj.name = name;
  obj.position.set(...TREASURY_FIGURE_R2_POSE.footPivot);
  obj.rotation.order = TREASURY_FIGURE_R2_POSE.rotationOrder;
  obj.rotation.set(
    TREASURY_FIGURE_R2_POSE.pitchXDeg * DEG2RAD,
    TREASURY_FIGURE_R2_POSE.yawYDeg * DEG2RAD,
    TREASURY_FIGURE_R2_POSE.rollZDeg * DEG2RAD,
  );
  obj.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      partId: 'treasury.small-gold-statue-with-a-rayed-crown-toppled-aga',
      r2Trial: true,
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    geometries.push(mesh.geometry);
  });
}

export async function attachTreasuryFigureR2Trial(
  group: THREE.Group,
  atlas: TreasuryTextureAtlas,
): Promise<LoadedTreasuryFigureR2 | null> {
  if (typeof document === 'undefined') return null;

  const loader = new GLTFLoader();
  let baselineObj: THREE.Object3D;
  let r2Obj: THREE.Object3D;
  try {
    const [bGltf, r2Gltf] = await Promise.all([
      loader.loadAsync(TREASURY_FIGURE_BASELINE_URL),
      loader.loadAsync(TREASURY_FIGURE_R2_URL),
    ]);
    baselineObj = bGltf.scene;
    r2Obj = r2Gltf.scene;
  } catch (err) {
    console.warn(`[treasury] R2 figure trial not loaded: ${String(err)}`);
    return null;
  }

  // Neutral matte clay for apples-to-apples silhouette comparison (baseline vs R2)
  const clayMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_figure_r2_clay',
    color: new THREE.Color('#b8b0a3'),
    roughness: 0.72,
    metalness: 0.0,
  });

  // One restrained satin aged-gold PBR trial tuned to S05 & kit/04-LOOK.md under existing room light only
  const satinGoldMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_figure_r2_satin_aged_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.016,
    color: new THREE.Color('#f2cc64'),
    roughness: 0.38,
    metalness: 0.50,
  });

  const geometries: THREE.BufferGeometry[] = [];
  configureLoadedObject(baselineObj, 'treasury_figure_r2_baseline', clayMaterial, geometries);
  configureLoadedObject(r2Obj, 'treasury_figure_r2_revised', clayMaterial, geometries);

  if (geometries.length === 0) {
    clayMaterial.dispose();
    satinGoldMaterial.dispose();
    return null;
  }

  // Hide stand-in statue only after clean load
  group.traverse((o) => {
    if (o.name === 'treasury_toppled_statue') {
      o.visible = false;
    }
  });

  group.add(baselineObj);
  group.add(r2Obj);

  let currentVariant: TreasuryFigureR2Variant = 'clay_r2';

  const setVariant = (variant: TreasuryFigureR2Variant): void => {
    currentVariant = variant;
    baselineObj.visible = variant === 'baseline';
    r2Obj.visible = variant !== 'baseline';
    const targetMat = variant === 'satin_gold' ? satinGoldMaterial : clayMaterial;
    r2Obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.material = targetMat;
    });
  };

  setVariant('clay_r2');

  return {
    setVariant,
    getVariant: () => currentVariant,
    dispose: () => {
      group.remove(baselineObj);
      group.remove(r2Obj);
      for (const g of geometries) g.dispose();
      clayMaterial.dispose();
      satinGoldMaterial.dispose();
    },
  };
}
