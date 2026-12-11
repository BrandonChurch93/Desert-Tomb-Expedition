// Trench fire and smoke haze for the built burial chamber (Area 8).
// The flame tongues follow the look of the gallery's torch fire (src/world/gallery/fire/torchFire.ts): sculpted
// tongues, never flat cards; feathered edges; a pale heart, an orange body and red only at the tips. Here they stand
// in rows along the layout's three fire troughs, drawn as two instanced meshes (heart and body).
// The haze is two level sheets under the ceiling whose strength falls off smoothly to nothing before any edge.
// No Math.random, no wall clock, no filmed flame: everything follows the seed and the time handed in.

import * as THREE from 'three';
import { hash01 } from '../../gallery/fire/flicker';

/** One row of tongues: a line on the oil's surface (world/layout.json, area 8 fires), measured in metres. */
export interface BurialTrenchFireRow {
  readonly id: string;
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  /** CHOSEN: tongues per metre, and the height range of the tongues. */
  readonly perMetre: number;
  readonly height: readonly [number, number];
  readonly radius: readonly [number, number];
}

/** The three fires of the layout: the channel along the back wall and the two short troughs by the step. */
export const BURIAL_TRENCH_FIRE_ROWS: readonly BurialTrenchFireRow[] = [
  { id: 'back', from: [-2.95, -3.19, -112.25], to: [2.95, -3.19, -112.25], perMetre: 10, height: [0.42, 0.78], radius: [0.085, 0.135] },
  { id: 'left', from: [-0.812, -3.19, -107.38], to: [-0.812, -3.19, -105.62], perMetre: 11, height: [0.36, 0.64], radius: [0.07, 0.11] },
  { id: 'right', from: [0.812, -3.19, -107.38], to: [0.812, -3.19, -105.62], perMetre: 11, height: [0.36, 0.64], radius: [0.07, 0.11] },
];

/** CHOSEN: the haze sheets' heights (under the ceiling at +0.7) and their greatest strength. */
export const BURIAL_HAZE_LEVELS: readonly { readonly y: number; readonly strength: number }[] = [
  { y: 0.36, strength: 0.62 },
  { y: -0.08, strength: 0.36 },
];

/** A sculpted tongue one metre high and one metre in greatest radius (scaled per tongue); never a flat card. */
function createTongueGeometry(radialSegs = 9, heightSegs = 10): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.002, 0.002, 1, radialSegs, heightSegs, true);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, Math.min(1, pos.getY(i) + 0.5));
    const ang = Math.atan2(pos.getZ(i), pos.getX(i));
    const profile = Math.pow(Math.sin(Math.pow(h, 0.56) * Math.PI), 0.78) * (1.0 - 0.44 * h);
    const lobe = 1.0 + 0.22 * Math.cos(ang * 3.0 + h * 3.2) * Math.sin(h * Math.PI);
    const r = profile * lobe;
    pos.setXYZ(i, r * Math.cos(ang), h, r * Math.sin(ang));
  }
  geo.computeVertexNormals();
  return geo;
}

