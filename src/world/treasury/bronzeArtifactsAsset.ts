import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { sectionLoadRetry } from '../../core/sectionLoadRetry';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { attachTreasuryDoorwaySconce } from './doorwaySconceAsset';

export const TREASURY_BRONZE_ARTIFACTS_PART_ID = 'treasury.bronze-artifacts';
export const TREASURY_BRONZE_ARTIFACTS_GLB = '/assets/treasury/bronze_artifacts.glb';
export const TREASURY_BRONZE_ARTIFACTS_ALBEDO = '/assets/treasury/bronze_artifacts_albedo.png';
export const TREASURY_BRONZE_ARTIFACTS_NORMAL = '/assets/treasury/bronze_artifacts_normal.png';
export const TREASURY_BRONZE_ARTIFACTS_ORM = '/assets/treasury/bronze_artifacts_orm.png';

export interface LoadedTreasuryBronzeArtifacts {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly dispose: () => void;
}

function countTriangles(mesh: THREE.Mesh): number {
  const g = mesh.geometry;
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

/**
 * Loads the Blender-authored bronze artifacts mesh (sun disc, fluted goblet, wall torch sconce)
 * from `public/assets/treasury/bronze_artifacts.glb` + 3 PBR maps, removing any code-built
 * `treasury_bronze_artifacts` stand-in duplicate rather than hiding it (Rule 56).
 */
export async function attachTreasuryBronzeArtifacts(
  group: THREE.Group,
  io: BlenderAssetIo | null,
): Promise<LoadedTreasuryBronzeArtifacts | null> {
  if (!io) return null;

  let loaded: THREE.Object3D;
  let albedo: THREE.Texture;
  let normal: THREE.Texture;
  let orm: THREE.Texture;
  try {
    const [glb, a, n, o] = await Promise.all([
      io.loadGlb(TREASURY_BRONZE_ARTIFACTS_GLB),
      io.loadTexture(TREASURY_BRONZE_ARTIFACTS_ALBEDO),
      io.loadTexture(TREASURY_BRONZE_ARTIFACTS_NORMAL),
      io.loadTexture(TREASURY_BRONZE_ARTIFACTS_ORM),
    ]);
    loaded = glb;
    albedo = a;
    normal = n;
    orm = o;
  } catch (err) {
    console.warn(`[treasury] Bronze artifacts asset not loaded. ${String(err)}`);
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;
  for (const t of [albedo, normal, orm]) {
    t.flipY = false;
    t.needsUpdate = true;
  }

  let mesh: THREE.Mesh | null = null;
  const origMaterials = new Set<THREE.Material>();

  loaded.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mat) origMaterials.add(mat);
    }
    if (!mesh || m.name === 'treasury_bronze_artifacts') mesh = m;
  });
  for (const mat of origMaterials) mat.dispose();

  if (!mesh) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const foundMesh = mesh as THREE.Mesh;
  const material = new THREE.MeshStandardMaterial({
    name: 'treasury_bronze_artifacts_pbr',
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 0.90,
    metalness: 0.94,
  });

  // Ruling 538ch: the unshadowed wall sconce PointLight sits directly above the flared bronze cup
  // (y = -1.71) and collar ledge (y = -1.85). Self-occlude upward-facing collar/rim shelves on the
  // sconce mesh only (leaving the sun disc and fluted goblet untouched) so grazing views never blow
  // out to a white horizontal sliver under the cup rim.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vBronzeWp;\nvarying vec3 vBronzeWn;',
      )
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvBronzeWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvBronzeWn = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vBronzeWp;\nvarying vec3 vBronzeWn;',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          float _isSconce = step(vBronzeWp.x, 6.28) * step(-39.0, vBronzeWp.z) * step(-2.50, vBronzeWp.y);
          if (_isSconce > 0.5) {
            // The flared bronze cup (y = -1.71..-1.85) self-occludes the collar ledge and cone
            // beneath it from the unshadowed PointLight inside the flame; soft-compress direct
            // radiance on the sconce to <= 0.38 linear so neither the top rim nor the collar ledge
            // ever blows out to a white horizontal sliver.
            float _belowRim = (1.0 - smoothstep(-1.76, -1.705, vBronzeWp.y));
            float _sconceOccl = mix(0.18, 0.09, _belowRim);
            reflectedLight.directDiffuse *= _sconceOccl;
            reflectedLight.directSpecular *= _sconceOccl;
            reflectedLight.indirectDiffuse *= _sconceOccl;
            reflectedLight.indirectSpecular *= _sconceOccl;
            reflectedLight.directDiffuse = (reflectedLight.directDiffuse * 0.32) / (0.32 + reflectedLight.directDiffuse);
            reflectedLight.directSpecular = (reflectedLight.directSpecular * 0.25) / (0.25 + reflectedLight.directSpecular);
            reflectedLight.indirectSpecular = (reflectedLight.indirectSpecular * 0.25) / (0.25 + reflectedLight.indirectSpecular);
          } else {
            // Warm golden treasure-glint specular bounce on nearby bronze vessels (sun disc & goblet, S05)
            float _bFres = 1.0 - abs(dot(normal, normalize(vViewPosition)));
            float _bKey = clamp(dot(normalize(vBronzeWn), normalize(vec3(-0.68, 0.60, 0.42))), 0.0, 1.0);
            reflectedLight.directSpecular *= vec3(1.52, 1.24, 0.82);
            reflectedLight.indirectSpecular += vec3(0.14, 0.092, 0.026) * (_bFres * _bFres * (0.45 + 0.55 * _bKey) + 0.45 * _bKey * _bKey);
          }
        }`,
      );
  };
  material.customProgramCacheKey = () => 'treasury_bronze_sconce_self_occl_v1';

  const standin = isPartStandIn(TREASURY_BRONZE_ARTIFACTS_PART_ID);
  foundMesh.name = 'treasury_bronze_artifacts';
  foundMesh.material = material;
  foundMesh.castShadow = true;
  foundMesh.receiveShadow = true;
  if (!foundMesh.geometry.getAttribute('uv2') && foundMesh.geometry.getAttribute('uv')) {
    foundMesh.geometry.setAttribute('uv2', foundMesh.geometry.getAttribute('uv'));
  }
  foundMesh.userData = {
    ...foundMesh.userData,
    partId: TREASURY_BRONZE_ARTIFACTS_PART_ID,
    isStandIn: standin,
    standin,
    unit: 'treasury',
    areaId: '4a',
    kind: 'prop',
  };

  // Replace the three code-built doorway/sconce stand-in meshes with sculpted GLB + PBR maps.
  const doorwaySconce = await attachTreasuryDoorwaySconce(group, io);
  if (doorwaySconce === null && sectionLoadRetry() !== null) {
    foundMesh.geometry.dispose();
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  // Remove code-built stand-in duplicate rather than hiding it (Rule 56)
  const dup = group.getObjectByName('treasury_bronze_artifacts');
  if (dup && dup !== foundMesh) {
    dup.removeFromParent();
    if ((dup as THREE.Mesh).isMesh) {
      (dup as THREE.Mesh).geometry.dispose();
    }
  }

  group.add(foundMesh);

  // Lift the sconce point light into the flame plume center (y = -1.63, 8 cm above the y = -1.71
  // bronze cup rim) so grazing angles under the rim never blow out to a white horizontal sliver.
  const sconceLight = group.getObjectByName('treasury_wall_sconce_light');
  if (sconceLight && sconceLight.position.y < -1.63) {
    sconceLight.position.y = -1.63;
  }

  const triangles = countTriangles(foundMesh);
  let disposed = false;

  return {
    mesh: foundMesh,
    material,
    triangles,
    drawCalls: 1,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      doorwaySconce?.dispose();
      foundMesh.removeFromParent();
      foundMesh.geometry.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}
