// Drop-in loader for the Side Treasury (Area 4a) fallen gold royal statue GLB.
// Replaces only the code-built `treasury_toppled_statue` stand-in after a clean load;
// leaves the working hero chest, scorpion jewel, floor, walls, vessels, and wheel intact.
// Safe fallback: when the GLB cannot be read or blenderAssets is disabled, nothing is hidden.

import * as THREE from 'three';
import { type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { isPartStandIn } from '../../parts/register';
import { sectionLoadRetry } from '../../core/sectionLoadRetry';
import type { TreasuryTier } from './spec';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_FALLEN_FIGURE_ID = 'treasury_fallen_figure';
export const TREASURY_FALLEN_FIGURE_URL = '/assets/pillars_treasury/treasury_fallen_figure.glb';
export const TREASURY_FALLEN_FIGURE_ROUGH_URL = '/assets/pillars_treasury/treasury_fallen_figure_rough.glb';
export const TREASURY_FALLEN_FIGURE_MAP_URLS = {
  albedo: '/assets/treasury/fallen_figure_albedo.png',
  roughness: '/assets/treasury/fallen_figure_roughness.png',
  bump: '/assets/treasury/fallen_figure_bump.png',
} as const;
export const TREASURY_STATUE_CONTACT_SHADOW_URL = '/assets/treasury/statue_contact_shadow.glb';
export const TREASURY_STATUE_CONTACT_SHADOW_ALBEDO_URL = '/assets/treasury/statue_contact_shadow_albedo.png';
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
        float _vCatch = _bustMask * (_k2 * _k2 * _keyDot * 0.86 + _k2 * 0.24);
        float _contactAo = clamp(_floorAo * 0.64 + _wallAo * 0.60 * (1.0 - 0.36 * _vCatch), 0.0, 0.76);
        vGoldData = vec4(_vDust * (1.0 - 0.62 * _vCatch), _vTarnish * (1.0 - 0.76 * _vCatch), _vChisel + 1.65 * _vCatch, _contactAo);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vGoldData;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float _gDust = vGoldData.x;
        float _gTarnish = vGoldData.y;
        float _gChisel = min(vGoldData.z, 1.0);
        float _gBurnish = clamp((1.0 - _gTarnish) * (0.58 + 0.42 * _gChisel), 0.0, 1.0);
        roughnessFactor = clamp(mix(0.68, 0.19, _gBurnish) + 0.09 * _gDust + 0.10 * _gTarnish, 0.18, 0.88);
        vec3 _patinaTint = mix(vec3(0.11, 0.08, 0.04), vec3(0.13, 0.14, 0.08), _gTarnish * 0.40);
        diffuseColor.rgb = mix(diffuseColor.rgb, _patinaTint, 0.62 * _gTarnish);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.24, 0.17), 0.14 * _gDust);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(metalnessFactor * (1.18 - 0.26 * vGoldData.x - 0.30 * vGoldData.y), 0.28, 0.96);')
      .replace('#include <opaque_fragment>', `
        float _fl = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
        float _relief = clamp((-dFdx(_fl) * 2.25 - dFdy(_fl) * 1.80) * 6.8, -0.44, 0.58);
        vec3 _agedBrass = vec3(_fl * 1.38, _fl * 0.94, _fl * 0.34);
        outgoingLight = mix(outgoingLight, _agedBrass, 0.58) * (1.0 + _relief);
        outgoingLight *= (0.76 + 0.46 * min(vGoldData.z, 1.0));
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.32, 0.28, 0.18), vGoldData.y * 0.56);
        outgoingLight = mix(outgoingLight, vec3(_fl * 0.82, _fl * 0.74, _fl * 0.58), 0.09 * vGoldData.x);
        outgoingLight *= (1.0 - vGoldData.w);
        float _f0 = 1.0 - abs(dot(normal, normalize(vViewPosition)));
        float _rimGlint = _f0 * _f0 * _f0 * (1.0 - vGoldData.w) * (0.50 + 0.50 * min(vGoldData.z, 1.0)) * clamp(_fl * 5.8, 0.0, 1.0);
        outgoingLight += vec3(0.25, 0.145, 0.028) * max(vGoldData.z - 1.0, 0.0) + vec3(0.46, 0.28, 0.062) * _rimGlint;
        outgoingLight = outgoingLight / (1.0 + outgoingLight * 0.52);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'treasury-fallen-gold-dust-v1';
  m.needsUpdate = true;
}

/** Loads the made 2-quad (4-triangle) contact-shadow GLB and baked 64x64 RGBA shadow map
 * grounding the leaning statue on the stone floor (y = -3.495) and carved north wall (z = -42.244). */
async function loadFallenFigureContactShadow(
  io: BlenderAssetIo,
): Promise<{
  object: THREE.Object3D;
  dispose: () => void;
} | null> {
  const settled = await Promise.allSettled([
    io.loadGlb(TREASURY_STATUE_CONTACT_SHADOW_URL),
    io.loadTexture(TREASURY_STATUE_CONTACT_SHADOW_ALBEDO_URL),
  ]);
  if (settled[0].status === 'rejected' || settled[1].status === 'rejected') {
    if (settled[0].status === 'fulfilled') {
      settled[0].value.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry?.dispose();
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat?.dispose();
      });
    }
    if (settled[1].status === 'fulfilled') settled[1].value.dispose();
    return null;
  }

  const root = settled[0].value;
  const albedoMap = settled[1].value;
  albedoMap.flipY = false;
  albedoMap.wrapS = THREE.ClampToEdgeWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.needsUpdate = true;

  const mat = new THREE.MeshBasicMaterial({
    name: `${TREASURY_FALLEN_FIGURE_ID}_contact_shadow`,
    color: 0xffffff,
    map: albedoMap,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const geos = new Set<THREE.BufferGeometry>();
  const importedMats = new Set<THREE.Material>();
  let foundMesh = false;
  const standIn = isPartStandIn(TREASURY_FALLEN_FIGURE_PART_ID);

  root.name = `${TREASURY_FALLEN_FIGURE_ID}_contact_shadow_root`;
  root.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      blenderAsset: TREASURY_FALLEN_FIGURE_ID,
      partId: TREASURY_FALLEN_FIGURE_PART_ID,
      standin: standIn,
      isStandIn: standIn,
    };
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    foundMesh = true;
    m.name = `${TREASURY_FALLEN_FIGURE_ID}_contact_shadow`;
    m.renderOrder = 1;
    geos.add(m.geometry);
    for (const im of Array.isArray(m.material) ? m.material : [m.material]) {
      if (im) importedMats.add(im);
    }
    m.material = mat;
  });
  for (const im of importedMats) im.dispose();

  if (!foundMesh) {
    mat.dispose();
    albedoMap.dispose();
    return null;
  }

  return {
    object: root,
    dispose: () => {
      for (const g of geos) g.dispose();
      mat.dispose();
      albedoMap.dispose();
    },
  };
}

/**
 * Loads the fallen-figure GLB (`treasury_fallen_figure_rough.glb` for `tier === 'rough'`
 * or full-detail `treasury_fallen_figure.glb` for `preview`/`film`) plus its external
 * lossless hammered-gold PBR maps from `/assets/treasury/fallen_figure_*.png` via `io`.
 * Configures its localized antique yellow-gold PBR material (no lighting, exposure, or
 * global material changes), and hides only `treasury_toppled_statue` after a clean load.
 */
export async function attachTreasuryFallenFigure(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null,
  tier: TreasuryTier = 'film',
  stillWanted: () => boolean = () => true,
  onBeforeAttach?: () => void,
): Promise<LoadedTreasuryFallenFigure | null> {
  if (!io) return null;

  const isRough = tier === 'rough';
  const preferredUrl = isRough ? TREASURY_FALLEN_FIGURE_ROUGH_URL : TREASURY_FALLEN_FIGURE_URL;
  const mapUrls = isRough
    ? [TREASURY_FALLEN_FIGURE_MAP_URLS.albedo]
    : [
        TREASURY_FALLEN_FIGURE_MAP_URLS.albedo,
        TREASURY_FALLEN_FIGURE_MAP_URLS.roughness,
        TREASURY_FALLEN_FIGURE_MAP_URLS.bump,
      ];

  // A missing rough model or map keeps the inexpensive stand-in, never the film mesh.
  const settled = await Promise.allSettled([
    io.loadGlb(preferredUrl),
    ...mapUrls.map((url) => io.loadTexture(url)),
  ]);

  const disposeImportedRoot = (obj: THREE.Object3D): void => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      geos.add(mesh.geometry);
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mats.add(mat);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  };

  if (settled.some((r) => r.status === 'rejected') || !stillWanted()) {
    if (settled[0].status === 'fulfilled') disposeImportedRoot(settled[0].value);
    for (let i = 1; i < settled.length; i++) {
      const s = settled[i];
      if (s.status === 'fulfilled') (s.value as THREE.Texture).dispose();
    }
    const firstErr = settled.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    if (firstErr && stillWanted()) {
      console.warn(`[treasury] Fallen figure asset not loaded; stand-in stays visible. ${String(firstErr.reason)}`);
    }
    return null;
  }

  const root = (settled[0] as PromiseFulfilledResult<THREE.Object3D>).value;
  const albedoMap = (settled[1] as PromiseFulfilledResult<THREE.Texture>).value;
  const roughnessMap = isRough ? null : (settled[2] as PromiseFulfilledResult<THREE.Texture>).value;
  const bumpMap = isRough ? null : (settled[3] as PromiseFulfilledResult<THREE.Texture>).value;
  const loadedTextures: THREE.Texture[] = [albedoMap];
  if (roughnessMap) loadedTextures.push(roughnessMap);
  if (bumpMap) loadedTextures.push(bumpMap);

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
  if (!stillWanted()) {
    for (const g of geometries) g.dispose();
    for (const t of loadedTextures) t.dispose();
    return null;
  }
  if (drawCalls === 0) {
    for (const g of geometries) g.dispose();
    for (const t of loadedTextures) t.dispose();
    console.warn(`[treasury] ${TREASURY_FALLEN_FIGURE_URL} holds no mesh; stand-in stays visible.`);
    return null;
  }

  for (const t of loadedTextures) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.flipY = true;
    t.needsUpdate = true;
  }
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  if (roughnessMap) roughnessMap.colorSpace = THREE.NoColorSpace;
  if (bumpMap) bumpMap.colorSpace = THREE.NoColorSpace;

  // Localized aged, dusted antique brass/gold finish tuned to SR2 05 under existing room light.
  const material = new THREE.MeshStandardMaterial({
    name: `${TREASURY_FALLEN_FIGURE_ID}_antique_gold`,
    map: albedoMap,
    roughnessMap,
    bumpMap,
    bumpScale: 0.024,
    color: new THREE.Color('#bc984c'),
    roughness: 0.36,
    metalness: 0.86,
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

  const contactShadow = await loadFallenFigureContactShadow(io);
  if (!stillWanted() || (contactShadow === null && sectionLoadRetry() !== null)) {
    contactShadow?.dispose();
    for (const g of geometries) g.dispose();
    for (const t of loadedTextures) t.dispose();
    material.dispose();
    return null;
  }

  // Dispose any previously mounted tier figure right before re-hiding the stand-in and adding the new root,
  // so there are zero frames with the stand-in visible and never two figures in the group at once.
  onBeforeAttach?.();

  // Replace ONLY the original treasury-figure stand-in after clean load.
  // Ruling 538rp: detach the stand-in from its parent instead of leaving a hidden leftover row in the scene.
  const hidden: THREE.Object3D[] = [];
  const detached: Array<{ object: THREE.Object3D; parent: THREE.Object3D }> = [];
  group.traverse((o) => {
    if (o.name === TREASURY_FALLEN_FIGURE_REPLACES && o.visible) {
      o.visible = false;
      o.userData = { ...o.userData, replacedByBlenderAsset: TREASURY_FALLEN_FIGURE_ID };
      hidden.push(o);
      if (o.parent) {
        detached.push({ object: o, parent: o.parent });
      }
    }
  });
  for (const entry of detached) {
    entry.parent.remove(entry.object);
  }

  group.add(root);
  if (contactShadow) group.add(contactShadow.object);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (root.parent === group) group.remove(root);
    if (contactShadow) {
      if (contactShadow.object.parent === group) group.remove(contactShadow.object);
      contactShadow.dispose();
    }
    for (const entry of detached) {
      if (!entry.object.parent) {
        entry.parent.add(entry.object);
      }
    }
    for (const o of hidden) {
      if (o.userData.replacedByBlenderAsset === TREASURY_FALLEN_FIGURE_ID) {
        delete o.userData.replacedByBlenderAsset;
        o.visible = true;
      }
    }
    for (const g of geometries) g.dispose();
    for (const t of loadedTextures) t.dispose();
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
