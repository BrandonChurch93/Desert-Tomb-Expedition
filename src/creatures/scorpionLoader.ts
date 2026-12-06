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
  // - Right half (u in [0.5, 1.0]): sculpted multi-lobe billowing desert-sand dust plume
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
    const ny = (y - halfH) / halfH;
    for (let x = 0; x < width; x++) {
      let r = 255;
      let g = 255;
      let b = 255;
      let a = 0;
      if (x < height) {
        const nx = (x - halfH) / halfH;
        const r2 = nx * nx + ny * ny;
        if (r2 < 1.0) {
          const edgeFade = Math.pow(1 - r2, 1.15);
          a = Math.exp(-0.95 * r2) * edgeFade;
        }
      } else {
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

export function buildFootDustMesh(): {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  mat: THREE.MeshBasicMaterial;
  tex: THREE.DataTexture;
  memoryBytes: number;
} {
  const footZones: ReadonlyArray<readonly [number, number]> = [
    [-1.26,  1.22], [1.26,  1.22],
    [-1.38,  0.50], [1.38,  0.50],
    [-1.38, -0.22], [1.38, -0.22],
    [-1.24, -0.96], [1.24, -0.96],
  ];

  // Ground contact shade ovals: (cx, cz, rx, rz, yLift, alpha)
  const bodyOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [0.0,   0.04, 1.42, 1.52, 0.005, 0.70],
    [-2.15, 1.80, 1.05, 0.80, 0.006, 0.42],
    [ 2.15, 1.80, 1.05, 0.80, 0.006, 0.42],
  ];
  const shadowOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    ...bodyOvals,
    ...footZones.map(([fx, fz]) => [fx, fz, 0.48, 0.48, 0.005, 0.72] as const),
    ...footZones.map(([fx, fz]) => [fx, fz, 0.19, 0.19, 0.008, 0.98] as const),
  ];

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
      [ sideSign * 0.24,  0.14, 0.84, 0.52,  sideSign * 0.18, 0.48],
      [ sideSign * 0.36, -0.08, 0.78, 0.46, -sideSign * 0.40, 0.44],
      [-sideSign * 0.30,  0.10, 0.76, 0.42,  sideSign * 0.34, 0.40],
      [ sideSign * 0.14,  0.26, 0.72, 0.48,  sideSign * 0.68, 0.38],
    ];
    for (let k = 0; k < specs.length; k++) {
      const [dx, dz, halfW, h, yaw, alpha] = specs[k];
      const dustQ = footIdx * dustQuadsPerFoot + k;
      const vBase = dustStartVert + dustQ * 4;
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
  const mat = new THREE.MeshBasicMaterial({
    name: 'scorpion_foot_dust_fx_mat',
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.NormalBlending,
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
    obj.renderOrder = 4;
    const standin = isPartStandIn('scorpion.giant-scorpion');
    obj.userData.partId = 'scorpion.giant-scorpion';
    obj.userData.isStandIn = standin;
    obj.userData.standin = standin;
    obj.userData.heroAsset = 'blender_scorpion_r1';
    swappedMeshes += 1;
  });

  const existingDust = root.getObjectByName('scorpion_foot_dust_fx');
  if (existingDust && existingDust.parent) {
    existingDust.parent.remove(existingDust);
  }
  const dustFx = buildFootDustMesh();
  root.add(dustFx.mesh);

  const textures = [albedo, normal, orm] as const;

  return {
    geometries,
    material,
    textures,
    swappedMeshes,
    dispose: () => {
      if (dustFx.mesh.parent) {
        dustFx.mesh.parent.remove(dustFx.mesh);
      }
      dustFx.geo.dispose();
      dustFx.mat.dispose();
      dustFx.tex.dispose();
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