const FLAME_VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uPhase;
  uniform float uWobble;
  varying float vH;
  varying float vAngle;
  varying float vSeed;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 p = position;
    float h = clamp(p.y, 0.0, 1.0);
    vH = h;
    vSeed = aSeed;
    vAngle = atan(p.z, p.x);

    // licking tongues and curl, at ratios that never close a loop (as the gallery's torch fire)
    float ph = uPhase * (0.82 + 0.36 * fract(aSeed * 0.731)) + aSeed * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = 1.0 + 0.30 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h);
    float tipBend = pow(h, 1.38);
    float breathe = 1.0 + 0.16 * sin(ph * 0.93) + 0.08 * sin(ph * 2.17 + 1.3);

    p.x = p.x * tongue + cX * uWobble * tipBend;
    p.z = p.z * tongue + cZ * uWobble * tipBend;
    p.y *= breathe;
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uHeat;
  uniform float uIntensityScale;
  varying float vH;
  varying float vAngle;
  varying float vSeed;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));

    float ph = uPhase * 1.45 + vSeed * 2.11;
    float w1 = sin(vH * 14.5 - ph * 1.4142 + vAngle * 3.0 + vLocalPos.x * 9.0);
    float w2 = cos(vH * 23.0 - ph * 2.2361 - vAngle * 4.0 + vLocalPos.z * 11.0);
    float w3 = sin(vH * 33.0 - ph * 3.1416 + (vLocalPos.x - vLocalPos.z) * 13.0);
    float wisp = 0.5 + 0.28 * w1 + 0.15 * w2 + 0.07 * w3;
    float finger = 0.5 + 0.5 * sin(vAngle * 4.0 + vH * 5.2 - ph * 1.85);

    // feathered outline: strength falls to nothing where the tongue turns away from the eye
    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.35) * (0.74 + 0.42 * wisp);

    // pale heart, orange body, red only at the tips
    float thermalH = clamp(vH + (0.5 - wisp) * 0.34 - (finger - 0.5) * 0.16, 0.0, 1.0);
    vec3 col = mix(uColorBase, uColorMid, smoothstep(0.18, 0.60, thermalH));
    col = mix(col, uColorTip, smoothstep(0.66, 0.96, thermalH));
    col *= (0.88 + 0.24 * uHeat) * (0.76 + 0.44 * wisp) * uIntensityScale;

    float tipCut = vH + (wisp - 0.5) * 0.48 - (finger - 0.5) * 0.28;
    float baseFade = smoothstep(0.0, 0.26, vH) * (0.55 + 0.45 * smoothstep(0.1, 0.5, vH));
    float tipFade = 1.0 - smoothstep(0.50, 1.02, tipCut);
    float alpha = edgeSoft * baseFade * tipFade * uOpacity;
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const HAZE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HAZE_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uStrength;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    // strength falls off smoothly from the middle and is nothing well before the sheet's edge: no outline can show
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c);
    float fall = 1.0 - smoothstep(0.15, 0.92, r);
    float w1 = sin(c.x * 3.4 + uPhase * 0.11) * cos(c.y * 2.7 - uPhase * 0.07);
    float w2 = sin((c.x * 6.1 - c.y * 4.8) + uPhase * 0.08) * 0.55;
    float w3 = cos((c.x * 11.3 + c.y * 9.7) - uPhase * 0.05) * 0.28;
    float billow = clamp(0.66 + 0.22 * w1 + 0.16 * w2 + 0.10 * w3, 0.25, 1.25);
    // Cool moonlit blue-silver glow at the central vault zenith fading to deep smoky slate blue
    float zenith = 1.0 - smoothstep(0.0, 0.72, r);
    vec3 moonCol = mix(uColor, vec3(0.46, 0.62, 0.84), zenith * 0.72);
    float alpha = fall * fall * billow * uStrength;
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(moonCol, alpha);
  }
