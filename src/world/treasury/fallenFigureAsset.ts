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

/** Fixed world-up dust, chiselled antique-gold patina, and floor/wall contact occlusion:
 * computed per-vertex into a single vec4 varying for zero SwiftShader fragment overhead.
 * No extra light, texture, batch or time input. */
function dustFallenGold(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vGoldData;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 _wnGold = normalize(mat3(modelMatrix) * objectNormal);
        float _upGold = _wnGold.y;
        float _brokenGold = 0.84 + 0.16 * sin(position.y * 26.0 + position.z * 19.0) * sin(position.x * 31.0 - position.z * 13.0);
        float _vDust = smoothstep(-0.20, 0.78, _upGold) * _brokenGold;
        float _vChisel = 0.5 + 0.30 * sin(position.y * 56.0 + sin(position.x * 38.0 + position.z * 32.0) * 1.4)
          + 0.20 * cos(position.x * 68.0 - position.z * 58.0 + position.y * 29.0);
        float _vPatina = 0.5 + 0.32 * sin(position.y * 11.0 + position.x * 9.0) * cos(position.z * 13.0 - position.y * 7.0)
          + 0.18 * sin((position.x - position.y) * 23.0 + position.z * 17.0);
        float _vUnder = smoothstep(0.22, -0.55, _upGold);
        float _vSide = 1.0 - abs(_wnGold.z);
        float _vTarnish = clamp(_vUnder * 0.50 + (1.0 - _vPatina) * 0.48 + _vSide * 0.22 * (1.0 - _vChisel), 0.0, 1.0);`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec3 _gwp = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float _floorAo = 1.0 - smoothstep(-3.50, -3.22, _gwp.y);
        float _wallAo = 1.0 - smoothstep(-42.25, -41.94, _gwp.z);
        float _bustMask = smoothstep(-2.82, -2.18, _gwp.y);
        float _keyDot = clamp(dot(_wnGold, normalize(vec3(-0.56, 0.44, 0.70))), 0.0, 1.0);
        float _k2 = _keyDot * _keyDot;
        float _vCatch = _bustMask * (_k2 * _k2 * _keyDot * 1.15 + _k2 * 0.24);
        float _contactAo = clamp(_floorAo * 0.64 + _wallAo * 0.60 * (1.0 - 0.36 * _vCatch), 0.0, 0.76);
        vGoldData = vec4(_vDust * (1.0 - 0.62 * _vCatch), _vTarnish * (1.0 - 0.76 * _vCatch), _vChisel + 1.95 * _vCatch, _contactAo);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vGoldData;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float _gDust = vGoldData.x;
        float _gTarnish = vGoldData.y;
        float _gChisel = min(vGoldData.z, 1.0);
        float _gBurnish = clamp((1.0 - _gTarnish) * (0.58 + 0.42 * _gChisel), 0.0, 1.0);
        roughnessFactor = clamp(mix(0.80, 0.20, _gBurnish) + 0.14 * _gDust + 0.12 * _gTarnish, 0.18, 0.96);
        vec3 _patinaTint = mix(vec3(0.18, 0.14, 0.08), vec3(0.19, 0.22, 0.14), _gTarnish * 0.45);
        diffuseColor.rgb = mix(diffuseColor.rgb, _patinaTint, 0.54 * _gTarnish);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.28, 0.21), 0.20 * _gDust);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(metalnessFactor * (1.14 - 0.38 * vGoldData.x - 0.36 * vGoldData.y), 0.18, 0.94);')
      .replace('#include <opaque_fragment>', `
        float _fl = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
        float _relief = clamp((-dFdx(_fl) * 1.95 - dFdy(_fl) * 1.55) * 5.8, -0.36, 0.48);
        vec3 _agedBrass = vec3(_fl * 1.28, _fl * 0.96, _fl * 0.39);
        outgoingLight = mix(outgoingLight, _agedBrass, 0.52) * (1.0 + _relief);
        outgoingLight *= (0.82 + 0.38 * min(vGoldData.z, 1.0));
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.42, 0.40, 0.28), vGoldData.y * 0.50);
        outgoingLight = mix(outgoingLight, vec3(_fl * 0.84, _fl * 0.78, _fl * 0.64), 0.14 * vGoldData.x);
        outgoingLight *= (1.0 - vGoldData.w);
        float _f0 = 1.0 - abs(dot(normal, normalize(vViewPosition)));
        float _rimGlint = _f0 * _f0 * _f0 * (1.0 - vGoldData.w) * (0.45 + 0.55 * min(vGoldData.z, 1.0)) * clamp(_fl * 5.0, 0.0, 1.0);
        outgoingLight += vec3(0.25, 0.145, 0.030) * max(vGoldData.z - 1.0, 0.0) + vec3(0.44, 0.27, 0.065) * _rimGlint;
        outgoingLight = outgoingLight / (1.0 + outgoingLight * 0.22);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'treasury-fallen-gold-dust-v1';
  m.needsUpdate = true;
}

