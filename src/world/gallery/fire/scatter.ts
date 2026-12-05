// The hall's dusty air, lit by the torches that burn (Area 7, The gallery of kings; round 19).
//
// One density for the whole hall and no object that carries a glow by itself: along each camera ray the air is
// sampled on planes across the hall, and at each sample the light of every lit torch that reaches that point is
// added, with the shadows of the torch's own bowl, the beams, the pillars and their capitals, the plinths and the
// kings cut into it. The planes are only where the air is sampled: each sample of a frame shifts them along the
// hall (and each pixel shifts its own sample along its ray), so over the film tier's samples the air is stepped
// through sixteen times as finely as one sample steps it. The hall's own depth buffer ends each ray at the stone.
//
// The density is thin everywhere, thicker low over the floor in the middle of the hall and round the falling sand,
// and drifts as slow noise. Pure function of (tick, seed, lit torches): no Math.random, no wall clock, and no
// light at all where no torch burns.

import * as THREE from 'three';
import { GALLERY_AREA_ID, GALLERY_BOUNDS, GALLERY_SAND_CONE, GALLERY_TORCHES, GALLERY_UNIT } from '../spec';
import type { TorchFireState } from './flicker';

/** The numbers of the lit air. */
export const GALLERY_SCATTER = {
  /** Where the air is sampled along the hall: from (nearest the entrance) and to (towards the dark end), world z. */
  fromZ: -73.0,
  toZ: -91.0,
  /** Planes a sample of a frame at the film and preview tiers, and at the live (rough) tier. */
  slicesFilm: 13,
  slicesLive: 14,
  /** Shadow steps towards a torch through the rows of kings, film and preview, and live (0: only bowl and beam). */
  rowStepsFilm: 5,
  rowStepsLive: 0,
  /** Colour of the firelight in the dust (linear), and the gain on it. */
  color: [1.0, 0.47, 0.14] as readonly [number, number, number],
  gain: 1.15,
  /** Density: everywhere, low over the floor (and that layer's height, m), round the sand mound, in the sand's fall. */
  base: 0.019,
  low: 2.6,
  // round 28A: 0.42 -> 0.24: LOOK's haze is a low dust at the far floor, not a bank across the hall
  lowHeightM: 0.24,
  mound: 0.004,
  fall: 0.03,
  /** How strongly the dust scatters forward (0 even, towards 1 forward only). */
  forward: 0.3,
  /** The share of a flame's light that leaves as rays slanting down and in towards the aisle (0 even). */
  rim: 0.82,
  /** A torch's light in the dusty air is taken up on its way and gone at this distance (m). */
  reachM: 5.0,
  /** The rays: how much brighter than the even light a ray's middle is, and how far from its flame it is spent (m). */
  // round 28A: 34 -> 17 (the rays across the dark aisle: LOOK's mean L* 9.9, ours 18.0)
  rayGain: 34.0,
  rayLengthM: 5.2,
  /** The rays' slant below level, as a tangent. LOOK's left rays 51.2 degrees, right rays 42.7 (measured); the
   *  tangents of those. Ours, drawn at 49.0 and 41.3, measured 43.8 (weak) and 40.0 by the same rule. */
  raySlantLeft: 1.244,
  raySlantRight: 0.923,
} as const;

