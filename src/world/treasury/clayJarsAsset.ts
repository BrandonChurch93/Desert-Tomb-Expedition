// Drop-in loader for the Side Treasury (Area 4a) clay jars and tied linen mouth covers GLB.
// Replaces only the code-built `treasury_clay_amphorae` and `treasury_amphora_cloths` stand-ins
// after a clean load; leaves the dust-drift contact collars and all other room props intact.
// Safe fallback: when the GLB or any map cannot be read, nothing is hidden.

import * as THREE from 'three';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { isPartStandIn } from '../../parts/register';
import type { TreasuryTier } from './spec';

export const TREASURY_CLAY_JARS_BASE_URL = '/assets/treasury';
export const TREASURY_CLAY_JARS_ID = 'treasury_clay_jars';
export const TREASURY_CLAY_JARS_PART_ID = 'treasury.clay-jars-and-vases';
export const TREASURY_CLAY_JARS_URLS = {
  glb: '/assets/treasury/clay_jars.glb',
  albedo: '/assets/treasury/clay_jars_albedo.png',
  normal: '/assets/treasury/clay_jars_normal.png',
  orm: '/assets/treasury/clay_jars_orm.png',
} as const;
export const TREASURY_CLAY_JARS_REPLACES = [
  'treasury_clay_amphorae',
  'treasury_amphora_cloths',
] as const;

export interface LoadedTreasuryClayJars {
  readonly id: string;
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly hidden: readonly THREE.Object3D[];
  readonly dispose: () => void;
}

