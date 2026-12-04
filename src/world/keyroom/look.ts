// Key room, look round 1: shapes and light that follow the approved picture S07 (staging in code, stand-in).
// The firelight is taken from the gallery's recipe (config/look.json `galleryLighting.flameColorLinear`, read by
// src/world/gallery/lighting.ts) and the cobweb thread colour from the gallery's polish (GALLERY_POLISH).
// Pure Three.js, deterministic, no outside file, no bpy.

import * as THREE from 'three';
import { GALLERY_LIGHTING_CONFIG } from '../gallery/lighting';
import { GALLERY_POLISH } from '../gallery/polish';

/** The gallery's fire colour (linear RGB), taken as it stands for the two wall torches of the key room. */
export const KEYROOM_LOOK_FIRE_LINEAR: readonly [number, number, number] = GALLERY_LIGHTING_CONFIG.flameColorLinear;

/** The gallery's cobweb thread colour in full firelight (linear RGB). */
export const KEYROOM_LOOK_COBWEB_LINEAR: readonly [number, number, number] = GALLERY_POLISH.cobwebColor;

/**
 * How the key room's surfaces are set this round. Verdigris is a crust on the bronze, not bare metal, and the
 * room has no reflection capture: at the metalness of bare bronze the green parts draw as black shapes.
 */
export const KEYROOM_LOOK = {
  /** Lift on the torches' light (fires.kinds.wallTorch gives 3.6): the still measured a third darker than S07. */
  torchLift: 1.5,
  patinaMetalness: 0.22,
  patinaRoughness: 0.62,
  /** Cool grey-tan over the Blender-made ochre stone, so firelit stone reads pale gold as in S07, not orange. */
  stoneTint: 0xc6d8e8,
  slabTint: 0xccdcea,
  pedestalTint: 0xd6e4f2,
  /** Dark sea-green over the bronze sheet for the spikes, the key and the gears made in code. */
  patinaTint: 0x4f9a8e,
  /** Drifted sand and fallen stone: a shade under the floor's, so heaps do not read as plaster. */
  sandColor: 0x8a6e4a,
  /** Hanging dust: radius of a grain (m) and its additive colour. */
  moteRadiusM: [0.0022, 0.0055] as readonly [number, number],
  moteColor: 0x8a6a42,
  moteOpacity: 0.34,
  flameScale: 1.7,
  /** Hanging dust before the far door: number of soft puffs, the opacity of one, and the share of the fire colour. */
  doorHazePuffs: 34,
  doorHazeOpacity: 0.03,
  doorHazeShare: 0.6,
  /** Lift (linear RGB) on the baked dark bronze of the key and the gear pair, toward S07's lit green crust. */
  heroPatinaLift: [1.15, 2.2, 1.9] as readonly [number, number, number],
  /** The key leans on its two rests with its face toward the way in, as S07 shows it (radians from flat). */
  keyLeanRad: 0.95,
  /** Cobweb threads: opacity in the still. */
  cobwebOpacity: 0.3,
} as const;

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(iz | 0, 2147483647) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/** Smooth value noise in [-1, 1]; the same point always gives the same value (shared edges stay closed). */
export function keyroomNoise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  let v = 0;
  for (let dz = 0; dz <= 1; dz++) {
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        const w = (dx ? ux : 1 - ux) * (dy ? uy : 1 - uy) * (dz ? uz : 1 - uz);
        v += w * hash3(ix + dx, iy + dy, iz + dz, seed);
      }
    }
  }
  return v * 2 - 1;
}

export interface RoughBoxOptions {
  readonly seed: number;
  readonly segments: readonly [number, number, number];
  /** Surface wander (m). */
  readonly amp: number;
  /** How far a corner or an edge is knocked back at most (m). */
  readonly chip: number;
  /** Width of the band along an edge that the chipping reaches (m). */
  readonly chipBand: number;
  /** Noise cells per metre. */
  readonly freq: number;
  /** Leave the underside flat and uncut (it stands on the floor). */
  readonly flatBottom?: boolean;
}

/**
 * A hewn stone block: a box, centred on the origin, whose faces wander a little and whose edges and corners
 * are knocked back unevenly. It stays inside the box it is given.
 */