const VERT = /* glsl */ `
  attribute float aSlice;
  uniform float uZ0;
  uniform float uStep;
  uniform float uJit;
  uniform vec4 uHall; // half width, floor y, ceiling y, unused
  varying vec3 vP;
  void main() {
    float z = uZ0 - (aSlice + uJit) * uStep;
    vP = vec3(position.x * uHall.x, mix(uHall.y, uHall.z, position.y * 0.5 + 0.5), z);
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;

const FRAG = /* glsl */ `
  #define ROW_STEPS __ROW_STEPS__
  uniform vec3 uTorch[16];
  uniform float uInt[16];
  uniform int uCount;
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uStep;
  uniform float uJit;
  uniform float uGain;
  uniform vec3 uColor;
  uniform vec4 uDens;  // base, low, low height, mound
  uniform vec4 uShape; // fall, forward, rim, reach
  uniform vec3 uCone;
  uniform vec4 uRay; // gain of the rays, their length (m), their slant (tangent below level) left and right
  varying vec3 vP;

  float h31(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y);
    float b = mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y);
    return mix(a, b, f.z);
  }

  // 1 inside stone or gold along the rows: plinths, kings, pillars with their capitals, the beams over them
  float solid(vec3 q) {
    float ax = abs(q.x);
    if (ax < 2.6) return 0.0;
    if (q.y > 2.0 && ax > 2.0) return 1.0;
    float inRow = step(q.z, -73.0) * step(-101.8, q.z);
    float zk = mod(q.z + 75.4 + 1.75, 3.5) - 1.75;
    float zp = mod(q.z + 73.85 + 1.75, 3.5) - 1.75;
    if (q.y < -2.8) return inRow * step(2.65, ax) * step(abs(zk), 0.6);
    // a king: a standing figure 0.8 across and 1.0 along the hall, narrower at the head
    float wide = mix(1.0, 0.55, smoothstep(-0.3, 0.6, q.y));
    vec2 e = vec2((ax - 3.85) / (0.38 * wide), zk / (0.45 * wide));
    float king = step(dot(e, e), 1.0) * step(q.y, 0.65);
    float pr = mix(0.45, 0.95, smoothstep(1.0, 2.0, q.y));
    vec2 c = vec2(ax - 3.95, zp);
    float pillar = step(dot(c, c), pr * pr);
    return inRow * max(king, pillar);
  }

  float tri(float x) {
    float f = abs(fract(x) - 0.5) * 2.0;
    return f * f * (3.0 - 2.0 * f);
  }

  void main() {
    vec3 toEye = cameraPosition - vP;
    float eyeDist = length(toEye);
    vec3 v = toEye / max(eyeDist, 1e-4);
    // this pixel's own shift of its sample along its ray, different in every sample of the frame
    // (an even pattern over the picture, the same in every sample: with the planes' own shift the samples of a
    // frame then step each pixel's ray evenly, and no grain is left standing in the air)
    #if ROW_STEPS > 0
    float dth = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    #else
    float dth = 0.5; // the live tier draws one sample: no shift, the planes stand where they are
    #endif
    float ds = uStep / max(abs(v.z), 0.25);
    // round 22A: the shift runs away from the eye only. Shifted both ways, a pixel whose shift ran towards the eye
    // lost the last half step of its ray before the stone (its plane lay behind the stone and was not drawn), and
    // the thin dust on the floor showed the pixels' own pattern
    vec3 P = vP - v * (dth * ds);
    if (abs(P.x) > 4.38 || P.y < -3.5 || P.y > 3.0) discard;

    // --- the dust: one density for the whole hall ---
    float t = uTimeS * 0.05;
    float h = P.y + 3.5;
    float n = vnoise(P * vec3(0.6, 1.0, 0.45) + vec3(t, -0.4 * t, 0.6 * t) + uSeed);
    // round 21: the low dust lies as a bank over the far half of the lit floor and thins towards the entrance
    // round 24A: it thins sooner towards the entrance than towards the dark end
    // round 26A: the low gold haze lies from the third pair of fires on, towards the dark end
    // round 31A (the lead: LOOK has a warm dusty glow in the middle of the aisle): the bank stands a pace and a half
    // nearer and reaches further towards the entrance, no further towards the dark end
    float zm = (P.z + 82.0) / (P.z > -82.0 ? 3.0 : 2.0);
    float midZ = 1.0 / (1.0 + zm * zm * zm * zm);
    // round 24A: the dust billows up from the floor in clumps a pace or two across, each to its own height
    float b1 = vnoise(vec3(P.x * 0.85, 1.7, P.z * 0.62) + vec3(0.3 * t, 0.0, 0.2 * t) + uSeed * 0.7);
    float b2 = vnoise(P * vec3(1.9, 1.7, 1.4) + vec3(-0.5 * t, 0.6 * t, 0.3 * t) + uSeed * 2.3);
    float billow = smoothstep(0.3, 0.78, b1 + 0.4 * (b2 - 0.5));
    // thin everywhere, a little thicker towards the floor
    float thin = uDens.x * (0.4 + 0.6 / (1.0 + 0.6 * h));
    // the layer low over the floor: even across the aisle, its top rising and falling a little with the slow noise
    float lowH = uDens.z * (0.3 + 1.3 * billow * billow);
    float ax0 = abs(P.x);
    float low = uDens.y * exp(-h / lowH) * (0.04 + midZ) * (0.4 + 1.1 * billow) * (0.65 + 0.35 * smoothstep(0.3, 2.0, ax0)) * (1.0 - 0.7 * smoothstep(3.0, 4.3, ax0));
    // round the sand mound, and in the sand's fall
    vec2 rc = P.xz - uCone.xz;
    float r2c = dot(rc, rc);
    float mq = 1.0 + r2c / 2.2;
    float mound = uDens.w / (mq * mq) * exp(-h / 0.34);
    float fq = 1.0 + r2c / 0.04;
    float fall = uShape.x / (fq * fq) * smoothstep(-3.5, -2.0, P.y);
    // the low dust lies in soft heaps, not as an even sheet
    float n2 = vnoise(P * vec3(1.7, 2.4, 1.3) + vec3(-0.7 * t, 0.3 * t, t) + uSeed * 1.7);
    float densAir = (thin + fall) * (0.55 + 0.9 * n);
    float densLow = (low + mound) * (0.2 + 0.9 * n + 0.9 * n2 * n2);

    // --- the light of each lit torch that reaches this point ---
    float g = uShape.y;
    float gg = 1.0 + g * g;
    float light = 0.0;
    float lightEven = 0.0;
    for (int i = 0; i < 16; i++) {
      if (i >= uCount) break;
      vec3 T = uTorch[i];
      vec3 d = P - T;
      float r2 = dot(d, d);
      // (the low bank takes a fire's light further than a ray carries: to 7.5 m)
      if (r2 >= 81.0) continue;
      float ir = inversesqrt(max(r2, 1e-4));
      vec3 l = d * ir;
      // the dusty air itself takes the light on its way: it is gone at the reach
      float reach = max(0.0, 1.0 - r2 * ir / uShape.w);
      float reachLow = 1.0 - r2 * ir / 7.5;
      // the torch's own bowl: no light straight down from the flame; its pillar: none out towards the wall
      float inward = -l.x * sign(T.x);
      float bowl = smoothstep(-0.95, -0.78, l.y);
      float vis = bowl * smoothstep(-0.55, -0.1, inward);
      // the beam over the row: a point up between the beams sees the flame only under the beam's inner edge
      if (P.y > 1.6) {
        float sx = sign(T.x) * 2.0;
        float tb = (sx - P.x) / (T.x - P.x);
        float yb = P.y + (T.y - P.y) * tb;
        vis *= (tb > 0.0 && tb < 1.0) ? smoothstep(2.1, 1.85, yb) : 1.0;
      }
      #if ROW_STEPS > 0
      // the rows: step from this point towards the flame through the part of the way that lies among the stone
      if (ax0 > 2.6 && vis > 0.0) {
        float tEnd = 0.94;
        if (P.x * T.x < 0.0) tEnd = min(tEnd, (ax0 - 2.6) / max(abs(T.x - P.x), 1e-3));
        float open = 1.0;
        for (int k = 0; k < ROW_STEPS; k++) {
          float tk = tEnd * (float(k) + fract(dth + uJit * 3.0 + float(k) * 0.618)) / float(ROW_STEPS);
          open *= 1.0 - solid(P - d * tk);
        }
        vis *= open;
      }
      #endif
      // a flame is no even lamp: between its tongues and over the rim of its bowl the light leaves in rays.
      // They are set by direction alone (no stone makes them): a few rays down and in towards the aisle, thin
      // along the hall, so from any place in the aisle each shows as a shaft slanting down from the flame
      // round 25A: broad soft shafts, all of one slant (LOOK's, measured: 51 degrees below level on the left, 43 on
      // the right), that fall from the fires' height on both sides down and in towards the aisle. They are set
      // side by side across their slant (not spread from a point as a fan), strongest high by their fire, and are
      // spent in the low dust before the middle of the hall, so the two sides never meet. They show where the dust
      // hangs: deeper in the hall than the first fires
      float fi = float(i);
      float sgn = sign(T.x);
      float slant = sgn < 0.0 ? uRay.z : uRay.w;
      float inwardM = (T.x - P.x) * sgn;
      float dropM = T.y - P.y;
      // round 26A: a broad soft fan from each fire, down and in to the floor on its own side: set by the angle below
      // level about LOOK's slant, wide along the hall, its rays soft bands in the fan (not thin lines), and it ends
      // at the floor short of the middle of the aisle, so the two sides never cross
      float ang = atan(dropM, max(inwardM, 1e-3));
      // round 27A (the lead's note of 05:48): thin, dusty, uneven rays, no wedge with ruled edges: the fan is narrower,
      // its edge wanders with the drifting dust, and inside it the light stands in thin streaks of uneven strength
      float da = ang - atan(slant) + 0.16 * (n - 0.5);
      float rr = r2 * ir;
      // round 32A (the lead: strong hard fans; LOOK's are few soft slanted shafts): broad soft bands in the sheaf, not
      // thin streaks, and every fire's sheaf its own strength, so a few stand out and the rest are faint
      float s1 = (0.45 + 0.55 * (0.6 * tri(ang * 5.0 + fi * 0.37 + 0.004 * uTimeS) + 0.4 * tri(ang * 8.0 - fi * 0.61 - 0.003 * uTimeS))) * (0.55 + 0.9 * n2) * (0.3 + 0.7 * fract(fi * 0.618 + 0.35));
      float sheaf = exp(-da * da / 0.08) * step(0.0, inwardM) * exp(-d.z * d.z / 0.85);
      float spent = smoothstep(uRay.y, 0.45 * uRay.y, rr);
      float hang = mix(0.85, 1.0, smoothstep(-78.5, -82.5, P.z)) * smoothstep(0.25, 0.95, P.x * sgn);
      // (a shaft does not fall off as the even light does: it keeps its strength and is spent along its length)
      // (the left sheaf falls steeper and passes behind the leaning king: lifted to show as the right one does)
      // (the bowl's shade is not laid on a shaft: the left shafts fall steeper than the bowl's rim lets the even light)
      float shaft = (sgn < 0.0 ? 1.5 : 1.0) * sheaf / max(bowl, 0.3) * s1 * smoothstep(-0.3, 0.2, dropM) * smoothstep(0.3, 0.9, rr) * spent * hang * mix(1.0, 0.3, smoothstep(0.8, 2.6, dropM)) * 0.6 * (r2 + 0.8) / ((1.0 + 0.35 * r2) * max(reach, 0.3));
      // round 20: close round a flame the air is lit all round (the glow round a fire is dust, not bloom)
      // round 22A: no round flat disc about a flame: the lit dust by a fire is uneven, drawn up over the flame with
      // its heat and gone within a hand's reach to the sides
      float hy = d.y - 0.3;
      float hr2 = d.x * d.x + d.z * d.z + 0.4 * hy * hy;
      float halo = 0.2 * exp(-hr2 / 0.16) * (0.25 + 1.5 * n * n2);
      float rim = (1.0 - uShape.z) + uShape.z * (uRay.x * shaft + halo);
      // forward scatter: brightest where the eye looks towards the flame through the dust
      float x = gg - 2.0 * g * dot(l, v);
      float phase = (1.0 - g * g) * inversesqrt(x) / x;
      float reached = uInt[i] * vis * phase * reach / (r2 + 0.8);
      light += reached * rim;
      // the haze low over the floor takes a fire's light from every side, not as rays
      lightEven += uInt[i] * vis * phase * reachLow / (r2 + 0.8) * 1.1;
    }
    float air = light * densAir * ds * uGain;
    // (the rays feed it only a little: where one meets the floor the haze brightens, it does not stand as a wedge)
    float haze = (lightEven + 0.04 * light) * densLow * ds * uGain;
    if (air + haze < 2e-5) discard;
    // the low haze is sand in the air: a little paler than the amber of the rays (round 25A: warmer than it was)
    gl_FragColor = vec4(uColor * air + mix(uColor, vec3(1.0, 0.56, 0.22), 0.9) * haze, 1.0);
  }
