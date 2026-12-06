// Loader for the Blender-built Hero Giant Scorpion GLB + PBR maps
// (public/assets/creatures/scorpion/scorpion.glb + scorpion_{albedo,normal,orm}.png).
// Swaps sculpted Blender geometries and baked PBR material onto the existing
// articulated ScorpionRig joint hierarchy so every deterministic gait, breathing,
// pincer snap, and tail-strike animation runs identically with zero foot slide.
// Zero emissive (kit/04-LOOK.md); marks swapped hero meshes isStandIn = false.

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const SCORPION_ASSET_BASE_URL = '/assets/creatures/scorpion';
export const SCORPION_GLB_URL = `${SCORPION_ASSET_BASE_URL}/scorpion.glb`;
export const SCORPION_MANIFEST_URL = `${SCORPION_ASSET_BASE_URL}/manifest.json`;

export const SCORPION_MAP_URLS = {
  albedo: `${SCORPION_ASSET_BASE_URL}/scorpion_albedo.png`,
  normal: `${SCORPION_ASSET_BASE_URL}/scorpion_normal.png`,
  orm: `${SCORPION_ASSET_BASE_URL}/scorpion_orm.png`,
} as const;

export const CANONICAL_DIRECT_PARTS: ReadonlySet<string> = new Set([
  'scorpion_carapace',
  'scorpion_eyes',
  'scorpion_chelicera_jaw_L',
  'scorpion_chelicera_jaw_R',
  'scorpion_tail_mesh_0',
  'scorpion_tail_mesh_1',
  'scorpion_tail_mesh_2',
  'scorpion_tail_mesh_3',
  'scorpion_tail_mesh_4',
  'scorpion_telson_mesh',
  'scorpion_claw_upper_mesh_L',
  'scorpion_claw_forearm_mesh_L',
  'scorpion_claw_palm_mesh_L',
  'scorpion_claw_movable_mesh_L',
  'scorpion_claw_upper_mesh_R',
  'scorpion_claw_forearm_mesh_R',
  'scorpion_claw_palm_mesh_R',
  'scorpion_claw_movable_mesh_R',
]);

const LEG_FEMUR_RE = /^scorpion_leg_[LR][0-3]_femur_mesh$/;
const LEG_TIBIA_RE = /^scorpion_leg_[LR][0-3]_tibia_mesh$/;

/**
 * Maps a ScorpionRig mesh name (34 runtime meshes) to its canonical mesh name
 * inside public/assets/creatures/scorpion/scorpion.glb (20 canonical meshes,
 * with femur and tibia instanced across the 8 articulated legs).
 */
export function resolveScorpionPartName(meshName: string): string | null {
  if (CANONICAL_DIRECT_PARTS.has(meshName)) {
    return meshName;
  }
  if (LEG_FEMUR_RE.test(meshName)) {
    return 'scorpion_leg_femur_mesh';
  }
  if (LEG_TIBIA_RE.test(meshName)) {
    return 'scorpion_leg_tibia_mesh';
  }
  return null;
}

export interface LoadedScorpionHero {
  readonly geometries: Map<string, THREE.BufferGeometry>;
  readonly material: THREE.MeshStandardMaterial;
  readonly textures: readonly THREE.Texture[];
  readonly swappedMeshes: number;
  readonly dispose: () => void;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false; // glTF 2.0 UV convention
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

function loadGltf(loader: GLTFLoader, url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      reject,
    );
  });
}

/**
 * Loads the Blender-built hero scorpion GLB and baked 1024x1024 PBR maps,
 * then swaps every matching mesh in `root` to the sculpted hero geometry and
 * obsidian-black chitin PBR material (zero emissive, isStandIn = false).
 */
