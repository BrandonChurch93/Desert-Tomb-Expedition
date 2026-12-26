// Key Room (Area 6) dim floor fill for the room with no fire light at all (Order 495et).
//
// A walker can stand in the Key Room with no lit torch: Q lets the torch go anywhere (it stays where it
// falls), the Bridge's oil basin is optional, and the room's two wall torches start unlit. Then nothing
// lights the room but the far reach of the Hall of Pillars' oil troughs, and it read at about half the
// brightness of the unlit Gallery Hall (measured on the software headset: mean luma 3.95 against 8.38).
//
// The fill is the Gallery's answer made smaller: a cool, dim emissive floor on the room's own lit
// materials. It adds no light, no shader work and no program: `emissive` is a uniform every lit material
// already uploads. It is on in full only while no fire light worth the name reaches the room, fades out as
// one comes near, and is off (the materials hold exactly their own emissive again) whenever
//  - a wall torch of the room burns (the gate's hold is above 0), or
//  - a carried torch, a lit Bridge fire or any other point light reaches the room.
// So the judged states (torch carried lit; wall torches lit) are drawn exactly as before.
//
// The measure of "fire light reaching the room" is taken from the very list three shades the frame with
// (`pointLights`, after any culling), once a frame, on the CPU: the brightest of two points in the room.
//
// Order 495ew, try 2 (lead's Ruling 72 of Dec 25 2026): the fill is steady. Only fires NEAR the room are read:
// a light counts in full within `KEYROOM_UNLIT_FILL_READ_FULL_WITHIN` metres of a sample point, not at all from
// `KEYROOM_UNLIT_FILL_READ_NONE_BEYOND` on, and by a smooth share in between. The Hall of Pillars' oil troughs
// (15 m off, and flickering) and a torch let go on the far side of the Bridge are therefore not read: in the
// darkest state the fill is full and the same at every tick, wherever beyond that reach the torch lies. A torch
// lying nearer dims the fill by its own falloff, smoothly with its distance; the Bridge's fire bowls (3 m off),
// a carried torch at the room and the room's wall torches switch it off as before.
import * as THREE from 'three';
import { KEYROOM_BOUNDS } from './spec';

/**
 * How far the fill stands against the Gallery Hall's own unlit floor (Order 495ew try 2, lead's Ruling 72 of
 * Dec 25 2026: about 0.84 times, tuned by measurement inside the window 0.808 to 0.861). The fill is now on in
 * full throughout the darkest state, so this is the strength the walker sees there at every tick.
 */
export const KEYROOM_UNLIT_FILL_OVER_GALLERY = 0.835;

/**
 * The fill at full share: linear RGB added as emissive. Cool and dim: the Gallery Hall's own unlit floor
 * (`unlitEmissiveFloor` in `src/world/gallery/architecture/loader.ts`), the yardstick of the order, in its
 * own hue, times `KEYROOM_UNLIT_FILL_OVER_GALLERY`.
 */
export const KEYROOM_UNLIT_FLOOR: readonly [number, number, number] = [
  0.0055 * KEYROOM_UNLIT_FILL_OVER_GALLERY,
  0.007 * KEYROOM_UNLIT_FILL_OVER_GALLERY,
  0.011 * KEYROOM_UNLIT_FILL_OVER_GALLERY,
];

/** Fire light (luminance times three's falloff) at or below which the fill is on in full. */
export const KEYROOM_UNLIT_FILL_FULL_BELOW = 0.08;
/** Fire light at or above which the fill is off. */
export const KEYROOM_UNLIT_FILL_OFF_ABOVE = 0.3;

/** A light this near a sample point (metres) or nearer is read in full. */
export const KEYROOM_UNLIT_FILL_READ_FULL_WITHIN = 10.5;
/** A light this far from a sample point (metres) or farther is not read at all. */
export const KEYROOM_UNLIT_FILL_READ_NONE_BEYOND = 12.5;

/** The share, 0 to 1, by which a light `d` metres from a sample point is read: 1 near, 0 far, smooth between. */
export function keyroomFireReach(d: number): number {
  if (!(d < KEYROOM_UNLIT_FILL_READ_NONE_BEYOND)) return 0;
  if (d <= KEYROOM_UNLIT_FILL_READ_FULL_WITHIN) return 1;
  const t = (KEYROOM_UNLIT_FILL_READ_NONE_BEYOND - d) / (KEYROOM_UNLIT_FILL_READ_NONE_BEYOND - KEYROOM_UNLIT_FILL_READ_FULL_WITHIN);
  return t * t * (3 - 2 * t);
}

const B = KEYROOM_BOUNDS;
/** World points where the fire light is read: the room's centre and just inside its entry doorway. */
export const KEYROOM_UNLIT_SAMPLE_POINTS: readonly (readonly [number, number, number])[] = [
  [(B.min[0] + B.max[0]) / 2, (B.min[1] + B.max[1]) / 2, (B.min[2] + B.max[2]) / 2],
  [0, (B.min[1] + B.max[1]) / 2, B.max[2] - 0.5],
];

/** One point light as three hands it to a shader (view-space position, colour times strength, reach, falloff). */
export interface UnlitFillLightEntry {
  position: { x: number; y: number; z: number };
  color: { r: number; g: number; b: number };
  distance: number;
  decay: number;
}

