// Key Room (Area 6) light gate: the entry wall stops the Bridge's fire light (Order 495ei).
//
// Point lights cast no shadows in this build, so the two Bridge fire bowls (1.8 m behind the Key Room's
// entry wall, reach 18 m) lit every Key Room surface straight through the stone and the room read as one
// flat orange wash instead of pale limestone lit by its own two wall torches. This gate is a small shader
// step on the Key Room's own lit materials: a point light that stands on the Bridge side of the entry wall
// plane reaches a surface on the room side of that plane with only a fraction of its strength (the share
// that would come in through the open entry doorway). Lights inside the room are untouched, and a surface
// outside the room is untouched even when it wears a gated material.
import * as THREE from 'three';
import { KEYROOM_BOUNDS } from './spec';

/** World z of the gate plane: just outside the room face of the entry wall (room z-span is [-70, -66]). */
export const KEYROOM_ENTRY_WALL_GATE_Z = KEYROOM_BOUNDS.max[2] + 0.1;

/** Share of a Bridge-side point light that still reaches a Key Room surface (through the entry doorway). */
export const KEYROOM_BRIDGE_SPILL = 0.2;

/** Program cache key part; change it whenever the chunk below changes. */
export const KEYROOM_BRIDGE_SPILL_KEY = 'keyroom_bridge_spill_v1';

const LIGHTS_PARS = '#include <lights_pars_begin>';

/** The GLSL placed after `lights_pars_begin`: a wrapper around three's own `getPointLightInfo`. */
export function keyroomBridgeSpillChunk(
  gateZ: number = KEYROOM_ENTRY_WALL_GATE_Z,
  spill: number = KEYROOM_BRIDGE_SPILL,
): string {
  return /* glsl */ `
#if NUM_POINT_LIGHTS > 0
void keyroomGetPointLightInfo( in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
  getPointLightInfo( pointLight, geometryPosition, light );
  // World z of the light and of the surface point, from their view-space positions.
  float keyroomLightZ = dot( viewMatrix[ 2 ].xyz, pointLight.position - viewMatrix[ 3 ].xyz );
  float keyroomFragZ = dot( viewMatrix[ 2 ].xyz, geometryPosition - viewMatrix[ 3 ].xyz );
  float keyroomWalled = step( ${gateZ.toFixed(3)}, keyroomLightZ ) * step( keyroomFragZ, ${gateZ.toFixed(3)} );
  light.color *= 1.0 - keyroomWalled * ${(1 - spill).toFixed(4)};
}
#define getPointLightInfo keyroomGetPointLightInfo
#endif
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
  gated.add(material);

  const earlierCompile = material.onBeforeCompile;
  const ownKey = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey');
  const earlierKey = material.customProgramCacheKey;
  const chunk = keyroomBridgeSpillChunk();

  material.onBeforeCompile = (shader, renderer): void => {
    earlierCompile.call(material, shader, renderer);
    const fragment = shader.fragmentShader;
    if (typeof fragment !== 'string' || !fragment.includes(LIGHTS_PARS) || fragment.includes('keyroomGetPointLightInfo')) return;
    shader.fragmentShader = fragment.replace(LIGHTS_PARS, `${LIGHTS_PARS}\n${chunk}`);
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
