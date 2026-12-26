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
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.96, 0.78);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor = 0.0;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `{
            // Rough dusty terracotta clay grit, mineral mottling, and matte woven linen collar (SR2 05)
            vec2 _jp = vec2(vJarWp.x * 2.1 + vJarWp.z * 1.9, vJarWp.y * 2.8);
            float _nCoarse = jarVNoise(_jp * 4.5);
            float _nMed = jarVNoise(_jp * 16.0);
            float _nGrit = jarHash21(floor(_jp * 110.0));
            float _isCloth = smoothstep(-2.86, -2.76, vJarWp.y);
            float _weave = 0.88 + 0.24 * abs(fract(vJarWp.x * 46.0 + vJarWp.z * 46.0) * 2.0 - 1.0) * abs(fract(vJarWp.y * 54.0) * 2.0 - 1.0);
            float _clayGrain = mix(0.76, 1.18, _nCoarse * 0.45 + _nMed * 0.35 + _nGrit * 0.20);
            float _luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            // Crisp dark-recessed crack emphasis + warm dusty terracotta-ochre mottle
            float _crackD = clamp((0.065 - _luma) * 18.0, 0.0, 1.0) * (1.0 - _isCloth);
            float _baseAO = 0.42 + 0.58 * clamp((vJarWp.y + 3.50) * 3.2, 0.0, 1.0);
            float _sideShade = 0.62 + 0.38 * clamp(dot(normalize(vJarWn), normalize(vec3(-0.78, 0.42, -0.45))) * 0.5 + 0.5, 0.0, 1.0);
            vec3 _terracottaMottle = mix(vec3(0.92, 0.78, 0.62), vec3(1.10, 0.88, 0.66), _nCoarse);
            vec3 _clothTone = vec3(0.86, 0.80, 0.71) * _weave;
            outgoingLight *= mix(_terracottaMottle * _clayGrain * (1.0 - 0.36 * _crackD), _clothTone, _isCloth) * _baseAO * _sideShade;
          }
          #include <opaque_fragment>`,
        );
    };
    material.customProgramCacheKey = () => 'treasury-clay-jars-rough-v1';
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