/** Builds a single 2-quad (4-triangle) soft contact-shadow mesh grounding the leaning statue
 * on the stone floor (y = -3.495) and carved north wall (z = -42.244) with zero room-shader overhead. */
function buildFallenFigureContactShadow(): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  const sz = 32;
  const data = new Uint8Array(sz * sz * 4);
  for (let y = 0; y < sz; y++) {
    const v = ((y + 0.5) / sz) * 2 - 1;
    for (let x = 0; x < sz; x++) {
      const u = ((x + 0.5) / sz) * 2 - 1;
      const r2 = u * u + v * v;
      const a = Math.max(0, 1 - r2);
      const val = Math.round(a * a * 255);
      const idx = (y * sz + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const alphaMap = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
  alphaMap.minFilter = THREE.LinearFilter;
  alphaMap.magFilter = THREE.LinearFilter;
  alphaMap.needsUpdate = true;

  // Quad 1: floor contact under heels/ankles & cast toward north-west base (y = -3.495)
  // Quad 2: north-wall contact along leaning spine/shoulders (z = -42.244)
  const positions = new Float32Array([
    // Floor quad (centered ~ 9.70, -3.495, -41.86; half-extents 0.44 x 0.38)
    9.26, -3.495, -42.24,
    10.14, -3.495, -42.24,
    10.14, -3.495, -41.48,
    9.26, -3.495, -41.48,
    // Wall quad (leaning diagonally from bottom [9.68, -3.12] to top [9.32, -1.96], half-width 0.30)
    9.38, -3.12, -42.244,
    9.98, -3.12, -42.244,
    9.62, -1.96, -42.244,
    9.02, -1.96, -42.244,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex([0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7]);

  const mat = new THREE.MeshBasicMaterial({
    name: `${TREASURY_FALLEN_FIGURE_ID}_contact_shadow`,
    color: 0x090603,
    alphaMap,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `${TREASURY_FALLEN_FIGURE_ID}_contact_shadow`;
  mesh.renderOrder = 1;
  mesh.userData = {
    unit: 'treasury',
    areaId: '4a',
    kind: 'blender-asset',
    blenderAsset: TREASURY_FALLEN_FIGURE_ID,
    partId: TREASURY_FALLEN_FIGURE_PART_ID,
    standin: isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID),
    isStandIn: isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID),
  };

  return {
    mesh,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      alphaMap.dispose();
    },
  };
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
    color: new THREE.Color('#ceb876'),
    roughness: 0.44,
    metalness: 0.80,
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

  const contactShadow = buildFallenFigureContactShadow();
  group.add(root);
  group.add(contactShadow.mesh);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (root.parent === group) group.remove(root);
    if (contactShadow.mesh.parent === group) group.remove(contactShadow.mesh);
    contactShadow.dispose();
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
