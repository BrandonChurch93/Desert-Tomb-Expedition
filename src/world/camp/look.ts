// Camp look, round 1 (staging in code): the outside's low sun, red rock, rippled sand and blowing sand.
// Everything here is made by seeded code at load; no file is read, nothing glows but the sun's own glare in the air.
// The recipes are the numbers in CAMP_LOOK below; `applyCampLook` lays them over the loaded Blender camp meshes.

import * as THREE from 'three';

export const CAMP_LOOK = {
  /** Camp sun shadow box (metres, in the light's own frame) and map size. */
  shadow: { halfWidthM: 17, bottomM: -6, topM: 9, nearM: 20, farM: 120, mapSize: 4096, bias: -0.0006, normalBias: 0.03 },
  /** Wind-rippled sand: world-space tile, ripple wavelength (config/look.json dust.sandDrifts.rippleScaleM). */
  sand: {
    tileM: 6.02,
    textureSize: 1024,
    rippleScaleM: 0.14,
    rippleHeightM: 0.011,
    crestTurnDeg: 62,
    colorLight: '#d6b07c',
    colorDark: '#bf9a6a',
    roughness: 0.92,
    normalScale: 1.0,
  },
  /** Layered red sandstone: colours of the beds, bed height, fissure spacing. */
  redRock: {
    colorLight: '#a8583a',
    colorDark: '#5d2a1b',
    colorPale: '#c08a62',
    bedHeightM: 1.9,
    fineBedHeightM: 0.22,
    fissureSpacingM: 5.5,
    fissureDarkening: 0.6,
    roughness: 0.94,
  },
  /** Sun glare and ray fan in the dusty air, drawn round the sun's own direction only. */
  glare: { distanceM: 150, radiusM: 105, color: '#ffe2b4', strength: 1.0, rayCount: 13 },
  /** Blowing sand low over the ground and dust at the foot of the cliffs. */
  blowingSand: {
    color: '#f2d6a2',
    streamerCount: 54,
    streamerOpacity: 0.34,
    streamerHeightM: [0.25, 0.8] as const,
    streamerLengthM: [3.0, 8.0] as const,
    cliffFootCount: 16,
    cliffFootOpacity: 0.3,
    cliffFootHeightM: [2.5, 6.0] as const,
    windDir: [-0.822, 0.57] as const,
    driftMps: 0.55,
  },
} as const;

// --- small seeded noise (plain arithmetic, the same on every machine) ---------------------------------------------

