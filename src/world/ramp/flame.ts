// The entry ramp's fires as sculpted flame tongues: the brazier and the three wall torches.
// Samples the shared Blender-rendered flame-and-glow maps (public/assets/shared/flame, via src/hands/flameMaps.ts)
// and mounts the made GLB flame tongue BufferGeometry (public/assets/ramp/ramp_brazier_flame.glb) when loaded in
// the browser. Zero Math.random, zero wall clock: all of it follows (seed, time).

import * as THREE from 'three';
import { getSharedFlameMaps } from '../../hands/flameMaps';
import { evaluateGalleryTorchFire } from '../gallery/fire/flicker';

/** Builds a smooth 3D sculpted asymmetric flame tongue geometry (fallback for Node/Vitest when GLB is not loaded). */
export function createRampFlameGeometry(
  maxRadius: number,
  height: number,
  radialSegs = 22,
  heightSegs = 20,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.0015, 0.002, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, (y + height * 0.5) / height));
    const ang = Math.atan2(z, x);
    // Plump base tucked inside the bowl/cup (h ~ 0.16..0.20), tapering crisply to slender licking tips
    const profile = Math.pow(Math.sin(Math.pow(hNorm, 0.46) * Math.PI), 0.92) * Math.pow(1.0 - hNorm, 0.58);
    // Distinct 3-lobe fluted cross-section so tongues read in 3D from every viewing angle
    const lobe = 1.0 + 0.30 * Math.cos(ang * 3.0 + hNorm * 3.4) * Math.sin(hNorm * Math.PI);
    const r = maxRadius * profile * lobe;
    pos.setXYZ(i, r * Math.cos(ang), hNorm * height, r * Math.sin(ang));
  }
  geo.computeVertexNormals();
  return geo;
}

function scaleMadeFlameGeometry(
  unitGeo: THREE.BufferGeometry,
  maxRadius: number,
  height: number,
): THREE.BufferGeometry {
  const geo = unitGeo.clone();
  geo.scale(maxRadius, height, maxRadius);
  geo.computeVertexNormals();
  return geo;
}

