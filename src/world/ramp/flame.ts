// The entry ramp's fires as sculpted flame tongues: the brazier and the three wall torches (in work).
// The recipe is the gallery's (src/world/gallery/fire/torchFire.ts): the same sculpted tongue geometry and the same
// flame shader, copied here because that file builds for the gallery's sixteen torches only; the flicker law is the
// gallery's own function, called as it stands. No cone: every tongue is a lobed, tapering body, soft at its rim.
// Zero Math.random, zero wall clock: all of it follows (seed, time).

import * as THREE from 'three';
import { evaluateGalleryTorchFire } from '../gallery/fire/flicker';

/** Builds a smooth 3D sculpted asymmetric flame tongue geometry (never a flat card). */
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
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));

    // Rising turbulent wisps & distinctly separated licking flame fingers
    float ph = uPhase * 1.45 + uSeed * 2.11;
    float w1 = sin(vH * 14.5 - ph * 1.4142 + vAngle * 3.0 + vLocalPos.x * 24.0);
    float w2 = cos(vH * 23.0 - ph * 2.2361 - vAngle * 4.0 + vLocalPos.z * 26.0);
    float w3 = sin(vH * 33.0 - ph * 3.1416 + (vLocalPos.x - vLocalPos.z) * 30.0);
    float wisp = 0.5 + 0.28 * w1 + 0.15 * w2 + 0.07 * w3;
    float finger = 0.5 + 0.5 * sin(vAngle * 4.0 + vH * 5.2 - ph * 1.85);

    // Crisp yet softly feathered organic Fresnel contour with AdditiveBlending -> distinct licking tongues
    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.45) * (0.82 + 0.36 * wisp);

    // Broad thermal gradient: incandescent white-yellow core -> luminous orange mid-body -> deep ember-red outer rim & tips
    float thermalH = clamp(vH + (0.5 - wisp) * 0.28 - (finger - 0.5) * 0.16, 0.0, 1.0);
    float gradT = clamp(thermalH * 0.90 + (1.0 - ndv) * 0.34, 0.0, 1.0);
    vec3 col = mix(uColorBase, uColorMid, smoothstep(0.08, 0.44, gradT));
    col = mix(col, uColorTip, smoothstep(0.42, 0.82, gradT));
    col *= (0.90 + 0.22 * uHeat) * (0.80 + 0.40 * wisp) * uIntensityScale;

    // Carved flame-tongue tips so individual licking flames separate cleanly into pointed luminous tips
    float tipCut = vH + (wisp - 0.5) * 0.44 - (finger - 0.5) * 0.30;
    float baseFade = smoothstep(0.0, 0.08, vH);
    float tipFade = 1.0 - smoothstep(0.42, 0.82, tipCut);
    float alpha = edgeSoft * baseFade * tipFade * uOpacity;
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

/** The tongues of one fire: a wide outer body, two licks to the sides, a bright heart. (The heart and the
 * middle body burn lower than the gallery's, 1.75 and 2.4 for 2.65 and 3.85: at `ramp.s03` the brazier stands a
 * few metres from the lens and the gallery's numbers left it white through and through.) */
export const RAMP_FLAME_LAYERS = [
  { radius: 0.122, height: 0.78, wobble: 0.115, base: 0xff9a18, mid: 0xec6208, tip: 0xb82e02, opacity: 0.58, offset: [0, -0.01, 0], gain: 0.74 },
  { radius: 0.092, height: 0.92, wobble: 0.132, base: 0xffe478, mid: 0xff9c16, tip: 0xd84604, opacity: 0.76, offset: [0.004, 0.015, 0.008], gain: 0.86 },
  { radius: 0.076, height: 0.78, wobble: 0.145, base: 0xffb428, mid: 0xf46c0a, tip: 0xc83804, opacity: 0.66, offset: [-0.074, 0.012, -0.016], gain: 0.78 },
  { radius: 0.072, height: 0.70, wobble: 0.138, base: 0xffae24, mid: 0xee6608, tip: 0xc23404, opacity: 0.64, offset: [0.076, 0.008, 0.014], gain: 0.76 },
  { radius: 0.074, height: 0.50, wobble: 0.058, base: 0xfff8cc, mid: 0xffbe2c, tip: 0xe65808, opacity: 0.80, offset: [0.002, 0.004, -0.004], gain: 1.00 },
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

export function createRampFlames(specs: readonly RampFlameSpec[], seed: number): RampFlamesRig {
  const group = new THREE.Group();
  group.name = 'ramp_sculpted_flames';
  const geos = RAMP_FLAME_LAYERS.map((l) => createRampFlameGeometry(l.radius, l.height, 14, 12));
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
