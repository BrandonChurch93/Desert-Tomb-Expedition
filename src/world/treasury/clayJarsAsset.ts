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
          roughnessFactor = mix(roughnessFactor, 0.98, 0.88);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor = 0.0;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `{
            // Crusty rough matte terracotta clay, mineral stains, micro-pitting & aged coarse linen mouth cloth (SR2 05)
            vec2 _jp = vec2(vJarWp.x * 3.8 + vJarWp.z * 3.4, vJarWp.y * 4.6);
            float _nMacro = jarVNoise(_jp * 3.2);
            float _nCoarse = jarVNoise(_jp * 11.0);
            float _nMed = jarVNoise(_jp * 32.0);
            float _nGrit = jarHash21(floor(_jp * 180.0));
            float _pit = smoothstep(0.76, 0.94, jarVNoise(_jp * 22.0 + vec2(4.1, 7.3)));
            float _reliefH = _nCoarse * 0.45 + _nMed * 0.35 + _nGrit * 0.20 - _pit * 0.35;
            float _microBevel = clamp((-dFdx(_reliefH) * 2.4 - dFdy(_reliefH) * 1.8) * 10.5, -0.34, 0.34);
            // Detect tied linen mouth cloth by low warm-chroma + upper jar zone
            float _chroma = max(outgoingLight.r - outgoingLight.b, 0.0);
            float _luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            float _isCloth = smoothstep(-2.95, -2.76, vJarWp.y) * smoothstep(0.42, 0.14, _chroma / max(_luma, 0.001));
            float _weave = 0.80 + 0.34 * abs(fract((vJarWp.x + vJarWp.z) * 58.0) * 2.0 - 1.0) * abs(fract(vJarWp.y * 66.0) * 2.0 - 1.0);
            float _clothCrease = 0.78 + 0.36 * jarVNoise(_jp * 9.0 + vec2(1.7, 2.3));
            float _clayGrain = mix(0.68, 1.22, _nCoarse * 0.40 + _nMed * 0.38 + _nGrit * 0.22) * (1.0 - 0.32 * _pit) * (1.0 + _microBevel);
            // Deepen dark surface cracks and add dry desert mineral/soot crusting
            float _crackD = clamp((0.085 - _luma) * 16.0, 0.0, 1.0) * (1.0 - _isCloth);
            float _baseAO = 0.38 + 0.62 * clamp((vJarWp.y + 3.50) * 2.8, 0.0, 1.0);
            float _sideShade = 0.56 + 0.44 * clamp(dot(normalize(vJarWn), normalize(vec3(-0.78, 0.38, -0.48))) * 0.5 + 0.5, 0.0, 1.0);
            vec3 _terracottaMottle = mix(vec3(0.86, 0.68, 0.50), vec3(1.12, 0.84, 0.58), _nMacro);
            vec3 _clothTone = vec3(0.74, 0.66, 0.56) * _weave * _clothCrease;
            outgoingLight *= mix(_terracottaMottle * _clayGrain * (1.0 - 0.44 * _crackD), _clothTone, _isCloth) * _baseAO * _sideShade;
          }
          #include <opaque_fragment>`,
        );
    };
    material.customProgramCacheKey = () => 'treasury-clay-jars-rough-v2';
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
