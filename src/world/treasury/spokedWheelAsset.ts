// Drop-in loader for the Side Treasury (Area 4a) 8-spoked bronze-bound chariot wheel GLB.
// Strips only the code-built spoked-wheel triangles inside `treasury_bronze_artifacts`
// (`z < -41.55 && x > 8.20 && x < 9.45`) after a clean load and restores them on dispose().
// Safe fallback: when the GLB or any map cannot be read, nothing is hidden or stripped.

import * as THREE from 'three';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { isPartStandIn } from '../../parts/register';
import type { TreasuryTier } from './spec';

export const TREASURY_SPOKED_WHEEL_BASE_URL = '/assets/treasury';
export const TREASURY_SPOKED_WHEEL_ID = 'treasury_spoked_wheel';
export const TREASURY_SPOKED_WHEEL_PART_ID = 'treasury.spoked-wheel';
export const TREASURY_SPOKED_WHEEL_URLS = {
  glb: '/assets/treasury/spoked_wheel.glb',
  albedo: '/assets/treasury/spoked_wheel_albedo.png',
  normal: '/assets/treasury/spoked_wheel_normal.png',
  orm: '/assets/treasury/spoked_wheel_orm.png',
} as const;

export interface LoadedTreasurySpokedWheel {
  readonly id: string;
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly strippedTriangles: number;
  readonly dispose: () => void;
}

function triangleCount(g: THREE.BufferGeometry): number {
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

function stripCodeWheelFromBronzeArtifacts(group: THREE.Group): {
  strippedTriangles: number;
  restore: () => void;
} {
  const bronze = group.getObjectByName('treasury_bronze_artifacts') as THREE.Mesh | undefined;
  if (!bronze || !bronze.isMesh) return { strippedTriangles: 0, restore: () => undefined };
  const geom = bronze.geometry;
  const pos = geom.getAttribute('position');
  if (!pos) return { strippedTriangles: 0, restore: () => undefined };

  const prevIndex = geom.getIndex();
  const indices: number[] = [];
  if (prevIndex) {
    const arr = prevIndex.array;
    for (let i = 0; i < arr.length; i++) indices.push(arr[i]!);
  } else {
    for (let i = 0; i < pos.count; i++) indices.push(i);
  }

  const kept: number[] = [];
  let strippedTriangles = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
    const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    if (cz < -41.55 && cx > 8.20 && cx < 9.45) {
      strippedTriangles++;
      continue;
    }
    kept.push(a, b, c);
  }

  if (strippedTriangles === 0) return { strippedTriangles: 0, restore: () => undefined };
  geom.setIndex(kept);
  return {
    strippedTriangles,
    restore: () => {
      if (prevIndex) geom.setIndex(prevIndex);
      else geom.setIndex(null);
    },
  };
}

export async function attachTreasurySpokedWheel(
  group: THREE.Group,
  io: BlenderAssetIo | null,
  tier: TreasuryTier = 'film',
  stillWanted: () => boolean = () => true,
): Promise<LoadedTreasurySpokedWheel | null> {
  if (!io) return null;

  const settled = await Promise.allSettled([
    io.loadGlb(TREASURY_SPOKED_WHEEL_URLS.glb),
    io.loadTexture(TREASURY_SPOKED_WHEEL_URLS.albedo),
    io.loadTexture(TREASURY_SPOKED_WHEEL_URLS.normal),
    io.loadTexture(TREASURY_SPOKED_WHEEL_URLS.orm),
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
      console.warn(`[treasury] Spoked wheel asset not loaded; stand-in stays visible. ${String(firstErr.reason)}`);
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
    console.warn(`[treasury] ${TREASURY_SPOKED_WHEEL_URLS.glb} holds no mesh; stand-in stays visible.`);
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

  const material = new THREE.MeshStandardMaterial({
    name: `${TREASURY_SPOKED_WHEEL_ID}_mat`,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    aoMap: orm,
    aoMapIntensity: 0.9,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });

  // Burnished antique bronze-gilt rim, hub & spokes catching foreground torch key light (SR2 05)
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWheelData;')
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec3 _wnWh = normalize(mat3(modelMatrix) * objectNormal);`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec3 _wwp = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float _whKey = clamp(dot(_wnWh, normalize(vec3(-0.62, 0.44, 0.65))) * 0.5 + 0.5, 0.0, 1.0);
        float _whFloorAo = 1.0 - 0.55 * (1.0 - smoothstep(-3.50, -3.26, _wwp.y));
        float _whWallAo = 1.0 - 0.42 * (1.0 - smoothstep(-42.26, -41.92, _wwp.z));
        vWheelData = vec3(_whKey, _whFloorAo * _whWallAo, smoothstep(-3.46, -2.55, _wwp.y));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWheelData;')
      .replace(
        '#include <opaque_fragment>',
        `{
          float _wl = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          float _wf0 = 1.0 - abs(dot(normal, normalize(vViewPosition)));
          float _wKey2 = vWheelData.x * vWheelData.x;
          float _wRim = _wf0 * _wf0 * (0.28 + 0.72 * _wKey2);
          float _wLit = max(_wl * 2.05, 0.011) * (0.38 + 0.96 * _wKey2);
          vec3 _wBronze = vec3(_wLit * 1.58, _wLit * 0.96, _wLit * 0.30)
            + vec3(0.21, 0.135, 0.038) * _wRim * (0.48 + 0.52 * vWheelData.z);
          outgoingLight = mix(outgoingLight * 1.25, _wBronze, 0.88) * vWheelData.y;
          outgoingLight = outgoingLight / (1.0 + outgoingLight * 0.40);
        }
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'treasury-spoked-wheel-bronze-v1';
  material.needsUpdate = true;

  root.name = `blender_asset_${TREASURY_SPOKED_WHEEL_ID}`;
  const standIn = isPartStandIn(TREASURY_SPOKED_WHEEL_PART_ID);
  root.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'treasury',
      areaId: '4a',
      kind: 'blender-asset',
      blenderAsset: TREASURY_SPOKED_WHEEL_ID,
      partId: TREASURY_SPOKED_WHEEL_PART_ID,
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

  const { strippedTriangles, restore } = stripCodeWheelFromBronzeArtifacts(group);
  group.add(root);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (root.parent === group) group.remove(root);
    restore();
    for (const g of geometries) g.dispose();
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  };

  return {
    id: TREASURY_SPOKED_WHEEL_ID,
    object: root,
    material,
    triangles,
    drawCalls,
    strippedTriangles,
    dispose,
  };
}