export function createRoughHewnBoxGeometry(w: number, h: number, d: number, o: RoughBoxOptions): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, o.segments[0], o.segments[1], o.segments[2]);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const band = Math.max(1e-4, o.chipBand);
  const near = (half: number, v: number): number => Math.min(1, Math.max(0, 1 - (half - Math.abs(v)) / band));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tx = near(hw, x);
    const tz = near(hd, z);
    const tyTop = y > 0 ? near(hh, y) : 0;
    const tyBot = y < 0 && !o.flatBottom ? near(hh, y) : 0;
    const ty = Math.max(tyTop, tyBot);
    const big = 0.35 + 0.65 * Math.abs(keyroomNoise3(x * o.freq * 0.45 + 9.1, y * o.freq * 0.45 - 3.7, z * o.freq * 0.45 + 5.3, o.seed + 11));
    const fine = 0.5 + 0.5 * keyroomNoise3(x * o.freq * 2.3, y * o.freq * 2.3, z * o.freq * 2.3, o.seed + 23);
    const cut = o.chip * big * (0.55 + 0.45 * fine);
    // edges: where two faces meet; corners: where three meet (cut most)
    const eXZ = tx * tz;
    const eXY = tx * ty;
    const eZY = tz * ty;
    let nx = x - Math.sign(x) * cut * Math.max(eXZ, eXY);
    let ny = y - Math.sign(y) * cut * 0.8 * Math.max(eXY, eZY);
    let nz = z - Math.sign(z) * cut * Math.max(eXZ, eZY);
    // faces wander inward only, so the block keeps to its box
    const wander = o.amp * (0.5 + 0.5 * keyroomNoise3(x * o.freq + 1.3, y * o.freq + 7.9, z * o.freq - 2.1, o.seed));
    if (Math.abs(x) >= hw - 1e-6) nx -= Math.sign(x) * wander;
    if (Math.abs(z) >= hd - 1e-6) nz -= Math.sign(z) * wander;
    if (y >= hh - 1e-6) ny -= wander * 0.6;
    if (o.flatBottom && y <= -hh + 1e-6) ny = -hh;
    pos.setXYZ(i, nx, ny, nz);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/**
 * One slender spike, unit length along -y from y = 0 (scaled in y per instance): a seating collar at the slab,
 * a band a little below it, a long shank and a drawn point, as S07 shows them.
 */
export function createSlimSpikeParts(radialSegments: number): Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const seg = Math.max(6, radialSegments);
  const at = (y: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(0, y, 0);
  return [
    { geometry: new THREE.CylinderGeometry(0.05, 0.043, 0.05, seg, 1), matrix: at(-0.025) },
    { geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.05, seg, 1), matrix: at(-0.16) },
    { geometry: new THREE.CylinderGeometry(0.03, 0.023, 0.6, seg, 1, true), matrix: at(-0.3) },
    { geometry: new THREE.CylinderGeometry(0.023, 0.0015, 0.4, seg, 1, false), matrix: at(-0.8) },
  ];
}

/** A cylinder set between two points (its own axis is +y). */
export function strutMatrix(from: readonly [number, number, number], to: readonly [number, number, number]): { matrix: THREE.Matrix4; length: number } {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const b = new THREE.Vector3(to[0], to[1], to[2]);
  const dir = b.clone().sub(a);
  const length = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return { matrix: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)), length };
}

/** A low heap of drifted sand: the upper half of a ball, flattened, with an uneven foot. Sits on y = 0. */
export function createSandHeapGeometry(rx: number, height: number, rz: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    // the foot runs out further on some sides; the crown is soft, not a dome
    const reach = 1 + 0.22 * Math.sin(a * 2 + seed * 0.7) + 0.12 * Math.sin(a * 5 + seed * 1.9);
    const flat = 1 - y; // 0 at the crown, 1 at the foot
    const r = 1 + (reach - 1) * flat;
    const crown = Math.pow(y, 1.6);
    pos.setXYZ(i, x * rx * r, crown * height - 0.004, z * rz * r);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** The look of a green bronze part that stands in this room: a matte crust that takes the firelight. */
export function applyPatinaLook(material: THREE.Material): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  if (material.userData.keyroomPatina) return;
  material.userData.keyroomPatina = true;
  material.metalness = Math.min(material.metalness, KEYROOM_LOOK.patinaMetalness);
  material.roughness = Math.max(material.roughness, KEYROOM_LOOK.patinaRoughness);
  material.needsUpdate = true;
}

/** Applies the patina look to every surface under a root that carries a metal (metalness over 0.5). */
export function applyPatinaLookUnder(root: THREE.Object3D, lift?: readonly [number, number, number]): number {
  let n = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (m instanceof THREE.MeshStandardMaterial && m.metalness > 0.5 && !m.userData.keyroomPatina) {
        applyPatinaLook(m);
        if (lift) m.color.setRGB(m.color.r * lift[0], m.color.g * lift[1], m.color.b * lift[2]);
        n++;
      }
    }
  });
  return n;
}
