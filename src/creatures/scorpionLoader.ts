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
        // Left half: dense, crisp Gaussian contact shadow mask
        const nx = (x - halfH) / halfH;
        const r2 = nx * nx + ny * ny;
        if (r2 < 1.0) {
          const edgeFade = Math.pow(1 - r2, 1.15);
          a = Math.exp(-0.95 * r2) * edgeFade;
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
        const edgeFade = edgeR2 >= 0.90 ? 0 : Math.pow(1 - edgeR2 / 0.90, 1.65);
        const botFade = Math.min(1, Math.max(0, (ny + 0.96) / 0.20));
        // Fine grainy sand-dust breakup so clouds read as grainy desert dust, never cotton wool (Round 12 Point 5)
        const fineGrain = hash2(x * 3 + 17, y * 3 + 53);
        const grit = 0.72 + 0.56 * fineGrain;
        const rawCloud = Math.min(0.86, d * 1.48 * (0.72 + 0.48 * nVal) * grit) * edgeFade * botFade;

        // Distinct single flying sand grains flung outward & upward around each low foot cloud (Round 13 Point 6)
        let grainA = 0;
        let grainDark = 0;
        const gx = Math.floor((nx + 1.0) * 20.0);
        const gy = Math.floor((ny + 1.0) * 20.0);
        const gh = hash2(gx + 31, gy + 73);
        if (gh > 0.76 && edgeR2 > 0.08 && edgeR2 < 0.94) {
          const cx = ((gx + 0.22 + 0.56 * hash2(gx + 7, gy + 19)) / 20.0) - 1.0;
          const cy = ((gy + 0.22 + 0.56 * hash2(gx + 53, gy + 11)) / 20.0) - 1.0;
          const gr = 0.018 + 0.018 * hash2(gx + 97, gy + 3);
          const gd2 = (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy);
          if (gd2 < gr * gr) {
            grainA = 0.96 * (1.0 - Math.sqrt(gd2) / gr);
            grainDark = 0.44;
          }
        }

        a = Math.max(rawCloud, grainA);
        const lit = d > 0.001 ? topWeight / d : 0.5;
        const shade = Math.max(0, Math.min(1, 0.42 + 0.46 * lit + (nVal - 0.5) * 0.28 + (fineGrain - 0.5) * 0.16)) * (1.0 - grainDark);
        // Earthy desert-brown dust shading (S09 CIELAB Hue ~48-52 deg, strictly darker than lit floor beside it)
        r = Math.round(255 * (0.46 + 0.34 * shade));
        g = Math.round(255 * (0.33 + 0.25 * shade));
        b = Math.round(255 * (0.20 + 0.16 * shade));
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

function buildFootDustMesh(): { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.MeshBasicMaterial; tex: THREE.DataTexture } {
  // Round 12 Point 5: Single-draw-call merged floor contact shadows + low brown grainy dust clouds
  // with single flying grains at every planted foot + thin low haze over the floor behind the animal.
  // Hue ~48-52 deg, lightness strictly BELOW the lit floor beside it.
  const footZones: ReadonlyArray<readonly [number, number]> = [
    [-2.60,  1.44], [2.60,  1.44],
    [-3.38,  0.86], [3.38,  0.86],
    [-3.68,  0.16], [3.68,  0.16],
    [-3.44, -0.56], [3.44, -0.56],
  ];

  // Ground contact shade ovals: (cx, cz, rx, rz, yLift, alpha)
  const bodyOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [0.0,   0.04, 1.90, 1.75, 0.024, 0.72], // grounded core shadow under crouched body
    [-2.40, 1.85, 1.25, 0.95, 0.026, 0.36], // left heavy wedge claw shade
    [ 2.40, 1.85, 1.25, 0.95, 0.026, 0.36], // right heavy wedge claw shade
  ];
  const shadowOvals: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    ...bodyOvals,
    ...footZones.map(([fx, fz]) => [fx, fz, 0.88, 0.88, 0.036, 0.68] as const),
    ...footZones.map(([fx, fz]) => [fx, fz, 0.44, 0.44, 0.042, 0.94] as const),
  ];

  // 4 layered low grainy brown dust clouds per planted foot + 8 wide low brown floor-haze ribbons (Round 13 Point 6)
  const dustQuadsPerFoot = 4;
  const rearHazeSpecs: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    // (cx, cz, halfW, height, yawRad, alpha) — low brown haze drifting over the floor around & behind the scorpion
    [ 0.00, -1.60, 5.20, 1.18,  0.00, 0.52],
    [-2.85, -0.85, 3.80, 1.15,  0.16, 0.54],
    [ 2.85, -0.85, 3.80, 1.15, -0.16, 0.54],
    [-3.35,  0.65, 3.40, 1.05,  0.22, 0.52],
    [ 3.35,  0.65, 3.40, 1.05, -0.22, 0.52],
    [-2.55,  1.65, 2.60, 0.92,  0.14, 0.48],
    [ 2.55,  1.65, 2.60, 0.92, -0.14, 0.48],
    [ 0.00, -3.00, 6.00, 1.35,  0.00, 0.42],
  ];
  const totalDustQuads = footZones.length * dustQuadsPerFoot;
  const totalQuads = shadowOvals.length + totalDustQuads + rearHazeSpecs.length;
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

  // 2. Billowing sunlit desert-sand dust plumes rising around each planted foot (right half: u in [0.51, 0.99])
  const dustStartQuad = q;
  const writeDustQuadsForFoot = (
    posArr: Float32Array,
    footIdx: number,
    fx: number,
    fz: number,
    initAttrs: boolean,
  ) => {
    const sideSign = fx < 0 ? -1 : 1;
    const specs: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
      // (dx, dz, halfW, height, yawRad, alpha) — unmistakable grainy brown dust clouds + flying grains at every planted foot (Round 13 Point 6)
      [sideSign * 0.32,  0.32, 1.62, 1.18,  sideSign * 0.08, 0.96],
      [sideSign * 0.78, -0.05, 1.50, 1.06, -sideSign * 0.32, 0.92],
      [-sideSign * 0.16,  0.08, 1.38, 0.96,  sideSign * 0.20, 0.88],
      [sideSign * 0.54,  0.56, 1.28, 1.24,  sideSign * 0.56, 0.86],
    ];
    for (let k = 0; k < specs.length; k++) {
      const [dx, dz, halfW, h, yaw, alpha] = specs[k];
      const qIdx = dustStartQuad + footIdx * dustQuadsPerFoot + k;
      const vBase = qIdx * 4;
      const cx = fx + dx;
      const cz = fz + dz;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const corners: ReadonlyArray<readonly [number, number, number, number]> = [
        [-halfW, 0.01, 0.51, 0.01],
        [ halfW, 0.01, 0.99, 0.01],
        [ halfW, 0.01 + h, 0.99, 0.99],
        [-halfW, 0.01 + h, 0.51, 0.99],
      ];
      for (let c = 0; c < 4; c++) {
        const [lx, ly, u, v] = corners[c];
        const vi = vBase + c;
        posArr[vi * 3] = cx + lx * cosY;
        posArr[vi * 3 + 1] = ly;
        posArr[vi * 3 + 2] = cz + lx * sinY;
        if (initAttrs) {
          normals[vi * 3] = 0;
          normals[vi * 3 + 1] = 0.92;
          normals[vi * 3 + 2] = 0.39;
          uvs[vi * 2] = u;
          uvs[vi * 2 + 1] = v;
          // Earthy brown dust tint (Round 13 Point 6): L* ~36..42, strictly BELOW lit floor beside it
          colors[vi * 4] = 0.24;
          colors[vi * 4 + 1] = 0.16;
          colors[vi * 4 + 2] = 0.092;
          colors[vi * 4 + 3] = alpha;
        }
      }
      if (initAttrs) {
        const iBase = qIdx * 6;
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
    writeDustQuadsForFoot(positions, i, footZones[i][0], footZones[i][1], true);
  }

  // 3. Thin low brown haze over the floor behind the animal (Round 12 Point 5)
  const rearHazeStartQuad = dustStartQuad + totalDustQuads;
  for (let hIdx = 0; hIdx < rearHazeSpecs.length; hIdx++) {
    const [cx, cz, halfW, h, yaw, alpha] = rearHazeSpecs[hIdx];
    const qIdx = rearHazeStartQuad + hIdx;
    const vBase = qIdx * 4;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const corners: ReadonlyArray<readonly [number, number, number, number]> = [
      [-halfW, 0.01, 0.51, 0.01],
      [ halfW, 0.01, 0.99, 0.01],
      [ halfW, 0.01 + h, 0.99, 0.99],
      [-halfW, 0.01 + h, 0.51, 0.99],
    ];
    for (let c = 0; c < 4; c++) {
      const [lx, ly, u, v] = corners[c];
      const vi = vBase + c;
      positions[vi * 3] = cx + lx * cosY;
      positions[vi * 3 + 1] = ly;
      positions[vi * 3 + 2] = cz + lx * sinY;
      normals[vi * 3] = 0;
      normals[vi * 3 + 1] = 0.94;
      normals[vi * 3 + 2] = 0.34;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = v;
      colors[vi * 4] = 0.20;
      colors[vi * 4 + 1] = 0.132;
      colors[vi * 4 + 2] = 0.072;
      colors[vi * 4 + 3] = alpha;
    }
    const iBase = qIdx * 6;
    indices[iBase] = vBase;
    indices[iBase + 1] = vBase + 1;
    indices[iBase + 2] = vBase + 2;
    indices[iBase + 3] = vBase;
    indices[iBase + 4] = vBase + 2;
    indices[iBase + 5] = vBase + 3;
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
    depthTest: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'scorpion_foot_dust_fx';
  // Render AFTER gallery arch_sand (renderOrder = 2, transparent + depthWrite: false) so arch_sand
  // never overwrites foot dust on the floor or stencils dust onto the rear legs (Round 11 Points 2 & 7).
  mesh.renderOrder = 4;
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
  mesh.userData.updateFootShadows = (feetLocalXZ: ReadonlyArray<readonly [number, number]>) => {
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = Math.min(footCount, feetLocalXZ.length);
    for (let i = 0; i < count; i++) {
      const [fx, fz] = feetLocalXZ[i];
      // Halo quad (index = bodyQuadCount + i, r = 0.92) and tight core quad (index = bodyQuadCount + footCount + i, r = 0.52)
      for (const [qIdx, r] of [
        [bodyQuadCount + i, 0.92],
        [bodyQuadCount + footCount + i, 0.52],
      ] as const) {
        const vBase = qIdx * 4;
        const corners: ReadonlyArray<readonly [number, number]> = [
          [-r, -r],
          [ r, -r],
          [ r,  r],
          [-r,  r],
        ];
        for (let c = 0; c < 4; c++) {
          const vi = vBase + c;
          arr[vi * 3] = fx + corners[c][0];
          arr[vi * 3 + 2] = fz + corners[c][1];
        }
      }
      writeDustQuadsForFoot(arr, i, fx, fz, false);
    }
    posAttr.needsUpdate = true;
  };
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

  // Zero-emissive Round 13 jet-black glossy chitin (Point 1):
  // Nearly black in the mass (linear 0.0045..0.0085 baked albedo), low roughness on smooth plates (0.14..0.25),
  // subtle biological epicuticle sheen (clearcoat 0.35 @ 0.14), smooth plates with zero pebbles and granules
  // only in rows on claws' palms & arms. Pitch-black PMREM enclosure with compact sharp warm-orange fire strips
  // so reflections read as sharp warm orange fire rims along plate rims & claw edges on a jet-black animal.
  const material = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr',
    color: new THREE.Color(0xffffff),
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: orm,
    aoMapIntensity: 0.78,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 0.0,
    ior: 1.56,
    clearcoat: 0.35,
    clearcoatRoughness: 0.14,
    sheen: 0.0,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffb56b),
    envMapIntensity: 1.18,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // Dedicated PITCH-BLACK + SHARP WARM-ORANGE FIRE-STRIP PMREM environment capture (Round 13 Point 1).
  // Dark tomb enclosure keeps the chitin mass near-black (p50 L* ~11..16, matching S09's 13.7),
  // while compact intense warm-orange torch-fire strips along left/right flanks and rear-upper rims cast sharp warm orange
  // reflections along the smooth plates' rims and the claws' edges — NO bright overhead vault or pale fill walls!
  let localEnvRT: THREE.WebGLRenderTarget | null = null;
  let roomCaptured = false;

  const buildWarmFirelitEnvScene = (): { scene: THREE.Scene; dispose: () => void } => {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x040201);
    const disposables: Array<{ dispose: () => void }> = [];

    // Dark warm-amber tomb enclosure (lifts dark-chitin mass from crushed L* 2 to S09's dark charcoal L* ~8-11
    // so stepped back plates & tail segments stay legible while reading jet-black with warm orange fire rims)
    const roomGeo = new THREE.BoxGeometry(20, 12, 20);
    const roomMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.16, 0.095, 0.048),
      side: THREE.BackSide,
    });
    const roomMesh = new THREE.Mesh(roomGeo, roomMat);
    envScene.add(roomMesh);
    disposables.push(roomGeo, roomMat);

    // Warm sandy floor bounce (keeps underbellies & lower claw rims warm without lifting the black mass)
    const floorGeo = new THREE.PlaneGeometry(20, 20);
    const floorMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.22, 0.125, 0.056),
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI * 0.5;
    floorMesh.position.y = -4.0;
    envScene.add(floorMesh);
    disposables.push(floorGeo, floorMat);

    // Compact, sharp, warm-orange torch-fire strips (colonnade braziers left & right + rear-upper rim strips)
    const panels: ReadonlyArray<{
      pos: readonly [number, number, number];
      rot: readonly [number, number, number];
      size: readonly [number, number];
      rgb: readonly [number, number, number];
    }> = [
      // Left colonnade torch fires (sharp warm orange reflections on left claw edges, flank legs & left back plate rims)
      { pos: [-8.8,  2.4,  2.8], rot: [0,  Math.PI * 0.50, 0], size: [2.0, 2.8], rgb: [5.60, 2.25, 0.48] },
      { pos: [-8.8,  2.6, -2.6], rot: [0,  Math.PI * 0.50, 0], size: [2.0, 2.8], rgb: [5.00, 1.95, 0.40] },
      // Right colonnade torch fires (sharp warm orange reflections on right claw edges, flank legs & right back plate rims)
      { pos: [ 8.8,  2.4,  2.8], rot: [0, -Math.PI * 0.50, 0], size: [2.0, 2.8], rgb: [5.60, 2.25, 0.48] },
      { pos: [ 8.8,  2.6, -2.6], rot: [0, -Math.PI * 0.50, 0], size: [2.0, 2.8], rgb: [5.00, 1.95, 0.40] },
      // Rear-upper fire-rim strips (crisp warm orange highlights along stepped back-plate rear rims & tail arch)
      { pos: [-4.4,  5.0, -5.8], rot: [ Math.PI * 0.32,  0.28, 0], size: [2.8, 1.6], rgb: [4.80, 1.95, 0.40] },
      { pos: [ 4.4,  5.0, -5.8], rot: [ Math.PI * 0.32, -0.28, 0], size: [2.8, 1.6], rgb: [4.80, 1.95, 0.40] },
      { pos: [ 0.0,  5.4, -4.6], rot: [ Math.PI * 0.38,  0.00, 0], size: [7.2, 2.0], rgb: [1.55, 0.72, 0.20] },
    ];
    for (const p of panels) {
      const geo = new THREE.PlaneGeometry(p.size[0], p.size[1]);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().setRGB(p.rgb[0], p.rgb[1], p.rgb[2]),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
      mesh.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      envScene.add(mesh);
      disposables.push(geo, mat);
    }

    return {
      scene: envScene,
      dispose: () => {
        for (const d of disposables) d.dispose();
      },
    };
  };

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
    obj.userData.heroAsset = 'blender_scorpion_r10';
    if (partName === 'scorpion_carapace') {
      obj.onBeforeRender = (renderer) => {
        if (roomCaptured) return;
        roomCaptured = true;
        try {
          const prevTarget = renderer.getRenderTarget();
          const prevXr = renderer.xr.enabled;
          renderer.xr.enabled = false;

          const warmEnv = buildWarmFirelitEnvScene();
          const pmrem = new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          localEnvRT = pmrem.fromScene(warmEnv.scene, 0.02);

          renderer.setRenderTarget(prevTarget);
          renderer.xr.enabled = prevXr;

          material.envMap = localEnvRT.texture;
          material.needsUpdate = true;

          warmEnv.dispose();
          pmrem.dispose();
        } catch {
          // Graceful fallback in headless unit tests without a WebGL context
        }
      };
    }
    swappedMeshes += 1;
  });

  // Attach single-draw-call per-foot contact shadows (no dust plumes; total draw calls = 35 <= 35)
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
      if (localEnvRT) {
        localEnvRT.dispose();
        localEnvRT = null;
      }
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
