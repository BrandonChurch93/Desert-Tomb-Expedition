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
//
// Frame time: this renderer runs every point light of the whole world on every pixel, so a hold worked
// out for each of them cost +24 % on the software renderer (measured on the walk at tick 15,780). The
// step therefore sits in three's own point-light loop, behind a reach test: a light whose reach ends
// before the surface adds exactly nothing in three's falloff, so it is skipped, hold and all. That part
// changes no pixel and pays for the hold.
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
export const KEYROOM_BRIDGE_SPILL_KEY = 'keyroom_bridge_spill_v3';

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
const LIGHTS_BEGIN = '#include <lights_fragment_begin>';

/** The uniform line placed after `lights_pars_begin`. */
export const KEYROOM_GATE_UNIFORM = 'uniform float keyroomBridgeHold;';

/** Marks around the gated light step in a compiled shader (for tools that compare a frame with and without it). */
export const KEYROOM_GATE_MARK_BEGIN = '// keyroom-bridge-gate-begin';
export const KEYROOM_GATE_MARK_END = '// keyroom-bridge-gate-end';

const STOCK_DECLARE = '\tPointLight pointLight;';
const STOCK_LOOP_HEAD = '\t\tpointLight = pointLights[ i ];\n\t\tgetPointLightInfo( pointLight, geometryPosition, directLight );';
const STOCK_LOOP_TAIL =
  '\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_SPOT_LIGHTS > 0 )';

/**
 * three's own `lights_fragment_begin` with the gate in its point-light loop, or null when three words that
 * loop differently (then no material is gated and the room is drawn as before).
 *
 * Added to the loop, nothing else changed:
 *  - a reach test in front of each light (a light out of reach is skipped; it adds nothing anyway);
 *  - the hold: a light behind the gate plane is scaled down for a surface inside the room;
 *  - the pale tint of the room's own two wall torches on a surface inside the room.
 */
export function keyroomBridgeSpillChunk(
  gateZ: number = KEYROOM_ENTRY_WALL_GATE_Z,
  spill: number = KEYROOM_BRIDGE_SPILL,
  rampM: number = KEYROOM_BRIDGE_SPILL_RAMP_M,
  depthM: number = KEYROOM_BRIDGE_SPILL_DEPTH_M,
  stock: string = THREE.ShaderChunk.lights_fragment_begin,
): string | null {
  if (!stock.includes(STOCK_DECLARE) || !stock.includes(STOCK_LOOP_HEAD) || !stock.includes(STOCK_LOOP_TAIL)) return null;
  const z = gateZ.toFixed(3);
  const pale = KEYROOM_PALE_TORCHES.map((torch) => {
    const [r, g, b] = keyroomTorchTint(torch.from, torch.to);
    return `\t\tif ( abs( pointLight.distance - ${torch.reachM.toFixed(3)} ) < 0.001 ) directLight.color *= mix( vec3( 1.0 ), vec3( ${r.toFixed(5)}, ${g.toFixed(5)}, ${b.toFixed(5)} ), keyroomDeep );`;
  }).join('\n');
  const body = stock
    .replace(
      STOCK_DECLARE,
      `${STOCK_DECLARE}
	vec3 keyroomToLight;
	// World z from view space: column 2 of the view rotation dotted with ( position - translation ).
	// keyroomDeep is 0 on the Bridge and at the doorway, 1 from ${depthM.toFixed(1)} m into the room.
	float keyroomDeep = smoothstep( 0.0, ${depthM.toFixed(3)}, ${z} - dot( viewMatrix[ 2 ].xyz, geometryPosition - viewMatrix[ 3 ].xyz ) );
	float keyroomSurfaceHold = keyroomBridgeHold * ${(1 - spill).toFixed(4)} * keyroomDeep;
	float keyroomGateInView = ${z} + dot( viewMatrix[ 2 ].xyz, viewMatrix[ 3 ].xyz );`,
    )
    .replace(
      STOCK_LOOP_HEAD,
      `		pointLight = pointLights[ i ];
		keyroomToLight = pointLight.position - geometryPosition;
		if ( pointLight.distance == 0.0 || dot( keyroomToLight, keyroomToLight ) < pointLight.distance * pointLight.distance ) {
		getPointLightInfo( pointLight, geometryPosition, directLight );
		directLight.color *= 1.0 - keyroomSurfaceHold * smoothstep( 0.0, ${rampM.toFixed(3)}, dot( viewMatrix[ 2 ].xyz, pointLight.position ) - keyroomGateInView );
${pale}`,
    )
    .replace(
      STOCK_LOOP_TAIL,
      `		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 )`,
    );
  return `${KEYROOM_GATE_MARK_BEGIN}\n${body}\n${KEYROOM_GATE_MARK_END}`;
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
  if (chunk === null) return false;
  gated.add(material);

  material.onBeforeCompile = (shader, renderer): void => {
    earlierCompile.call(material, shader, renderer);
    const fragment = shader.fragmentShader;
    if (typeof fragment !== 'string' || !fragment.includes(LIGHTS_PARS) || !fragment.includes(LIGHTS_BEGIN)) return;
    shader.fragmentShader = fragment.replace(LIGHTS_PARS, `${LIGHTS_PARS}\n${KEYROOM_GATE_UNIFORM}`).replace(LIGHTS_BEGIN, chunk);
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