/** three's point-light falloff (`getDistanceAttenuation`) at `d` metres. */
export function pointLightFalloff(d: number, cutoff: number, decay: number): number {
  let falloff = 1 / Math.max(Math.pow(d, decay), 0.01);
  if (cutoff > 0) {
    const t = Math.min(1, Math.max(0, 1 - Math.pow(d / cutoff, 4)));
    falloff *= t * t;
  }
  return falloff;
}

/**
 * The fire light reaching the room: for each sample point the sum over the `lights` near it of luminance times
 * falloff times `keyroomFireReach`, and of those the largest. `cameraWorld` holds the 16 elements of the world matrix of the camera whose view
 * space the light positions are in.
 */
export function keyroomFireLight(
  lights: readonly UnlitFillLightEntry[],
  cameraWorld: ArrayLike<number>,
  points: readonly (readonly [number, number, number])[] = KEYROOM_UNLIT_SAMPLE_POINTS,
): number {
  const e = cameraWorld;
  let most = 0;
  for (const point of points) {
    let sum = 0;
    for (const light of lights) {
      const lum = 0.2126 * light.color.r + 0.7152 * light.color.g + 0.0722 * light.color.b;
      if (!(lum > 0)) continue;
      const p = light.position;
      const dx = e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12] - point[0];
      const dy = e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13] - point[1];
      const dz = e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14] - point[2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const reach = keyroomFireReach(d);
      if (reach > 0) sum += lum * pointLightFalloff(d, light.distance, light.decay) * reach;
    }
    if (sum > most) most = sum;
  }
  return most;
}

/** The fill's share, 0 to 1, for a fire-light reading and the gate's hold (share of wall torches burning). */
export function keyroomUnlitFillShare(fireLight: number, hold: number): number {
  if (hold > 0 || !(fireLight < KEYROOM_UNLIT_FILL_OFF_ABOVE)) return 0;
  if (fireLight <= KEYROOM_UNLIT_FILL_FULL_BELOW) return 1;
  return (KEYROOM_UNLIT_FILL_OFF_ABOVE - fireLight) / (KEYROOM_UNLIT_FILL_OFF_ABOVE - KEYROOM_UNLIT_FILL_FULL_BELOW);
}

type EmissiveMaterial = THREE.Material & { emissive: THREE.Color; emissiveIntensity: number; emissiveMap?: THREE.Texture | null };

interface Worn {
  share: number;
  base: THREE.Color;
  baseIntensity: number;
}
const worn = new WeakMap<THREE.Material, Worn>();

function takesFill(material: THREE.Material): material is EmissiveMaterial {
  const m = material as Partial<EmissiveMaterial>;
  if (!m.emissive || !(m.emissive as THREE.Color).isColor || typeof m.emissiveIntensity !== 'number') return false;
  if (m.emissiveMap) return false;
  // A material that glows by itself (fire, the lit sand curtain) is left alone.
  const e = m.emissive;
  return (e.r + e.g + e.b) * m.emissiveIntensity === 0;
}

/**
 * Puts the fill on one material at `share`, or takes it off at 0: then the material holds exactly the
 * emissive colour and strength it had before the fill went on. Returns the share the material wears.
 */
export function wearKeyroomUnlitFill(material: THREE.Material, share: number): number {
  const rec = worn.get(material);
  if (!rec) {
    if (share <= 0 || !takesFill(material)) return 0;
    const fresh: Worn = { share, base: material.emissive.clone(), baseIntensity: material.emissiveIntensity };
    worn.set(material, fresh);
    material.emissive.setRGB(KEYROOM_UNLIT_FLOOR[0] * share, KEYROOM_UNLIT_FLOOR[1] * share, KEYROOM_UNLIT_FLOOR[2] * share);
    material.emissiveIntensity = 1;
    return share;
  }
  const m = material as EmissiveMaterial;
  if (share <= 0) {
    m.emissive.copy(rec.base);
    m.emissiveIntensity = rec.baseIntensity;
    worn.delete(material);
    return 0;
  }
  if (share !== rec.share) {
    rec.share = share;
    m.emissive.setRGB(KEYROOM_UNLIT_FLOOR[0] * share, KEYROOM_UNLIT_FLOOR[1] * share, KEYROOM_UNLIT_FLOOR[2] * share);
    m.emissiveIntensity = 1;
  }
  return share;
}

// three's own light list (the same array every frame, refilled by three before anything is drawn) and the
// share worked out for the frame in hand; one share serves every material of the room.
const feed: { lights: unknown; frame: number | undefined; share: number } = { lights: null, frame: undefined, share: 0 };

/** Remembers three's point-light list (the gate hands it over whenever a gated material uploads its uniforms). */
export function noteKeyroomPointLights(lights: unknown): void {
  if (Array.isArray(lights)) feed.lights = lights;
}

/** The fill's share in the frame in hand (0 until three's light list is known). */
export function keyroomUnlitFillNow(): number {
  return feed.share;
}

/**
 * Called by each gated material just before it is drawn: works the share out once a frame from three's
 * light list (already set up for `camera`) and puts it on the material. Returns the share worn.
 */
export function applyKeyroomUnlitFill(material: THREE.Material, camera: THREE.Camera, hold: number, frame?: number): number {
  if (frame === undefined || frame !== feed.frame) {
    feed.frame = frame;
    feed.share = Array.isArray(feed.lights)
      ? keyroomUnlitFillShare(keyroomFireLight(feed.lights as UnlitFillLightEntry[], camera.matrixWorld.elements), hold)
      : 0;
  }
  return wearKeyroomUnlitFill(material, feed.share);
}
