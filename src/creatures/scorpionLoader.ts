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
  // 2-region packed 256x128 white alpha atlas (1 draw call for both contact shade & foot dust):
  // - Left half  (u in [0.0, 0.5]): smooth velvety Gaussian oval for grounded floor contact shade
  // - Right half (u in [0.5, 1.0]): crisp multi-lobe billowing desert-sand dust cloud + flying sand specks
  const width = 256;
  const height = 128;
  const halfH = (height - 1) * 0.5;
  const data = new Uint8Array(width * height * 4);
  const lobes: ReadonlyArray<readonly [number, number, number, number]> = [
    [0.0, -0.06, 0.72, 1.00],
    [-0.30, -0.14, 0.54, 0.88],
    [0.30, -0.12, 0.54, 0.88],
    [-0.18, 0.18, 0.48, 0.80],
    [0.20, 0.16, 0.46, 0.78],
    [0.02, 0.34, 0.38, 0.68],
    [-0.42, 0.04, 0.32, 0.55],
    [0.42, 0.06, 0.32, 0.55],
  ];
  // Deterministic flying sand-grain specks around the upper plume perimeter (matching S09)
  const specks: Array<readonly [number, number, number]> = [];
  let sp = 918273;
  const nextSp = () => {
    sp = (sp * 48271) % 2147483647;
    return (sp - 1) / 2147483646;
  };
  for (let i = 0; i < 28; i++) {
    const a = nextSp() * Math.PI * 2;
    const r = 0.42 + nextSp() * 0.46;
    specks.push([Math.cos(a) * r, Math.sin(a) * r, 0.022 + nextSp() * 0.022]);
  }

  for (let y = 0; y < height; y++) {
    const ny = (y - halfH) / halfH;
    for (let x = 0; x < width; x++) {
      let a = 0;
      if (x < height) {
        // Left half: dense, velvety Gaussian contact shadow mask
        const nx = (x - halfH) / halfH;
        const r2 = nx * nx + ny * ny;
        if (r2 < 1.0) {
          const edgeFade = Math.pow(1 - r2, 1.35);
          a = Math.exp(-1.55 * r2) * edgeFade;
        }
      } else {
        // Right half: crisp billowing sand-dust cloud + kicked-up sand specks
        const nx = (x - height - halfH) / halfH;
        let d = 0;
        for (const [lx, ly, lr, lw] of lobes) {
          const dx = (nx - lx) / lr;
          const dy = (ny - ly) / lr;
          const r2 = dx * dx + dy * dy;
          if (r2 < 1) {
            d += lw * Math.pow(1 - r2, 1.35);
          }
        }
        const edgeR2 = nx * nx + ny * ny;
        const edgeFade = edgeR2 >= 0.96 ? 0 : Math.pow(1 - edgeR2 / 0.96, 1.25);
        a = Math.min(1, d) * edgeFade;
        for (const [sx, sy, sr] of specks) {
          const dx = nx - sx;
          const dy = ny - sy;
          if (dx * dx + dy * dy < sr * sr) {
            a = Math.max(a, 0.92);
          }
        }
      }
      const idx = (y * width + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildFootDustMesh(): { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.MeshLambertMaterial; tex: THREE.DataTexture } {
  // Single-draw-call merged floor contact shade + billowing foot dust plumes (1 draw call, total 35 / 35):
  // - Gallery floor (arch_floor / arch_sand) has receiveShadow=false with baked Cycles lightmaps,
  //   so moving creatures ground themselves via a floor-hugging contact-shadow layer under belly, arms, and feet.
  // - Synchronized with ScorpionRig restFootXMag/restFootZ ([2.20, 2.58, 2.66, 2.38], [1.42, 0.46, -0.50, -1.52]).
  const footZones: ReadonlyArray<readonly [number, number]> = [
    [-2.15,  1.48], [2.25,  1.38],
    [-2.55,  0.56], [2.58,  0.34],
    [-2.68, -0.35], [2.56, -0.58],
    [-2.48, -1.35], [2.26, -1.52],
  ];

  // Ground contact shade ovals: (cx, cz, rx, rz, yLift, alpha)
  // Pure black RGB (0,0,0) so wall torches cannot wash out the floor shadow; yLift=0.022..0.036 clears sand feathering.
  const shadowOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [0.0,   0.05, 2.15, 2.15, 0.026, 0.96], // deep core contact shadow directly under belly/carapace
    [0.0,   0.30, 3.45, 2.75, 0.022, 0.72], // wide grounded penumbra tying body & legs to the flagstones
    [-1.45, 1.25, 1.55, 1.15, 0.028, 0.86], // left pedipalp arm shade
    [ 1.45, 1.25, 1.55, 1.15, 0.028, 0.86], // right pedipalp arm shade
    [-2.55, 1.70, 1.55, 1.20, 0.030, 0.84], // left claw palm/fingers shade
    [ 2.55, 1.70, 1.55, 1.20, 0.030, 0.84], // right claw palm/fingers shade
    ...footZones.map(([fx, fz]) => [fx, fz, 0.82, 0.82, 0.032, 0.90] as const),
  ];

  const perFoot = 20;
  const totalQuads = shadowOvals.length + footZones.length * perFoot;
  const positions = new Float32Array(totalQuads * 4 * 3);
  const normals = new Float32Array(totalQuads * 4 * 3);
  const uvs = new Float32Array(totalQuads * 4 * 2);
  const colors = new Float32Array(totalQuads * 4 * 4);
  const indices = new Uint16Array(totalQuads * 6);

  let q = 0;

  // 1. Horizontal floor-contact shade quads (left half of atlas: u in [0.01, 0.49])
  for (const [cx, cz, rx, rz, yLift, alpha] of shadowOvals) {
    const vBase = q * 4;
    const corners: ReadonlyArray<readonly [number, number, number, number]> = [
      [-rx, -rz, 0.01, 0.01],
      [ rx, -rz, 0.49, 0.01],
      [ rx,  rz, 0.49, 0.99],
      [-rx,  rz, 0.01, 0.99],
    ];
    for (let c = 0; c < 4; c++) {
      const [lx, lz, u, v] = corners[c];
      const vi = vBase + c;
      positions[vi * 3] = cx + lx;
      positions[vi * 3 + 1] = yLift;
      positions[vi * 3 + 2] = cz + lz;
      normals[vi * 3] = 0;
      normals[vi * 3 + 1] = 1;
      normals[vi * 3 + 2] = 0;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = v;
      colors[vi * 4] = 0.0;
      colors[vi * 4 + 1] = 0.0;
      colors[vi * 4 + 2] = 0.0;
      colors[vi * 4 + 3] = alpha;
    }
    const iBase = q * 6;
    indices[iBase] = vBase;
    indices[iBase + 1] = vBase + 1;
    indices[iBase + 2] = vBase + 2;
    indices[iBase + 3] = vBase;
    indices[iBase + 4] = vBase + 2;
    indices[iBase + 5] = vBase + 3;
    q++;
  }

  // 2. High-contrast billowing S09 sand/dust plumes wrapping around & in front of each planted foot
  let s = 13374219;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (const [fx, fz] of footZones) {
    for (let i = 0; i < perFoot; i++) {
      const angle = next() * Math.PI * 2;
      const rad = 0.06 + Math.pow(next(), 0.72) * 0.78;
      const w = 0.76 + next() * 0.78;
      const h = w * (0.58 + next() * 0.30);
      const cx = fx + Math.cos(angle) * rad;
      // Bias slightly forward (+Z) so plumes wrap visibly in front of the black lower legs & feet
      const cz = fz + Math.sin(angle) * rad + 0.28;
      // Bottom of every dust card >= 0.04 m above floor; plumes billow up to ~1.05 m like S09
      const cy = 0.04 + h * 0.5 + next() * 0.26;
      const yaw = (next() * 2 - 1) * 0.36;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const hw = w * 0.5;
      const hh = h * 0.5;
      // Alternate shadowed core dust (contrasts over bright floor) with bright torchlit outer puffs (contrasts over dark legs)
      const isCorePuff = i % 3 === 0;
      const puffAlpha = isCorePuff ? 0.74 + next() * 0.18 : 0.62 + next() * 0.24;

      const vBase = q * 4;
      const corners: ReadonlyArray<readonly [number, number, number, number]> = [
        [-hw, -hh, 0.51, 0.01],
        [ hw, -hh, 0.99, 0.01],
        [ hw,  hh, 0.99, 0.99],
        [-hw,  hh, 0.51, 0.99],
      ];
      for (let c = 0; c < 4; c++) {
        const [lx, ly, u, v] = corners[c];
        const vi = vBase + c;
        positions[vi * 3] = cx + lx * cosY;
        positions[vi * 3 + 1] = cy + ly;
        positions[vi * 3 + 2] = cz + lx * sinY;
        normals[vi * 3] = 0;
        normals[vi * 3 + 1] = 0.72;
        normals[vi * 3 + 2] = 0.69;
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = v;
        // Strong volumetric shade gradient: dark umber-tan base -> bright sandy-ivory billowing top
        const isTop = v > 0.5;
        if (isCorePuff) {
          colors[vi * 4] = isTop ? 0.42 : 0.20;
          colors[vi * 4 + 1] = isTop ? 0.34 : 0.16;
          colors[vi * 4 + 2] = isTop ? 0.24 : 0.11;
        } else {
          colors[vi * 4] = isTop ? 0.88 : 0.32;
          colors[vi * 4 + 1] = isTop ? 0.76 : 0.26;
          colors[vi * 4 + 2] = isTop ? 0.58 : 0.18;
        }
        colors[vi * 4 + 3] = puffAlpha;
      }
      const iBase = q * 6;
      indices[iBase] = vBase;
      indices[iBase + 1] = vBase + 1;
      indices[iBase + 2] = vBase + 2;
      indices[iBase + 3] = vBase;
      indices[iBase + 4] = vBase + 2;
      indices[iBase + 5] = vBase + 3;
      q++;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const tex = createFootDustTexture();
  const mat = new THREE.MeshLambertMaterial({
    name: 'scorpion_foot_dust_fx_mat',
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'scorpion_foot_dust_fx';
  mesh.renderOrder = 2;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  const dustStandIn = isPartStandIn('scorpion.giant-scorpion-dust-fx');
  mesh.userData.unit = 'scorpion';
  mesh.userData.partId = 'scorpion.giant-scorpion-dust-fx';
  mesh.userData.isStandIn = dustStandIn;
  mesh.userData.standin = dustStandIn;
  return { mesh, geo, mat, tex };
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

  // Zero-emissive wet black chitin (Round 3 take 2: smooth wet clearcoat follows macro plates & keels
  // so the hall's orange torch fires mirror as crisp continuous ribbons along plate edges without
  // high-frequency glitter, while the base normalMap carries organic granules, pits, scratches, and keels).
  const material = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr',
    color: new THREE.Color(0xe6eef6),
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    aoMap: orm,
    aoMapIntensity: 0.52,
    roughnessMap: orm,
    roughness: 0.76,
    metalnessMap: orm,
    metalness: 1.0,
    ior: 1.56,
    clearcoat: 0.92,
    clearcoatRoughness: 0.11,
    clearcoatNormalMap: normal,
    clearcoatNormalScale: new THREE.Vector2(0.18, 0.18),
    sheen: 0.0,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    envMapIntensity: 1.50,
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

  // Attach single-draw-call floor contact shade + billowing foot dust FX (total draw calls = 35 <= 35)
  const existingDust = root.getObjectByName('scorpion_foot_dust_fx');
  if (existingDust) {
    root.remove(existingDust);
  }
  const footDust = buildFootDustMesh();
  const bodyObj = root.getObjectByName('scorpion_body');
  if (bodyObj) {
    // Anchor immediately to the scorpion's current floor XZ and yaw (y = GALLERY_FLOOR_Y = -3.5)
    footDust.mesh.position.set(bodyObj.position.x, -3.5, bodyObj.position.z);
    footDust.mesh.rotation.set(0, bodyObj.rotation.y, 0);
  }
  root.add(footDust.mesh);

  const textures = [albedo, normal, orm, footDust.tex] as const;

  return {
    geometries,
    material,
    textures,
    swappedMeshes,
    dispose: () => {
      root.remove(footDust.mesh);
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