function hash2(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Value noise that repeats every `period` cells. */
function tileNoise(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const w = (i: number) => ((i % period) + period) % period;
  const a = hash2(w(x0), w(y0), seed);
  const b = hash2(w(x0 + 1), w(y0), seed);
  const c = hash2(w(x0), w(y0 + 1), seed);
  const d = hash2(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function tileFbm(u: number, v: number, basePeriod: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let p = basePeriod;
  for (let o = 0; o < 4; o++) {
    sum += amp * tileNoise(u * p, v * p, p, seed + o * 17);
    amp *= 0.5;
    p *= 2;
  }
  return sum / 0.9375;
}

function dataTexture(data: Uint8Array, size: number, colorSpace: THREE.ColorSpace): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Height of the sand in metres at (u, v) of the tile: wind ripples, grain, a few scuffs and tracks. */
export function campSandHeightM(u: number, v: number, seed: number): number {
  const s = CAMP_LOOK.sand;
  const cycles = Math.round(s.tileM / s.rippleScaleM);
  const warp = tileFbm(u, v, 3, seed + 3) * 2.6 + tileFbm(u, v, 9, seed + 5) * 0.7;
  const phase = (v * cycles + warp) * Math.PI * 2;
  // wind ripples: long gentle windward side, short steep lee side
  const saw = 0.5 + 0.5 * Math.sin(phase + 0.55 * Math.sin(phase));
  const patch = 0.35 + 0.65 * tileFbm(u, v, 4, seed + 11);
  const ripple = Math.pow(saw, 1.3) * patch;
  const grain = tileNoise(u * 256, v * 256, 256, seed + 23) - 0.5;
  const lump = tileFbm(u, v, 6, seed + 31) - 0.5;
  // scuffs and tracks: shallow oval dents with a pushed-up rim
  let dent = 0;
  for (let i = 0; i < 22; i++) {
    const cu = hash2(i, 1, seed + 41);
    const cv = hash2(i, 2, seed + 41);
    const ru = 0.016 + 0.014 * hash2(i, 3, seed + 41);
    const rv = ru * (1.6 + hash2(i, 4, seed + 41));
    let du = Math.abs(u - cu);
    let dv = Math.abs(v - cv);
    if (du > 0.5) du = 1 - du;
    if (dv > 0.5) dv = 1 - dv;
    const d = Math.sqrt((du / ru) * (du / ru) + (dv / rv) * (dv / rv));
    if (d < 1.5) {
      dent += -1.0 * Math.exp(-d * d * 2.2) + 0.45 * Math.exp(-(d - 1.05) * (d - 1.05) * 9);
    }
  }
  return s.rippleHeightM * ripple + 0.0012 * grain + 0.012 * lump + 0.014 * dent;
}

export interface CampSandTextures {
  readonly map: THREE.DataTexture;
  readonly normalMap: THREE.DataTexture;
}

/** Sand colour and tangent-space normal map from the height above (seeded, repeats without a seam). */
export function createCampSandTextures(seed: number, size: number = CAMP_LOOK.sand.textureSize): CampSandTextures {
  const s = CAMP_LOOK.sand;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      h[y * size + x] = campSandHeightM(x / size, y / size, seed);
    }
  }
  const light = new THREE.Color(s.colorLight);
  const dark = new THREE.Color(s.colorDark);
  const toByte = (lin: number) => Math.round(255 * Math.min(1, Math.max(0, lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055)));
  const albedo = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const texelM = s.tileM / size;
  for (let y = 0; y < size; y++) {
    const yu = (y + 1) % size;
    const yd = (y + size - 1) % size;
    for (let x = 0; x < size; x++) {
      const xr = (x + 1) % size;
      const xl = (x + size - 1) % size;
      const i = y * size + x;
      const dx = (h[y * size + xr] - h[y * size + xl]) / (2 * texelM);
      const dy = (h[yu * size + x] - h[yd * size + x]) / (2 * texelM);
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      normal[i * 4] = Math.round(255 * (0.5 - (0.5 * dx) / len));
      normal[i * 4 + 1] = Math.round(255 * (0.5 - (0.5 * dy) / len));
      normal[i * 4 + 2] = Math.round(255 * (0.5 + 0.5 / len));
      normal[i * 4 + 3] = 255;
      const speck = hash2(x, y, seed + 77);
      const tone = tileFbm(x / size, y / size, 5, seed + 61);
      const hi = Math.min(1, Math.max(0, h[i] / s.rippleHeightM));
      const t = Math.min(1, Math.max(0, 0.25 + 0.5 * tone + 0.3 * hi));
      const k = 0.94 + 0.12 * speck - (speck > 0.985 ? 0.35 : 0);
      albedo[i * 4] = toByte((dark.r + (light.r - dark.r) * t) * k);
      albedo[i * 4 + 1] = toByte((dark.g + (light.g - dark.g) * t) * k);
      albedo[i * 4 + 2] = toByte((dark.b + (light.b - dark.b) * t) * k);
      albedo[i * 4 + 3] = 255;
    }
  }
  return {
    map: dataTexture(albedo, size, THREE.SRGBColorSpace),
    normalMap: dataTexture(normal, size, THREE.NoColorSpace),
  };
}

/** Sand material: the seeded ripple tile laid in world x/z (the mesh's own UVs are replaced by `setWorldTileUv`). */
export function createCampSandMaterial(tex: CampSandTextures): THREE.MeshStandardMaterial {
  const s = CAMP_LOOK.sand;
  const m = new THREE.MeshStandardMaterial({
    name: 'camp_look_sand',
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(s.normalScale, s.normalScale),
    roughness: s.roughness,
    metalness: 0,
  });
  return m;
}

/** Gives a mesh UVs from its own x/z in metres, turned so the ripple crests lie across the wind. */
export function setWorldTileUv(geom: THREE.BufferGeometry, tileM: number, turnDeg: number): void {
  const pos = geom.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const c = Math.cos((turnDeg * Math.PI) / 180);
  const s = Math.sin((turnDeg * Math.PI) / 180);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv[i * 2] = (x * c + z * s) / tileM;
    uv[i * 2 + 1] = (-x * s + z * c) / tileM;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const ROCK_GLSL = /* glsl */ `
float campH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float campN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(campH(i), campH(i + vec2(1.0, 0.0)), f.x), mix(campH(i + vec2(0.0, 1.0)), campH(i + vec2(1.0, 1.0)), f.x), f.y);
}
float campF(vec2 p) { return 0.5 * campN(p) + 0.25 * campN(p * 2.03 + 7.1) + 0.125 * campN(p * 4.01 + 3.7) + 0.0625 * campN(p * 8.05 + 1.3); }
`;

/**
 * Layered red sandstone, worked out from the place of each point in the world (no UVs needed): beds of uneven
 * height that sag a little along the face, fine beds inside them, dark upright fissures, pale dust on ledges.
 */
export function createCampRedRockMaterial(normalMap: THREE.Texture | null): THREE.MeshStandardMaterial {
  const r = CAMP_LOOK.redRock;
  const m = new THREE.MeshStandardMaterial({
    name: 'camp_look_red_rock',
    color: 0xffffff,
    roughness: r.roughness,
    metalness: 0,
    normalMap: normalMap ?? null,
    normalScale: new THREE.Vector2(1.2, 1.2),
  });
  const uniforms = {
    uRockLight: { value: new THREE.Color(r.colorLight) },
    uRockDark: { value: new THREE.Color(r.colorDark) },
    uRockPale: { value: new THREE.Color(r.colorPale) },
    uRockBeds: { value: new THREE.Vector4(r.bedHeightM, r.fineBedHeightM, r.fissureSpacingM, r.fissureDarkening) },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCampWorld;\nvarying vec3 vCampWorldN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvCampWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCampWorldN = normalize(mat3(modelMatrix) * normal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vCampWorld;\nvarying vec3 vCampWorldN;\nuniform vec3 uRockLight; uniform vec3 uRockDark; uniform vec3 uRockPale; uniform vec4 uRockBeds;\n${ROCK_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 p = vCampWorld;
          float along = dot(p.xz, vec2(0.83, 0.56));
          float sag = (campF(vec2(along * 0.06, 3.0)) - 0.5) * 3.2 + (campF(p.xz * 0.35) - 0.5) * 0.5;
          float y = p.y + sag;
          float bed = campN(vec2(y / uRockBeds.x, 11.0));
          float bedEdge = smoothstep(0.0, 0.18, abs(fract(y / uRockBeds.x) - 0.5) * 2.0 - 0.72);
          float fine = campN(vec2(y / uRockBeds.y, along * 0.05));
          float blotch = campF(vec2(along * 0.11, y * 0.16));
          float t = clamp(0.15 + 0.55 * bed + 0.25 * fine + 0.3 * (blotch - 0.5), 0.0, 1.0);
          vec3 rock = mix(uRockDark, uRockLight, t);
          rock *= 1.0 - 0.45 * bedEdge;
          float fis = campF(vec2(along / uRockBeds.z, y * 0.035 + 5.0));
          float fissure = smoothstep(0.55, 0.72, fis) * (0.6 + 0.4 * campN(vec2(along * 1.7, y * 0.2)));
          rock *= 1.0 - uRockBeds.w * fissure;
          float ledge = smoothstep(0.35, 0.8, vCampWorldN.y) * (0.5 + 0.5 * campN(p.xz * 0.9));
          rock = mix(rock, uRockPale, 0.55 * ledge);
          float foot = 1.0 - smoothstep(-1.2, 2.2, p.y);
          rock = mix(rock, uRockPale, 0.35 * foot);
          diffuseColor.rgb = rock;
        }`,
      );
  };
  m.customProgramCacheKey = () => 'camp_look_red_rock_v1';
  return m;
}

/** The sun's glare and fan of rays in the dusty air: one sheet far off in the sun's own direction, added to the picture. */
export function createCampSunGlare(sunDir: THREE.Vector3, centre: THREE.Vector3): THREE.Mesh {
  const g = CAMP_LOOK.glare;
  const mat = new THREE.ShaderMaterial({
    name: 'camp_look_sun_glare',
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(g.color) },
      uStrength: { value: g.strength },
      uRays: { value: g.rayCount },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform vec3 uColor; uniform float uStrength; uniform float uRays;
      float h1(float x) { return fract(sin(x * 91.3458) * 47453.5453); }
      float n1(float x) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
      void main() {
        vec2 d = (vUv - 0.5) * 2.0;
        float r = length(d);
        if (r >= 1.0) discard;
        float a = atan(d.y, d.x);
        float fall = (1.0 - r) * (1.0 - r);
        float core = 6.0 * exp(-r * r * 2600.0) + 1.6 * exp(-r * 26.0);
        float halo = 0.75 * exp(-r * 6.5) + 0.16 * fall;
        float ray = pow(n1(a * uRays / 6.2832 * 2.0 + 3.0), 2.2) * 0.75 + pow(n1(a * uRays * 2.7 / 6.2832 * 2.0 + 9.0), 3.0) * 0.4;
        float rays = ray * fall * smoothstep(0.015, 0.12, r) * 0.55;
        float v = (core + halo + rays) * uStrength;
        gl_FragColor = vec4(uColor * v, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(g.radiusM * 2, g.radiusM * 2), mat);
  mesh.name = 'camp_look_sun_glare';
  mesh.position.copy(centre).addScaledVector(sunDir, g.distanceM);
  mesh.lookAt(centre);
  mesh.renderOrder = 900;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function softStreakTexture(seed: number): THREE.DataTexture {
  const w = 256;
  const data = new Uint8Array(w * w * 4);
  for (let y = 0; y < w; y++) {
    const v = y / w;
    // thick at the ground, thinning upward; soft at both ends
    const up = Math.pow(1 - v, 1.6) * Math.min(1, v / 0.1);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const ends = Math.min(1, u / 0.25) * Math.min(1, (1 - u) / 0.25);
      const streak = tileFbm(u * 0.5, v * 2.0, 4, seed + 5);
      const wisps = tileFbm(u, v * 4.0, 8, seed + 9);
      const a = Math.min(1, Math.max(0, up * ends * ends * (0.25 + 1.1 * streak * wisps * 2.0)));
      const i = (y * w + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(255 * a);
    }
  }
  const tex = new THREE.DataTexture(data, w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export interface CampBlowingSand {
  readonly streamers: THREE.Mesh;
  readonly cliffFoot: THREE.Mesh;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
}

/**
 * Blowing sand: low streamers standing along the wind round the camp, and taller, fainter dust at the cliff foot.
 * Sheets are bright toward the sun and dim away from it (colour per vertex), so the dust reads as lit, not as fog.
 */
export function createCampBlowingSand(seed: number, floorY: number, sunDirXZ: readonly [number, number]): CampBlowingSand {
  const b = CAMP_LOOK.blowingSand;
  const tex = softStreakTexture(seed);
  let n = 0;
  const rnd = () => hash2(n++, 7, seed + 101);
  const range = (a: number, c: number) => a + (c - a) * rnd();
  const col = new THREE.Color(b.color);

  const build = (
    count: number,
    place: () => { x: number; z: number; len: number; h: number; yaw: number; bright: number },
  ): THREE.BufferGeometry => {
    const pos: number[] = [];
    const uv: number[] = [];
    const colr: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < count; i++) {
      const q = place();
      const dx = Math.cos(q.yaw) * q.len * 0.5;
      const dz = Math.sin(q.yaw) * q.len * 0.5;
      const base = pos.length / 3;
      const y0 = floorY - 0.06;
      pos.push(q.x - dx, y0, q.z - dz, q.x + dx, y0, q.z + dz, q.x + dx, y0 + q.h, q.z + dz, q.x - dx, y0 + q.h, q.z - dz);
      const flip = rnd() < 0.5;
      uv.push(flip ? 1 : 0, 0, flip ? 0 : 1, 0, flip ? 0 : 1, 1, flip ? 1 : 0, 1);
      for (let k = 0; k < 4; k++) colr.push(col.r * q.bright, col.g * q.bright, col.b * q.bright);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx);
    return g;
  };

  const windYaw = Math.atan2(b.windDir[1], b.windDir[0]);
  // brighter where the sheet lies toward the sun from the camp's middle
  const towardSun = (x: number, z: number) => {
    const d = ((x - 21) * sunDirXZ[0] + (z - 51) * sunDirXZ[1]) / 20;
    return 0.62 + 0.38 * Math.min(1, Math.max(0, 0.5 + 0.5 * d));
  };

  const streamGeom = build(b.streamerCount, () => {
    const x = range(6, 34);
    const z = range(36, 57.5);
    return {
      x,
      z,
      len: range(b.streamerLengthM[0], b.streamerLengthM[1]),
      h: range(b.streamerHeightM[0], b.streamerHeightM[1]),
      yaw: windYaw + range(-0.22, 0.22),
      bright: towardSun(x, z),
    };
  });
  const footGeom = build(b.cliffFootCount, () => {
    const s = rnd();
    // along the foot of the cliff face at the mouth (the face runs at about 35 degrees)
    const x = -8 + s * 40 + range(-1.5, 1.5);
    const z = 37.5 - s * 9 + range(0, 5);
    return {
      x,
      z,
      len: range(12, 22),
      h: range(b.cliffFootHeightM[0], b.cliffFootHeightM[1]),
      yaw: -0.25 + range(-0.2, 0.2),
      bright: towardSun(x, z),
    };
  });

  const mk = (name: string, opacity: number) =>
    new THREE.MeshBasicMaterial({
      name,
      map: tex,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
  const streamMat = mk('camp_look_blowing_sand', b.streamerOpacity);
  const footMat = mk('camp_look_cliff_foot_dust', b.cliffFootOpacity);
  const streamers = new THREE.Mesh(streamGeom, streamMat);
  streamers.name = 'camp_look_blowing_sand';
  streamers.renderOrder = 20;
  const cliffFoot = new THREE.Mesh(footGeom, footMat);
  cliffFoot.name = 'camp_look_cliff_foot_dust';
  cliffFoot.renderOrder = 10;
  for (const m of [streamers, cliffFoot]) {
    m.castShadow = false;
    m.receiveShadow = false;
    m.frustumCulled = false;
  }
  const span = 5.0;
  const update = (t: number): void => {
    const safeT = Number.isFinite(t) ? t : 0;
    const d = (((safeT * b.driftMps) % span) + span) % span;
    streamers.position.set(b.windDir[0] * (d - span * 0.5), 0, b.windDir[1] * (d - span * 0.5));
    cliffFoot.position.set(b.windDir[0] * (d - span * 0.5) * 0.3, 0, 0);
  };
  update(0);
  return {
    streamers,
    cliffFoot,
    update,
    dispose: () => {
      streamGeom.dispose();
      footGeom.dispose();
      streamMat.dispose();
      footMat.dispose();
      tex.dispose();
    },
  };
}