`;

const SMOKE_VEIL_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uStrength;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c);
    float edgeX = 1.0 - smoothstep(0.05, 0.68, abs(c.x));
    float edgeY = smoothstep(0.06, 0.32, vUv.y) * (1.0 - smoothstep(0.72, 0.96, vUv.y));
    float fall = (1.0 - smoothstep(0.15, 0.92, r * 0.92)) * edgeX * edgeY;

    float t = uPhase * 0.18 + uSeed;
    vec2 p = vec2(vUv.x * 4.2, vUv.y * 2.8 - t * 0.45);
    float n1 = sin(p.x * 1.9 + cos(p.y * 2.3 + uSeed)) * cos(p.y * 1.7 - sin(p.x * 1.3));
    float n2 = sin(p.x * 4.1 - p.y * 3.6 + t * 0.7) * 0.5;
    float n3 = cos(p.x * 7.8 + p.y * 6.2 - t * 0.5) * 0.25;
    float wisp = clamp(0.56 + 0.26 * n1 + 0.18 * n2 + 0.12 * n3, 0.12, 1.15);

    // Warm golden fire smoke rising at bottom, cool smoky blue moonbeam haze in the upper vault (S10)
    float upper = smoothstep(0.28, 0.76, vUv.y);
    float centerBeam = exp(-c.x * c.x * 2.2) * smoothstep(0.35, 0.95, vUv.y);
    vec3 warmSmoke = vec3(0.58, 0.34, 0.14);
    vec3 coolSmoke = vec3(0.26, 0.38, 0.56);
    vec3 moonBeam = vec3(0.56, 0.70, 0.88);
    vec3 col = mix(warmSmoke, coolSmoke, upper);
    col = mix(col, moonBeam, centerBeam * 0.62);

    float alpha = fall * wisp * uStrength * (0.68 + 0.55 * centerBeam);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface BurialTrenchFireRig {
  readonly group: THREE.Group;
  /** Number of tongues (each drawn twice: heart and body). */
  readonly tongueCount: number;
  setLit(lit: boolean, heat?: number): void;
  update(timeS: number): void;
  dispose(): void;
}

/** Where each tongue stands and how large it is; a plain list, so it can be checked without a browser. */
export function layOutBurialTrenchFire(seed: number): {
  readonly position: readonly [number, number, number];
  readonly radius: number;
  readonly height: number;
  readonly turn: number;
  readonly seed: number;
}[] {
  const out: { position: [number, number, number]; radius: number; height: number; turn: number; seed: number }[] = [];
  BURIAL_TRENCH_FIRE_ROWS.forEach((row, ri) => {
    const dx = row.to[0] - row.from[0];
    const dz = row.to[2] - row.from[2];
    const len = Math.hypot(dx, dz);
    const n = Math.max(2, Math.round(len * row.perMetre));
    for (let i = 0; i < n; i++) {
      const u1 = hash01(seed, ri * 131 + i, 11);
      const u2 = hash01(seed, ri * 131 + i, 23);
      const u3 = hash01(seed, ri * 131 + i, 37);
      const u4 = hash01(seed, ri * 131 + i, 53);
      const f = (i + 0.5 + (u1 - 0.5) * 0.6) / n;
      // across the trough: a little to either side, so the row has body
      const across = (u2 - 0.5) * 0.09;
      const ends = Math.sin(Math.min(1, Math.max(0, f)) * Math.PI); // lower at the row's ends
      out.push({
        position: [row.from[0] + dx * f + (dz / len) * across, row.from[1], row.from[2] + dz * f - (dx / len) * across],
        radius: row.radius[0] + (row.radius[1] - row.radius[0]) * u3,
        height: (row.height[0] + (row.height[1] - row.height[0]) * u4) * (0.72 + 0.28 * ends),
        turn: u1 * Math.PI * 2,
        seed: ri * 17.3 + i * 2.399963 + u2 * 5.0 + (seed % 1000) * 0.7319,
      });
    }
  });
  return out;
}

export function createBurialTrenchFire(seed: number): BurialTrenchFireRig {
  const group = new THREE.Group();
  group.name = 'burial_chamber_fire_and_haze';
  const tongues = layOutBurialTrenchFire(seed);
  const geometry = createTongueGeometry();
  const seeds = new Float32Array(tongues.length);
  tongues.forEach((t, i) => (seeds[i] = t.seed));
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));

  // CHOSEN: two layers, after the gallery's torch fire: a wide soft body and a small pale heart
  const layers = [
    { name: 'burial_chamber_flame_body', scale: 1.0, heightScale: 1.0, base: 0xffc45a, mid: 0xff7a14, tip: 0xe5380a, opacity: 0.9, intensity: 2.0, wobble: 0.34 },
    { name: 'burial_chamber_flame_heart', scale: 0.5, heightScale: 0.6, base: 0xffe9a8, mid: 0xffb43c, tip: 0xff8a1c, opacity: 0.8, intensity: 1.7, wobble: 0.2 },
  ];
  const materials: THREE.ShaderMaterial[] = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (const layer of layers) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERT,
      fragmentShader: FLAME_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uWobble: { value: layer.wobble },
        uColorBase: { value: new THREE.Color(layer.base) },
        uColorMid: { value: new THREE.Color(layer.mid) },
        uColorTip: { value: new THREE.Color(layer.tip) },
        uOpacity: { value: layer.opacity },
        uHeat: { value: 1 },
        uIntensityScale: { value: layer.intensity },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    materials.push(mat);
    const mesh = new THREE.InstancedMesh(geometry, mat, tongues.length);
    mesh.name = layer.name;
    mesh.frustumCulled = false;
    mesh.userData = { kind: 'fire', unit: 'burial', areaId: '8', lightGroup: 'fires', isStandIn: false, standin: false };
    tongues.forEach((t, i) => {
      q.setFromAxisAngle(up, t.turn);
      m4.compose(
        new THREE.Vector3(t.position[0], t.position[1], t.position[2]),
        q,
        new THREE.Vector3(t.radius * layer.scale, t.height * layer.heightScale, t.radius * layer.scale),
      );
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.renderOrder = 6;
    group.add(mesh);
  }

  // soft haze under the ceiling (in place of the staging's flat smoke sheets)
  const hazeGeometry = new THREE.PlaneGeometry(6.1, 7.3);
  hazeGeometry.rotateX(Math.PI / 2); // level, facing down
  const hazeMaterials: THREE.ShaderMaterial[] = [];
  for (const level of BURIAL_HAZE_LEVELS) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: HAZE_VERT,
      fragmentShader: HAZE_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uStrength: { value: level.strength },
        uColor: { value: new THREE.Color(0.20, 0.29, 0.44) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    hazeMaterials.push(mat);
    const mesh = new THREE.Mesh(hazeGeometry, mat);
    mesh.name = 'burial_chamber_haze';
    mesh.position.set(0, level.y, -108.75);
    mesh.renderOrder = 5;
    mesh.userData = { kind: 'effect', unit: 'burial', areaId: '8', isStandIn: false, standin: false };
    group.add(mesh);
  }

  // Rising smoke veils & moonbeam mist across the upper chamber (S10 smoky blue vault atmosphere)
  const veilGeometry = new THREE.PlaneGeometry(4.4, 2.75);
  const veilSpecs = [
    { z: -111.65, y: -0.92, strength: 0.36, seed: 1.3 },
    { z: -109.75, y: -0.72, strength: 0.28, seed: 3.7 },
  ];
  const veilMaterials: THREE.ShaderMaterial[] = [];
  for (const spec of veilSpecs) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: HAZE_VERT,
      fragmentShader: SMOKE_VEIL_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uStrength: { value: spec.strength },
        uSeed: { value: spec.seed },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    veilMaterials.push(mat);
    const mesh = new THREE.Mesh(veilGeometry, mat);
    mesh.name = 'burial_chamber_smoke_veil';
    mesh.position.set(0, spec.y, spec.z);
    mesh.renderOrder = 5;
    mesh.userData = { kind: 'effect', unit: 'burial', areaId: '8', isStandIn: false, standin: false };
    group.add(mesh);
  }

  let lit = true;
  return {
    group,
    tongueCount: tongues.length,
    setLit(next: boolean, heat = 1): void {
      lit = next;
      group.visible = lit;
      for (const m of materials) m.uniforms.uHeat.value = heat;
    },
    update(timeS: number): void {
      if (!lit) return;
      for (const m of materials) m.uniforms.uPhase.value = timeS * 3.1;
      for (const m of hazeMaterials) m.uniforms.uPhase.value = timeS;
      for (const m of veilMaterials) m.uniforms.uPhase.value = timeS;
    },
    dispose(): void {
      geometry.dispose();
      hazeGeometry.dispose();
      veilGeometry.dispose();
      for (const m of materials) m.dispose();
      for (const m of hazeMaterials) m.dispose();
      for (const m of veilMaterials) m.dispose();
    },
  };
}
