// The entry ramp's architecture (Area 3), made in Blender with its light baked by Cycles (pipeline/blender/ramp).
// In work. Loaded in the browser only; in Node and Vitest the staging in code stands as it did.
//
// Light: six baked layers, one light each (the brazier, three wall torches, the shaft of daylight through the
// doorway at the top, the doorway's soft spill). Each is luminance in one channel of two packs, stored as (luminance / scale) ^ (1/4). The shader raises it to the fourth and
// sums the layers with their weights, so a fire that is not lit gives nothing and a flicker costs no draw.
// The baked parts are matte: nothing here glows of itself (`emissive: false` in the manifest).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RAMP_BRAZIER, RAMP_SLOPE_COS, RAMP_SLOPE_SIN, RAMP_TILT_X_RAD, RAMP_TRAP_STONE } from './spec';

export const RAMP_BASE_URL = '/assets/ramp';
/** [brazier, torch left first, torch right, torch left second], then the doorway's shaft and its soft spill. */
export const RAMP_LAYER_IDS = ['fire_0', 'fire_1', 'fire_2', 'fire_3', 'daylight', 'spill'] as const;
export const RAMP_FIRE_LAYER_COUNT = 4;

export interface RampLightLayer {
  readonly id: string;
  readonly name: string;
  readonly pack: number;
  readonly channel: number;
  readonly scale: number;
  readonly tint: readonly [number, number, number];
  readonly gain: number;
}

export interface RampMaterialDef {
  readonly albedo: string | null;
  readonly normal: string | null;
  readonly color: readonly [number, number, number] | null;
  readonly roughness: number;
  readonly metalness: number;
  readonly emissive: boolean;
}

export interface RampManifest {
  readonly unit: string;
  readonly mesh: string;
  readonly nodes: { readonly architecture: string; readonly trapStone: string };
  readonly triangles: number;
  readonly bytes: number;
  readonly textureBytes: number;
  readonly lightmaps: {
    readonly packs: readonly string[];
    readonly gain: number;
    readonly layers: readonly RampLightLayer[];
  };
  readonly materials: Record<string, RampMaterialDef>;
  readonly files: readonly { path: string; bytes: number; sha256: string }[];
}

/** The staging meshes in code that the loaded ramp stands in for (src/world/ramp/geometry.ts). */
export const RAMP_STAGING_MESH_NAMES: readonly string[] = [
  'ramp_floor_limestone',
  'ramp_ceiling_corbelled',
  'ramp_walls_painted',
  'ramp_hieroglyph_friezes',
  'ramp_gilded_sun_discs',
  'ramp_sand_drifts',
  'ramp_edge_rubble',
  'ramp_dart_holes',
  'ramp_trap_stone',
  'ramp_hardware_bronze',
  'ramp_hardware_iron',
  'ramp_clay_jars',
  'ramp_daylight_shafts',
  'ramp_cobwebs',
];

/** Kept from the staging: the embers, the dust, the hall's near wall, and the cone flames for a run with no baked
 * ramp (Node, a failed load). Once the baked ramp is in, `src/world/ramp/index.ts` hides those cones and mounts
 * the sculpted tongues of `./flame.ts` in their place. */
export const RAMP_STAGING_KEPT_NAMES: readonly string[] = [
  'ramp_flames_core',
  'ramp_flames_outer',
  'ramp_brazier_embers',
  'ramp_dust_motes',
  'ramp_foot_wall',
];

/** Hides the staging the loaded ramp replaces. Nothing is deleted; `visible` is all that changes. */
export function hideRampStaging(stagingMeshes: readonly THREE.Object3D[]): string[] {
  const hidden: string[] = [];
  for (const mesh of stagingMeshes) {
    if (RAMP_STAGING_MESH_NAMES.includes(mesh.name)) {
      mesh.visible = false;
      mesh.userData.hiddenBy = 'ramp.architecture';
      hidden.push(mesh.name);
    }
  }
  return hidden;
}

/**
 * The weight of each baked layer: gain of all x the layer's gain x its scale x how strongly its light burns
 * (0 when a fire is not lit; the flicker, about 1, when it is; the daylight's strength for the last layer).
 */
