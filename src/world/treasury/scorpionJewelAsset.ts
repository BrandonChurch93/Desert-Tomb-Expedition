import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_SCORPION_JEWEL_PART_ID = 'treasury.scorpion-jewel';
export const TREASURY_SCORPION_JEWEL_GLB = '/assets/treasury/scorpion_jewel.glb';
export const TREASURY_SCORPION_JEWEL_ALBEDO = '/assets/treasury/scorpion_jewel_albedo.png';
export const TREASURY_SCORPION_JEWEL_NORMAL = '/assets/treasury/scorpion_jewel_normal.png';
export const TREASURY_SCORPION_JEWEL_ORM = '/assets/treasury/scorpion_jewel_orm.png';

export interface LoadedTreasuryScorpionJewel {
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
 * Loads the Blender-authored hammered gold & lapis lazuli scorpion jewel
 * (`public/assets/treasury/scorpion_jewel.glb` + 3 PBR maps) resting on the
 * hero chest cloth cushion, and removes the code-built `treasury_gold_scorpion_jewel`
 * and `treasury_gold_scorpion_jewel_inlay` stand-ins rather than hiding them (Rule 56).
 */
export async function attachTreasuryScorpionJewel(
  group: THREE.Group,
  io: BlenderAssetIo | null,
): Promise<LoadedTreasuryScorpionJewel | null> {
  if (!io) return null;

  let loaded: THREE.Object3D;
  let albedo: THREE.Texture;
  let normal: THREE.Texture;
  let orm: THREE.Texture;
  try {
    const [glb, a, n, o] = await Promise.all([
      io.loadGlb(TREASURY_SCORPION_JEWEL_GLB),
      io.loadTexture(TREASURY_SCORPION_JEWEL_ALBEDO),
      io.loadTexture(TREASURY_SCORPION_JEWEL_NORMAL),
      io.loadTexture(TREASURY_SCORPION_JEWEL_ORM),
    ]);
    loaded = glb;
    albedo = a;
    normal = n;
    orm = o;
  } catch (err) {
    console.warn(`[treasury] Scorpion jewel asset not loaded. ${String(err)}`);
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
    if (!mesh || m.name === 'treasury_gold_scorpion_jewel') mesh = m;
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
    name: 'treasury_gold_scorpion_jewel_pbr',
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1.0,
    metalness: 1.0,
  });
  // Warm golden-amber rim glint on hammered gold scorpion carapace (preserving lapis blue inlay, SR3 05)
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      {
        float _sjGold = 1.0 - step(diffuseColor.r * 0.85, diffuseColor.b);
        float _sjFres = 1.0 - abs(dot(geometryNormal, geometryViewDir));
        float _sjKey = pow(clamp(dot(geometryNormal, normalize(vec3(-0.62, 0.70, 0.35))), 0.0, 1.0), 3.0);
        reflectedLight.directSpecular *= mix(vec3(1.0), vec3(1.22, 1.06, 0.78), _sjGold);
        reflectedLight.indirectSpecular += vec3(0.24, 0.145, 0.034) * _sjGold * (_sjFres * _sjFres * 0.85 + _sjKey * 0.95);
      }`,
    );
  };
  material.customProgramCacheKey = () => 'treasury-scorpion-jewel-glint-v1';

  const standin = isPartStandIn(TREASURY_SCORPION_JEWEL_PART_ID);
  foundMesh.name = 'treasury_gold_scorpion_jewel';
  foundMesh.material = material;
  foundMesh.castShadow = true;
  foundMesh.receiveShadow = true;
  if (!foundMesh.geometry.getAttribute('uv2') && foundMesh.geometry.getAttribute('uv')) {
    foundMesh.geometry.setAttribute('uv2', foundMesh.geometry.getAttribute('uv'));
  }
  foundMesh.userData = {
    ...foundMesh.userData,
    partId: TREASURY_SCORPION_JEWEL_PART_ID,
    isStandIn: standin,
    standin,
    unit: 'treasury',
    areaId: '4a',
    kind: 'prop',
  };

  // Remove code-built gold & lapis stand-in duplicates rather than hiding them (Rule 56)
  for (const dupName of ['treasury_gold_scorpion_jewel', 'treasury_gold_scorpion_jewel_inlay']) {
    const dup = group.getObjectByName(dupName);
    if (dup && dup !== foundMesh) {
      dup.removeFromParent();
      if ((dup as THREE.Mesh).isMesh) {
        (dup as THREE.Mesh).geometry.dispose();
      }
    }
  }

  group.add(foundMesh);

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
      foundMesh.removeFromParent();
      foundMesh.geometry.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}
