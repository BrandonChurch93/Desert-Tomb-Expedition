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

function createFootDustTexture(): THREE.DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r2 = dx * dx + dy * dy;
      const a = r2 >= 1 ? 0 : Math.pow(1 - r2, 2.1);
      const idx = (y * size + x) * 4;
      data[idx] = 214;     // pale warm-neutral tomb sand dust R
      data[idx + 1] = 194; // G
      data[idx + 2] = 160; // B
      data[idx + 3] = Math.round(a * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildFootDustPoints(): { points: THREE.Points; geo: THREE.BufferGeometry; mat: THREE.PointsMaterial; tex: THREE.DataTexture } {
  // Deterministic soft billowing sand puffs around the 8 splayed scorpion foot contacts (S09)
  const footZones: ReadonlyArray<readonly [number, number]> = [
    [-1.62, 1.38], [1.62, 1.38],
    [-1.98, 0.42], [1.98, 0.42],
    [-1.96, -0.58], [1.96, -0.58],
    [-1.56, -1.48], [1.56, -1.48],
  ];
  const perFoot = 24;
  const underCount = 28;
  const total = footZones.length * perFoot + underCount;
  const positions = new Float32Array(total * 3);

  // Deterministic Lehmer PRNG (no Math.random)
  let s = 13374219;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  let p = 0;
  for (const [fx, fz] of footZones) {
    for (let i = 0; i < perFoot; i++) {
      const angle = next() * Math.PI * 2;
      const rad = 0.06 + Math.pow(next(), 0.72) * 0.62;
      const height = 0.05 + Math.pow(next(), 1.35) * 0.44;
      positions[p * 3] = fx + Math.cos(angle) * rad;
      positions[p * 3 + 1] = height;
      positions[p * 3 + 2] = fz + Math.sin(angle) * rad;
      p++;
    }
  }
  // Low ground dust haze drifting under the body and claws
  for (let i = 0; i < underCount; i++) {
    positions[p * 3] = (next() * 2 - 1) * 2.15;
    positions[p * 3 + 1] = 0.04 + next() * 0.24;
    positions[p * 3 + 2] = (next() * 2 - 1) * 1.45;
    p++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const tex = createFootDustTexture();
  const mat = new THREE.PointsMaterial({
    name: 'scorpion_foot_dust_fx_mat',
    map: tex,
    color: new THREE.Color(0xdcc8a6),
    size: 0.68,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'scorpion_foot_dust_fx';
  points.frustumCulled = true;
  const dustStandIn = isPartStandIn('scorpion.giant-scorpion-dust-fx');
  points.userData.unit = 'scorpion';
  points.userData.partId = 'scorpion.giant-scorpion-dust-fx';
  points.userData.isStandIn = dustStandIn;
  points.userData.standin = dustStandIn;
  return { points, geo, mat, tex };
}

/**
 * Loads the Blender-built hero scorpion GLB and baked PBR maps,
 * then swaps every matching mesh in `root` to the sculpted hero geometry and
 * obsidian-black chitin PBR material (zero emissive; stand-in flag from parts register).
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

  // Zero-emissive cool obsidian / blue-black chitin (Round 2 Take 3: smooth satin obsidian with broad soft
  // cool-tinted highlights, cool blue-black grazing sheen, bright matte pale dust on upper faces & joints,
  // ZERO untinted clearcoat warm reflection, ZERO glitter/sparkle).
  const material = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    aoMap: orm,
    aoMapIntensity: 0.68,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
    ior: 1.50,
    clearcoat: 0.0,
    sheen: 0.72,
    sheenColor: new THREE.Color(0x5d89c4),
    sheenRoughness: 0.32,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0x96c4ff),
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  let swappedMeshes = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const partName = resolveScorpionPartName(obj.name);
    if (!partName) return;
    const heroGeo = geometries.get(partName);
    if (!heroGeo) return;

    obj.geometry = heroGeo;
    obj.material = material;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const standin = isPartStandIn('scorpion.giant-scorpion');
    obj.userData.partId = 'scorpion.giant-scorpion';
    obj.userData.isStandIn = standin;
    obj.userData.standin = standin;
    obj.userData.heroAsset = 'blender_scorpion_r1';
    swappedMeshes += 1;
  });

  // Attach single-draw-call foot dust FX (scorpion.giant-scorpion-dust-fx, total draw calls = 35 <= 35)
  const existingDust = root.getObjectByName('scorpion_foot_dust_fx');
  if (existingDust) {
    root.remove(existingDust);
  }
  const footDust = buildFootDustPoints();
  root.add(footDust.points);

  const textures = [albedo, normal, orm, footDust.tex] as const;

  return {
    geometries,
    material,
    textures,
    swappedMeshes,
    dispose: () => {
      root.remove(footDust.points);
      footDust.geo.dispose();
      footDust.mat.dispose();
      for (const geo of geometries.values()) {
        geo.dispose();
      }
      geometries.clear();
      material.dispose();
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