export function rampLayerWeights(
  lightmaps: RampManifest['lightmaps'],
  fireStrengths: readonly number[],
  daylightStrength: number,
): number[] {
  return RAMP_LAYER_IDS.map((id, i) => {
    const layer = lightmaps.layers.find((l) => l.id === id);
    if (!layer) return 0;
    const burn = i < RAMP_FIRE_LAYER_COUNT ? (fireStrengths[i] ?? 0) : daylightStrength;
    const w = lightmaps.gain * layer.gain * layer.scale * Math.max(0, burn);
    return Number.isFinite(w) ? w : 0;
  });
}

export interface RampLightUniforms {
  uRampPack1: { value: THREE.Texture | null };
  /** Weights of pack 0's channels (brazier, torch left first, torch right). */
  uRampA: { value: THREE.Vector3 };
  /** Weights of pack 1's channels (torch left second, the doorway's shaft, the doorway's spill). */
  uRampB: { value: THREE.Vector3 };
  uRampTint: { value: THREE.Vector3[] };
}

/** The line of three's lightmap chunk that the ramp's sum replaces. */
export const RAMP_LIGHT_CHUNK_FIND = 'vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;';

export const RAMP_LIGHT_CHUNK_SUM = `
		vec3 rampP0 = lightMapTexel.rgb; rampP0 *= rampP0; rampP0 *= rampP0;
		vec3 rampP1 = texture2D( uRampPack1, vLightMapUv ).rgb; rampP1 *= rampP1; rampP1 *= rampP1;
		vec3 lightMapIrradiance = ( uRampTint[ 0 ] * ( rampP0.r * uRampA.x ) + uRampTint[ 1 ] * ( rampP0.g * uRampA.y )
			+ uRampTint[ 2 ] * ( rampP0.b * uRampA.z ) + uRampTint[ 3 ] * ( rampP1.r * uRampB.x )
			+ uRampTint[ 4 ] * ( rampP1.g * uRampB.y ) + uRampTint[ 5 ] * ( rampP1.b * uRampB.z ) ) * lightMapIntensity;`;

/** three's lightmap chunk with the ramp's sum of layers in place of the single map. */
export function rampLightChunk(): string {
  const chunk = THREE.ShaderChunk.lights_fragment_maps;
  if (!chunk.includes(RAMP_LIGHT_CHUNK_FIND)) {
    throw new Error('ramp loader: three\'s lightmap chunk has changed; the baked light cannot be summed');
  }
  return chunk.replace(RAMP_LIGHT_CHUNK_FIND, RAMP_LIGHT_CHUNK_SUM);
}

export function createRampLightUniforms(): RampLightUniforms {
  return {
    uRampPack1: { value: null },
    uRampA: { value: new THREE.Vector3() },
    uRampB: { value: new THREE.Vector3() },
    uRampTint: { value: RAMP_LAYER_IDS.map(() => new THREE.Vector3(1, 1, 1)) },
  };
}

/** Gives a material the sum of the baked layers as its indirect diffuse light (its `lightMap` is pack 0, on uv1). */
export function applyRampBakedLight(
  material: THREE.MeshStandardMaterial,
  pack0: THREE.Texture,
  uniforms: RampLightUniforms,
): void {
  pack0.channel = 1;
  material.lightMap = pack0;
  material.lightMapIntensity = 1;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRampPack1 = uniforms.uRampPack1;
    shader.uniforms.uRampA = uniforms.uRampA;
    shader.uniforms.uRampB = uniforms.uRampB;
    shader.uniforms.uRampTint = uniforms.uRampTint;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uRampPack1;\nuniform vec3 uRampA;\nuniform vec3 uRampB;\nuniform vec3 uRampTint[ 6 ];',
      )
      .replace('#include <lights_fragment_maps>', rampLightChunk());
  };
  material.customProgramCacheKey = () => 'ramp.baked.v2';
  material.needsUpdate = true;
}

/** The shafts of daylight in the air: soft sheets anchored at the upper-right entrance opening down to the trigger stone. */
export const RAMP_DAY_SHAFT = {
  source: [1.85, 4.12, -1.2] as readonly [number, number, number],
  target: [0.45, -0.92, -7.8] as readonly [number, number, number],
  sheets: 6,
  opacity: 0.085,
  color: 0xffe4ad,
} as const;

/** How bright a shaft's sheet is at (u across, v along, both 0..1): soft at both edges, streaked, gone at both ends. */
export function rampShaftProfile(u: number, v: number): number {
  const edge = Math.sin(Math.PI * Math.max(0, Math.min(1, u))) ** 2;
  const streak = 0.6 + 0.4 * Math.sin(u * 37.0 + 1.3) * Math.sin(u * 11.0 + 0.4);
  const rise = Math.max(0, Math.min(1, v / 0.12));
  const fall = Math.max(0, Math.min(1, (1 - v) / 0.3));
  return Math.max(0, edge * streak * rise * rise * (3 - 2 * rise) * fall);
}