export async function loadScorpionHeroIntoRig(
  root: THREE.Object3D,
): Promise<LoadedScorpionHero> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltfScene, albedo, normal, orm] = await Promise.all([
    loadGltf(gltfLoader, SCORPION_GLB_URL),
    loadTexture(texLoader, SCORPION_MAP_URLS.albedo, THREE.SRGBColorSpace),
    loadTexture(texLoader, SCORPION_MAP_URLS.normal, THREE.NoColorSpace),
    loadTexture(texLoader, SCORPION_MAP_URLS.orm, THREE.NoColorSpace),
  ]);

  const geometries = new Map<string, THREE.BufferGeometry>();
  gltfScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
      const key = obj.name;
      const geo = obj.geometry.clone();
      // Ensure uv1 exists for Three.js aoMap compatibility across versions
      const uv = geo.getAttribute('uv');
      if (uv && !geo.getAttribute('uv1')) {
        geo.setAttribute('uv1', uv);
      }
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      geometries.set(key, geo);
    }
  });

  // Dispose temporary GLTF scene materials/geometries
  gltfScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });

  // Zero-emissive glossy obsidian-brown chitin (kit/04-LOOK.md). The world has no environment map, so every
  // highlight must come from the torches themselves: a dielectric base whose gloss is wide enough to hold a
  // streak along each plate, a hard clear coat for the crisp glint on top of it, and an amber sheen that
  // lifts the edges turned away from the light, so legs, pincers and the stinger part from the dark.
  const material = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    aoMap: orm,
    aoMapIntensity: 0.6,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
    ior: 1.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    sheen: 0.12,
    sheenColor: new THREE.Color(0xff9a3c),
    sheenRoughness: 0.30,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffd2a0),
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // Minimal head/snout-only production candidate (R38):
  // Tames wet-lacquer clearcoat & orange sheen strictly on the chelicera jaws and
  // anterior snout/brow of scorpion_carapace (y <= -0.55 in carapace local space),
  // leaving rear carapace, eyes, pincers, legs, and tail 100% identical to origin/main.
  const jawMaterial = material.clone();
  jawMaterial.name = 'scorpion_hero_chelicera_pbr';
  jawMaterial.clearcoat = 0.45;
  jawMaterial.clearcoatRoughness = 0.24;
  jawMaterial.sheen = 0.0;
  jawMaterial.specularColor = new THREE.Color(0xf2e6da);

  const carapaceMaterial = material.clone();
  carapaceMaterial.name = 'scorpion_hero_carapace_snout_pbr';
  carapaceMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vScorpSnoutW;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvScorpSnoutW = smoothstep(-0.55, -0.92, position.y);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vScorpSnoutW;')
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat = mix(material.clearcoat, 0.45, vScorpSnoutW);
          material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.24, vScorpSnoutW);
        #endif
        #ifdef USE_SHEEN
          material.sheenColor = mix(material.sheenColor, vec3(0.0), vScorpSnoutW);
        #endif
        material.specularColor = mix(material.specularColor, vec3(0.95, 0.90, 0.85), vScorpSnoutW);`,
      );
  };
  carapaceMaterial.customProgramCacheKey = () => 'scorpion_r38_snout_only_v1';

  let swappedMeshes = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const partName = resolveScorpionPartName(obj.name);
    if (!partName) return;
    const heroGeo = geometries.get(partName);
    if (!heroGeo) return;

    obj.geometry = heroGeo;
    if (partName === 'scorpion_chelicera_jaw_L' || partName === 'scorpion_chelicera_jaw_R') {
      obj.material = jawMaterial;
    } else if (partName === 'scorpion_carapace') {
      obj.material = carapaceMaterial;
    } else {
      obj.material = material;
    }
    obj.castShadow = true;
    obj.receiveShadow = true;
    const standin = isPartStandIn('scorpion.giant-scorpion');
    obj.userData.partId = 'scorpion.giant-scorpion';
    obj.userData.isStandIn = standin;
    obj.userData.standin = standin;
    obj.userData.heroAsset = 'blender_scorpion_r1';
    swappedMeshes += 1;
  });

  const textures = [albedo, normal, orm] as const;

  return {
    geometries,
    material,
    textures,
    swappedMeshes,
    dispose: () => {
      for (const geo of geometries.values()) {
        geo.dispose();
      }
      geometries.clear();
      material.dispose();
      jawMaterial.dispose();
      carapaceMaterial.dispose();
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
