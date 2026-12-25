// Key Room (Area 6) light gate: once the room's own wall torches burn, the entry wall holds back the
// Bridge's fire light (Order 495ei).
//
// Point lights cast no shadows in this build, so the two Bridge fire bowls (1.7 m behind the Key Room's
// entry wall, reach 18 m) lit every Key Room surface straight through the stone, and with its torches
// burning the room still read as one flat orange wash instead of pale limestone lit by its own two wall
// torches. With the gate, a point light that stands behind the entry wall plane reaches the Key Room's
// own lit materials with only a fraction of its strength (the share that would come in through the open
// entry doorway), and the room's two wall torches burn pale on the room's own stone.
//
// Frame time: this renderer runs every point light of the whole world on every pixel, so any step in the
// shader's point-light loop is paid 67 times a pixel (measured on the software renderer: +24 % to +27 %
// on the walk at tick 15,780, with or without a reach test). The gate therefore adds NO shader work. The
// Key Room's lit materials read their point lights from a list of their own, `keyroomPointLights`, in
// place of three's `pointLights`: same lights, same order, same positions, reach and falloff, and only
// the colour of a held or pale light scaled, once a frame, on the CPU. The fragment stage differs from
// three's by that one name.
//
//  - the hold follows how many of the room's wall torches burn: with none lit the materials are handed
//    three's own list, untouched, so the room is drawn exactly as before (the Bridge light is all it has,
//    so it never falls to black); with both lit the hold is full;
//  - it grows with the light's distance behind the wall, so a light carried up to and through the doorway
//    (the walker's torch) is let in without a step.
// The light objects themselves are never changed: they have no shadows either and reach the Bridge through
// the wall, and nothing outside the room may change.
import * as THREE from 'three';
import { KEYROOM_BOUNDS, KEYROOM_TORCH_LIGHT } from './spec';
import { applyKeyroomUnlitFill, noteKeyroomPointLights } from './unlitFill';

/** World z of the gate plane: just outside the room face of the entry wall (room z-span is [-70, -66]). */
export const KEYROOM_ENTRY_WALL_GATE_Z = KEYROOM_BOUNDS.max[2] + 0.1;

/** Share of a light far behind the entry wall that still reaches the room at full hold (the doorway's share). */
export const KEYROOM_BRIDGE_SPILL = 0.2;

/**
 * Metres behind the gate plane over which the hold rises from none to full. A light in the doorway is not
 * held at all; the Bridge fire bowls (1.7 m behind the plane) are held in full.
 */
export const KEYROOM_BRIDGE_SPILL_RAMP_M = 1.3;

/**
 * The room's two wall torches and the paler flame colour each shows on the room's own stone. They are told
 * apart in the light list by their reach, which no other light of the world shares.
 */
export const KEYROOM_PALE_TORCHES = [
  { id: 'torch_right_wall', reachM: KEYROOM_TORCH_LIGHT.distance * 1.15, from: 0xffa648, to: 0xffd8a8 },
  { id: 'torch_far_wall', reachM: KEYROOM_TORCH_LIGHT.distance * 0.78, from: 0xffc272, to: 0xffe0b8 },
] as const;

/** Per-channel factor (in the renderer's working colour space) that turns light colour `from` into `to`. */
export function keyroomTorchTint(from: number, to: number): [number, number, number] {
  const a = new THREE.Color(from);
  const b = new THREE.Color(to);
  return [b.r / a.r, b.g / a.g, b.b / a.b];
}

/** Program cache key part; change it whenever the chunk below changes. */
export const KEYROOM_BRIDGE_SPILL_KEY = 'keyroom_bridge_spill_v4';

/** The hold, 0 to 1, shared by every gated material: the share of the room's wall torches that burn. */
export const keyroomBridgeHold: { value: number } = { value: 0 };

/** Sets the hold from the wall torches' lit states (the room calls this whenever it applies its torch state). */
export function setKeyroomBridgeHold(torchLit: readonly boolean[]): number {
  const lit = torchLit.reduce((n, on) => n + (on ? 1 : 0), 0);
  keyroomBridgeHold.value = torchLit.length > 0 ? lit / torchLit.length : 0;
  return keyroomBridgeHold.value;
}