function createRampDayShafts(): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; texture: THREE.DataTexture } {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const c = Math.round(255 * rampShaftProfile(x / (n - 1), y / (n - 1)));
      const i = (y * n + x) * 4;
      data[i] = c;
      data[i + 1] = c;
      data[i + 2] = c;
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const src = new THREE.Vector3(...RAMP_DAY_SHAFT.source);
  const tgt = new THREE.Vector3(...RAMP_DAY_SHAFT.target);
  const axis = tgt.clone().sub(src).normalize();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const side = new THREE.Vector3();
  for (let k = 0; k < RAMP_DAY_SHAFT.sheets; k++) {
    const t = k - (RAMP_DAY_SHAFT.sheets - 1) / 2;
    side.set(1, 0, 0).applyAxisAngle(axis, t * 0.3).normalize();
    const a = src.clone().addScaledVector(side, t * 0.1);
    const b = tgt.clone().addScaledVector(side, t * 0.42);
    const wa = 0.22;
    const wb = 0.95;
    const base = positions.length / 3;
    for (const [p, w, v] of [
      [a, -wa, 0],
      [a, wa, 0],
      [b, wb, 1],
      [b, -wb, 1],
    ] as [THREE.Vector3, number, number][]) {
      positions.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
      uvs.push(w < 0 ? 0 : 1, v);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: RAMP_DAY_SHAFT.color,
    transparent: true,
    opacity: RAMP_DAY_SHAFT.opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'ramp_day_shafts_baked';
  mesh.renderOrder = 5;
  mesh.userData = { unit: 'ramp', areaId: '3', baked: true };
  return { mesh, material, texture };
}

/**
 * Bright sunlit exterior desert daylight portal at the outer tomb entrance (z = -0.02, facing -Z only).
 * Eliminates the pitch-black void on the return view (ramp-back-rough) without blocking exterior views
 * from Area 2 or altering collision. Scales smoothly with daylightStrength.
 */
function createRampEntranceDaylightPortal(): {
  group: THREE.Group;
  portalMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[];
} {
  const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];
  const w = 128;
  const h = 128;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    // v = 0 at bottom (floor), v = 1 at top (sky)
    const v = 1 - y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const dx = (u - 0.5) * 2.0;
      // Blazing sunlit desert sky at top -> hazy golden canyon horizon -> sunlit sand floor at bottom
      let r: number;
      let g: number;
      let b: number;
      if (v > 0.34) {
        const t = Math.min(1, (v - 0.34) / 0.66);
        // Sunlit warm Egyptian desert daylight sky (pale golden haze near horizon -> warm sunlit sky-blue/cream above)
        const sunGlow = Math.exp(-((u - 0.56) ** 2 * 3.2 + (v - 0.58) ** 2 * 4.2));
        r = 250 - 16 * t + 5 * sunGlow;
        g = 228 - 22 * t + 20 * sunGlow;
        b = 178 - 10 * t + 48 * sunGlow;
      } else {
        const t = v / 0.34;
        // Sunlit golden desert sand floor & hazy canyon threshold
        r = 212 + 34 * t;
        g = 172 + 48 * t;
        b = 114 + 58 * t;
      }
      // Soft distant sunlit sandstone canyon walls framing left & right edges
      const edgeRock = Math.max(0, (Math.abs(dx) - 0.68) / 0.32);
      const rockFade = edgeRock * edgeRock * (0.55 + 0.35 * (1 - v));
      r = r * (1 - rockFade) + 194 * rockFade;
      g = g * (1 - rockFade) + 150 * rockFade;
      b = b * (1 - rockFade) + 98 * rockFade;

      const idx = (y * w + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[idx + 3] = 255;
    }
  }
  const portalTex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  portalTex.colorSpace = THREE.SRGBColorSpace;
  portalTex.magFilter = THREE.LinearFilter;
  portalTex.minFilter = THREE.LinearFilter;
  portalTex.needsUpdate = true;
  disposables.push(portalTex);

  // Soft radial atmospheric daylight bloom texture for doorway light-spill halo
  const haloData = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) {
    const ny = (y / 63) * 2 - 1;
    for (let x = 0; x < 64; x++) {
      const nx = (x / 63) * 2 - 1;
      const d = Math.sqrt(nx * nx * 0.85 + ny * ny * 0.85);
      const falloff = Math.max(0, 1 - d);
      const a = Math.round(255 * falloff * falloff);
      const idx = (y * 64 + x) * 4;
      haloData[idx] = 255;
      haloData[idx + 1] = 232;
      haloData[idx + 2] = 186;
      haloData[idx + 3] = a;
    }
  }
  const haloTex = new THREE.DataTexture(haloData, 64, 64, THREE.RGBAFormat);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  haloTex.magFilter = THREE.LinearFilter;
  haloTex.minFilter = THREE.LinearFilter;
  haloTex.needsUpdate = true;
  disposables.push(haloTex);

  const group = new THREE.Group();
  group.name = 'ramp_entrance_daylight_portal';
  group.userData = { unit: 'ramp', areaId: '3', baked: true };

  // Main exterior daylight portal plane at z = -0.14 (clear of Area 2 door slab at z = 0, facing -Z only)
  const portalGeo = new THREE.PlaneGeometry(4.56, 4.26);
  const portalMat = new THREE.MeshBasicMaterial({
    name: 'ramp_entrance_daylight_mat',
    map: portalTex,
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    side: THREE.FrontSide,
    depthWrite: true,
    fog: false,
  });
  disposables.push(portalGeo, portalMat);
  const portalMesh = new THREE.Mesh(portalGeo, portalMat);
  portalMesh.name = 'ramp_entrance_daylight_plane';
  portalMesh.position.set(0, 2.08, -0.14);
  portalMesh.rotation.y = Math.PI; // normal points toward -Z (down the ramp)
  portalMesh.renderOrder = 1;
  portalMesh.userData = { unit: 'ramp', areaId: '3', baked: true };
  group.add(portalMesh);

  // Soft additive daylight bloom veil just inside the doorway so light wraps around the stone jambs
  const haloGeo = new THREE.PlaneGeometry(5.2, 4.8);
  const haloMat = new THREE.MeshBasicMaterial({
    name: 'ramp_entrance_daylight_halo_mat',
    map: haloTex,
    color: 0xffe4ad,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    depthWrite: false,
    fog: false,
  });
  disposables.push(haloGeo, haloMat);
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.name = 'ramp_entrance_daylight_halo';
  haloMesh.position.set(0, 2.05, -0.45);
  haloMesh.rotation.y = Math.PI;
  haloMesh.renderOrder = 4;
  haloMesh.userData = { unit: 'ramp', areaId: '3', baked: true };
  group.add(haloMesh);

  return { group, portalMat, haloMat, disposables };
}