const FLAME_VERT = /* glsl */ `
  uniform float uPhase;
  uniform float uSeed;
  uniform float uHeight;
  uniform float uWobble;
  uniform vec2 uSway;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    vAngle = atan(p.z, p.x);

    // Multi-frequency licking tongues & curl displacement (irrational ratios, never loops)
    float ph = uPhase + uSeed * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = 1.0 + 0.30 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h);
    float tipBend = pow(h, 1.38);

    p.x = p.x * tongue + (cX * uWobble + uSway.x) * tipBend;
    p.z = p.z * tongue + (cZ * uWobble + uSway.y) * tipBend;
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uSeed;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uHeat;
  uniform float uIntensityScale;
  uniform sampler2D uFlameMap;
  uniform sampler2D uGlowMap;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);

    // Sample the shared hosted Blender-rendered flame tongue & glow maps with irrational-ratio sway
    float ph = uPhase * 1.45 + uSeed * 2.11;
    float swayA = 0.050 * sin(ph * 1.4142 + vH * 4.5) * vH;
    float swayB = 0.042 * cos(ph * 2.2361 + vH * 6.2 + uSeed) * vH;
    float liftA = 0.030 * sin(ph * 1.7321);
    float liftB = 0.026 * cos(ph * 2.6458 + uSeed * 1.3);
    vec2 uvA = vec2(clamp(0.5 + side * 0.30 + swayA, 0.02, 0.98), clamp(vH * 0.84 + 0.055 - liftA, 0.02, 0.98));
    vec2 uvB = vec2(clamp(0.5 - side * 0.27 + swayB, 0.02, 0.98), clamp(vH * 0.78 + 0.075 - liftB, 0.02, 0.98));
    vec2 uvG = vec2(clamp(0.5 + side * 0.40, 0.02, 0.98), clamp(0.5 + (vH - 0.36) * 0.85, 0.02, 0.98));
    vec4 tongueA = texture2D(uFlameMap, uvA);
    vec4 tongueB = texture2D(uFlameMap, uvB);
    vec4 glow = texture2D(uGlowMap, uvG);

    vec3 mapRgb = mix(tongueA.rgb, tongueB.rgb, 0.35) + glow.rgb * glow.a * 0.28;
    float mapAlpha = clamp(max(tongueA.a, tongueB.a * 0.85) + glow.a * 0.22, 0.0, 1.0);

    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.45);
    vec3 tint = mix(uColorBase, uColorMid, smoothstep(0.10, 0.44, vH));
    tint = mix(tint, uColorTip, smoothstep(0.40, 0.78, vH));
    vec3 col = mapRgb * tint * (0.90 + 0.24 * uHeat) * uIntensityScale;

    float baseFade = smoothstep(0.0, 0.09, vH);
    float alpha = edgeSoft * baseFade * mapAlpha * uOpacity;
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

export interface RampFlameSpec {
  readonly name: string;
  /** Where the flame's root sits (world). */
  readonly position: readonly [number, number, number];
  /** Width and height of the flame against the recipe's tongue (0.15 m across, 0.96 m high at 1). */
  readonly width: number;
  readonly height: number;
  /** Optional per-fire luminous intensity multiplier (defaults to 1.0). */
  readonly gain?: number;
}

/** The tongues of one fire: a wide outer body, two licks to the sides, a bright heart. */
export const RAMP_FLAME_LAYERS = [
  { radius: 0.124, height: 0.66, wobble: 0.105, base: 0xffb228, mid: 0xf47410, tip: 0xc83c04, opacity: 0.62, offset: [0, -0.01, 0], gain: 0.95 },
  { radius: 0.094, height: 0.78, wobble: 0.122, base: 0xfff0a0, mid: 0xffb024, tip: 0xe25208, opacity: 0.84, offset: [0.004, 0.012, 0.008], gain: 1.12 },
  { radius: 0.078, height: 0.66, wobble: 0.134, base: 0xffcc48, mid: 0xf87c12, tip: 0xd44406, opacity: 0.74, offset: [-0.076, 0.010, -0.016], gain: 0.98 },
  { radius: 0.074, height: 0.60, wobble: 0.128, base: 0xffc63e, mid: 0xf47610, tip: 0xce3e06, opacity: 0.72, offset: [0.078, 0.008, 0.014], gain: 0.96 },
  { radius: 0.078, height: 0.48, wobble: 0.056, base: 0xfffbe0, mid: 0xffd046, tip: 0xee660c, opacity: 0.88, offset: [0.002, 0.004, -0.004], gain: 1.24 },
] as const;

/** The gallery's flicker law reads a torch index; the ramp's fires take indices of their own, clear of its sixteen. */
export const RAMP_FLAME_INDEX_BASE = 100;

export interface RampFlamesRig {
  readonly group: THREE.Group;
  readonly roots: THREE.Group[];
  /** litFlags: [brazier, torch left first, torch right, torch left second]. */
  readonly update: (litFlags: readonly boolean[], timeS: number) => void;
  readonly dispose: () => void;
}

export function createRampFlames(
  specs: readonly RampFlameSpec[],
  seed: number,
  madeFlameGeometry?: THREE.BufferGeometry | null,
): RampFlamesRig {
  const flameMaps = getSharedFlameMaps();
  const group = new THREE.Group();
  group.name = 'ramp_sculpted_flames';
  const geos = RAMP_FLAME_LAYERS.map((l) =>
    madeFlameGeometry
      ? scaleMadeFlameGeometry(madeFlameGeometry, l.radius, l.height)
      : createRampFlameGeometry(l.radius, l.height, 14, 12),
  );
  const roots: THREE.Group[] = [];
  const mats: THREE.ShaderMaterial[][] = [];
  specs.forEach((spec, fi) => {
    const root = new THREE.Group();
    root.name = `ramp_flame_${spec.name}`;
    root.position.set(spec.position[0], spec.position[1], spec.position[2]);
    root.userData = { unit: 'ramp', areaId: '3', width: spec.width, height: spec.height };
    const fireMats: THREE.ShaderMaterial[] = [];
    RAMP_FLAME_LAYERS.forEach((l, li) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLAME_VERT,
        fragmentShader: FLAME_FRAG,
        uniforms: {
          uPhase: { value: 0 },
          uSeed: { value: (seed % 1000) * 0.7319 + (RAMP_FLAME_INDEX_BASE + fi) * 2.399963 + 1.17 + li * 2.13 },
          uHeight: { value: l.height },
          uWobble: { value: l.wobble },
          uSway: { value: new THREE.Vector2(0, 0) },
          uColorBase: { value: new THREE.Color(l.base) },
          uColorMid: { value: new THREE.Color(l.mid) },
          uColorTip: { value: new THREE.Color(l.tip) },
          uOpacity: { value: l.opacity },
          uHeat: { value: 0.5 },
          uIntensityScale: { value: l.gain * (spec.gain ?? 1) },
          uFlameMap: { value: flameMaps.tongue },
          uGlowMap: { value: flameMaps.glow },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geos[li], mat);
      mesh.name = `ramp_flame_${spec.name}_${li}`;
      mesh.position.set(l.offset[0], l.offset[1], l.offset[2]);
      mesh.renderOrder = 10 + li;
      mesh.userData = { unit: 'ramp', areaId: '3', standin: false };
      root.add(mesh);
      fireMats.push(mat);
    });
    root.visible = false;
    group.add(root);
    roots.push(root);
    mats.push(fireMats);
  });

  const update = (litFlags: readonly boolean[], timeS: number): void => {
    const tick = Math.round((Number.isFinite(timeS) ? timeS : 0) * 60);
    specs.forEach((spec, fi) => {
      const lit = Boolean(litFlags[fi]);
      const st = evaluateGalleryTorchFire(tick, seed, RAMP_FLAME_INDEX_BASE + fi, lit);
      const root = roots[fi];
      root.visible = lit && st.flicker > 0.001;
      if (!root.visible) return;
      root.scale.set(spec.width, spec.height * st.stretchY * st.catchFactor, spec.width);
      for (const m of mats[fi]) {
        m.uniforms.uPhase.value = st.phase;
        m.uniforms.uHeat.value = st.heat;
        (m.uniforms.uSway.value as THREE.Vector2).set(st.swayX, st.swayZ);
      }
    });
  };

  const dispose = (): void => {
    for (const g of geos) g.dispose();
    for (const fire of mats) for (const m of fire) m.dispose();
  };

  return { group, roots, update, dispose };
}
