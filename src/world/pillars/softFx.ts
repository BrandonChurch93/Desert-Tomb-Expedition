// Soft effect materials for Area 4 (The hall of pillars): trough flame plumes and the dusty light shafts.
// Drawn in code as a pure function of (time, place): no film, no texture, no cone and no hard tube.

import * as THREE from 'three';

/** Fire plume drawn on two crossed upright cards: a wide one along the trough and a narrow one across it. */
const PLUME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vPhase;
  varying float vInstHeight;
  varying float vLeanDir;

  void main() {
    vUv = uv;
    #ifdef USE_INSTANCING
      mat4 inst = instanceMatrix;
    #else
      mat4 inst = mat4(1.0);
    #endif
    vec4 origin = modelMatrix * inst * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(inst[0].xyz);
    float sy = length(inst[1].xyz);
    // The cards keep to the trough's line: the instance turn is left out on purpose
    vec3 wp = origin.xyz + vec3(position.x * sx, position.y * sy, position.z * sx);
    float phase = fract(sin(dot(origin.xz, vec2(12.9898, 78.233))) * 43758.5453) * 40.0 + step(1e-4, abs(position.z)) * 7.3;
    vPhase = phase;
    vInstHeight = 0.66 + 0.48 * fract(phase * 0.37);
    vLeanDir = (fract(phase * 0.23) - 0.5) * 0.34;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`;

const PLUME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uTongues;
  uniform float uHeightScale;
  varying vec2 vUv;
  varying float vPhase;
  varying float vInstHeight;
  varying float vLeanDir;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise1(float x, float yConst) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(hash(vec2(i, yConst)), hash(vec2(i + 1.0, yConst)), u);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm3(vec2 p) {
    const mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    float s = 0.54 * vnoise(p);
    vec2 p2 = rot * p * 2.18 + vec2(17.3, 9.1);
    s += 0.31 * vnoise(p2);
    vec2 p3 = rot * p2 * 2.12 + vec2(5.7, 13.4);
    s += 0.15 * vnoise(p3);
    return s;
  }

  void main() {
    float x = (vUv.x - 0.5) * 2.0;
    float y = vUv.y;
    float side = 1.0 - smoothstep(0.32, 0.98, abs(x));
    if (side < 0.01 || y < 0.004 || y > 0.97) discard;
    float t = uTime * 1.35;

    // Faint rising ember sparks drifting above the flame tips (only compute sqrt on the 8% cells that hold a spark)
    float spark = 0.0;
    if (y > 0.28 && y < 0.95) {
      vec2 sparkCell = vec2((vUv.x + vLeanDir * y * 0.5) * 14.0 + vPhase, y * 11.0 - t * 1.45);
      vec2 sId = floor(sparkCell);
      float sRnd = hash(sId + vec2(vPhase * 0.13, 3.7));
      if (sRnd > 0.92) {
        vec2 sF = fract(sparkCell) - 0.5;
        vec2 sOff = sF - vec2((sRnd - 0.5) * 0.45, (fract(sRnd * 17.3) - 0.5) * 0.45);
        float sDistSq = dot(sOff, sOff);
        if (sDistSq < 0.0256) {
          spark = (1.0 - smoothstep(0.05, 0.16, sqrt(sDistSq)))
            * smoothstep(0.28, 0.52, y) * (1.0 - smoothstep(0.76, 0.95, y)) * side;
        }
      }
    }

    // Fast upper-bound early-out BEFORE curl/crest/body noise on empty upper air pixels
    float instH = vInstHeight * uHeightScale;
    if (side * 0.96 * instH - y < -0.32) {
      if (spark < 0.008) discard;
      gl_FragColor = vec4(1.0, 0.78, 0.32, spark * 0.55);
      return;
    }

    vec2 q = vec2(vUv.x * uTongues + vPhase, y * 1.6 - t);
    // The fire leans and curls wildly as it rises, varying per instance down the trough
    float curl = ((vnoise(q * 0.95 + vec2(0.0, vPhase)) - 0.5) * 0.68 + vLeanDir) * y;
    float uC = (vUv.x + curl) * uTongues;
    // Wilder per-card height variation: tall surging tongues separated by deep clefts (1D crest noise)
    float c1 = vnoise1(uC * 1.25 + vPhase * 1.7, floor(t * 0.55));
    float c2 = vnoise1(uC * 3.15 - vPhase * 0.9, floor(t * 0.96));
    float tl = clamp(c1 * 0.54 + c2 * 0.46, 0.0, 1.0);
    float tongueLobe = tl * (0.45 + 0.55 * tl);
    float crest = (0.09 + 0.88 * tongueLobe) * instH;

    // Early-out above the actual flame crest: skip body fbm on empty upper air pixels
    float maxBody = side * crest - y;
    if (maxBody < -0.32) {
      if (spark < 0.008) discard;
      gl_FragColor = vec4(1.0, 0.78, 0.32, spark * 0.55);
      return;
    }

    float n1 = fbm3(vec2(uC * 2.05 + vPhase, y * 3.15 - t * 1.9));
    float rib = smoothstep(0.24, 0.78, n1);
    float body = maxBody + (n1 - 0.48) * 0.54;
    // Soft feathered flame silhouette & wispy tip dissipation (no hard stair-stepped edges at close range)
    float edgeFeather = smoothstep(-0.02, 0.30, body);
    float tipSoft = 1.0 - smoothstep(0.58, 0.96, y) * 0.42;
    float alpha = (edgeFeather * (0.42 + 0.58 * edgeFeather)) * smoothstep(0.0, 0.075, y) * side * tipSoft * (0.62 + 0.38 * rib);

    float totalAlpha = max(alpha * uOpacity, spark * 0.55);
    if (totalAlpha < 0.004) discard;
    // Hot white-gold tongue spines transitioning cleanly to deep orange body and ember-vermilion tips
    float baseHeat = (1.0 - smoothstep(0.05, 0.34, y)) * smoothstep(0.04, 0.24, body) * (0.42 + 0.58 * rib) * 0.48;
    float heat = clamp(body * 1.92 + baseHeat + (rib - 0.42) * 0.34, 0.0, 1.0);
    vec3 col = mix(uColorTip, uColorMid, smoothstep(0.0, 0.36, heat));
    col = mix(col, uColorCore, smoothstep(0.34, 0.82, heat));
    col = mix(col, vec3(1.0, 0.76, 0.28), clamp(spark * 1.5, 0.0, 1.0));
    gl_FragColor = vec4(col, totalAlpha);
  }
`;

export interface PlumeOptions {
  readonly name: string;
  readonly core: number;
  readonly mid: number;
  readonly tip: number;
  readonly opacity: number;
  /** How many tongues of fire stand across one card. */
  readonly tongues: number;
  /** Optional vertical crest scale (defaults to 1.0). */
  readonly heightScale?: number;
}

export function createPlumeMaterial(o: PlumeOptions): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: o.name,
    vertexShader: PLUME_VERTEX,
    fragmentShader: PLUME_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uColorCore: { value: new THREE.Color(o.core) },
      uColorMid: { value: new THREE.Color(o.mid) },
      uColorTip: { value: new THREE.Color(o.tip) },
      uOpacity: { value: o.opacity },
      uTongues: { value: o.tongues },
      uHeightScale: { value: o.heightScale ?? 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Two crossed upright cards for one plume: `across` wide over the trough's width (x) and `along` wide down its
 * length (z). The foot sits `foot` below the instance origin.
 */
export function createPlumeCardGeometry(across: number, along: number, height: number, foot: number): THREE.BufferGeometry {
  const y0 = -foot;
  const y1 = height - foot;
  const a = across / 2;
  const b = along / 2;
  const g = new THREE.BufferGeometry();
  // prettier-ignore
  const pos = new Float32Array([
    -a, y0, 0,  a, y0, 0,  a, y1, 0,  -a, y1, 0,
    0, y0, -b,  0, y0, b,  0, y1, b,  0, y1, -b,
  ]);
  // prettier-ignore
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]);
  // prettier-ignore
  const nor = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return g;
}

