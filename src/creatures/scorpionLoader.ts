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
 * Independent part-aware chitin finish trial (R28 Trial 2 / preserved in R29):
 * separates firelit foreground pincers, sculpted dorsal carapace plates, and darker recessed
 * shoulders/legs with zero extra draw calls and zero emissive. Set false to revert to uniform
 * dorsal obsidian finish without affecting curved-sole settling or depth-tested contact shadows.
 */
export const SCORPION_PART_AWARE_FINISH = true;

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
        // Left half: dense, crisp Gaussian contact shadow mask
        const nx = (x - halfH) / halfH;
        const r2 = nx * nx + ny * ny;
        if (r2 < 1.0) {
          const edgeFade = Math.pow(1 - r2, 1.15);
          a = Math.exp(-0.95 * r2) * edgeFade;
        }
      } else {
        // Right half: soft velvety multi-lobe billowing desert-sand cloud thinning smoothly upward (Round 17 S09, NO speckled static!)
        const nx = (x - height - halfH) / halfH;
        const nVal = fbm(nx * 3.2 + 4.0, ny * 3.2 + 4.0);
        const warpX = nx + (nVal - 0.5) * 0.34;
        const warpY = ny + (fbm(nx * 2.8 + 11.0, ny * 2.8 + 7.0) - 0.5) * 0.30;

        let d = 0;
        let topWeight = 0;
        for (const [lx, ly, lr, lw] of lobes) {
          const dx = (warpX - lx) / lr;
          const dy = (warpY - ly) / lr;
          const r2 = dx * dx + dy * dy;
          if (r2 < 1) {
            const contrib = lw * Math.exp(-1.85 * r2) * Math.pow(1 - r2, 1.75);
            d += contrib;
            topWeight += contrib * Math.max(0, Math.min(1, 0.52 + dy * 0.48));
          }
        }
        const edgeR2 = nx * nx + ny * ny;
        const edgeFade = edgeR2 >= 0.96 ? 0 : Math.pow(1 - edgeR2 / 0.96, 1.85);
        const botFade = Math.min(1, Math.max(0, (ny + 0.98) / 0.18));
        const topFade = Math.pow(Math.min(1, Math.max(0, (0.90 - ny) / 1.52)), 1.55);
        const rawCloud = Math.min(0.78, d * 1.38 * (0.76 + 0.44 * nVal)) * edgeFade * botFade * topFade;

        // Crisp dark sand clods & kicked-up grains low near the ground (Round 21 S09 — high contrast against bright stone floor)
        let clodAlpha = 0;
        const cxCell = Math.floor((x - height) * 0.18);
        const cyCell = Math.floor(y * 0.18);
        const clodRand = hash2(cxCell * 19 + 5, cyCell * 37 + 11);
        if (clodRand > 0.92 && edgeR2 < 0.80 && ny > -0.86 && ny < 0.16) {
          const jx = (hash2(cxCell * 41 + 3, cyCell * 17 + 9) - 0.5) * 0.42;
          const jy = (hash2(cxCell * 23 + 7, cyCell * 53 + 2) - 0.5) * 0.42;
          const rMax = 0.09 + 0.11 * hash2(cxCell * 11 + 13, cyCell * 29 + 4);
          const subX = ((x - height) * 0.18) - cxCell - 0.5 - jx;
          const subY = (y * 0.18) - cyCell - 0.5 - jy;
          const cr2 = subX * subX * 1.15 + subY * subY * 0.85;
          if (cr2 < rMax) {
            clodAlpha = (1 - cr2 / rMax) * 0.86 * Math.min(1, Math.max(0, (0.24 - ny) / 0.48));
          }
        }

        a = Math.min(0.90, rawCloud + clodAlpha);
        const lit = d > 0.001 ? topWeight / d : 0.50;
        const shade = Math.max(0, Math.min(1, 0.22 + 0.64 * lit + (nVal - 0.5) * 0.24));
        if (clodAlpha > 0.18) {
          r = Math.round(255 * (0.18 + 0.10 * shade));
          g = Math.round(255 * (0.12 + 0.07 * shade));
          b = Math.round(255 * (0.07 + 0.04 * shade));
        } else {
          // Grounded, high-contrast umber-ochre shadowed base rising to warm desert-sand billow (reads clearly over bright floor)
          r = Math.round(255 * Math.min(1, 0.34 + 0.46 * shade));
          g = Math.round(255 * Math.min(1, 0.24 + 0.37 * shade));
          b = Math.round(255 * Math.min(1, 0.14 + 0.24 * shade));
        }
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

export function buildFootDustMesh(): { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.MeshBasicMaterial; tex: THREE.DataTexture; memoryBytes: number } {
  // Round 23 S09/T-G/T-H: Synced to exact aisle-cleared foot positions, with crisp foot-stone contact shadows
  const footZones: ReadonlyArray<readonly [number, number]> = [
    [-1.78,  1.20], [1.78,  1.20],
    [-2.16,  0.50], [2.16,  0.50],
    [-2.38, -0.05], [2.38, -0.05],
    [-2.44, -0.35], [2.44, -0.35],
  ];

  // Ground contact shade ovals: (cx, cz, rx, rz, yLift, alpha)
  const bodyOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [0.0,   0.04, 1.42, 1.52, 0.005, 0.70], // grounded core AO shadow under raised thorax (slope-conformed each tick)
    [-2.15, 1.80, 1.05, 0.80, 0.006, 0.42], // left claw shade
    [ 2.15, 1.80, 1.05, 0.80, 0.006, 0.42], // right claw shade
  ];
  const shadowOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    ...bodyOvals,
    ...footZones.map(([fx, fz]) => [fx, fz, 0.48, 0.48, 0.005, 0.72] as const),
    ...footZones.map(([fx, fz]) => [fx, fz, 0.19, 0.19, 0.008, 0.98] as const),
  ];

  // 4 local soft billowing puffs + grains per planted foot (NO spanning rear haze sheet!)
  const dustQuadsPerFoot = 4;
  const totalDustQuads = footZones.length * dustQuadsPerFoot;
  // Subdivide each grounded contact shadow oval into a 3x3 surface-conformed grid (16 verts, 18 tris)
  // so shadows hug curved sand drifts seamlessly with depthTest: true (never dipping under sand mounds
  // or floating over slopes, and NEVER bleeding through intervening plinths, pillars, body, or nearer feet!).
  const GRID_N = 3;
  const VERTS_PER_SHADOW = (GRID_N + 1) * (GRID_N + 1); // 16
  const INDICES_PER_SHADOW = GRID_N * GRID_N * 6;       // 54
  const totalShadowVerts = shadowOvals.length * VERTS_PER_SHADOW;
  const totalShadowIndices = shadowOvals.length * INDICES_PER_SHADOW;
  const totalVerts = totalShadowVerts + totalDustQuads * 4;
  const totalIndices = totalShadowIndices + totalDustQuads * 6;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 4);
  const indices = new Uint16Array(totalIndices);

  let sIdx = 0;

  // 1. Horizontal floor-contact shade 3x3 grids (left half of atlas: u in [0.01, 0.49])
  for (const [cx, cz, rx, rz, yLift, alpha] of shadowOvals) {
    const vBase = sIdx * VERTS_PER_SHADOW;
    for (let gy = 0; gy <= GRID_N; gy++) {
      const fy = gy / GRID_N;
      const lz = (fy * 2 - 1) * rz;
      const v = 0.01 + fy * 0.98;
      for (let gx = 0; gx <= GRID_N; gx++) {
        const fx = gx / GRID_N;
        const lx = (fx * 2 - 1) * rx;
        const u = 0.01 + fx * 0.48;
        const vi = vBase + gy * (GRID_N + 1) + gx;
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
    }
    let iPtr = sIdx * INDICES_PER_SHADOW;
    for (let gy = 0; gy < GRID_N; gy++) {
      for (let gx = 0; gx < GRID_N; gx++) {
        const a = vBase + gy * (GRID_N + 1) + gx;
        const b = a + 1;
        const c = a + (GRID_N + 1);
        const d = c + 1;
        indices[iPtr++] = a;
        indices[iPtr++] = b;
        indices[iPtr++] = d;
        indices[iPtr++] = a;
        indices[iPtr++] = d;
        indices[iPtr++] = c;
      }
    }
    sIdx++;
  }

  // 2. Grounded moving desert-sand dust plumes & clods kicked up at each planted foot (right half: u in [0.51, 0.99])
  const dustStartVert = totalShadowVerts;
  const dustStartIndex = totalShadowIndices;
  const writeDustQuadsForFoot = (
    posArr: Float32Array,
    colArr: Float32Array,
    footIdx: number,
    fx: number,
    fz: number,
    initAttrs: boolean,
    timeSec = 0,
    kickBoost = 0,
    groundOffsetY = 0,
  ) => {
    const sideSign = fx < 0 ? -1 : 1;
    const clampedBoost = Math.max(0, Math.min(1, kickBoost));
    const active = clampedBoost > 0.005;
    const specs: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
      // (dx, dz, halfW, height, yawRad, alpha) — soft low sand puffs offset slightly outward so leg tip stays crisp
      [ sideSign * 0.24,  0.14, 0.84, 0.52,  sideSign * 0.18, 0.48],
      [ sideSign * 0.36, -0.08, 0.78, 0.46, -sideSign * 0.40, 0.44],
      [-sideSign * 0.30,  0.10, 0.76, 0.42,  sideSign * 0.34, 0.40],
      [ sideSign * 0.14,  0.26, 0.72, 0.48,  sideSign * 0.68, 0.38],
    ];
    for (let k = 0; k < specs.length; k++) {
      const [dx, dz, halfW, h, yaw, alpha] = specs[k];
      const dustQ = footIdx * dustQuadsPerFoot + k;
      const vBase = dustStartVert + dustQ * 4;
      // Continuous organic drift + outward kick-up expansion when foot steps/lands; collapses to 0 when idle
      const phase = timeSec * (1.8 + k * 0.45) + footIdx * 1.37 + k * 1.91;
      const heightFactor = active ? Math.pow(clampedBoost, 0.68) : 0;
      const widthFactor = active ? (0.45 + 0.55 * heightFactor) : 0;
      const driftX = sideSign * (0.04 + 0.12 * clampedBoost) * Math.sin(phase);
      const driftZ = (0.04 + 0.09 * clampedBoost) * Math.cos(phase * 0.85);
      const scaleW = halfW * widthFactor * (1.0 + 0.08 * Math.sin(phase * 1.1));
      const scaleH = h * heightFactor * (1.0 + 0.10 * Math.cos(phase * 0.9));
      const dynAlpha = active ? alpha * clampedBoost : 0;
      const cx = fx + dx + driftX;
      const cz = fz + dz + driftZ;
      const dynYaw = yaw + 0.14 * Math.sin(phase * 0.7);
      const cosY = Math.cos(dynYaw);
      const sinY = Math.sin(dynYaw);
      const baseY = groundOffsetY - 0.015;
      const corners: ReadonlyArray<readonly [number, number, number, number]> = [
        [-scaleW, baseY, 0.51, 0.01],
        [ scaleW, baseY, 0.99, 0.01],
        [ scaleW, baseY + scaleH, 0.99, 0.99],
        [-scaleW, baseY + scaleH, 0.51, 0.99],
      ];
      for (let c = 0; c < 4; c++) {
        const [lx, ly, u, v] = corners[c];
        const vi = vBase + c;
        posArr[vi * 3] = cx + lx * cosY;
        posArr[vi * 3 + 1] = ly;
        posArr[vi * 3 + 2] = cz + lx * sinY;
        colArr[vi * 4 + 3] = dynAlpha;
        if (initAttrs) {
          normals[vi * 3] = 0;
          normals[vi * 3 + 1] = 0.92;
          normals[vi * 3 + 2] = 0.39;
          uvs[vi * 2] = u;
          uvs[vi * 2 + 1] = v;
          colArr[vi * 4] = 1.0;
          colArr[vi * 4 + 1] = 0.94;
          colArr[vi * 4 + 2] = 0.84;
        }
      }
      if (initAttrs) {
        const iBase = dustStartIndex + dustQ * 6;
        indices[iBase] = vBase;
        indices[iBase + 1] = vBase + 1;
        indices[iBase + 2] = vBase + 2;
        indices[iBase + 3] = vBase;
        indices[iBase + 4] = vBase + 2;
        indices[iBase + 5] = vBase + 3;
      }
    }
  };
  for (let i = 0; i < footZones.length; i++) {
    writeDustQuadsForFoot(positions, colors, i, footZones[i][0], footZones[i][1], true, 0, 0);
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
  // Unlit MeshBasicMaterial + NormalBlending so hall torchlight NEVER turns the pale sand dust orange
  // and NO additive blending is used (Round 11 Point 7).
  const mat = new THREE.MeshBasicMaterial({
    name: 'scorpion_foot_dust_fx_mat',
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.NormalBlending,
    // Keep depthTest: true so intervening plinths, pillars, statues, walls, and stone floor
    // ALWAYS occlude foot/body shadows. Render order:
    //   0: arch_floor, plinths, pillars, walls (opaque, depthWrite: true)
    //   2: arch_sand (transparent, depthWrite: false)
    //   3: scorpion_foot_dust_fx (depthTest: true, depthWrite: false, 3x3 sand-conformed)
    //   4: scorpion body & plated legs (opaque, depthTest: true, depthWrite: true)
    // Thus intervening plinths/pillars occlude shadows via depth test, arch_sand never punches
    // pale cutouts into shadows, and scorpion body/nearer plated legs always draw cleanly in front!
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    fog: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'scorpion_foot_dust_fx';
  mesh.renderOrder = 3;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  const dustStandIn = isPartStandIn('scorpion.giant-scorpion-dust-fx');
  mesh.userData.unit = 'scorpion';
  mesh.userData.partId = 'scorpion.giant-scorpion-dust-fx';
  mesh.userData.isStandIn = dustStandIn;
  mesh.userData.standin = dustStandIn;
  // Allow ScorpionRig to snap the 8 per-foot contact shadows to exact planted foot XZ positions at every tick
  const bodyQuadCount = bodyOvals.length;
  const footCount = footZones.length;
  const writeConformedGrid = (
    arr: Float32Array,
    colArr: Float32Array,
    patchIdx: number,
    cxCenter: number,
    czCenter: number,
    rx: number,
    rz: number,
    yBias: number,
    alpha: number | null,
    fallbackGOff: number,
    sampleFn?: (lx: number, lz: number) => number,
  ) => {
    const vBase = patchIdx * VERTS_PER_SHADOW;
    for (let gy = 0; gy <= GRID_N; gy++) {
      const fy = gy / GRID_N;
      const lz = (fy * 2 - 1) * rz;
      for (let gx = 0; gx <= GRID_N; gx++) {
        const fx = gx / GRID_N;
        const lx = (fx * 2 - 1) * rx;
        const vi = vBase + gy * (GRID_N + 1) + gx;
        const wx = cxCenter + lx;
        const wz = czCenter + lz;
        const gOff = sampleFn ? Math.max(0, sampleFn(wx, wz)) : fallbackGOff;
        arr[vi * 3] = wx;
        arr[vi * 3 + 1] = gOff + yBias;
        arr[vi * 3 + 2] = wz;
        if (alpha !== null) {
          colArr[vi * 4 + 3] = alpha;
        }
      }
    }
  };
  mesh.userData.updateFootShadows = (
    feetLocalXZ: ReadonlyArray<readonly [number, number]>,
    timeSec = 0,
    footKickBoosts?: ReadonlyArray<number>,
    footLifts?: ReadonlyArray<number>,
    footGroundOffsets?: ReadonlyArray<number>,
    sampleGroundOffsetAtLocalXZ?: (lx: number, lz: number) => number,
  ) => {
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = geo.getAttribute('color') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const colArr = colAttr.array as Float32Array;
    const count = Math.min(footCount, feetLocalXZ.length);
    // Conform thorax & claw shadow 3x3 grids to exact floor/sand slope so no flat quad cuts into side sand banks
    if (sampleGroundOffsetAtLocalXZ) {
      for (let b = 0; b < bodyQuadCount; b++) {
        const [bcx, bcz, brx, brz, byLift] = bodyOvals[b];
        writeConformedGrid(arr, colArr, b, bcx, bcz, brx, brz, byLift, null, 0, sampleGroundOffsetAtLocalXZ);
      }
    }
    for (let i = 0; i < count; i++) {
      const [fx, fz] = feetLocalXZ[i];
      const lift = footLifts ? Math.max(0, footLifts[i] ?? 0) : 0;
      const gOff = footGroundOffsets ? Math.max(0, footGroundOffsets[i] ?? 0) : 0;
      // Lift-responsive shadows: tight contact core fades out by 10 cm lift; cast halo widens & softens
      const coreFade = Math.pow(Math.max(0, 1 - lift / 0.10), 2.4);
      const haloFrac = Math.min(1, lift / 0.28);
      const haloR = 0.48 + 0.22 * haloFrac;
      const haloAlpha = 0.72 * (1 - 0.74 * haloFrac);
      const coreR = 0.24 + 0.05 * (1 - coreFade);
      const coreAlpha = 0.96 * coreFade;

      writeConformedGrid(
        arr,
        colArr,
        bodyQuadCount + i,
        fx,
        fz,
        haloR,
        haloR,
        0.008,
        haloAlpha,
        gOff,
        sampleGroundOffsetAtLocalXZ,
      );
      writeConformedGrid(
        arr,
        colArr,
        bodyQuadCount + footCount + i,
        fx,
        fz,
        coreR,
        coreR,
        0.008,
        coreAlpha,
        gOff,
        sampleGroundOffsetAtLocalXZ,
      );
      const boost = footKickBoosts ? (footKickBoosts[i] ?? 0) : 0;
      writeDustQuadsForFoot(arr, colArr, i, fx, fz, false, timeSec, boost, gOff);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };
  const memoryBytes =
    positions.byteLength +
    normals.byteLength +
    uvs.byteLength +
    colors.byteLength +
    indices.byteLength +
    (tex.image?.data?.byteLength ?? 256 * 128 * 4);
  return { mesh, geo, mat, tex, memoryBytes };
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

  const resolvePartWeights = (meshName: string): readonly [number, number, number] => {
    if (!SCORPION_PART_AWARE_FINISH) {
      return [0.0, 1.0, 0.0];
    }
    // [pincerHeroWeight, carapaceDorsalWeight, darkRecessLegWeight]
    if (meshName.includes('claw_palm') || meshName.includes('claw_movable')) {
      return [1.0, 0.0, 0.0];
    }
    if (meshName.includes('claw_forearm')) {
      return [0.42, 0.0, 0.58];
    }
    if (meshName.includes('claw_upper')) {
      return [0.0, 0.0, 0.95];
    }
    if (meshName.includes('leg_')) {
      return [0.0, 0.0, 0.78];
    }
    // Carapace, chelicerae, dorsal tail rings & telson
    return [0.0, 1.0, 0.0];
  };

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
      // Tag per-vertex part weights so a single zero-extra-draw-call material separates
      // firelit foreground pincers, sculpted dorsal armor plates, darker recessed shoulders/legs,
      // the R31 pincer-arm matte sandstone crest, and the isolated R33 4-zone head chitin treatment
      // (forehead dome, glossy obsidian eyes, dark polished chelicerae, and articulated joint recesses).
      const posAttr = geo.getAttribute('position');
      if (posAttr) {
        const [pw, dw, rw] = resolvePartWeights(key);
        const partArr = new Float32Array(posAttr.count * 3);
        const headJuncArr = new Float32Array(posAttr.count * 2);
        const headZonesArr = new Float32Array(posAttr.count * 4);
        const transArr = new Float32Array(posAttr.count * 4);
        const rearPlateArr = new Float32Array(posAttr.count * 2);
        const headSnoutArr = new Float32Array(posAttr.count * 2);
        const isEyes = key === 'scorpion_eyes';
        const isChelicera =
          key === 'scorpion_chelicera_jaw_L' ||
          key === 'scorpion_chelicera_jaw_R';
        const isCarapace = key === 'scorpion_carapace';
        const armJuncW = key.includes('claw_forearm')
          ? 1.0
          : key.includes('claw_upper')
            ? 0.55
            : 0.0;
        const smooth = (e0: number, e1: number, x: number) => {
          const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
          return t * t * (3 - 2 * t);
        };
        for (let i = 0; i < posAttr.count; i++) {
          const vx = posAttr.getX(i);
          const vy = posAttr.getY(i);
          const vz = posAttr.getZ(i);
          partArr[i * 3] = pw;
          partArr[i * 3 + 1] = dw;
          partArr[i * 3 + 2] = rw;
          headJuncArr[i * 2] = 0.0; // kept zero; R33 uses aScorpHeadZones for isolated 4-zone chitin
          headJuncArr[i * 2 + 1] = armJuncW;

          let foreheadW = 0.0;
          let eyeW = 0.0;
          let mouthW = 0.0;
          let recessW = 0.0;
          if (isEyes) {
            eyeW = 1.0;
          } else if (isChelicera) {
            mouthW = smooth(0.0, 0.14, vz);
            recessW = 1.0 - smooth(-0.04, 0.10, vz);
          } else if (isCarapace) {
            const frontBand = smooth(0.52, 0.92, vz);
            foreheadW = frontBand * smooth(0.06, 0.24, vy);
            const oralRecess = smooth(0.86, 1.18, vz) * (1.0 - smooth(0.06, 0.26, vy));
            const collarRecess =
              smooth(0.48, 0.80, vz) *
              (1.0 - smooth(1.18, 1.42, vz)) *
              smooth(0.68, 0.98, Math.abs(vx)) *
              (1.0 - smooth(0.28, 0.58, vy));
            recessW = Math.min(1.0, oralRecess + collarRecess * 0.85);
          }
          headZonesArr[i * 4] = foreheadW;
          headZonesArr[i * 4 + 1] = eyeW;
          headZonesArr[i * 4 + 2] = mouthW;
          headZonesArr[i * 4 + 3] = recessW;

          // R34 isolated head-to-first-shell-plate transition weights (carapace z in [0.44..1.28] only;
          // 0.0 on eyes, chelicerae, claws, legs, tail, and rear shell z < 0.44):
          // x = collarSeam (crease z=0.94..1.14), y = plate1Lip (leading arch z=0.78..1.00),
          // z = plate1Hood (first plate only z=0.44..1.00), w = browCrest (upper forehead rim z=1.08..1.28)
          let collarSeam = 0.0;
          let plate1Lip = 0.0;
          let plate1Hood = 0.0;
          let browCrest = 0.0;
          if (isCarapace) {
            const dorsalMask = smooth(0.36, 0.56, vy);
            const upperMask = smooth(0.52, 0.72, vy);
            const centerSpan = 1.0 - smooth(0.92, 1.24, Math.abs(vx));
            collarSeam =
              smooth(0.92, 1.03, vz) *
              (1.0 - smooth(1.05, 1.16, vz)) *
              dorsalMask *
              centerSpan;
            plate1Lip =
              smooth(0.76, 0.88, vz) *
              (1.0 - smooth(0.95, 1.04, vz)) *
              upperMask *
              centerSpan;
            plate1Hood =
              smooth(0.44, 0.62, vz) *
              (1.0 - smooth(0.96, 1.08, vz)) *
              dorsalMask *
              centerSpan;
            browCrest =
              smooth(1.06, 1.16, vz) *
              (1.0 - smooth(1.22, 1.32, vz)) *
              upperMask *
              (1.0 - smooth(0.76, 1.04, Math.abs(vx)));
          }
          transArr[i * 4] = collarSeam;
          transArr[i * 4 + 1] = plate1Lip;
          transArr[i * 4 + 2] = plate1Hood;
          transArr[i * 4 + 3] = browCrest;

          // R35 isolated local rear carapace plates (scorpion_carapace z <= 0.56 only;
          // 0.0 on forehead, collar seam, eyes, chelicerae, claws, legs, and tail):
          // x = rearPlateW (dorsal tergites 2..7), y = rearGrooveW (exact sculpted inter-tergite troughs)
          let rearPlateW = 0.0;
          let rearGrooveW = 0.0;
          if (isCarapace) {
            const rearBand = 1.0 - smooth(0.36, 0.56, vz);
            const rearDorsal = smooth(0.22, 0.44, vy);
            rearPlateW = rearBand * rearDorsal;
            if (rearPlateW > 0.001) {
              const troughs = [0.40, 0.20, -0.10, -0.40, -0.80, -1.25];
              let gMax = 0.0;
              for (let ti = 0; ti < troughs.length; ti++) {
                const dz = Math.abs(vz - troughs[ti]);
                const g = 1.0 - smooth(0.025, 0.085, dz);
                if (g > gMax) gMax = g;
              }
              rearGrooveW = gMax * rearPlateW * smooth(0.45, 0.72, vy);
            }
          }
          rearPlateArr[i * 2] = rearPlateW;
          rearPlateArr[i * 2 + 1] = rearGrooveW;

          // R37 isolated anterior head/snout & chelicerae mask (ZERO bleed to eyes, collar seam, rear shell, pincers, legs, tail):
          // x = snoutFrontW (anterior forehead dome + lower nose/snout rim, z >= 0.72, y >= -0.22, |x| <= 1.15)
          // y = jawW (chelicera jaws only)
          let snoutFrontW = 0.0;
          let jawW = 0.0;
          if (isChelicera) {
            jawW = 1.0;
          } else if (isCarapace) {
            const zFront = smooth(0.72, 1.02, vz);
            const ySnout = smooth(-0.24, -0.04, vy);
            const xCenter = 1.0 - smooth(0.88, 1.18, Math.abs(vx));
            snoutFrontW = zFront * ySnout * xCenter;
          }
          headSnoutArr[i * 2] = snoutFrontW;
          headSnoutArr[i * 2 + 1] = jawW;
        }
        geo.setAttribute('aScorpPart', new THREE.BufferAttribute(partArr, 3));
        geo.setAttribute('aScorpHeadJunc', new THREE.BufferAttribute(headJuncArr, 2));
        geo.setAttribute('aScorpHeadZones', new THREE.BufferAttribute(headZonesArr, 4));
        geo.setAttribute('aScorpTrans', new THREE.BufferAttribute(transArr, 4));
        geo.setAttribute('aScorpRearPlate', new THREE.BufferAttribute(rearPlateArr, 2));
        geo.setAttribute('aScorpHeadSnout', new THREE.BufferAttribute(headSnoutArr, 2));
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

  // Zero-emissive Round 25 weathered obsidian-black chitin finish (S09 / T-G / T-H / kit/04-LOOK.md):
  // Broad broken highlights, smooth anti-aliased pebbled chitin relief, and worn mineral-ash ridges
  // across head, back plates, and pincers while keeping deep crevices and undersides true dark obsidian.
  const material = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr',
    color: new THREE.Color(0xffffff),
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    aoMap: orm,
    aoMapIntensity: 0.94,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 0.0,
    ior: 1.50,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    sheen: 0.0,
    specularIntensity: 0.90,
    specularColor: new THREE.Color(0xf0ece4),
    envMapIntensity: 0.74,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // Reversible 3D object-space chitin micro-relief (analytical anti-aliased gradient, zero Nyquist sparkle),
  // part-aware pincer/carapace/recess definition, isolated R33 4-zone articulated chitin head finish,
  // and isolated R34 head-to-first-shell-plate transition (uR34TransMode: 0=R33 control, 1=Trial A, 2=Trial B, 3=Trial C).
  const r33HeadChitinUniform = { value: 1.0 };
  const r34TransModeUniform = { value: 3.0 };
  const r35RearPlateUniform = { value: 1.0 };
  const r36RearBreakupUniform = { value: 1.0 };
  const r37HeadSnoutUniform = { value: 1.0 };
  material.userData.r33HeadChitinUniform = r33HeadChitinUniform;
  material.userData.r34TransModeUniform = r34TransModeUniform;
  material.userData.r35RearPlateUniform = r35RearPlateUniform;
  material.userData.r36RearBreakupUniform = r36RearBreakupUniform;
  material.userData.r37HeadSnoutUniform = r37HeadSnoutUniform;
  material.customProgramCacheKey = () => 'scorpion_hero_chitin_r37_head_snout_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uR33HeadChitin = r33HeadChitinUniform;
    shader.uniforms.uR34TransMode = r34TransModeUniform;
    shader.uniforms.uR35RearPlate = r35RearPlateUniform;
    shader.uniforms.uR36RearBreakup = r36RearBreakupUniform;
    shader.uniforms.uR37HeadSnout = r37HeadSnoutUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 aScorpPart;
attribute vec2 aScorpHeadJunc;
attribute vec4 aScorpHeadZones;
attribute vec4 aScorpTrans;
attribute vec2 aScorpRearPlate;
attribute vec2 aScorpHeadSnout;
varying vec3 vScorpObjPos;
varying vec3 vScorpWorldNormal;
varying vec3 vScorpWorldPos;
varying vec3 vScorpPart;
varying vec2 vScorpHeadJunc;
varying vec4 vScorpHeadZones;
varying vec4 vScorpTrans;
varying vec2 vScorpRearPlate;
varying vec2 vScorpHeadSnout;
varying mat3 vScorpNormalMat;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vScorpObjPos = position;
vScorpWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
vScorpWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
vScorpPart = aScorpPart;
vScorpHeadJunc = aScorpHeadJunc;
vScorpHeadZones = aScorpHeadZones;
vScorpTrans = aScorpTrans;
vScorpRearPlate = aScorpRearPlate;
vScorpHeadSnout = aScorpHeadSnout;
vScorpNormalMat = normalMatrix;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uR33HeadChitin;
uniform float uR34TransMode;
uniform float uR35RearPlate;
uniform float uR36RearBreakup;
uniform float uR37HeadSnout;
varying vec3 vScorpObjPos;
varying vec3 vScorpWorldNormal;
varying vec3 vScorpWorldPos;
varying vec3 vScorpPart;
varying vec2 vScorpHeadJunc;
varying vec4 vScorpHeadZones;
varying vec4 vScorpTrans;
varying vec2 vScorpRearPlate;
varying vec2 vScorpHeadSnout;
varying mat3 vScorpNormalMat;

float scorpHash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float scorpNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = scorpHash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = scorpHash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = scorpHash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = scorpHash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = scorpHash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = scorpHash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = scorpHash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = scorpHash31(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float scorpFbm3(vec3 p) {
  float sum = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 3; i++) {
    sum += amp * scorpNoise3(p);
    p = p * 2.05 + vec3(13.7, 7.3, 19.1);
    amp *= 0.46;
  }
  return sum;
}

float scorpBumpField(vec3 p, float wBroad, float wMed) {
  float h = 0.0;
  // Tighter biological chitin granulation + subtle longitudinal ridge striations (not blobby)
  if (wBroad > 0.001) h += scorpNoise3(p * 11.0) * 0.56 * wBroad;
  if (wMed > 0.001) h += (scorpNoise3(p * 24.0) * 0.30 + scorpNoise3(p * vec3(9.0, 32.0, 9.0)) * 0.14) * wMed;
  return h;
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec3 scorpN = normalize(vScorpWorldNormal);
vec3 scorpV = normalize(cameraPosition - vScorpWorldPos);
float scorpPx = length(fwidth(vScorpObjPos));
float scorpWBroad = smoothstep(0.065, 0.012, scorpPx);
float scorpWMed = smoothstep(0.026, 0.005, scorpPx);

// Smooth broad mottling + medium organic chitin grain (no high-frequency pixel noise)
float scorpMacro = scorpFbm3(vScorpObjPos * 3.8);
float scorpGrain = scorpNoise3(vScorpObjPos * 12.0) * 0.62 + scorpNoise3(vScorpObjPos * 24.0) * 0.38 * scorpWMed;

// Part-aware weights: x = foreground pincer palm/jaws, y = dorsal carapace/chelicerae/tail, z = recessed shoulder & legs
float scorpPincerW = vScorpPart.x;
float scorpDorsalW = vScorpPart.y;
float scorpRecessW = vScorpPart.z;

// Curvature-driven plate-lip & brow-ridge mask (keeps flat carapace plates deep dark obsidian, NO uniform grey wash)
float scorpUp = pow(clamp(scorpN.y, 0.0, 1.0), 1.85);
float scorpCurv = smoothstep(0.014, 0.088, length(fwidth(scorpN))) * smoothstep(-0.04, 0.36, scorpN.y);
float scorpWearBreak = smoothstep(0.26, 0.72, scorpMacro * 0.68 + scorpGrain * 0.32);

// Directional fire-side grazing rim strictly on flame-facing upper/outer silhouettes (zero underside glow)
float scorpRim = pow(1.0 - clamp(dot(scorpN, scorpV), 0.0, 1.0), 2.8) * smoothstep(-0.02, 0.48, scorpN.y);
float scorpSideFire = smoothstep(0.18, 0.78, abs(scorpN.x)) * smoothstep(-0.05, 0.55, scorpN.y);

// Cool obsidian-charcoal shift on upper chitin + crisp weathered bevels on carapace plates & pincer crests
float scorpLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(scorpLuma * 0.94, scorpLuma * 0.92, scorpLuma * 0.90), 0.42 * smoothstep(0.0, 0.6, scorpN.y));

// Deepen recessed shoulder sockets & lower legs so torso, shoulders, legs, and pincers separate in silhouette
diffuseColor.rgb *= (1.0 - 0.44 * scorpRecessW);

// Carapace & tail: keep flat centers true obsidian, lift sculpted plate bevels & lateral armor rims
float scorpDorsalBevel = clamp((scorpCurv * 1.10 + scorpRim * 0.72 + scorpUp * 0.14) * (0.35 + 0.65 * scorpWearBreak), 0.0, 1.0) * scorpDorsalW;
vec3 scorpDorsalTint = mix(vec3(0.068, 0.058, 0.050), vec3(0.165, 0.128, 0.092), scorpCurv * 0.50 + scorpSideFire * 0.50);
diffuseColor.rgb = mix(diffuseColor.rgb, scorpDorsalTint, scorpDorsalBevel * 0.88);

// Foreground pincers: bold fire-kissed bronze-obsidian bevels along curved outer domes, front knuckles & inner jaw crests
float scorpPincerFront = smoothstep(0.15, 0.75, scorpN.z) * smoothstep(-0.15, 0.55, scorpN.y);
float scorpPincerBevel = clamp((scorpCurv * 0.90 + scorpRim * 0.95 + scorpPincerFront * 0.45 + scorpUp * 0.35) * (0.50 + 0.50 * scorpWearBreak), 0.0, 1.0) * scorpPincerW;
vec3 scorpPincerTint = mix(vec3(0.105, 0.078, 0.054), vec3(0.225, 0.156, 0.092), scorpRim * 0.45 + scorpSideFire * 0.35 + scorpPincerFront * 0.20);
diffuseColor.rgb = mix(diffuseColor.rgb, scorpPincerTint, scorpPincerBevel * 0.86);

// Subtle worn ridge on upper legs only (dampened toward grounded dark tarsus)
float scorpWornRidge = clamp((scorpCurv * 0.42 + scorpUp * 0.14) * scorpWearBreak, 0.0, 1.0) * scorpRecessW;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.052, 0.046, 0.042), scorpWornRidge * 0.40);

// Isolated R30 head/pincer junction response (ZERO whole-creature or room brightness shift, ZERO emissive):
// 1. Anterior brow, ocular tubercle & chelicerae: clean sculpted jet-obsidian with crisp grazing brow/fang bevels
float scorpHeadW = vScorpHeadJunc.x;
float scorpArmJuncW = vScorpHeadJunc.y;
if (scorpHeadW > 0.001) {
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.020, 0.020), 0.65 * scorpHeadW);
  float scorpHeadEdge = clamp((scorpCurv * 1.25 + scorpRim * 1.10) * smoothstep(-0.08, 0.42, scorpN.y), 0.0, 1.0);
  vec3 scorpHeadBevelTint = mix(vec3(0.24, 0.20, 0.16), vec3(0.42, 0.34, 0.24), scorpRim);
  diffuseColor.rgb = mix(diffuseColor.rgb, scorpHeadBevelTint, scorpHeadEdge * 0.80 * scorpHeadW);
}
// 2. Flanking upper-arm / forearm dorsal crest (S09 & T-H): matte desert-sand mineral band separating head from glossy pincers
float scorpArmDust = 0.0;
if (scorpArmJuncW > 0.001) {
  scorpArmDust = smoothstep(0.30, 0.76, scorpN.y) * (0.50 + 0.50 * scorpWearBreak) * scorpArmJuncW;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.58, 0.52, 0.44), scorpArmDust * 0.85);
}
// 3. Isolated R33 4-zone articulated chitin finish (ZERO emissive, ZERO shift on claws/legs/tail/back):
//    x = anterior forehead dome, y = glossy obsidian eye beads, z = dark polished chelicerae, w = oral/collar joint recesses
float r33On = clamp(uR33HeadChitin, 0.0, 1.0);
float r33Forehead = vScorpHeadZones.x * r33On;
float r33Eye = vScorpHeadZones.y * r33On;
float r33Mouth = vScorpHeadZones.z * r33On;
float r33Recess = vScorpHeadZones.w * r33On;
float r33Any = clamp(r33Forehead + r33Eye + r33Mouth + r33Recess, 0.0, 1.0);
if (r33Forehead > 0.001) {
  // Cool deep obsidian-charcoal chitin shield (eliminating warm grey-brown rock wash) with crisp articulated plate lips
  vec3 scorpObsidianDome = mix(vec3(0.010, 0.011, 0.014), vec3(0.019, 0.019, 0.022), scorpWearBreak * 0.40);
  diffuseColor.rgb = mix(diffuseColor.rgb, scorpObsidianDome, 0.88 * r33Forehead);
  float scorpBrowEdge = clamp((scorpCurv * 0.95 + scorpRim * 0.48) * smoothstep(-0.04, 0.46, scorpN.y), 0.0, 1.0);
  vec3 scorpBrowTint = mix(vec3(0.058, 0.056, 0.062), vec3(0.118, 0.088, 0.064), scorpSideFire * 0.65 + scorpRim * 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, scorpBrowTint, scorpBrowEdge * 0.44 * r33Forehead);
}
if (r33Mouth > 0.001) {
  // Articulated dark mahogany-obsidian chelicerae with crisp chitin rim along curved inner pincer blades
  float scorpJawEdge = clamp(scorpCurv * 1.05 + scorpRim * 0.72, 0.0, 1.0);
  vec3 scorpJawCol = mix(vec3(0.018, 0.012, 0.010), vec3(0.125, 0.078, 0.048), scorpJawEdge * 0.78);
  diffuseColor.rgb = mix(diffuseColor.rgb, scorpJawCol, 0.94 * r33Mouth);
}
if (r33Eye > 0.001) {
  // Pure jet-black obsidian glass-chitin eye beads (ZERO emissive, never glowing)
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.003, 0.003, 0.005), 0.98 * r33Eye);
}
if (r33Recess > 0.001) {
  // Deep dark oral cavity & lateral collar joint recesses separating forehead overhang, eyes, jaws, and shoulders
  diffuseColor.rgb *= mix(1.0, 0.18, r33Recess);
}
// 4. Isolated R34 head-to-first-shell-plate transition (ZERO change when uR34TransMode < 0.5;
//    ZERO change on eyes, chelicerae, claws, legs, tail, or rear shell z < 0.44):
float r34Collar = vScorpTrans.x;
float r34Lip = vScorpTrans.y;
float r34Hood = vScorpTrans.z;
float r34Brow = vScorpTrans.w;
float r34Mode = uR34TransMode;
float r34Active = 0.0;
if (r34Mode > 0.5 && (r34Collar + r34Lip + r34Hood + r34Brow) > 0.001) {
  if (r34Mode < 1.5) {
    // Trial A (expected weak/unsuccessful): narrow dark groove only, no plate-1 chitin transition or arch bevel
    r34Active = r34Collar;
    diffuseColor.rgb *= mix(1.0, 0.36, r34Collar);
  } else if (r34Mode < 2.5) {
    // Trial B: restrained dark collar sulcus + satin-obsidian leading arch on plate 1 only (z >= 0.76)
    r34Active = clamp(r34Collar + r34Lip, 0.0, 1.0);
    if (r34Lip > 0.001) {
      vec3 r34PlateObs = mix(vec3(0.013, 0.014, 0.017), vec3(0.022, 0.022, 0.025), scorpWearBreak * 0.40);
      diffuseColor.rgb = mix(diffuseColor.rgb, r34PlateObs, 0.62 * r34Lip);
      float r34Arch = smoothstep(-0.05, 0.42, scorpN.z) * smoothstep(0.10, 0.68, scorpN.y);
      vec3 r34ArchTint = mix(vec3(0.095, 0.088, 0.084), vec3(0.145, 0.118, 0.096), scorpRim * 0.55 + scorpSideFire * 0.45);
      diffuseColor.rgb = mix(diffuseColor.rgb, r34ArchTint, r34Arch * 0.42 * r34Lip);
    }
    if (r34Collar > 0.001) {
      diffuseColor.rgb *= mix(1.0, 0.16, r34Collar);
    }
  } else {
    // Trial C: crisp dark collar tuck + fading satin-obsidian first-plate glaze (z=0.44..1.08) + subtle brow/arch framing
    r34Active = clamp(r34Collar + r34Lip + r34Hood + r34Brow, 0.0, 1.0);
    if (r34Hood > 0.001) {
      vec3 r34HoodObs = mix(vec3(0.012, 0.013, 0.016), vec3(0.021, 0.021, 0.024), scorpWearBreak * 0.38);
      diffuseColor.rgb = mix(diffuseColor.rgb, r34HoodObs, 0.72 * r34Hood);
    }
    if (r34Lip > 0.001) {
      float r34Arch = smoothstep(-0.04, 0.42, scorpN.z) * smoothstep(0.12, 0.70, scorpN.y);
      vec3 r34ArchTint = mix(vec3(0.092, 0.086, 0.084), vec3(0.135, 0.112, 0.092), scorpRim * 0.55 + scorpSideFire * 0.45);
      diffuseColor.rgb = mix(diffuseColor.rgb, r34ArchTint, r34Arch * 0.38 * r34Lip);
    }
    if (r34Brow > 0.001) {
      float r34Crown = smoothstep(0.15, 0.75, scorpN.y) * (0.45 + 0.55 * scorpRim);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.104, 0.092), r34Crown * 0.34 * r34Brow);
    }
    if (r34Collar > 0.001) {
      diffuseColor.rgb *= mix(1.0, 0.12, r34Collar);
    }
  }
}
// 5. Isolated R35 local rear carapace plate chitin trial (carapace z <= 0.56 only;
//    ZERO change when uR35RearPlate < 0.5; ZERO change on forehead, collar, eyes, jaws, claws, legs, tail).
//    When uR36RearBreakup > 0.5, applies ONE local roughness/shape variation on those same rear dorsal plates:
//    arched asymmetric overlapping-plate bevels + broken glossy-obsidian/satin highlight variation (S09/T-G/T-H).
float r35On = clamp(uR35RearPlate, 0.0, 1.0);
float r36On = clamp(uR36RearBreakup, 0.0, 1.0) * r35On;
float r35Plate = vScorpRearPlate.x * r35On;
float r35Groove = vScorpRearPlate.y * r35On;
float r36Lip = 0.0;
float r36Crease = 0.0;
float r36Polish = 0.0;
if (r35Plate > 0.001) {
  if (r36On > 0.001) {
    // Arched anatomical tergite overlap curves (bowing naturally across the dorsal vault, non-uniform spacing)
    float archZ = vScorpObjPos.z + 0.16 * vScorpObjPos.x * vScorpObjPos.x + (scorpMacro - 0.5) * 0.035;
    float pSeams[5];
    pSeams[0] = 0.42;
    pSeams[1] = 0.16;
    pSeams[2] = -0.14;
    pSeams[3] = -0.48;
    pSeams[4] = -0.88;
    float cMax = 0.0;
    float lMax = 0.0;
    for (int si = 0; si < 5; si++) {
      float d = archZ - pSeams[si];
      // Asymmetric tucked-under shadow crease just behind the overlapping lip (d in [-0.045, +0.012])
      float c = (1.0 - smoothstep(0.0, 0.048, max(-d, 0.0))) * (1.0 - smoothstep(0.0, 0.018, max(d, 0.0)));
      // Raised overlapping leading rim catching torchlight right ahead of the crease (d in [+0.01, +0.10])
      float l = smoothstep(0.005, 0.035, d) * (1.0 - smoothstep(0.045, 0.115, d));
      cMax = max(cMax, c);
      lMax = max(lMax, l);
    }
    // Break up crease continuity organically so it reads as sculpted overlapping chitin plates, not uniform stripes
    float orgMod = mix(0.55, 1.0, smoothstep(0.20, 0.80, scorpMacro * 0.7 + scorpGrain * 0.3));
    r36Crease = cMax * orgMod * r35Plate * r36On;
    r36Lip = lMax * r35Plate * r36On;
    // Multi-scale broken polish map for warm firelight streaks across each plate
    r36Polish = smoothstep(0.32, 0.78, scorpMacro * 0.55 + scorpWearBreak * 0.45) * (1.0 - r36Crease);
  }
  float effGroove = mix(r35Groove, r36Crease, r36On);
  // Deep obsidian-black chitin with organic warm-brown mineral edge variation + sparse desert dust flecks
  vec3 r35Obsidian = mix(vec3(0.011, 0.012, 0.015), vec3(0.022, 0.022, 0.025), scorpWearBreak * 0.42);
  vec3 r36Obsidian = mix(vec3(0.009, 0.010, 0.012), vec3(0.028, 0.021, 0.016), r36Polish * 0.55 + r36Lip * 0.40);
  vec3 rearTarget = mix(r35Obsidian, r36Obsidian, r36On);
  float r35DustFlecks = pow(clamp(scorpMacro * 0.72 + scorpGrain * 0.28, 0.0, 1.0), 2.6) * scorpUp * (1.0 - effGroove);
  rearTarget = mix(rearTarget, vec3(0.115, 0.102, 0.088), r35DustFlecks * mix(0.34, 0.24, r36On));
  diffuseColor.rgb = mix(diffuseColor.rgb, rearTarget, 0.84 * r35Plate);
  if (effGroove > 0.001) {
    diffuseColor.rgb *= mix(1.0, mix(0.18, 0.14, r36On), effGroove);
  }
}
// 6. Isolated R37 head/snout & chelicerae material fix (ZERO change when uR37HeadSnout < 0.5;
//    ZERO bleed to eyes, collar seam, rear shell, pincers, legs, or tail; preserves exact silhouette):
//    Removes painted warm-orange diffuse on chelicerae/brow/lower-snout rim and tames head-on
//    torchlight specular blowout so front head reads as true dark obsidian chitin (S09/T-G/T-H).
float r37On = clamp(uR37HeadSnout, 0.0, 1.0);
float r37Snout = vScorpHeadSnout.x * r37On;
float r37Jaw = vScorpHeadSnout.y * r37On;
float r37Any = clamp(r37Snout + r37Jaw, 0.0, 1.0);
if (r37Snout > 0.001) {
  vec3 r37Obsidian = mix(vec3(0.007, 0.008, 0.010), vec3(0.015, 0.015, 0.018), scorpWearBreak * 0.40);
  diffuseColor.rgb = mix(diffuseColor.rgb, r37Obsidian, 0.94 * r37Snout);
  float r37Edge = clamp(scorpCurv * 0.90 + scorpRim * 0.35, 0.0, 1.0) * smoothstep(-0.10, 0.45, scorpN.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.036, 0.035, 0.039), r37Edge * 0.36 * r37Snout);
}
if (r37Jaw > 0.001) {
  float r37JawEdge = clamp(scorpCurv * 0.95 + scorpRim * 0.50, 0.0, 1.0);
  vec3 r37JawObs = mix(vec3(0.008, 0.008, 0.010), vec3(0.038, 0.035, 0.038), r37JawEdge * 0.55);
  diffuseColor.rgb = mix(diffuseColor.rgb, r37JawObs, 0.96 * r37Jaw);
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
// Part-aware broken satin roughness: crisp fire-catching satin on pincers (0.14..0.29),
// sculpted obsidian on dorsal plates (0.22..0.44), deeper matte-satin on recessed shoulders & legs (0.40..0.62)
float scorpNoiseR = scorpMacro * 0.68 + scorpGrain * 0.32;
float scorpBaseRough = mix(0.22, 0.44, scorpNoiseR);
float scorpPincerRough = mix(0.14, 0.29, scorpNoiseR);
float scorpRecessRough = mix(0.40, 0.62, scorpNoiseR);
float scorpPartRough = mix(scorpBaseRough, scorpPincerRough, vScorpPart.x);
scorpPartRough = mix(scorpPartRough, scorpRecessRough, vScorpPart.z);
// Isolated R30/R31 pincer-arm matte sand roughness
scorpPartRough = mix(scorpPartRough, mix(0.08, 0.15, scorpNoiseR), vScorpHeadJunc.x * 0.92);
scorpPartRough = mix(scorpPartRough, mix(0.72, 0.86, scorpNoiseR), scorpArmDust * 0.92);
// Exact R32 roughness outside R33 head zones (0.000% leak on claws/legs/tail/back)
float r32BaseRoughness = clamp(mix(roughnessFactor, scorpPartRough, 0.86), 0.08, 0.88);
if (r33Any > 0.001) {
  float r33TargetRough = r32BaseRoughness;
  r33TargetRough = mix(r33TargetRough, mix(0.19, 0.27, scorpNoiseR), r33Forehead * 0.92);
  r33TargetRough = mix(r33TargetRough, mix(0.14, 0.22, scorpNoiseR), r33Mouth * 0.92);
  r33TargetRough = mix(r33TargetRough, mix(0.52, 0.66, scorpNoiseR), r33Recess * 0.88);
  r33TargetRough = mix(r33TargetRough, 0.045, r33Eye * 0.96);
  roughnessFactor = clamp(mix(r32BaseRoughness, r33TargetRough, r33Any), 0.045, 0.88);
} else {
  roughnessFactor = r32BaseRoughness;
}
if (r34Mode > 1.5 && r34Active > 0.001) {
  float r34Rough = roughnessFactor;
  if (r34Mode < 2.5) {
    r34Rough = mix(r34Rough, mix(0.21, 0.29, scorpNoiseR), r34Lip * 0.85);
    r34Rough = mix(r34Rough, mix(0.62, 0.74, scorpNoiseR), r34Collar * 0.90);
  } else {
    r34Rough = mix(r34Rough, mix(0.20, 0.30, scorpNoiseR), r34Hood * 0.85);
    r34Rough = mix(r34Rough, mix(0.17, 0.24, scorpNoiseR), r34Brow * 0.80);
    r34Rough = mix(r34Rough, mix(0.66, 0.78, scorpNoiseR), r34Collar * 0.92);
  }
  roughnessFactor = clamp(r34Rough, 0.045, 0.88);
}
if (r35Plate > 0.001) {
  float r35BaseR = mix(0.17, 0.27, scorpNoiseR);
  // R36: broken glossy-obsidian (0.11) beside satin-worn chitin (0.34), crisp glossy leading plate lips (0.10)
  float r36BaseR = mix(0.34, 0.11, r36Polish);
  r36BaseR = mix(r36BaseR, 0.10, r36Lip * 0.80);
  float rearR = mix(r35BaseR, r36BaseR, r36On);
  float effGrooveR = mix(r35Groove, r36Crease, r36On);
  float r35Rough = mix(roughnessFactor, rearR, r35Plate * 0.90);
  r35Rough = mix(r35Rough, mix(0.64, 0.78, scorpNoiseR), effGrooveR * 0.92);
  roughnessFactor = clamp(r35Rough, 0.045, 0.88);
}
if (r37Any > 0.001) {
  float r37SnoutR = mix(0.36, 0.54, scorpNoiseR);
  float r37JawR = mix(0.28, 0.42, scorpNoiseR);
  float r37TargetR = mix(roughnessFactor, r37SnoutR, r37Snout * 0.92);
  r37TargetR = mix(r37TargetR, r37JawR, r37Jaw * 0.92);
  roughnessFactor = clamp(r37TargetR, 0.045, 0.88);
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
// Soften rocky baked normal-map wrinkles on smooth forehead chitin, eye beads, R34 plate 1, & R35/R36 rear tergites
if (r33Any > 0.001 || (r34Mode > 1.5 && r34Active > 0.001) || r35Plate > 0.001) {
  vec3 r33SmoothGeomN = normalize(vNormal) * (float(gl_FrontFacing) * 2.0 - 1.0);
  float r34NormSoft = (r34Mode > 2.5) ? (r34Hood * 0.42 + r34Brow * 0.35) : ((r34Mode > 1.5) ? (r34Lip * 0.38) : 0.0);
  float r35NormSoft = r35Plate * mix(0.42, 0.26, r36On);
  float r33NormSoft = clamp(r33Forehead * mix(0.42, 0.14, r37On) + r33Mouth * mix(0.48, 0.18, r37On) + r33Eye * 0.85 + r34NormSoft + r35NormSoft, 0.0, 0.85);
  normal = normalize(mix(normal, r33SmoothGeomN, r33NormSoft));
}
float scorpEps = 0.012;
float scorpH0 = scorpBumpField(vScorpObjPos, scorpWBroad, scorpWMed);
vec3 scorpObjGrad = vec3(
  scorpBumpField(vScorpObjPos + vec3(scorpEps, 0.0, 0.0), scorpWBroad, scorpWMed) - scorpH0,
  scorpBumpField(vScorpObjPos + vec3(0.0, scorpEps, 0.0), scorpWBroad, scorpWMed) - scorpH0,
  scorpBumpField(vScorpObjPos + vec3(0.0, 0.0, scorpEps), scorpWBroad, scorpWMed) - scorpH0
) / scorpEps;
// Dampen stone-pebble micro-bump on R33 articulated chitin zones, R34 plate 1, & R35/R36 rear tergites
float r34BumpDamp = (r34Mode > 2.5) ? (r34Hood * 0.65) : ((r34Mode > 1.5) ? (r34Lip * 0.60) : 0.0);
float r35BumpDamp = r35Plate * mix(0.68, 0.44, r36On);
float r33BumpDamp = clamp(vScorpHeadJunc.x * 0.78 + r33Forehead * 0.72 + r33Mouth * 0.76 + r33Eye * 0.96 + r34BumpDamp + r35BumpDamp, 0.0, 0.96);
scorpObjGrad *= (1.0 - r33BumpDamp);
vec3 scorpViewGrad = vScorpNormalMat * scorpObjGrad;
scorpViewGrad -= normal * dot(scorpViewGrad, normal);
normal = normalize(normal - scorpViewGrad * 0.024);
// R36 local overlapping-plate bevel normal tilt: tilts each leading plate rim slightly forward (+Z) to catch torch flame streaks
if (r36Lip > 0.001) {
  vec3 r36BevelView = normalize(vScorpNormalMat * vec3(0.0, 0.25, 0.96));
  normal = normalize(mix(normal, r36BevelView, 0.22 * r36Lip));
}`,
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        `#include <clearcoat_normal_fragment_maps>
vec3 scorpCcGrad = vScorpNormalMat * scorpObjGrad;
scorpCcGrad -= clearcoatNormal * dot(scorpCcGrad, clearcoatNormal);
clearcoatNormal = normalize(clearcoatNormal - scorpCcGrad * 0.018);`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
// R34 physical cavity suppression in the recessed head-to-plate-1 collar seam (Trials B & C only; 0 on R33 control & Trial A)
float r34SeamOcc = 0.0;
if (r34Mode > 1.5 && r34Active > 0.001) {
  r34SeamOcc = clamp(r34Collar * 1.20, 0.0, 1.0);
  if (r34SeamOcc > 0.001) {
    #ifdef USE_CLEARCOAT
      material.clearcoat *= (1.0 - 0.98 * r34SeamOcc);
    #endif
    material.specularColor *= (1.0 - 0.92 * r34SeamOcc);
    material.specularColorBlended *= (1.0 - 0.92 * r34SeamOcc);
    material.specularF90 *= (1.0 - 0.88 * r34SeamOcc);
  }
  float r34ArchCoat = (r34Mode > 2.5) ? clamp(r34Lip * 0.85 + r34Brow * 0.70, 0.0, 1.0) : (r34Lip * 0.90);
  if (r34ArchCoat > 0.001) {
    #ifdef USE_CLEARCOAT
      material.clearcoat = min(1.0, material.clearcoat + 0.26 * r34ArchCoat);
      material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.16, 0.72 * r34ArchCoat);
    #endif
  }
}
float r35EffGroove = mix(r35Groove, r36Crease, r36On);
if (r36On > 0.001 && r35Plate > 0.001) {
  // Broken glossy chitin clearcoat on overlapping plate rims & polished obsidian crests (zero new light)
  float r36CoatBoost = clamp(r36Lip * 0.85 + r36Polish * 0.55, 0.0, 1.0) * r35Plate;
  #ifdef USE_CLEARCOAT
    material.clearcoat = min(1.0, material.clearcoat + 0.34 * r36CoatBoost);
    material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.11, 0.78 * r36CoatBoost);
  #endif
}
if (r35EffGroove > 0.001) {
  #ifdef USE_CLEARCOAT
    material.clearcoat *= (1.0 - 0.94 * r35EffGroove);
  #endif
  material.specularColor *= (1.0 - 0.88 * r35EffGroove);
  material.specularColorBlended *= (1.0 - 0.88 * r35EffGroove);
}
if (r37Any > 0.001) {
  // Tame head-on Hero Torch mirror hotspot on front snout/jaws while preserving lateral fire-side reflections
  float r37Front = clamp(r37Snout * smoothstep(-0.10, 0.55, scorpN.z) + r37Jaw * 0.85, 0.0, 1.0);
  #ifdef USE_CLEARCOAT
    material.clearcoat *= (1.0 - 0.72 * r37Front);
    material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.42, 0.75 * r37Front);
  #endif
  material.specularColor *= (1.0 - 0.46 * r37Front);
  material.specularColorBlended *= (1.0 - 0.46 * r37Front);
}`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
if (r34Mode > 1.5 && r34Active > 0.001) {
  if (r34SeamOcc > 0.001) {
    reflectedLight.indirectDiffuse *= (1.0 - 0.88 * r34SeamOcc);
    reflectedLight.indirectSpecular *= (1.0 - 0.94 * r34SeamOcc);
  }
  if (r34Mode > 2.5 && r34Hood > 0.001) {
    // Tame chalky envMap wash on plate 1 only (fades to 0.0 at tergite 1/2 seam z=0.44)
    reflectedLight.indirectSpecular *= (1.0 - 0.28 * r34Hood * (1.0 - r34Lip * 0.65));
  }
}
if (r35Plate > 0.001) {
  // R35 damped indirectSpecular uniformly (flat charcoal); R36 restores warm firelight env reflections on polished/beveled rims
  float rearSpecDamp = mix(0.26, 0.06 * (1.0 - r36Polish), r36On);
  reflectedLight.indirectSpecular *= (1.0 - rearSpecDamp * r35Plate);
  if (r35EffGroove > 0.001) {
    reflectedLight.indirectDiffuse *= (1.0 - 0.80 * r35EffGroove);
    reflectedLight.indirectSpecular *= (1.0 - 0.88 * r35EffGroove);
  }
}`,
      );
  };

  // Dedicated weathered obsidian chitin equirectangular envMap (Round 25 S09 / T-G / T-H / kit/04-LOOK.md):
  // Deep dark cavern sides & undersides (NO uniform rim outline), broader neutral-cool upper-front vault catchlight
  // that paints broad broken highlights across head, back plates and pincers, plus directional gallery flame streaks.
  const buildWarmFirelitEnvTexture = (): THREE.DataTexture => {
    const w = 128;
    const h = 64;
    const data = new Uint16Array(w * h * 4);
    const toHalf = THREE.DataUtils.toHalfFloat;

    const lobes: ReadonlyArray<{
      dx: number;
      dy: number;
      dz: number;
      power: number;
      rgb: readonly [number, number, number];
    }> = [
      // Focused upper-front gallery vault catchlight (tighter so carapace dome stays true obsidian, not grey)
      { dx:  0.00, dy:  0.76, dz:  0.65, power:  8.5, rgb: [1.18, 1.16, 1.14] },
      // Overhead dorsal spine catchlight separating overlapping tergite plate lips
      { dx:  0.00, dy:  0.96, dz:  0.28, power:  9.0, rgb: [1.45, 1.40, 1.34] },
      // Directional gallery torch streaks (warm amber-gold fire reflections separating pincers & carapace bevels)
      { dx: -0.78, dy:  0.40, dz:  0.48, power: 18.0, rgb: [1.95, 1.04, 0.40] },
      { dx:  0.76, dy:  0.36, dz:  0.54, power: 20.0, rgb: [1.82, 0.96, 0.36] },
      // Subtle upper-rear torch streak for curved metasoma tail segments
      { dx: -0.44, dy:  0.62, dz: -0.65, power: 24.0, rgb: [1.35, 0.72, 0.28] },
      // Soft low sandstone floor bounce so undersides remain dark obsidian without crushing
      { dx:  0.00, dy: -0.48, dz:  0.88, power: 16.0, rgb: [0.22, 0.15, 0.08] },
    ];

    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      const phi = (1.0 - v) * Math.PI;
      const sinPhi = Math.sin(phi);
      const dy = Math.cos(phi);

      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        const theta = (u - 0.5) * Math.PI * 2.0;
        const dx = sinPhi * Math.sin(theta);
        const dz = sinPhi * Math.cos(theta);

        const floorT = Math.max(0, Math.min(1, (-dy - 0.05) * 2.2));
        let r = 0.018 * (1 - floorT) + 0.028 * floorT;
        let g = 0.019 * (1 - floorT) + 0.024 * floorT;
        let b = 0.022 * (1 - floorT) + 0.018 * floorT;

        for (let i = 0; i < lobes.length; i++) {
          const lb = lobes[i];
          const dot = dx * lb.dx + dy * lb.dy + dz * lb.dz;
          if (dot > 0) {
            const wgt = Math.pow(dot, lb.power);
            r += lb.rgb[0] * wgt;
            g += lb.rgb[1] * wgt;
            b += lb.rgb[2] * wgt;
          }
        }

        const idx = (y * w + x) * 4;
        data[idx] = toHalf(r);
        data[idx + 1] = toHalf(g);
        data[idx + 2] = toHalf(b);
        data[idx + 3] = toHalf(1.0);
      }
    }

    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  };

  const localEnvTex = buildWarmFirelitEnvTexture();
  material.envMap = localEnvTex;

  let swappedMeshes = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const partName = resolveScorpionPartName(obj.name);
    if (!partName) return;
    const heroGeo = geometries.get(partName);
    if (!heroGeo) return;

    obj.geometry = heroGeo;
    obj.material = material;
    // Render opaque scorpion meshes at renderOrder = 4 (AFTER arch_sand=2 and depth-tested
    // scorpion_foot_dust_fx=3) so the body and nearer plated feet ALWAYS draw in front of
    // every foot/body shadow, while intervening plinths/pillars (renderOrder=0) occlude both!
    obj.renderOrder = 4;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const standin = isPartStandIn('scorpion.giant-scorpion');
    obj.userData.partId = 'scorpion.giant-scorpion';
    obj.userData.isStandIn = standin;
    obj.userData.standin = standin;
    obj.userData.heroAsset = 'blender_scorpion_r10';
    swappedMeshes += 1;
  });

  // Attach single-draw-call soft sand-coloured foot dust puffs (total draw calls = 35 <= 35)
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

  const textures = [albedo, normal, orm, footDust.tex, localEnvTex] as const;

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