function createRampHeroBrazier(): { group: THREE.Group; disposables: (THREE.BufferGeometry | THREE.Material)[] } {
  const disposables: (THREE.BufferGeometry | THREE.Material)[] = [];
  const root = new THREE.Group();
  root.name = 'ramp_hero_brazier';
  const [bx, by, bz] = RAMP_BRAZIER.centre;
  root.position.set(bx, by, bz);
  root.rotation.order = 'YXZ';
  root.rotation.x = RAMP_TILT_X_RAD;
  root.userData = { unit: 'ramp', areaId: '3', baked: true };

  // Warm antique hammered bronze bowl (matches S03 rolled-rim ceremonial basin)
  const bronzeMat = new THREE.MeshStandardMaterial({
    name: 'ramp_hero_brazier_bronze',
    color: 0x7c5330,
    roughness: 0.36,
    metalness: 0.72,
    emissive: new THREE.Color(0x2e1304),
    emissiveIntensity: 0.28,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    name: 'ramp_hero_brazier_iron',
    color: 0x26201a,
    roughness: 0.52,
    metalness: 0.76,
  });
  disposables.push(bronzeMat, ironMat);

  // Sculpted Lathe bowl with stepped underside, ribbed waist, and wide rolled lip (cleanly encloses base bowl)
  const bowlProfile = [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.095, 0.225),
    new THREE.Vector2(0.135, 0.26),
    new THREE.Vector2(0.195, 0.315),
    new THREE.Vector2(0.245, 0.385),
    new THREE.Vector2(0.28, 0.445),
    new THREE.Vector2(0.30, 0.475),
    new THREE.Vector2(0.305, 0.505),
    new THREE.Vector2(0.285, 0.522),
    new THREE.Vector2(0.252, 0.508),
    new THREE.Vector2(0.225, 0.46),
    new THREE.Vector2(0.17, 0.38),
    new THREE.Vector2(0.0, 0.365),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, 28);
  disposables.push(bowlGeo);
  const bowl = new THREE.Mesh(bowlGeo, bronzeMat);
  bowl.name = 'ramp_hero_brazier_bowl';
  bowl.userData = { unit: 'ramp', areaId: '3', baked: true };
  root.add(bowl);

  // Rolled decorative bronze rim torus + lower collar ring
  const rimGeo = new THREE.TorusGeometry(0.286, 0.019, 10, 28);
  const collarGeo = new THREE.TorusGeometry(0.232, 0.013, 8, 24);
  disposables.push(rimGeo, collarGeo);
  const rim = new THREE.Mesh(rimGeo, bronzeMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.506;
  const collar = new THREE.Mesh(collarGeo, bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.385;
  root.add(rim, collar);

  // Ornate forged-iron tripod: 3 splayed legs, crossed X-bracing rods, lower ring, and scroll feet
  const legGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.88, 8);
  const strutGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.56, 6);
  const footGeo = new THREE.TorusGeometry(0.024, 0.01, 6, 12, Math.PI * 1.15);
  const ringGeo = new THREE.TorusGeometry(0.195, 0.011, 8, 24);
  disposables.push(legGeo, strutGeo, footGeo, ringGeo);

  const ring = new THREE.Mesh(ringGeo, ironMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.24;
  root.add(ring);

  const topPts: THREE.Vector3[] = [];
  const botPts: THREE.Vector3[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const pTop = new THREE.Vector3(Math.cos(a) * 0.165, 0.33, Math.sin(a) * 0.165);
    const pBot = new THREE.Vector3(Math.cos(a) * 0.275, -0.525, Math.sin(a) * 0.275);
    topPts.push(pTop);
    botPts.push(pBot);

    const leg = new THREE.Mesh(legGeo, ironMat);
    leg.position.copy(pTop).add(pBot).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pTop.clone().sub(pBot).normalize());
    root.add(leg);

    const foot = new THREE.Mesh(footGeo, ironMat);
    foot.position.set(pBot.x + Math.cos(a) * 0.018, pBot.y + 0.012, pBot.z + Math.sin(a) * 0.018);
    foot.rotation.y = -a + Math.PI / 2;
    root.add(foot);
  }

  // Crossed X-bracing bars between each pair of legs (signature S03 silhouette!)
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const aHi = topPts[i].clone().lerp(botPts[i], 0.14);
    const bLo = topPts[j].clone().lerp(botPts[j], 0.72);
    const bHi = topPts[j].clone().lerp(botPts[j], 0.14);
    const aLo = topPts[i].clone().lerp(botPts[i], 0.72);
    for (const [p1, p2] of [
      [aHi, bLo],
      [bHi, aLo],
    ]) {
      const dir = p2.clone().sub(p1);
      const bar = new THREE.Mesh(strutGeo, ironMat);
      bar.position.copy(p1).add(p2).multiplyScalar(0.5);
      bar.scale.y = dir.length() / 0.56;
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      root.add(bar);
    }
  }

  return { group: root, disposables };
}