/** Light in dusty air: bright where the eye looks through the thick middle, fading to nothing at the rim. */
const SHAFT_VERTEX = /* glsl */ `
  uniform float uFadeLowY;
  uniform float uFadeHighY;
  uniform float uLowLevel;
  uniform float uLengthFalloff;
  uniform float uStreakStrength;
  uniform float uEndFlare;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vCamDistSq;
  varying float vStreaks;
  varying float vAlongFactor;

  void main() {
    vUv = uv;
    // Keep horizontal mirror beams focused and airy instead of inflating them into broad white bands (Order 203)
    float widen = uEndFlare > 0.001 ? 0.012 : 0.0;
    vec4 wp = modelMatrix * vec4(position + normal * widen, 1.0);
    vWorld = wp.xyz;
    vec4 mv = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    vCamDistSq = dot(mv.xyz, mv.xyz);
    float streakWave = 0.5 + 0.34 * sin(uv.x * 25.1327 + 0.55 * sin(uv.x * 12.5664))
      + 0.16 * sin(uv.x * 37.6991 + 1.2);
    vStreaks = mix(1.0, 0.54 + 0.88 * streakWave, uStreakStrength);
    float alongY = mix(uLowLevel, 1.0, smoothstep(uFadeLowY, uFadeHighY, wp.y));
    float alongLen = mix(1.0, 1.0 - uLengthFalloff, smoothstep(0.0, 1.0, uv.y));
    vAlongFactor = alongY * alongLen;
    gl_Position = projectionMatrix * mv;
  }
`;