function triangleCount(g: THREE.BufferGeometry): number {
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

export async function attachTreasuryClayJars(
  group: THREE.Group,
  io: BlenderAssetIo | null,
  tier: TreasuryTier = 'film',
  stillWanted: () => boolean = () => true,
): Promise<LoadedTreasuryClayJars | null> {
  if (!io) return null;

  const settled = await Promise.allSettled([
    io.loadGlb(TREASURY_CLAY_JARS_URLS.glb),
    io.loadTexture(TREASURY_CLAY_JARS_URLS.albedo),
    io.loadTexture(TREASURY_CLAY_JARS_URLS.normal),
    io.loadTexture(TREASURY_CLAY_JARS_URLS.orm),
  ]);

  const disposeRoot = (obj: THREE.Object3D): void => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      geos.add(mesh.geometry);
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mats.add(m);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  };

  if (settled.some((r) => r.status === 'rejected') || !stillWanted()) {
    if (settled[0].status === 'fulfilled') disposeRoot(settled[0].value);
    for (let i = 1; i < settled.length; i++) {
      const s = settled[i];
      if (s.status === 'fulfilled') (s.value as THREE.Texture).dispose();
    }
    const firstErr = settled.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    if (firstErr && stillWanted()) {
      console.warn(`[treasury] Clay jars asset not loaded; stand-in stays visible. ${String(firstErr.reason)}`);
    }
    return null;
  }

  const root = (settled[0] as PromiseFulfilledResult<THREE.Object3D>).value;
  const albedo = (settled[1] as PromiseFulfilledResult<THREE.Texture>).value;
  const normal = (settled[2] as PromiseFulfilledResult<THREE.Texture>).value;
  const orm = (settled[3] as PromiseFulfilledResult<THREE.Texture>).value;

  let triangles = 0;
  let drawCalls = 0;
  const geometries = new Set<THREE.BufferGeometry>();
  const importedMaterials = new Set<THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    triangles += triangleCount(mesh.geometry);
    drawCalls += 1;
    geometries.add(mesh.geometry);
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) importedMaterials.add(m);
  });
  for (const m of importedMaterials) m.dispose();

  if (drawCalls === 0) {
    for (const g of geometries) g.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    console.warn(`[treasury] ${TREASURY_CLAY_JARS_URLS.glb} holds no mesh; stand-in stays visible.`);
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;
  for (const tex of [albedo, normal, orm]) {
    tex.flipY = false;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
  }

  const material =
    tier === 'rough'
      ? new THREE.MeshLambertMaterial({
          name: `${TREASURY_CLAY_JARS_ID}_mat`,
          map: albedo,
        })
      : new THREE.MeshStandardMaterial({
          name: `${TREASURY_CLAY_JARS_ID}_mat`,
          map: albedo,
          normalMap: normal,
          normalScale: new THREE.Vector2(1.85, 1.85),
          aoMap: orm,
          aoMapIntensity: 1.0,
          roughnessMap: orm,
          roughness: 1.0,
          metalnessMap: orm,
          metalness: 1.0,
        });

  if (material instanceof THREE.MeshStandardMaterial) {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vJarWp;\nvarying vec3 vJarWn;')
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nvJarWn = normalize(mat3(modelMatrix) * objectNormal);',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvJarWp = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vJarWp;
          varying vec3 vJarWn;
          float jarHash21(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.5);
            return fract(p.x * p.y);
          }
          float jarVNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(jarHash21(i), jarHash21(i + vec2(1.0, 0.0)), f.x),
              mix(jarHash21(i + vec2(0.0, 1.0)), jarHash21(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          {
            // High-contrast crusty ancient terracotta, mineral blotches, micro-pitting & coarse woven burlap cloth (SR2 05)
            vec3 _nrmA = normalize(vJarWn);
            float _angA = atan(_nrmA.z, _nrmA.x);
            vec2 _jpA = vec2(_angA * 1.9 + vJarWp.x * 3.4 - vJarWp.z * 2.8, vJarWp.y * 8.5);
            // Detect linen mouth cloth from unlit albedo neutrality (immune to warm torchlight)
            float _isClothA = smoothstep(-3.04, -2.86, vJarWp.y) * smoothstep(0.58, 0.78, diffuseColor.b / max(diffuseColor.r, 0.001));
            float _nBlob = jarVNoise(_jpA * 2.8);
            float _nCrust = jarVNoise(_jpA * 9.5 + vec2(3.1, 1.7));
            float _nPore = jarVNoise(_jpA * 34.0 + vec2(7.4, 2.9));
            float _nGritA = jarHash21(floor(_jpA * 165.0));
            // Stretch noise contrast sharply so clay looks genuinely rough & pitted rather than airbrushed
            float _crustC = smoothstep(0.22, 0.78, _nCrust);
            float _poreC = smoothstep(0.25, 0.75, _nPore);
            float _pitA = smoothstep(0.66, 0.88, jarVNoise(_jpA * 16.0 + vec2(4.1, 7.3)));
            float _darkSpot = smoothstep(0.62, 0.86, jarVNoise(_jpA * 6.2 + vec2(9.2, 5.4)));
            // Coarse burlap cross-hatch weave & crumpled fold shade on mouth cloth
            float _wU = abs(fract(_jpA.x * 28.0) * 2.0 - 1.0);
            float _wV = abs(fract(_jpA.y * 22.0) * 2.0 - 1.0);
            float _burlap = mix(0.66, 1.16, _wU * 0.5 + _wV * 0.5) * mix(0.74, 1.14, smoothstep(0.20, 0.80, jarVNoise(_jpA * 6.5 + vec2(1.7, 2.3))));
            // Mineral terracotta mottling + crusty grit + dry dust on upward shoulders
            vec3 _mottle = mix(vec3(0.68, 0.48, 0.32), vec3(1.14, 0.82, 0.54), smoothstep(0.22, 0.78, _nBlob));
            float _gritMul = mix(0.66, 1.24, _crustC * 0.55 + _poreC * 0.30 + _nGritA * 0.15) * (1.0 - 0.48 * _pitA) * (1.0 - 0.34 * _darkSpot);
            float _dustTop = smoothstep(0.20, 0.78, _nrmA.y) * (0.45 + 0.55 * _crustC) * (1.0 - _isClothA);
            vec3 _clayCol = mix(diffuseColor.rgb * _mottle * _gritMul, vec3(0.56, 0.47, 0.36) * _gritMul, _dustTop * 0.42);
            vec3 _clothCol = diffuseColor.rgb * vec3(0.62, 0.54, 0.43) * _burlap;
            diffuseColor.rgb = mix(_clayCol, _clothCol, _isClothA);
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = 0.99;`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor = 0.0;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `{
            vec3 _nrm = normalize(vJarWn);
            float _ang = atan(_nrm.z, _nrm.x);
            vec2 _jp = vec2(_ang * 1.9 + vJarWp.x * 3.4 - vJarWp.z * 2.8, vJarWp.y * 8.5);
            float _reliefH = jarVNoise(_jp * 9.5 + vec2(3.1, 1.7)) * 0.6 + jarVNoise(_jp * 34.0 + vec2(7.4, 2.9)) * 0.4;
            float _microBevel = clamp((-dFdx(_reliefH) * 4.5 - dFdy(_reliefH) * 3.2) * 18.0, -0.42, 0.42);
            float _luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            float _crackD = clamp((0.085 - _luma) * 16.0, 0.0, 1.0);
            float _baseAO = 0.34 + 0.66 * clamp((vJarWp.y + 3.50) * 2.6, 0.0, 1.0);
            float _sideShade = 0.54 + 0.46 * clamp(dot(_nrm, normalize(vec3(-0.78, 0.36, -0.50))) * 0.5 + 0.5, 0.0, 1.0);
            outgoingLight *= (1.0 + _microBevel) * (1.0 - 0.38 * _crackD) * _baseAO * _sideShade;
          }
          #include <opaque_fragment>`,
        );
    };
    material.customProgramCacheKey = () => 'treasury-clay-jars-rough-v4';
  }

  root.name = `blender_asset_${TREASURY_CLAY_JARS_ID}`;
  const standIn = isPartStandIn(TREASURY_CLAY_JARS_PART_ID);
  root.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      blenderAsset: TREASURY_CLAY_JARS_ID,
      partId: TREASURY_CLAY_JARS_PART_ID,
      standin: standIn,
      isStandIn: standIn,
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!mesh.geometry.getAttribute('uv1') && mesh.geometry.getAttribute('uv')) {
      mesh.geometry.setAttribute('uv1', mesh.geometry.getAttribute('uv'));
    }
    mesh.material = material;
    mesh.castShadow = tier !== 'rough';
    mesh.receiveShadow = tier !== 'rough';
  });

  const replaceSet = new Set<string>(TREASURY_CLAY_JARS_REPLACES);
  const removed: Array<{ obj: THREE.Object3D; parent: THREE.Object3D }> = [];
  group.traverse((o) => {
    if (replaceSet.has(o.name) && o.parent) {
      removed.push({ obj: o, parent: o.parent });
    }
  });
  for (const entry of removed) {
    entry.parent.remove(entry.obj);
  }
  const hidden: THREE.Object3D[] = removed.map((e) => e.obj);

  group.add(root);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (root.parent === group) group.remove(root);
    for (const entry of removed) {
      if (!entry.obj.parent) entry.parent.add(entry.obj);
    }
    for (const g of geometries) g.dispose();
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  };

  return {
    id: TREASURY_CLAY_JARS_ID,
    object: root,
    material,
    triangles,
    drawCalls,
    hidden,
    dispose,
  };
}
