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
  // 2-region packed 256x128 atlas (1 draw call for both contact shade & billowing foot dust):
  // - Left half  (u in [0.0, 0.5]): smooth velvety Gaussian oval for grounded floor contact shade
  // - Right half (u in [0.5, 1.0]): sculpted multi-lobe billowing desert-sand dust plume with internal
  //   top-lit/shadow-underneath cloud volume and scattered airborne sand grains (matching S09)
  const width = 256;
  const height = 128;
  const halfH = (height - 1) * 0.5;
  const data = new Uint8Array(width * height * 4);
  const lobes: ReadonlyArray<readonly [number, number, number, number]> = [
    [ 0.00, -0.22, 0.48, 1.00],
    [-0.34, -0.18, 0.38, 0.92],
    [ 0.34, -0.16, 0.38, 0.92],
    [-0.20,  0.10, 0.36, 0.86],
    [ 0.20,  0.08, 0.35, 0.84],
    [ 0.00,  0.28, 0.32, 0.78],
    [-0.48, -0.28, 0.28, 0.70],
    [ 0.48, -0.26, 0.28, 0.70],
  ];

  // Fast deterministic 2D value noise for organic wispy cloud edges & internal billowing puffs
  const hash2 = (ix: number, iy: number): number => {
    const h = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const vnoise = (px: number, py: number): number => {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = px - ix;
    const fy = py - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (px: number, py: number): number =>
    0.55 * vnoise(px, py) + 0.30 * vnoise(px * 2.1 + 5.3, py * 2.1 + 1.7) + 0.15 * vnoise(px * 4.3 + 9.1, py * 4.3 + 3.4);

  for (let y = 0; y < height; y++) {
    const ny = (y - halfH) / halfH; // -1 bottom, +1 top
    for (let x = 0; x < width; x++) {
      let r = 255;
      let g = 255;
      let b = 255;
      let a = 0;
      if (x < height) {
        // Left half: dense, velvety Gaussian contact shadow mask
        const nx = (x - halfH) / halfH;
        const r2 = nx * nx + ny * ny;
        if (r2 < 1.0) {
          const edgeFade = Math.pow(1 - r2, 1.45);
          a = Math.exp(-1.55 * r2) * edgeFade;
        }
      } else {
        // Right half: sculpted billowing sand-dust cloud + airborne sand flecks
        const nx = (x - height - halfH) / halfH;
        const nVal = fbm(nx * 3.8 + 4.0, ny * 3.8 + 4.0);
        const warpX = nx + (nVal - 0.5) * 0.24;
        const warpY = ny + (fbm(nx * 3.4 + 11.0, ny * 3.4 + 7.0) - 0.5) * 0.22;

        let d = 0;
        let topWeight = 0;
        for (const [lx, ly, lr, lw] of lobes) {
          const dx = (warpX - lx) / lr;
          const dy = (warpY - ly) / lr;
          const r2 = dx * dx + dy * dy;
          if (r2 < 1) {
            const contrib = lw * Math.exp(-1.85 * r2) * Math.pow(1 - r2, 1.35);
            d += contrib;
            // Upper half of each billow lobe catches warm torchlight; underside holds dusty shadow
            topWeight += contrib * Math.max(0, Math.min(1, 0.55 + dy * 0.55));
          }
        }
        const edgeR2 = nx * nx + ny * ny;
        const edgeFade = edgeR2 >= 0.78 ? 0 : Math.pow(1 - edgeR2 / 0.78, 2.6);
        const cloudA = Math.min(0.84, d * 1.12 * (0.76 + 0.44 * nVal)) * edgeFade;

        // Pure soft-edged billowing sunlit desert sand cloud (zero dark specks, zero hard card corners)
        a = cloudA;
        const lit = d > 0.001 ? topWeight / d : 0.5;
        const shade = Math.max(0, Math.min(1, 0.48 + 0.52 * lit + (nVal - 0.5) * 0.22));
        r = Math.round(255 * (0.64 + 0.34 * shade));
        g = Math.round(255 * (0.62 + 0.34 * shade));
        b = Math.round(255 * (0.58 + 0.34 * shade));
      }
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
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
  // Single-draw-call merged floor contact shade + tall dense warm-lit desert-sand foot dust plumes (1 draw call, total 35 / 35):
  // - Synchronized with ScorpionRig Round 6 (r6_c10) restFootXMag/restFootZ ([1.68, 2.34, 2.98, 3.58], [1.52, 0.88, 0.18, -0.34]).
  const footZones: ReadonlyArray<readonly [number, number]> = [
    [-1.68,  1.52], [1.68,  1.52],
    [-2.34,  0.88], [2.34,  0.88],
    [-2.98,  0.18], [2.98,  0.18],
    [-3.58, -0.34], [3.58, -0.34],
  ];

  // Ground contact shade ovals: (cx, cz, rx, rz, yLift, alpha)
  const shadowOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [0.0,   0.05, 2.20, 2.15, 0.022, 0.94], // deep core contact shadow under low-slung belly/carapace
    [0.0,   0.18, 3.85, 2.95, 0.018, 0.68], // wide grounded penumbra tying body & splayed legs to flagstones
    [-1.45, 1.25, 1.40, 1.05, 0.024, 0.80], // left pedipalp arm shade
    [ 1.45, 1.25, 1.40, 1.05, 0.024, 0.80], // right pedipalp arm shade
    [-2.10, 1.95, 1.35, 1.15, 0.026, 0.74], // left claw hand/fingers shade
    [ 2.10, 1.95, 1.35, 1.15, 0.026, 0.74], // right claw hand/fingers shade
    ...footZones.map(([fx, fz]) => [fx, fz, 0.92, 0.92, 0.028, 0.86] as const),
  ];

  // Round 6 (S09 match): 22 overlapping soft-edged billowing plumes per foot — larger, taller, denser, warm-lit
  const perFoot = 22;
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

  // 2. Tall, dense, soft-edged warm-lit desert sand plumes kicked up where feet strike (S09)
  let s = 13374219;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let fi = 0; fi < footZones.length; fi++) {
    const [fx, fz] = footZones[fi];
    const outSign = fx < 0 ? -1 : 1;
    const isFrontFoot = fi < 4;
    for (let i = 0; i < perFoot; i++) {
      const angle = next() * Math.PI * 2;
      const rad = 0.05 + Math.pow(next(), 0.78) * (isFrontFoot ? 0.62 : 0.70);
      // 3 billowing tiers: dense ground-hugger base, tall rising sand column, airy upper crest
      const tier = i % 3;
      const w =
        tier === 0 ? 1.25 + next() * 0.60
        : tier === 1 ? 1.15 + next() * 0.60
        : 1.00 + next() * 0.55;
      const h =
        tier === 0 ? 0.72 + next() * 0.34
        : tier === 1 ? 1.12 + next() * 0.52
        : 1.38 + next() * 0.58;
      const cx = fx + outSign * (0.08 + next() * 0.24) + Math.cos(angle) * rad;
      const cz = fz + (isFrontFoot ? 0.14 : 0.04) + Math.sin(angle) * rad;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const cy =
        tier === 0 ? 0.24 + hh * 0.52
        : tier === 1 ? 0.46 + hh * 0.58
        : 0.72 + hh * 0.62;
      const yaw = (next() * 2 - 1) * 0.55;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const puffAlpha =
        tier === 0 ? 0.88 + next() * 0.08
        : tier === 1 ? 0.72 + next() * 0.14
        : 0.48 + next() * 0.16;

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
        normals[vi * 3 + 1] = 0.82;
        normals[vi * 3 + 2] = 0.57;
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = v;
        // Cool-neutral ivory-sand linear albedo so warm gallery torchlight lights the plumes as pale warm desert sand (NOT burnt orange)
        const isTop = v > 0.5;
        if (tier === 0) {
          colors[vi * 4] = isTop ? 0.80 : 0.62;
          colors[vi * 4 + 1] = isTop ? 0.82 : 0.64;
          colors[vi * 4 + 2] = isTop ? 0.85 : 0.67;
        } else if (tier === 1) {
          colors[vi * 4] = isTop ? 0.84 : 0.68;
          colors[vi * 4 + 1] = isTop ? 0.86 : 0.70;
          colors[vi * 4 + 2] = isTop ? 0.89 : 0.73;
        } else {
          colors[vi * 4] = isTop ? 0.88 : 0.72;
          colors[vi * 4 + 1] = isTop ? 0.90 : 0.74;
          colors[vi * 4 + 2] = isTop ? 0.92 : 0.77;
        }
        colors[vi * 4 + 3] = puffAlpha * 0.48;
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

  // Zero-emissive Round 6 charcoal-to-blue-black finely pitted & grained chitin (matching T-G & S09):
  // Pure dielectric chitin (metalness 0), satin-matte roughness driven by ORM, cool pale blue-silver
  // specular & subtle grazing dome sheen (no bronze gloss, no amber tint, no orange-gold specks).
  const material = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr',
    color: new THREE.Color(0xffffff),
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    aoMap: orm,
    aoMapIntensity: 0.65,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 0.0,
    ior: 1.50,
    clearcoat: 0.36,
    clearcoatRoughness: 0.32,
    clearcoatNormalMap: normal,
    clearcoatNormalScale: new THREE.Vector2(0.45, 0.45),
    sheen: 0.62,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0x9cb8dc),
    specularIntensity: 0.95,
    specularColor: new THREE.Color(0xd2e4fa),
    envMapIntensity: 1.55,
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
