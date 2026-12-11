// Drop-in loader for the Side Treasury (Area 4a) fallen gold royal statue GLB.
// Replaces only the code-built `treasury_toppled_statue` stand-in after a clean load;
// leaves the working hero chest, scorpion jewel, floor, walls, vessels, and wheel intact.
// Safe fallback: when the GLB cannot be read or blenderAssets is disabled, nothing is hidden.

import * as THREE from 'three';
import { PILLARS_TREASURY_BASE_URL, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { isPartStandIn } from '../../parts/register';
import type { TreasuryTier } from './spec';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_FALLEN_FIGURE_ID = 'treasury_fallen_figure';
export const TREASURY_FALLEN_FIGURE_URL = `${PILLARS_TREASURY_BASE_URL}/${TREASURY_FALLEN_FIGURE_ID}.glb`;
export const TREASURY_FALLEN_FIGURE_ROUGH_URL = `${PILLARS_TREASURY_BASE_URL}/${TREASURY_FALLEN_FIGURE_ID}_rough.glb`;
export const TREASURY_FALLEN_FIGURE_REPLACES = 'treasury_toppled_statue';
export const TREASURY_FALLEN_FIGURE_PART_ID = 'treasury.small-gold-statue-with-a-rayed-crown-toppled-aga';

/**
 * Shared placement for both detail levels. The sole bears on the stone floor
 * and the upper body leans against the rear wall, clear of the spoked wheel.
 * fallenFigureContact.test.ts checks the installed surfaces after this loader
 * applies the pose; changing either the mesh or its pivot can break contact.
 */
export const TREASURY_FALLEN_FIGURE_POSE = {
  footPivot: [9.76, -3.4629, -41.8606] as const,
  rotationOrder: 'XYZ' as const,
  rotRad: [-0.22, -0.12, 0.32] as const,
} as const;

export interface LoadedTreasuryFallenFigure {
  readonly id: string;
  readonly url: string;
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: number;
  readonly hidden: readonly THREE.Object3D[];
  readonly dispose: () => void;
}

function triangleCount(g: THREE.BufferGeometry): number {
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

/** Fixed world-up dust & aged antique brass patina: knocks back glossy orange-copper sheen
 * into dusted, tarnished tomb metal matching SR2 05. No extra light, texture, batch or time input. */
function dustFallenGold(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGoldDust;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float upGold = normalize(mat3(modelMatrix) * objectNormal).y;
        float brokenGold = 0.84 + 0.16 * sin(position.y*26.0 + position.z*19.0) * sin(position.x*31.0 - position.z*13.0);
        vGoldDust = smoothstep(-0.25, 0.75, upGold) * brokenGold;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGoldDust;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = min(1.0, max(0.42, roughnessFactor) + 0.30 * vGoldDust);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.21), 0.32 * vGoldDust);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - 0.52 * vGoldDust;')
      .replace('#include <opaque_fragment>', `
        float _fl = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
        vec3 _agedBrass = vec3(_fl * 1.18, _fl * 0.90, _fl * 0.42);
        outgoingLight = mix(outgoingLight, _agedBrass, 0.58);
        outgoingLight = mix(outgoingLight, vec3(_fl * 0.86, _fl * 0.80, _fl * 0.66), 0.20 * vGoldDust);
        outgoingLight = outgoingLight / (1.0 + outgoingLight * 0.28);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'treasury-fallen-gold-dust-v1';
  m.needsUpdate = true;
}

/**
 * Loads the fallen-figure GLB exactly once via `io.loadGlb` (`treasury_fallen_figure_rough.glb`
 * for `tier === 'rough'` so the loaded Area 4a room stays within `TREASURY_BUDGET.unitMaxTriangles`,
 * or the byte-identical full-detail `treasury_fallen_figure.glb` for `preview`/`film`).
 * Configures its localized antique yellow-gold PBR material using the existing treasury
 * hammered-gold maps (no lighting, exposure, or global material changes), and hides only
 * `treasury_toppled_statue` after a clean load.
 */
export async function attachTreasuryFallenFigure(
  group: THREE.Group,
  atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null,
  tier: TreasuryTier = 'film',
  stillWanted: () => boolean = () => true,
  onBeforeAttach?: () => void,
): Promise<LoadedTreasuryFallenFigure | null> {
  if (!io) return null;

  const preferredUrl = tier === 'rough' ? TREASURY_FALLEN_FIGURE_ROUGH_URL : TREASURY_FALLEN_FIGURE_URL;
  // A missing rough model keeps the inexpensive stand-in, never the film mesh.
  let root: THREE.Object3D;
  try {
    root = await io.loadGlb(preferredUrl);
  } catch (err) {
    console.warn(`[treasury] Fallen figure asset not loaded; stand-in stays visible. ${String(err)}`);
    return null;
  }

  let hasVertexColors = false;
  let triangles = 0;
  let drawCalls = 0;
  const geometries = new Set<THREE.BufferGeometry>();
  const importedMaterials = new Set<THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry.getAttribute('color')) hasVertexColors = true;
    triangles += triangleCount(mesh.geometry);
    drawCalls += 1;
    geometries.add(mesh.geometry);
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) importedMaterials.add(mat);
  });

  // Both source GLBs are untextured; their imported material is not used by the local finish.
  for (const mat of importedMaterials) mat.dispose();
  if (!stillWanted()) { for (const g of geometries) g.dispose(); return null; }
  if (drawCalls === 0) {
    console.warn(`[treasury] ${TREASURY_FALLEN_FIGURE_URL} holds no mesh; stand-in stays visible.`);
    return null;
  }

  // Localized aged, dusted antique brass/gold finish tuned to SR2 05 under existing room light.
  const isRough = tier === 'rough';
  const material = new THREE.MeshStandardMaterial({
    name: `${TREASURY_FALLEN_FIGURE_ID}_antique_gold`,
    map: atlas.hammeredGold.map,
    roughnessMap: isRough ? null : atlas.hammeredGold.roughnessMap,
    bumpMap: isRough ? null : atlas.hammeredGold.bumpMap,
    bumpScale: 0.024,
    color: new THREE.Color('#c8b478'),
    roughness: 0.56,
    metalness: 0.72,
    vertexColors: hasVertexColors,
  });

  dustFallenGold(material);

  root.name = `blender_asset_${TREASURY_FALLEN_FIGURE_ID}`;
  root.position.set(...TREASURY_FALLEN_FIGURE_POSE.footPivot);
  root.rotation.order = TREASURY_FALLEN_FIGURE_POSE.rotationOrder;
  root.rotation.set(...TREASURY_FALLEN_FIGURE_POSE.rotRad);

  root.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      blenderAsset: TREASURY_FALLEN_FIGURE_ID,
      partId: TREASURY_FALLEN_FIGURE_PART_ID,
      standin: isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID),
      isStandIn: isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID),
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material;
    mesh.castShadow = tier !== 'rough';
    mesh.receiveShadow = tier !== 'rough';
  });

  // Dispose any previously mounted tier figure right before re-hiding the stand-in and adding the new root,
  // so there are zero frames with the stand-in visible and never two figures in the group at once.
  onBeforeAttach?.();

  // Replace ONLY the original treasury-figure stand-in after clean load.
  const hidden: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (o.name === TREASURY_FALLEN_FIGURE_REPLACES && o.visible) {
      o.visible = false;
      o.userData = { ...o.userData, replacedByBlenderAsset: TREASURY_FALLEN_FIGURE_ID };
      hidden.push(o);
    }
  });

  group.add(root);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (root.parent === group) group.remove(root);
    for (const o of hidden) {
      if (o.userData.replacedByBlenderAsset === TREASURY_FALLEN_FIGURE_ID) {
        delete o.userData.replacedByBlenderAsset;
        o.visible = true;
      }
    }
    for (const g of geometries) g.dispose();
    material.dispose();
  };

  return {
    id: TREASURY_FALLEN_FIGURE_ID,
    url: preferredUrl,
    object: root,
    material,
    triangles,
    drawCalls,
    materials: 1,
    hidden,
    dispose,
  };
}