const LIGHTS_PARS = '#include <lights_pars_begin>';
const LIGHTS_BEGIN = '#include <lights_fragment_begin>';
/** The Key Room's own point-light list, declared right after three's light declarations. */
export const KEYROOM_GATE_UNIFORM =
  '#if NUM_POINT_LIGHTS > 0\nuniform PointLight keyroomPointLights[ NUM_POINT_LIGHTS ];\n#endif';
/** Marks around the gated light step in a compiled fragment stage (a proof tool cuts between them). */
export const KEYROOM_GATE_MARK_BEGIN = '// keyroom-bridge-gate-begin';
export const KEYROOM_GATE_MARK_END = '// keyroom-bridge-gate-end';

const STOCK_LIST = 'pointLights';
const STOCK_READ = 'pointLight = pointLights[ i ];';
const GATED_READ = 'pointLight = keyroomPointLights[ i ];';

/**
 * three's own `lights_fragment_begin` reading the Key Room's point-light list in place of three's, nothing
 * else changed; or null when three words that read differently (then no material is gated and the room is
 * drawn as before).
 */
export function keyroomBridgeSpillChunk(stock: string = THREE.ShaderChunk.lights_fragment_begin): string | null {
  if (stock.split(STOCK_READ).length !== 2 || stock.split(STOCK_LIST).length !== 2) return null;
  return `${KEYROOM_GATE_MARK_BEGIN}\n${stock.replace(STOCK_READ, GATED_READ)}\n${KEYROOM_GATE_MARK_END}`;
}

/** One point light as three hands it to a shader: position in view space, colour times strength, reach, falloff. */
export interface KeyroomPointLightEntry {
  position: THREE.Vector3;
  color: THREE.Color;
  distance: number;
  decay: number;
}

/** The share of a point light at world z `lightZ` that reaches the room's materials at the given hold. */
export function keyroomLightShare(
  hold: number,
  lightZ: number,
  gateZ: number = KEYROOM_ENTRY_WALL_GATE_Z,
  spill: number = KEYROOM_BRIDGE_SPILL,
  rampM: number = KEYROOM_BRIDGE_SPILL_RAMP_M,
): number {
  const t = Math.min(1, Math.max(0, (lightZ - gateZ) / rampM));
  return 1 - hold * (1 - spill) * t * t * (3 - 2 * t);
}

const PALE = KEYROOM_PALE_TORCHES.map((torch) => ({ reachM: torch.reachM, tint: keyroomTorchTint(torch.from, torch.to) }));

/**
 * Fills `out` with the Key Room's view of three's point lights `stock`: each entry shares the stock entry's
 * position and copies its reach and falloff; only the colour is scaled, by the hold for a light behind the
 * entry wall and by the pale tint for the room's two wall torches. `worldZRow` is row z of the camera's
 * world matrix (elements 2, 6, 10, 14): the entries' positions are in that camera's view space.
 */
export function fillKeyroomPointLights(
  stock: readonly KeyroomPointLightEntry[],
  out: KeyroomPointLightEntry[],
  hold: number,
  worldZRow: readonly [number, number, number, number],
): KeyroomPointLightEntry[] {
  for (let i = 0; i < stock.length; i++) {
    const src = stock[i];
    const dst = out[i] ?? (out[i] = { position: src.position, color: new THREE.Color(), distance: 0, decay: 0 });
    dst.position = src.position;
    dst.distance = src.distance;
    dst.decay = src.decay;
    const p = src.position;
    const share = keyroomLightShare(hold, worldZRow[0] * p.x + worldZRow[1] * p.y + worldZRow[2] * p.z + worldZRow[3]);
    let r = src.color.r * share;
    let g = src.color.g * share;
    let b = src.color.b * share;
    for (const torch of PALE) {
      if (Math.abs(src.distance - torch.reachM) < 0.001) {
        r *= torch.tint[0];
        g *= torch.tint[1];
        b *= torch.tint[2];
      }
    }
    dst.color.setRGB(r, g, b);
  }
  out.length = stock.length;
  return out;
}

// The camera of the draw in hand (set by each gated material just before it is drawn) and the list worked
// out for the frame in hand; one list serves every gated material.
const view: { camera: THREE.Camera | null } = { camera: null };
const feed: { stock: unknown; frame: number | undefined; hold: number; out: KeyroomPointLightEntry[] } = {
  stock: null,
  frame: undefined,
  hold: 0,
  out: [],
};

/**
 * The list a gated material uploads as `keyroomPointLights`: three's own list while no wall torch burns
 * (or before any camera is known), else the held and tinted copy, worked out once a frame.
 */