export interface LoadedRampArchitecture {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly manifest: RampManifest;
  readonly uniforms: RampLightUniforms;
  readonly triangles: number;
  readonly trapStone: THREE.Object3D | null;
  /** How strongly each fire burns (0 = not lit) and the daylight's strength; the baked layers follow on the next draw. */
  readonly setLight: (fireStrengths: readonly number[], daylightStrength: number) => void;
  readonly setTrapPressed: (pressed01: number) => void;
  readonly dispose: () => void;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  wrap: boolean,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false;
        tex.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        tex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

export async function loadRampArchitecture(baseUrl: string = RAMP_BASE_URL): Promise<LoadedRampArchitecture> {
  const res = await fetch(`${baseUrl}/manifest.json`);
  if (!res.ok) throw new Error(`ramp manifest: ${res.status}`);
  const manifest = (await res.json()) as RampManifest;

  const texLoader = new THREE.TextureLoader();
  const textures: THREE.Texture[] = [];
  const keep = (t: THREE.Texture): THREE.Texture => {
    textures.push(t);
    return t;
  };
  const [gltf, pack0, pack1] = await Promise.all([
    new GLTFLoader().loadAsync(`${baseUrl}/${manifest.mesh}`),
    loadTexture(texLoader, `${baseUrl}/${manifest.lightmaps.packs[0]}`, THREE.NoColorSpace, false).then(keep),
    loadTexture(texLoader, `${baseUrl}/${manifest.lightmaps.packs[1]}`, THREE.NoColorSpace, false).then(keep),
  ]);

  const uniforms = createRampLightUniforms();
  uniforms.uRampPack1.value = pack1;
  RAMP_LAYER_IDS.forEach((id, i) => {
    const layer = manifest.lightmaps.layers.find((l) => l.id === id);
    if (layer) uniforms.uRampTint.value[i].set(layer.tint[0], layer.tint[1], layer.tint[2]);
  });

  const materials = new Map<string, THREE.MeshStandardMaterial>();
  await Promise.all(
    Object.entries(manifest.materials).map(async ([name, def]) => {
      const mat = new THREE.MeshStandardMaterial({
        name,
        color: def.color ? new THREE.Color(def.color[0], def.color[1], def.color[2]) : new THREE.Color(1, 1, 1),
        roughness: def.roughness,
        metalness: def.metalness,
      });
      if (def.albedo) mat.map = keep(await loadTexture(texLoader, `${baseUrl}/${def.albedo}`, THREE.SRGBColorSpace, true));
      if (def.normal) {
        mat.normalMap = keep(await loadTexture(texLoader, `${baseUrl}/${def.normal}`, THREE.NoColorSpace, true));
        const ns = name === 'ramp_wall' ? 1.25 : 0.85;
        mat.normalScale.set(ns, -ns);
      }
      applyRampBakedLight(mat, pack0, uniforms);
      materials.set(name, mat);
    }),
  );

  const group = new THREE.Group();
  group.name = 'ramp_architecture_baked';
  group.userData = { unit: 'ramp', areaId: '3', baked: true, state: 'in work' };
  const meshes: THREE.Mesh[] = [];
  let triangles = 0;
  const stale: THREE.Material[] = [];
  gltf.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const old = mesh.material as THREE.Material;
    const mine = materials.get(old.name);
    if (mine) {
      stale.push(old);
      mesh.material = mine;
    }
    mesh.userData = { ...mesh.userData, unit: 'ramp', areaId: '3', baked: true };
    const g = mesh.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    meshes.push(mesh);
  });
  for (const m of stale) m.dispose();
  group.add(gltf.scene);
  const trapStone = gltf.scene.getObjectByName(manifest.nodes.trapStone) ?? null;
  const trapRest = trapStone ? trapStone.position.clone() : new THREE.Vector3();

  const shafts = createRampDayShafts();
  group.add(shafts.mesh);

  const entrancePortal = createRampEntranceDaylightPortal();
  group.add(entrancePortal.group);

  const heroBrazier = createRampHeroBrazier();
  group.add(heroBrazier.group);

  const setLight = (fireStrengths: readonly number[], daylightStrength: number): void => {
    const day = Number.isFinite(daylightStrength) ? Math.max(0, Math.min(1.5, daylightStrength)) : 0;
    shafts.material.opacity = RAMP_DAY_SHAFT.opacity * day;
    shafts.mesh.visible = day > 0.001;
    entrancePortal.group.visible = day > 0.01;
    entrancePortal.portalMat.opacity = Math.min(1, day);
    entrancePortal.haloMat.opacity = 0.32 * Math.min(1, day);
    const w = rampLayerWeights(manifest.lightmaps, fireStrengths, daylightStrength);
    uniforms.uRampA.value.set(w[0], w[1], w[2]);
    uniforms.uRampB.value.set(w[3], w[4], w[5]);
  };
  const setTrapPressed = (pressed01: number): void => {
    if (!trapStone) return;
    const offset = Math.max(0, Math.min(1, pressed01)) * RAMP_TRAP_STONE.pressDepthM;
    trapStone.position.set(trapRest.x, trapRest.y - offset * RAMP_SLOPE_COS, trapRest.z + offset * RAMP_SLOPE_SIN);
  };
  setLight([1, 1, 1, 1], 1);

  const dispose = (): void => {
    for (const m of meshes) m.geometry.dispose();
    for (const m of materials.values()) m.dispose();
    for (const t of textures) t.dispose();
    shafts.mesh.geometry.dispose();
    shafts.material.dispose();
    shafts.texture.dispose();
    for (const d of entrancePortal.disposables) d.dispose();
    for (const d of heroBrazier.disposables) d.dispose();
  };

  return { group, meshes, manifest, uniforms, triangles, trapStone, setLight, setTrapPressed, dispose };
}
