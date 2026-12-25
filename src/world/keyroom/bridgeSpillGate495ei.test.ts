// Order 495ei: once the Key Room's own wall torches burn, its entry wall holds back the Bridge's fire light,
// so the room is lit by its two torches and its limestone reads pale instead of flat orange.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildKeyroomUnit } from './index';
import { KEYROOM_BOUNDS } from './spec';
import {
  gateBridgeSpill,
  gateBridgeSpillUnder,
  hasBridgeSpillGate,
  keyroomBridgeHold,
  keyroomBridgeSpillChunk,
  keyroomTorchTint,
  setKeyroomBridgeHold,
  KEYROOM_BRIDGE_SPILL,
  KEYROOM_BRIDGE_SPILL_DEPTH_M,
  KEYROOM_BRIDGE_SPILL_KEY,
  KEYROOM_BRIDGE_SPILL_RAMP_M,
  KEYROOM_ENTRY_WALL_GATE_Z,
  KEYROOM_GATE_MARK_BEGIN,
  KEYROOM_GATE_MARK_END,
  KEYROOM_GATE_UNIFORM,
  KEYROOM_PALE_TORCHES,
} from './bridgeSpillGate';

const PARS = '#include <lights_pars_begin>';
const BEGIN = '#include <lights_fragment_begin>';
const LIT = `#include <common>\n${PARS}\nvoid main() {\n${BEGIN}\n}\n`;
const REACH_TEST = 'if ( pointLight.distance == 0.0 || dot( keyroomToLight, keyroomToLight ) < pointLight.distance * pointLight.distance ) {';
type FakeShader = THREE.WebGLProgramParametersWithUniforms;
const fakeShader = (fragmentShader: string): FakeShader =>
  ({ fragmentShader, vertexShader: '#include <common>\n#include <begin_vertex>\n', uniforms: {} }) as unknown as FakeShader;
const compileShader = (m: THREE.Material, fragment: string): FakeShader => {
  const shader = fakeShader(fragment);
  m.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  return shader;
};
const compile = (m: THREE.Material, fragment: string): string => compileShader(m, fragment).fragmentShader;
const litMaterialsUnder = (root: THREE.Object3D): THREE.Material[] => {
  const out = new Set<THREE.Material>();
  root.traverse((obj) => {
    const worn = (obj as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!worn) return;
    for (const m of Array.isArray(worn) ? worn : [worn]) {
      if (m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhongMaterial) out.add(m);
    }
  });
  return [...out];
};
/** GLSL smoothstep. */
const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
/** The share of a point light that reaches a surface, as the chunk computes it. */
const share = (hold: number, lightZ: number, fragZ: number): number =>
  1 -
  hold *
    smooth(KEYROOM_ENTRY_WALL_GATE_Z, KEYROOM_ENTRY_WALL_GATE_Z + KEYROOM_BRIDGE_SPILL_RAMP_M, lightZ) *
    smooth(0, KEYROOM_BRIDGE_SPILL_DEPTH_M, KEYROOM_ENTRY_WALL_GATE_Z - fragZ) *
    (1 - KEYROOM_BRIDGE_SPILL);

const BOWL_Z = -64.2; // the two Bridge fire bowls
const DEEP_Z = -68.0; // the pedestal, mid room

