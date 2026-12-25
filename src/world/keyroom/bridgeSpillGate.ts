// Key Room (Area 6) light gate: once the room's own wall torches burn, the entry wall holds back the
// Bridge's fire light (Order 495ei).
//
// Point lights cast no shadows in this build, so the two Bridge fire bowls (1.7 m behind the Key Room's
// entry wall, reach 18 m) lit every Key Room surface straight through the stone, and with its torches
// burning the room still read as one flat orange wash instead of pale limestone lit by its own two wall
// torches. This gate is a small shader step on the Key Room's own lit materials: a point light that stands
// behind the entry wall plane reaches a surface inside the room with only a fraction of its strength (the
// share that would come in through the open entry doorway).
//
// Three smooth terms, so nothing steps:
//  - the hold follows how many of the room's wall torches burn: with none lit the room is drawn exactly as
//    before (the Bridge light is all it has, so it never falls to black); with both lit the hold is full;
//  - it grows with the light's distance behind the wall, so a light carried up to and through the doorway
//    (the walker's torch) is let in without a step at the throat;
//  - it grows with the surface's depth into the room, so the floor just inside the doorway meets the Bridge
//    floor at the same brightness.
// With the Bridge light held back the two wall torches alone colour the stone, so the same step lets them
// burn pale on the room's own surfaces (the torch lights themselves keep their colours: they have no
// shadows either and reach the Bridge through the wall, and nothing outside the room may change).
// Other lights inside the room are untouched, and a surface outside the room is untouched even when it
// wears a gated material.
import * as THREE from 'three';
import { KEYROOM_BOUNDS, KEYROOM_TORCH_LIGHT } from './spec';

/** World z of the gate plane: just outside the room face of the entry wall (room z-span is [-70, -66]). */
export const KEYROOM_ENTRY_WALL_GATE_Z = KEYROOM_BOUNDS.max[2] + 0.1;

/** Share of a fully held Bridge-side point light that still reaches a Key Room surface. */
export const KEYROOM_BRIDGE_SPILL = 0.2;

/**
 * Metres behind the gate plane over which the hold rises from none to full. A light in the doorway is not
 * held at all; the Bridge fire bowls (1.7 m behind the plane) are held in full.
 */
export const KEYROOM_BRIDGE_SPILL_RAMP_M = 1.3;

/** Metres into the room over which the hold rises from none (at the doorway) to full. */
export const KEYROOM_BRIDGE_SPILL_DEPTH_M = 1.5;

/**
 * The room's two wall torches and the paler flame colour each shows on the room's own stone. The shader
 * tells them apart by their reach, which no other light of the room shares.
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
export const KEYROOM_BRIDGE_SPILL_KEY = 'keyroom_bridge_spill_v2';

/**
 * The hold, 0 to 1, shared by every gated material: the share of the room's wall torches that burn.
 * 0 (the start value) draws the room exactly as without the gate.
 */
export const keyroomBridgeHold: { value: number } = { value: 0 };

/** Sets the hold from the wall torches' lit states (the room calls this whenever it applies its torch state). */
export function setKeyroomBridgeHold(torchLit: readonly boolean[]): number {
  const lit = torchLit.reduce((n, on) => n + (on ? 1 : 0), 0);
  keyroomBridgeHold.value = torchLit.length > 0 ? lit / torchLit.length : 0;
  return keyroomBridgeHold.value;
}

const LIGHTS_PARS = '#include <lights_pars_begin>';

/** Marks around the gate in a compiled shader (for tools that compare a frame with and without it). */
export const KEYROOM_GATE_MARK_BEGIN = '// keyroom-bridge-gate-begin';
export const KEYROOM_GATE_MARK_END = '// keyroom-bridge-gate-end';

/** The GLSL placed after `lights_pars_begin`: a wrapper around three's own `getPointLightInfo`. */
export function keyroomBridgeSpillChunk(
  gateZ: number = KEYROOM_ENTRY_WALL_GATE_Z,
  spill: number = KEYROOM_BRIDGE_SPILL,
  rampM: number = KEYROOM_BRIDGE_SPILL_RAMP_M,
  depthM: number = KEYROOM_BRIDGE_SPILL_DEPTH_M,
): string {
  const z = gateZ.toFixed(3);
  const pale = KEYROOM_PALE_TORCHES.map((torch) => {
    const [r, g, b] = keyroomTorchTint(torch.from, torch.to);
    return `  if ( abs( pointLight.distance - ${torch.reachM.toFixed(3)} ) < 0.001 ) light.color *= mix( vec3( 1.0 ), vec3( ${r.toFixed(5)}, ${g.toFixed(5)}, ${b.toFixed(5)} ), keyroomDeep );`;
  }).join('\n');
  return /* glsl */ `
${KEYROOM_GATE_MARK_BEGIN}
#if NUM_POINT_LIGHTS > 0
uniform float keyroomBridgeHold;
void keyroomGetPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
  getPointLightInfo( pointLight, geometryPosition, light );
  // World z of the light and of the surface point, from their view-space positions.
  float keyroomLightZ = dot( viewMatrix[ 2 ].xyz, pointLight.position - viewMatrix[ 3 ].xyz );
  float keyroomFragZ = dot( viewMatrix[ 2 ].xyz, geometryPosition - viewMatrix[ 3 ].xyz );
  // 0 on the Bridge and at the doorway, 1 from ${depthM.toFixed(1)} m into the room.
  float keyroomDeep = smoothstep( 0.0, ${depthM.toFixed(3)}, ${z} - keyroomFragZ );
  float keyroomWalled = smoothstep( ${z}, ${(gateZ + rampM).toFixed(3)}, keyroomLightZ ) * keyroomDeep;
  light.color *= 1.0 - keyroomBridgeHold * keyroomWalled * ${(1 - spill).toFixed(4)};
  // The room's own wall torches burn pale on the room's stone.
${pale}
}
#define getPointLightInfo keyroomGetPointLightInfo
#endif
${KEYROOM_GATE_MARK_END}
`;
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
 * Puts the gate on one lit material (once; a second call does nothing). An earlier `onBeforeCompile` and
 * an earlier program key are kept and run first. Returns true when the material carries the gate afterwards.
 */
export function gateBridgeSpill(material: THREE.Material | null | undefined): boolean {
  if (!material || !isLitByPointLights(material)) return false;
  if (gated.has(material)) return true;

  const earlierCompile = material.onBeforeCompile;
  const ownKey = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey');
  const earlierKey = material.customProgramCacheKey;
  const chunk = keyroomBridgeSpillChunk();
  gated.add(material);

  material.onBeforeCompile = (shader, renderer): void => {
    earlierCompile.call(material, shader, renderer);
    const fragment = shader.fragmentShader;
    if (typeof fragment !== 'string' || !fragment.includes(LIGHTS_PARS) || fragment.includes('keyroomGetPointLightInfo')) return;
    shader.fragmentShader = fragment.replace(LIGHTS_PARS, `${LIGHTS_PARS}\n${chunk}`);
    if (shader.uniforms) shader.uniforms.keyroomBridgeHold = keyroomBridgeHold;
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