const SHAFT_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uRimPower;
  uniform float uTime;
  uniform float uEndFeather;
  uniform float uEndFlare;
  uniform sampler2D uAlphaMap;
  uniform float uHasAlphaMap;
  uniform sampler2D uProfileMap;
  uniform float uHasProfileMap;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vCamDistSq;
  varying float vStreaks;
  varying float vAlongFactor;

  float hash2(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
      mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    if (ndv < 0.02) discard;
    // Single-pass dual-profile silhouette: soft feathered outer halo + bright inner sunlit core
    bool isMirrorBeam = (uEndFlare > 0.001);
    // A mirror beam's three profiles along its leg (red: the dip in mid span, green: the end feather, blue: where
    // the glow at a mirror sits) are read from the baked map once it has loaded (hall_mirror_beam_profile.png,
    // pipeline/pillars/build_hall_mirror_beams.mjs); until then, and if it is refused, they are worked out here.
    bool bakedProfile = isMirrorBeam && uHasProfileMap > 0.5;
    vec3 beamProfile = bakedProfile ? texture2D(uProfileMap, vec2(0.5, vUv.y)).rgb : vec3(0.0);
    float nearTight = isMirrorBeam ? smoothstep(3.5, 20.0, vCamDistSq) : 1.0;
    float sunFwd = isMirrorBeam ? 1.0 : smoothstep(-1.5, 1.5, cameraPosition.z - vWorld.z);
    float rim = 0.0;
    float tightCore = 0.0;
    float spanDip = 1.0;
    if (isMirrorBeam) {
      // Focused, warm dusty volumetric beam: soft feathered outer veil + warm sunlit inner core (no broad white band; Order 203)
      float outerHalo = pow(ndv, uRimPower * 1.15) * mix(0.24, 0.36, nearTight);
      tightCore = pow(ndv, uRimPower * mix(2.60, 2.20, nearTight)) * 0.62;
      rim = (outerHalo + tightCore) * smoothstep(0.0, 0.78, ndv);
      // Natural mid-span dissipation: brightest near mirror reflections, airier across the open aisle
      if (bakedProfile) {
        spanDip = beamProfile.r;
      } else {
        float endBias = abs(vUv.y * 2.0 - 1.0);
        spanDip = mix(0.60, 1.0, endBias * endBias);
      }
    } else {
      // Warm golden descending ceiling sunbeam: translucent enough to keep columns, wall relief & far door readable (Order 192)
      float effRimPower = mix(uRimPower * 1.38, uRimPower, sunFwd);
      float outerRim = pow(ndv, effRimPower);
      float oculusHot = 1.0 - smoothstep(0.0, 0.54, vUv.y);
      float coreRim = outerRim * outerRim * mix(0.26, 0.50 + 0.36 * oculusHot, sunFwd);
      rim = (outerRim * 0.46 + coreRim) * mix(0.84, 0.94, sunFwd) * smoothstep(0.0, mix(0.82, 0.62, sunFwd), ndv);
    }
    // Soft warm golden scatter bloom at the beam endpoints where horizontal rays strike each mirror face
    float flare = 0.0;
    if (isMirrorBeam) {
      float flareZone = beamProfile.b;
      if (!bakedProfile) {
        float e0 = max(0.0, 1.0 - vUv.y * 3.6);
        float e1 = max(0.0, 1.0 - (1.0 - vUv.y) * 3.6);
        float endZone = e0 * e0 * e0 + e1 * e1 * e1;
        float endCap = smoothstep(0.0, 0.11, vUv.y) * (1.0 - smoothstep(0.89, 1.0, vUv.y));
        flareZone = endZone * endCap;
      }
      float flareRim = pow(ndv, 3.0) * smoothstep(0.0, 0.60, ndv);
      flare = flareZone * flareRim * uEndFlare * mix(0.24, 0.85, nearTight);
    }
    if ((rim + flare) * uOpacity < 0.0015) discard;
    // Delicate reverse-view attenuation: keep descending sunbeam airy and soften mirror beams in both walk directions
    float revProximity = smoothstep(5.5, 18.5, vCamDistSq);
    float revSide = smoothstep(-0.5, 0.5, cameraPosition.z - vWorld.z);
    float sunNearFade = mix(0.38, 1.0, smoothstep(6.0, 32.0, vCamDistSq));
    float backAtten = isMirrorBeam
      ? mix(revProximity * revProximity * 0.68, mix(0.42, 1.0, nearTight), revSide)
      : mix(0.26, 1.0, sunFwd) * sunNearFade;
    // Slow dust drifting through the light plus subtle god-ray striations along the shaft
    float dustNoise = vnoise2(vec2((vWorld.x + vWorld.z) * 1.15 + uTime * 0.025, vWorld.y * 0.85 - uTime * 0.045));
    float dust = isMirrorBeam ? (0.56 + 0.72 * dustNoise) : (0.76 + 0.46 * dustNoise);
    // Delicate sunlit dust sparkle suspended inside the horizontal mirror beams (zero sqrt)
    float sparkle = 0.0;
    if (isMirrorBeam) {
      vec2 spCell = vec2((vWorld.x + vWorld.z) * 8.5 + uTime * 0.12, vWorld.y * 10.0 - uTime * 0.16);
      float spRnd = hash2(floor(spCell));
      if (spRnd > 0.91) {
        vec2 d = fract(spCell) - 0.5;
        sparkle = max(0.0, 1.0 - dot(d, d) * 28.0) * rim * 0.65;
      }
    }
    // End feather along cylinder UV (vUv.y = 0 at origin -> 1 at target)
    float endSoft = bakedProfile
      ? beamProfile.g
      : smoothstep(0.0, max(0.001, uEndFeather), vUv.y) * smoothstep(1.0, 1.0 - max(0.001, uEndFeather * 1.4), vUv.y);
    float baseAlpha = rim * spanDip * dust * vStreaks * vAlongFactor * endSoft * uOpacity * backAtten;
    vec3 shaftTexTint = vec3(1.0);
    if (uHasAlphaMap > 0.5) {
      vec3 alphaSample = texture2D(uAlphaMap, vec2(vUv.x + uTime * 0.004, vUv.y)).rgb;
      baseAlpha *= mix(1.0, alphaSample.r * 1.24, 0.58);
      shaftTexTint = mix(vec3(1.0), alphaSample / max(alphaSample.r, 0.001), 0.45);
    }
    if (isMirrorBeam) {
      // Soft-knee peak roll-off on the mirror beam so it reads as warm dusty light, never a white band (Order 203)
      baseAlpha = baseAlpha / (1.0 + baseAlpha * 1.65);
    } else {
      // Soft-knee peak roll-off on the skylight shaft so close-up views never bleach out columns or wall relief (Order 192)
      baseAlpha = baseAlpha / (1.0 + baseAlpha * 1.45);
    }
    float flareAlpha = flare * uOpacity * 0.42 * mix(revProximity * revProximity * 0.72, 1.0, revSide);
    float alpha = baseAlpha + flareAlpha + sparkle * vAlongFactor * endSoft * uOpacity * backAtten;
    if (alpha < 0.0015) discard;
    // Warm golden-amber outer dusty halo, warm sunlit ivory-gold core, gentle amber mirror-bounce kiss
    float oculusCoreTint = isMirrorBeam ? 0.0 : (1.0 - smoothstep(0.0, 0.40, vUv.y)) * smoothstep(0.35, 1.15, rim) * sunFwd;
    vec3 col = isMirrorBeam
      ? mix(uColor * vec3(1.04, 0.78, 0.42), vec3(1.02, 0.90, 0.66), smoothstep(0.18, 0.78, tightCore))
      : mix(
          mix(uColor * vec3(1.04, 0.80, 0.48), mix(uColor * vec3(1.02, 0.82, 0.50), uColor, sunFwd), smoothstep(0.15, 0.85, rim)),
          vec3(1.0, 0.91, 0.72),
          oculusCoreTint * 0.36
        );
    if (sparkle > 0.001) {
      col = mix(col, vec3(1.0, 0.93, 0.74), clamp(sparkle * 1.4, 0.0, 0.68));
    }
    if (flareAlpha > 0.0005) {
      vec3 flareCol = uColor * vec3(1.06, 0.84, 0.50);
      col = mix(col, flareCol, clamp(flareAlpha / max(alpha, 0.001), 0.0, 1.0));
    }
    col *= shaftTexTint;
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface ShaftOptions {
  readonly name: string;
  readonly color: number;
  readonly opacity: number;
  /** Higher = the rim fades sooner and the shaft reads thinner and softer. */
  readonly rimPower: number;
  /** World heights between which the light thins from full (high) to `lowLevel` (low). */
  readonly fadeLowY: number;
  readonly fadeHighY: number;
  readonly lowLevel: number;
  /** Fractional density drop along the shaft from origin (v=0) to target (v=1). */
  readonly lengthFalloff?: number;
  /** Fractional UV feather at the origin and target ends to avoid hard cutoffs. */
  readonly endFeather?: number;
  /** Subtle angular god-ray striation strength (0..1). */
  readonly streakStrength?: number;
  /** Subtle warm bloom flare intensity at beam endpoints (mirror-bounce contact points). */
  readonly endFlare?: number;
}

export function createShaftMaterial(o: ShaftOptions): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: o.name,
    vertexShader: SHAFT_VERTEX,
    fragmentShader: SHAFT_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(o.color) },
      uOpacity: { value: o.opacity },
      uRimPower: { value: o.rimPower },
      uTime: { value: 0 },
      uFadeLowY: { value: o.fadeLowY },
      uFadeHighY: { value: o.fadeHighY },
      uLowLevel: { value: o.lowLevel },
      uLengthFalloff: { value: o.lengthFalloff ?? 0.0 },
      uEndFeather: { value: o.endFeather ?? 0.04 },
      uStreakStrength: { value: o.streakStrength ?? 0.0 },
      uEndFlare: { value: o.endFlare ?? 0.0 },
      uAlphaMap: { value: null },
      uHasAlphaMap: { value: 0.0 },
      uProfileMap: { value: null },
      uHasProfileMap: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}