export function keyroomPointLightFeed(stock: unknown, frame?: number): unknown {
  const hold = keyroomBridgeHold.value;
  const camera = view.camera;
  if (!Array.isArray(stock) || hold <= 0 || !camera) return stock;
  if (frame !== undefined && feed.frame === frame && feed.stock === stock && feed.hold === hold) return feed.out;
  const e = camera.matrixWorld.elements;
  fillKeyroomPointLights(stock as KeyroomPointLightEntry[], feed.out, hold, [e[2], e[6], e[10], e[14]]);
  feed.stock = stock;
  feed.frame = frame;
  feed.hold = hold;
  return feed.out;
}

const gated = new WeakSet<THREE.Material>();

function isLitByPointLights(material: THREE.Material): boolean {
  const m = material as THREE.Material & {
    isMeshLambertMaterial?: boolean;
    isMeshStandardMaterial?: boolean;
    isMeshPhongMaterial?: boolean;
    isMeshToonMaterial?: boolean;
  };
  return Boolean(m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial);
}

/** True when the material already carries the gate. */
export function hasBridgeSpillGate(material: THREE.Material): boolean {
  return gated.has(material);
}

/**
 * Puts the gate on one lit material (once; a second call does nothing). An earlier `onBeforeCompile`, an
 * earlier `onBeforeRender` and an earlier program key are kept and run first. Returns true when the material
 * carries the gate afterwards.
 */
export function gateBridgeSpill(material: THREE.Material | null | undefined): boolean {
  if (!material || !isLitByPointLights(material)) return false;
  if (gated.has(material)) return true;

  const earlierCompile = material.onBeforeCompile;
  const earlierRender = material.onBeforeRender;
  const ownKey = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey');
  const earlierKey = material.customProgramCacheKey;
  const chunk = keyroomBridgeSpillChunk();
  if (chunk === null) return false;
  gated.add(material);

  material.onBeforeCompile = (shader, renderer): void => {
    earlierCompile.call(material, shader, renderer);
    const fragment = shader.fragmentShader;
    if (typeof fragment !== 'string' || !fragment.includes(LIGHTS_PARS) || !fragment.includes(LIGHTS_BEGIN)) return;
    shader.fragmentShader = fragment.replace(LIGHTS_PARS, `${LIGHTS_PARS}\n${KEYROOM_GATE_UNIFORM}`).replace(LIGHTS_BEGIN, chunk);
    const uniforms = shader.uniforms as Record<string, { value: unknown } | undefined> | undefined;
    if (!uniforms) return;
    // Read when the uniforms are uploaded: by then three has set its own list up for the camera in hand.
    uniforms.keyroomPointLights = {
      get value(): unknown {
        const frame = (renderer as THREE.WebGLRenderer | undefined)?.info?.render?.frame;
        noteKeyroomPointLights(uniforms.pointLights?.value);
        return keyroomPointLightFeed(uniforms.pointLights?.value, typeof frame === 'number' ? frame : undefined);
      },
    };
  };
  material.onBeforeRender = (renderer, scene, camera, geometry, object, group): void => {
    earlierRender.call(material, renderer, scene, camera, geometry, object, group);
    view.camera = camera;
    // The dim floor fill of the room with no fire light at all (Order 495et); off whenever a fire reaches the room.
    const frame = (renderer as THREE.WebGLRenderer | undefined)?.info?.render?.frame;
    applyKeyroomUnlitFill(material, camera, keyroomBridgeHold.value, typeof frame === 'number' ? frame : undefined);
  };
  material.customProgramCacheKey = (): string =>
    `${ownKey ? earlierKey.call(material) : earlierCompile.toString()}|${KEYROOM_BRIDGE_SPILL_KEY}`;
  material.needsUpdate = true;
  return true;
}

/** Puts the gate on every lit material worn by a mesh under `root`, and on the listed spares. Returns how many carry it. */
export function gateBridgeSpillUnder(root: THREE.Object3D, spares: Iterable<THREE.Material> = []): number {
  const seen = new Set<THREE.Material>();
  root.traverse((obj) => {
    const worn = (obj as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!worn) return;
    for (const m of Array.isArray(worn) ? worn : [worn]) if (gateBridgeSpill(m)) seen.add(m);
  });
  for (const m of spares) if (gateBridgeSpill(m)) seen.add(m);
  return seen.size;
}