`;

export interface GalleryScatterRig {
  readonly mesh: THREE.Mesh;
  /** The lit torches' flames feed the air: none lit, the mesh is not drawn. */
  readonly update: (states: readonly TorchFireState[], tick: number) => void;
  /** 'rough' is the live tier (more planes, one sample, no shadows of the rows); the others step finely. */
  readonly setTier: (tier: string) => void;
  /** Planes a sample of a frame as now set. */
  readonly slices: () => number;
  readonly dispose: () => void;
}

/** The whole hall's air as one mesh: planes across the hall that sample it, lit by the torches that burn. */
export function createGalleryScatter(seed: number): GalleryScatterRig {
  const S = GALLERY_SCATTER;
  const maxSlices = Math.max(S.slicesFilm, S.slicesLive);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const sliceIdx = new Float32Array(maxSlices);
  for (let i = 0; i < maxSlices; i++) sliceIdx[i] = i;
  geo.setAttribute('aSlice', new THREE.InstancedBufferAttribute(sliceIdx, 1));
  geo.instanceCount = S.slicesFilm;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.25, (S.fromZ + S.toZ) / 2), 14);

  const torchPos = GALLERY_TORCHES.map(() => new THREE.Vector3());
  const torchInt = new Array<number>(16).fill(0);
  const uniforms = {
    uTorch: { value: torchPos },
    uInt: { value: torchInt },
    uCount: { value: 0 },
    uTimeS: { value: 0 },
    uSeed: { value: (seed % 1000) * 0.137 + 2.71 },
    uZ0: { value: S.fromZ },
    uStep: { value: (S.fromZ - S.toZ) / S.slicesFilm },
    uJit: { value: 0.5 },
    uGain: { value: S.gain },
    uColor: { value: new THREE.Vector3(S.color[0], S.color[1], S.color[2]) },
    uDens: { value: new THREE.Vector4(S.base, S.low, S.lowHeightM, S.mound) },
    uShape: { value: new THREE.Vector4(S.fall, S.forward, S.rim, S.reachM) },
    uRay: { value: new THREE.Vector4(S.rayGain, S.rayLengthM, S.raySlantLeft, S.raySlantRight) },
    uCone: { value: new THREE.Vector3(GALLERY_SAND_CONE.centre[0], GALLERY_SAND_CONE.centre[1], GALLERY_SAND_CONE.centre[2]) },
    uHall: { value: new THREE.Vector4(4.4, GALLERY_BOUNDS.floorLevel, 3.0, 0) },
  };
  const make = (rowSteps: number): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG.replace('__ROW_STEPS__', String(rowSteps)),
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
  const filmMat = make(S.rowStepsFilm);
  const liveMat = make(S.rowStepsLive);

  const mesh = new THREE.Mesh(geo, filmMat);
  mesh.name = 'gallery_lit_air_scatter';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  mesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, part: 'lit_air', state: 'in work' };
  // each sample of a frame steps the air at its own shift: the sampler's pixel offset is spread evenly over the
  // samples of a frame, so it serves as the shift (one sample: the middle)
  mesh.onBeforeRender = (_r, _s, camera) => {
    const view = (camera as THREE.PerspectiveCamera).view;
    const off = view && view.enabled ? view.offsetX + 0.5 : 0.5;
    uniforms.uJit.value = off - Math.floor(off);
    (mesh.material as THREE.ShaderMaterial).uniformsNeedUpdate = true;
  };

  let slices: number = S.slicesFilm;
  const setTier = (tier: string): void => {
    const live = tier === 'rough';
    slices = live ? S.slicesLive : S.slicesFilm;
    geo.instanceCount = slices;
    uniforms.uStep.value = (S.fromZ - S.toZ) / slices;
    mesh.material = live ? liveMat : filmMat;
  };

  const update = (states: readonly TorchFireState[], tick: number): void => {
    uniforms.uTimeS.value = tick / 60;
    let count = 0;
    for (let i = 0; i < GALLERY_TORCHES.length; i++) {
      const flk = states[i]?.flicker ?? 0;
      if (flk <= 0.002) continue;
      const f = GALLERY_TORCHES[i].firePoint;
      torchPos[count].set(f[0], f[1] + 0.12, f[2]);
      torchInt[count] = flk;
      count++;
    }
    for (let i = count; i < 16; i++) torchInt[i] = 0;
    uniforms.uCount.value = count;
    mesh.visible = count > 0;
  };

  return {
    mesh,
    update,
    setTier,
    slices: () => slices,
    dispose: () => {
      geo.dispose();
      filmMat.dispose();
      liveMat.dispose();
    },
  };
}