describe('Key Room Bridge-light gate (Order 495ei)', () => {
  it('stands just outside the entry wall, between the room and the Bridge fire bowls', () => {
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeCloseTo(-65.9, 6);
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeGreaterThan(KEYROOM_BOUNDS.max[2]);
    expect(BOWL_Z).toBeGreaterThan(KEYROOM_ENTRY_WALL_GATE_Z + KEYROOM_BRIDGE_SPILL_RAMP_M);
    expect(KEYROOM_BRIDGE_SPILL).toBeGreaterThan(0);
    expect(KEYROOM_BRIDGE_SPILL).toBeLessThanOrEqual(0.3);
    expect(KEYROOM_BRIDGE_SPILL_DEPTH_M).toBeLessThan(KEYROOM_BOUNDS.length / 2);
  });

  it("the chunk is three's own light step with the reach test, the hold and the pale tint in its point-light loop, nothing else", () => {
    const stock = THREE.ShaderChunk.lights_fragment_begin;
    const chunk = keyroomBridgeSpillChunk();
    expect(chunk).not.toBeNull();
    const text = chunk as string;
    expect(text.startsWith(KEYROOM_GATE_MARK_BEGIN)).toBe(true);
    expect(text.endsWith(KEYROOM_GATE_MARK_END)).toBe(true);
    expect(text).toContain(
      'float keyroomDeep = smoothstep( 0.0, 1.500, -65.900 - dot( viewMatrix[ 2 ].xyz, geometryPosition - viewMatrix[ 3 ].xyz ) );',
    );
    expect(text).toContain(`float keyroomSurfaceHold = keyroomBridgeHold * ${(1 - KEYROOM_BRIDGE_SPILL).toFixed(4)} * keyroomDeep;`);
    expect(text).toContain('float keyroomGateInView = -65.900 + dot( viewMatrix[ 2 ].xyz, viewMatrix[ 3 ].xyz );');
    const HOLD =
      'directLight.color *= 1.0 - keyroomSurfaceHold * smoothstep( 0.0, 1.300, dot( viewMatrix[ 2 ].xyz, pointLight.position ) - keyroomGateInView );';
    expect(text).toContain(HOLD);
    expect(text).toContain(REACH_TEST);
    // Order inside the loop: reach test, three's own light read, the hold, then the surface is lit.
    const read = text.indexOf('getPointLightInfo( pointLight, geometryPosition, directLight );');
    const hold = text.indexOf(HOLD);
    expect(text.indexOf(REACH_TEST)).toBeGreaterThan(0);
    expect(text.indexOf(REACH_TEST)).toBeLessThan(read);
    expect(read).toBeLessThan(hold);
    expect(hold).toBeLessThan(text.indexOf('RE_Direct( directLight', hold));
    // Taking the added lines out gives three's own chunk back, line for line.
    const added = (line: string): boolean => line.includes('keyroom') || line.includes('World z from view space') || line === '\t\t}';
    const back = text
      .split('\n')
      .slice(1, -1)
      .filter((line) => !added(line))
      .join('\n');
    const own = stock
      .split('\n')
      .filter((line) => line !== '\t\t}')
      .join('\n');
    expect(back).toBe(own);
    expect(text.split('{').length - text.split('}').length).toBe(stock.split('{').length - stock.split('}').length);
    expect(text.split('\n').filter((line) => line === '\t\t}').length).toBe(stock.split('\n').filter((line) => line === '\t\t}').length + 1);
    // The loop is still three's unrolled one, so every point light is still read by its own index.
    expect(text.split('#pragma unroll_loop_start').length).toBe(stock.split('#pragma unroll_loop_start').length);
    // If three ever words its loop differently there is no chunk, and no material is gated.
    expect(keyroomBridgeSpillChunk(undefined, undefined, undefined, undefined, stock.replace('pointLights[ i ]', 'pointLights[ j ]'))).toBeNull();
    expect(stock).toContain('getPointLightInfo( pointLight, geometryPosition, directLight );');
  });

  it("a light out of reach adds nothing in three's own falloff, so skipping it changes no pixel", () => {
    // three: falloff = 1 / max( d^decay, 0.01 ) * pow2( saturate( 1 - pow4( d / reach ) ) ) for reach > 0.
    expect(THREE.ShaderChunk.lights_pars_begin).toContain('getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay )');
    const falloff = (d: number, reach: number, decay: number): number => {
      const base = 1 / Math.max(Math.pow(d, decay), 0.01);
      if (reach <= 0) return base;
      const cut = Math.min(1, Math.max(0, 1 - Math.pow(d / reach, 4)));
      return base * cut * cut;
    };
    for (const reach of [1, 8.97, 13.225, 18]) {
      for (const d of [reach, reach * 1.0001, reach * 2, reach * 10]) expect(falloff(d, reach, 1.45)).toBe(0);
      expect(falloff(reach * 0.99, reach, 1.45)).toBeGreaterThan(0);
    }
    // A light with no reach limit (distance 0) is never skipped.
    expect(REACH_TEST.startsWith('if ( pointLight.distance == 0.0 ||')).toBe(true);
  });

  it('the world z used by the chunk is right: column 2 of the view rotation dotted with (view position - translation)', () => {
    const camera = new THREE.PerspectiveCamera(48.59, 16 / 9, 0.05, 100);
    camera.position.set(-0.081, -1.973, -65.749);
    camera.lookAt(-2.651, -2.565, -75.395);
    camera.updateMatrixWorld(true);
    const view = camera.matrixWorldInverse;
    const e = view.elements;
    const worldZ = (p: THREE.Vector3): number => {
      const v = p.clone().applyMatrix4(view);
      return e[8] * (v.x - e[12]) + e[9] * (v.y - e[13]) + e[10] * (v.z - e[14]);
    };
    for (const p of [new THREE.Vector3(2.1, -2.9, BOWL_Z), new THREE.Vector3(-1.49, -1.46, -69.4), new THREE.Vector3(0.74, -1.28, -67.4)]) {
      expect(worldZ(p)).toBeCloseTo(p.z, 4);
    }
  });

  it('with both torches lit a Bridge bowl reaches the room with the spill share; room lights and Bridge surfaces are untouched', () => {
    expect(share(1, BOWL_Z, DEEP_Z)).toBeCloseTo(KEYROOM_BRIDGE_SPILL, 9);
    // The room's own torches stand inside: never held.
    expect(share(1, -67.4, DEEP_Z)).toBe(1);
    expect(share(1, -69.4, DEEP_Z)).toBe(1);
    // A surface on the Bridge keeps the whole bowl light, even when it wears a gated material.
    expect(share(1, BOWL_Z, -65.0)).toBe(1);
    expect(share(1, BOWL_Z, KEYROOM_ENTRY_WALL_GATE_Z)).toBe(1);
  });

  it('with no wall torch lit the room is drawn exactly as before: it never falls to black', () => {
    for (const fragZ of [-66.0, -67.0, DEEP_Z, -69.9]) expect(share(0, BOWL_Z, fragZ)).toBe(1);
    expect(setKeyroomBridgeHold([false, false])).toBe(0);
    expect(setKeyroomBridgeHold([true, false])).toBe(0.5);
    expect(setKeyroomBridgeHold([false, true])).toBe(0.5);
    expect(setKeyroomBridgeHold([true, true])).toBe(1);
    expect(keyroomBridgeHold.value).toBe(1);
    expect(setKeyroomBridgeHold([])).toBe(0);
    expect(share(0.5, BOWL_Z, DEEP_Z)).toBeCloseTo(1 - 0.5 * (1 - KEYROOM_BRIDGE_SPILL), 9);
  });

  it('nothing steps at the throat: a carried light and the floor are both let in smoothly', () => {
    // A light carried in from the Bridge, 5 cm at a time: its share of the room never falls and never jumps.
    expect(share(1, KEYROOM_ENTRY_WALL_GATE_Z, DEEP_Z)).toBe(1);
    expect(share(1, -66.5, DEEP_Z)).toBe(1);
    let last = share(1, -64.0, DEEP_Z);
    for (let z = -64.0; z >= -66.5; z -= 0.05) {
      const now = share(1, z, DEEP_Z);
      expect(now).toBeGreaterThanOrEqual(last - 1e-12);
      expect(now - last).toBeLessThan(0.06);
      last = now;
    }
    // The floor from the doorway inwards under a Bridge bowl: full light at the doorway, then a smooth fall.
    let lastFloor = share(1, BOWL_Z, KEYROOM_ENTRY_WALL_GATE_Z);
    expect(lastFloor).toBe(1);
    for (let z = KEYROOM_ENTRY_WALL_GATE_Z; z >= -70; z -= 0.05) {
      const now = share(1, BOWL_Z, z);
      expect(now).toBeLessThanOrEqual(lastFloor + 1e-12);
      expect(lastFloor - now).toBeLessThan(0.06);
      lastFloor = now;
    }
    expect(lastFloor).toBeCloseTo(KEYROOM_BRIDGE_SPILL, 9);
  });

  it('gates a lit material once, keeps its earlier shader step and key, and leaves unlit materials alone', () => {
    const lambert = new THREE.MeshLambertMaterial();
    expect(hasBridgeSpillGate(lambert)).toBe(false);
    expect(gateBridgeSpill(lambert)).toBe(true);
    expect(gateBridgeSpill(lambert)).toBe(true);
    expect(hasBridgeSpillGate(lambert)).toBe(true);
    const shader = compileShader(lambert, LIT);
    const out = shader.fragmentShader;
    expect(out.split(KEYROOM_GATE_MARK_BEGIN).length - 1).toBe(1);
    expect(out.split(KEYROOM_GATE_UNIFORM).length - 1).toBe(1);
    expect(out).not.toContain(BEGIN);
    expect(out.indexOf(PARS)).toBeLessThan(out.indexOf(KEYROOM_GATE_UNIFORM));
    expect(out.indexOf(KEYROOM_GATE_UNIFORM)).toBeLessThan(out.indexOf('void main()'));
    expect(out.indexOf('void main()')).toBeLessThan(out.indexOf(KEYROOM_GATE_MARK_BEGIN));
    expect(out.indexOf(KEYROOM_GATE_MARK_END)).toBeLessThan(out.lastIndexOf('}'));
    // Every gated material reads the one shared hold.
    expect((shader.uniforms as Record<string, unknown>).keyroomBridgeHold).toBe(keyroomBridgeHold);
    expect(compile(lambert, out)).toBe(out);
    expect(lambert.customProgramCacheKey().endsWith(`|${KEYROOM_BRIDGE_SPILL_KEY}`)).toBe(true);
    // A shader without both of three's light chunks is passed through unchanged.
    expect(compile(lambert, 'void main() {}')).toBe('void main() {}');
    expect(compile(lambert, `${PARS}\nvoid main() {}`)).toBe(`${PARS}\nvoid main() {}`);

    const standard = new THREE.MeshStandardMaterial();
    standard.onBeforeCompile = (s): void => {
      s.fragmentShader = `// earlier step\n${s.fragmentShader}`;
    };
    standard.customProgramCacheKey = (): string => 'earlier_key_v3';
    expect(gateBridgeSpill(standard)).toBe(true);
    const out2 = compile(standard, LIT);
    expect(out2.startsWith('// earlier step\n')).toBe(true);
    expect(out2).toContain(KEYROOM_GATE_MARK_BEGIN);
    expect(standard.customProgramCacheKey()).toBe(`earlier_key_v3|${KEYROOM_BRIDGE_SPILL_KEY}`);

    const basic = new THREE.MeshBasicMaterial();
    expect(gateBridgeSpill(basic)).toBe(false);
    expect(hasBridgeSpillGate(basic)).toBe(false);
    expect(gateBridgeSpill(null)).toBe(false);

    // A copy of a gated material does not carry the gate by itself; the room gates each copy it makes.
    const copy = lambert.clone();
    expect(hasBridgeSpillGate(copy)).toBe(false);
    const holder = new THREE.Group();
    holder.add(new THREE.Mesh(new THREE.BufferGeometry(), copy), new THREE.Mesh(new THREE.BufferGeometry(), basic));
    expect(gateBridgeSpillUnder(holder, [new THREE.MeshPhongMaterial()])).toBe(2);
    expect(hasBridgeSpillGate(copy)).toBe(true);
    for (const m of [lambert, standard, basic, copy]) m.dispose();
  });

  it('every lit material of the built Key Room carries the gate; unlit ones do not', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const lit = litMaterialsUnder(unit.group);
    expect(lit.length).toBeGreaterThanOrEqual(10);
    const ungated = lit.filter((m) => !hasBridgeSpillGate(m)).map((m) => m.name);
    expect(ungated).toEqual([]);
    for (const m of lit) {
      const out = compile(m, LIT);
      expect(out).toContain(KEYROOM_GATE_MARK_BEGIN);
      expect(out).toContain(REACH_TEST);
      expect(out).toContain(KEYROOM_GATE_UNIFORM);
      expect(out).not.toContain(BEGIN);
      expect(m.customProgramCacheKey().endsWith(`|${KEYROOM_BRIDGE_SPILL_KEY}`)).toBe(true);
    }
    const haze = unit.group.getObjectByName('keyroom_exit_haze') as THREE.Mesh | null;
    expect(haze).not.toBeNull();
    expect(hasBridgeSpillGate(haze!.material as THREE.Material)).toBe(false);
    // The sand curtain keeps its near-fade step and key in front of the gate.
    const curtains = unit.group.getObjectByName('keyroom_sand_curtains') as THREE.Mesh | null;
    const curtainMat = curtains!.material as THREE.MeshLambertMaterial;
    expect(curtainMat.customProgramCacheKey()).toBe(`keyroom_sand_curtain_nearfade_v1|${KEYROOM_BRIDGE_SPILL_KEY}`);
    const curtainOut = compile(curtainMat, `${PARS}\nvoid main() {\n${BEGIN}\n#include <tonemapping_fragment>\n}\n`);
    expect(curtainOut).toContain('float camDist = length(vViewPosition);');
    expect(curtainOut).toContain(KEYROOM_GATE_MARK_BEGIN);
    unit.dispose();
  });

  it('the hold follows the wall torches of the built room, one by one', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough', torchesLit: false });
    unit.update(0);
    expect(keyroomBridgeHold.value).toBe(0);
    unit.setTorchesLit([true, false]);
    expect(keyroomBridgeHold.value).toBe(0.5);
    unit.setTorchesLit(true);
    unit.update(1 / 30);
    expect(keyroomBridgeHold.value).toBe(1);
    unit.setTorchesLit(false);
    expect(keyroomBridgeHold.value).toBe(0);
    unit.dispose();
  });

  it("the two wall torches burn pale on the room's stone only; the torch lights keep their colours", () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const chunk = keyroomBridgeSpillChunk();
    const points: THREE.PointLight[] = [];
    unit.group.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) points.push(obj as THREE.PointLight);
    });
    expect(KEYROOM_PALE_TORCHES.map((t) => t.id)).toEqual(['torch_right_wall', 'torch_far_wall']);
    for (const torch of KEYROOM_PALE_TORCHES) {
      const light = unit.group.getObjectByName(`${torch.id}_light`) as THREE.PointLight | null;
      expect(light).not.toBeNull();
      // The light object is as it was before this order: nothing outside the room sees a change.
      expect(light!.color.getHex()).toBe(torch.from);
      // The shader finds the torch by its reach; no other light of the room has it.
      expect(light!.distance).toBeCloseTo(torch.reachM, 9);
      expect(points.filter((p) => Math.abs(p.distance - torch.reachM) < 0.01).length).toBe(1);
      // It stands on the room side of the gate, so the gate never dims it.
      expect(light!.position.z).toBeLessThan(KEYROOM_ENTRY_WALL_GATE_Z);
      // The factor turns the light's own colour into the pale one, and never darkens a channel.
      const [r, g, b] = keyroomTorchTint(torch.from, torch.to);
      const pale = new THREE.Color(torch.to);
      expect(light!.color.r * r).toBeCloseTo(pale.r, 6);
      expect(light!.color.g * g).toBeCloseTo(pale.g, 6);
      expect(light!.color.b * b).toBeCloseTo(pale.b, 6);
      expect(r).toBeCloseTo(1, 6);
      expect(g).toBeGreaterThan(1);
      expect(b).toBeGreaterThan(g);
      // It is weighted by the surface's depth into the room: on the Bridge the factor is exactly 1.
      expect(chunk).toContain(
        `if ( abs( pointLight.distance - ${torch.reachM.toFixed(3)} ) < 0.001 ) directLight.color *= mix( vec3( 1.0 ), vec3( ${r.toFixed(5)}, ${g.toFixed(5)}, ${b.toFixed(5)} ), keyroomDeep );`,
      );
    }
    expect(KEYROOM_PALE_TORCHES[0].reachM.toFixed(3)).not.toBe(KEYROOM_PALE_TORCHES[1].reachM.toFixed(3));
    unit.dispose();
  });
});
