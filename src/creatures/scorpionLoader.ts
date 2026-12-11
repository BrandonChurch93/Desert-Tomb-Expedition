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
const CLAW_SECTION_RE = /^scorpion_claw_(upper|forearm|palm|movable)_mesh_[LR]$/;

export function scorpionSurfaceForPart(partName: string): 'body' | 'claw' {
  return CLAW_SECTION_RE.test(partName) ? 'claw' : 'body';
}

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

/** Sculpt library nodes are identity, Z-up. The rig animates Y-up joint frames. */
export function scorpionJointGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  return source.clone().rotateX(-Math.PI / 2);
}

export interface LoadedScorpionHero {
  readonly geometries: Map<string, THREE.BufferGeometry>;
  readonly material: THREE.MeshPhysicalMaterial;
  readonly clawMaterial: THREE.MeshPhysicalMaterial;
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

/** Worn desert-dusted dark chitin. All reflected light still comes from the scene. */
export function makeScorpionChitin(
  albedo: THREE.Texture, normal: THREE.Texture, orm: THREE.Texture,
  surface: 'body' | 'claw' = 'body',
): THREE.MeshPhysicalMaterial {
  const claw = surface === 'claw';
  const material = new THREE.MeshPhysicalMaterial({
    name: claw ? 'scorpion_claw_chitin_pbr' : 'scorpion_hero_chitin_pbr',
    map: albedo,
    // Neutral multiplier over the cool charcoal-obsidian albedo map so warm orange
    // gallery torchlight reflects as crisp dusty charcoal-obsidian instead of brown.
    color: claw ? new THREE.Color(1.00, 1.00, 1.02) : new THREE.Color(1.08, 1.06, 1.04),
    normalMap: normal,
    normalScale: new THREE.Vector2(1, 1).multiplyScalar(claw ? 1.55 : 1.32),
    aoMap: orm,
    aoMapIntensity: 0.52,
    roughnessMap: orm,
    roughness: 1,
    metalness: 0,
    ior: 1.54,
    specularIntensity: claw ? 0.48 : 0.95,
    clearcoat: claw ? 0.08 : 0.26,
    clearcoatRoughness: claw ? 0.52 : 0.26,
    emissive: 0,
    emissiveIntensity: 0,
  });
  // Remap roughness to keep crisp gritty obsidian chitin ridges and matte
  // desert dust in crevices, plus a soft-kneed scene-lit silvery-warm Fresnel rim (zero emissive).
  material.onBeforeCompile = shader => {
    const chunk = '#include <roughnessmap_fragment>';
    const remap = claw ? 'mix(0.46, 0.94, smoothstep(0.22, 0.80, roughnessFactor))'
      : 'mix(0.24, 0.84, roughnessFactor)';
    shader.fragmentShader = shader.fragmentShader.replace(
      chunk, chunk + '\nroughnessFactor = ' + remap + ';',
    );
    const outChunk = '#include <opaque_fragment>';
    const rimScale = claw ? '0.48' : '0.92';
    const kneeThreshold = claw ? '0.045' : '0.18';
    const kneeHeadroom = claw ? '0.055' : '0.24';
    const chromaKeep = claw ? '0.52' : '0.56';
    const rimBoost = `
      {
        // Restrain excessive orange-brown saturation from close gallery torches so dark chitin
        // reads as gleaming S09 charcoal-obsidian armored plates rather than muddy brown.
        float chitinLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        outgoingLight = mix(vec3(chitinLum), outgoingLight, ${chromaKeep});
        vec3 nView = normalize(normal);
        float ndv = clamp(dot(nView, normalize(vViewPosition)), 0.0, 1.0);
        float rim = pow(1.0 - ndv, 2.4);
        float sharpRim = pow(1.0 - ndv, 4.8);
        float upMask = clamp(nView.y * 0.55 + 0.50, 0.25, 1.0);
        // Smooth scene-lit rim drive (strictly zero in pitch black, zero emissive)
        vec3 sceneLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        float lightEnergy = max(max(sceneLight.r, sceneLight.g), sceneLight.b);
        float scaledLight = lightEnergy * 10.0;
        float rimDrive = clamp(scaledLight / (0.35 + scaledLight), 0.0, 1.0);
        float closeDamp = ${claw ? '1.0 / (1.0 + lightEnergy * 12.0)' : '1.0 / (1.0 + lightEnergy * 2.5)'};
        // Pale limestone-sand dorsal dust catch on upward-facing rough crevices (S09 dusty dorsal plates)
        float dorsalDust = smoothstep(0.32, 0.85, nView.y) * smoothstep(0.42, 0.82, roughnessFactor);
        vec3 dustTint = vec3(0.76, 0.68, 0.56) * dorsalDust * rimDrive * closeDamp * ${claw ? '0.04' : '0.12'};
        // Sharp silvery-warm wet-obsidian Fresnel rim matching S09's gleaming tail, stinger, and pincer edges
        vec3 rimTint = mix(vec3(0.78, 0.82, 0.90), vec3(1.00, 0.92, 0.80), sharpRim);
        vec3 warmRim = rimTint * upMask * rimDrive * closeDamp * ${rimScale} * (0.36 * rim + 1.18 * sharpRim);
        outgoingLight += dustTint + warmRim;
        // Branchless thresholded near-light shoulder knee applied AFTER rim so close-torch foreground claws
        // stay rich dark pitted obsidian instead of blowing out to pale flat grey/yellow.
        float kneeMax = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
        float excess = max(0.0, kneeMax - ${kneeThreshold});
        float kneeTarget = ${kneeThreshold} + (excess * ${kneeHeadroom}) / (${kneeHeadroom} + excess);
        outgoingLight *= mix(1.0, kneeTarget / max(kneeMax, 1e-5), step(${kneeThreshold}, kneeMax));
      }
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      outChunk, rimBoost + '\n' + outChunk,
    );
  };
  material.customProgramCacheKey = () => claw ? 'scorpion-claw-wear-v6' : 'scorpion-chitin-satin-v6';
  return material;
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
      // This part library stores sculpt-local Z-up coordinates in identity
      // nodes. The articulated rig uses +Y up and +Z toward the jaws.
      // Convert the clone once (including normals), not the animated joint.
      const geo = scorpionJointGeometry(obj.geometry);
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

  const material = makeScorpionChitin(albedo, normal, orm);
  const clawMaterial = makeScorpionChitin(albedo, normal, orm, 'claw');

  let swappedMeshes = 0;
  const standin = isPartStandIn('scorpion.giant-scorpion');
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.scorpionFx) {
      obj.userData.partId = 'scorpion.giant-scorpion';
      obj.userData.isStandIn = standin;
      obj.userData.standin = standin;
      return;
    }
    const partName = resolveScorpionPartName(obj.name);
    if (!partName) return;
    const heroGeo = geometries.get(partName);
    if (!heroGeo) return;

    obj.geometry = heroGeo;
    obj.material = scorpionSurfaceForPart(partName) === 'claw' ? clawMaterial : material;
    obj.castShadow = true;
    obj.receiveShadow = true;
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
    clawMaterial,
    textures,
    swappedMeshes,
    dispose: () => {
      for (const geo of geometries.values()) {
        geo.dispose();
      }
      geometries.clear();
      material.dispose();
      clawMaterial.dispose();
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
