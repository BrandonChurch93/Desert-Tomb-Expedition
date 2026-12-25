// Order 495ei: the Key Room's entry wall holds back the Bridge's fire light, so the room is lit by its own
// two wall torches and its limestone reads pale instead of flat orange.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildKeyroomUnit } from './index';
import { KEYROOM_BOUNDS } from './spec';
import {
  gateBridgeSpill,
  gateBridgeSpillUnder,
  hasBridgeSpillGate,
  keyroomBridgeSpillChunk,
  KEYROOM_BRIDGE_SPILL,
  KEYROOM_BRIDGE_SPILL_KEY,
  KEYROOM_ENTRY_WALL_GATE_Z,
} from './bridgeSpillGate';

const PARS = '#include <lights_pars_begin>';
const fakeShader = (fragmentShader: string): THREE.WebGLProgramParametersWithUniforms =>
  ({ fragmentShader, vertexShader: '#include <common>\n#include <begin_vertex>\n', uniforms: {} }) as unknown as THREE.WebGLProgramParametersWithUniforms;
const compile = (m: THREE.Material, fragment: string): string => {
  const shader = fakeShader(fragment);
  m.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  return shader.fragmentShader;
};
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

describe('Key Room Bridge-light gate (Order 495ei)', () => {
  it('stands just outside the entry wall, between the room and the Bridge fire bowls', () => {
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeCloseTo(-65.9, 6);
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeGreaterThan(KEYROOM_BOUNDS.max[2]);
    // The Bridge fire bowls stand at z -64.2 (bridge side); both Key Room torch lights at z <= -67.4 (room side).
    expect(-64.2).toBeGreaterThan(KEYROOM_ENTRY_WALL_GATE_Z);
    expect(-67.4).toBeLessThan(KEYROOM_ENTRY_WALL_GATE_Z);
    expect(KEYROOM_BRIDGE_SPILL).toBeGreaterThan(0);
    expect(KEYROOM_BRIDGE_SPILL).toBeLessThanOrEqual(0.3);
  });

  it('the chunk wraps three\'s own getPointLightInfo and scales only walled-off lights', () => {
    const chunk = keyroomBridgeSpillChunk();
    expect(chunk).toContain('#if NUM_POINT_LIGHTS > 0');
    expect(chunk).toContain('void keyroomGetPointLightInfo(');
    expect(chunk.indexOf('getPointLightInfo( pointLight, geometryPosition, light );')).toBeLessThan(
      chunk.indexOf('#define getPointLightInfo keyroomGetPointLightInfo'),
    );
    expect(chunk).toContain('step( -65.900, keyroomLightZ ) * step( keyroomFragZ, -65.900 )');
    expect(chunk).toContain(`light.color *= 1.0 - keyroomWalled * ${(1 - KEYROOM_BRIDGE_SPILL).toFixed(4)};`);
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
    for (const p of [new THREE.Vector3(2.1, -2.9, -64.2), new THREE.Vector3(-1.49, -1.46, -69.4), new THREE.Vector3(0.74, -1.28, -67.4)]) {
      expect(worldZ(p)).toBeCloseTo(p.z, 4);
    }
    // The gate: a Bridge bowl is walled off from a room surface; a room torch is not; a Bridge surface is never touched.
    const walled = (lightZ: number, fragZ: number): boolean => lightZ >= KEYROOM_ENTRY_WALL_GATE_Z && fragZ <= KEYROOM_ENTRY_WALL_GATE_Z;
    expect(walled(-64.2, -68)).toBe(true);
    expect(walled(-67.4, -68)).toBe(false);
    expect(walled(-64.2, -65)).toBe(false);
  });

  it('gates a lit material once, keeps its earlier shader step and key, and leaves unlit materials alone', () => {
    const lambert = new THREE.MeshLambertMaterial();
    expect(hasBridgeSpillGate(lambert)).toBe(false);
    expect(gateBridgeSpill(lambert)).toBe(true);
    expect(gateBridgeSpill(lambert)).toBe(true);
    expect(hasBridgeSpillGate(lambert)).toBe(true);
    const out = compile(lambert, `#include <common>\n${PARS}\nvoid main() {}\n`);
    expect(out.split('void keyroomGetPointLightInfo(').length - 1).toBe(1);
    expect(out.indexOf(PARS)).toBeLessThan(out.indexOf('void keyroomGetPointLightInfo('));
    expect(compile(lambert, out)).toBe(out);
    expect(lambert.customProgramCacheKey().endsWith(`|${KEYROOM_BRIDGE_SPILL_KEY}`)).toBe(true);
    // A shader with no point-light chunk is passed through unchanged.
    expect(compile(lambert, 'void main() {}')).toBe('void main() {}');

    const standard = new THREE.MeshStandardMaterial();
    standard.onBeforeCompile = (shader): void => {
      shader.fragmentShader = `// earlier step\n${shader.fragmentShader}`;
    };
    standard.customProgramCacheKey = (): string => 'earlier_key_v3';
    expect(gateBridgeSpill(standard)).toBe(true);
    const out2 = compile(standard, `${PARS}\n`);
    expect(out2.startsWith('// earlier step\n')).toBe(true);
    expect(out2).toContain('void keyroomGetPointLightInfo(');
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
      expect(compile(m, `${PARS}\n`)).toContain('#define getPointLightInfo keyroomGetPointLightInfo');
      expect(m.customProgramCacheKey().endsWith(`|${KEYROOM_BRIDGE_SPILL_KEY}`)).toBe(true);
    }
    const haze = unit.group.getObjectByName('keyroom_exit_haze') as THREE.Mesh | null;
    expect(haze).not.toBeNull();
    expect(hasBridgeSpillGate(haze!.material as THREE.Material)).toBe(false);
    // The sand curtain keeps its near-fade step and key in front of the gate.
    const curtains = unit.group.getObjectByName('keyroom_sand_curtains') as THREE.Mesh | null;
    const curtainMat = curtains!.material as THREE.MeshLambertMaterial;
    expect(curtainMat.customProgramCacheKey()).toBe(`keyroom_sand_curtain_nearfade_v1|${KEYROOM_BRIDGE_SPILL_KEY}`);
    const curtainOut = compile(curtainMat, `${PARS}\n#include <tonemapping_fragment>\n`);
    expect(curtainOut).toContain('float camDist = length(vViewPosition);');
    expect(curtainOut).toContain('void keyroomGetPointLightInfo(');
    unit.dispose();
  });

  it('the two wall torches burn pale: with the Bridge light held back they alone colour the limestone', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const far = unit.group.getObjectByName('torch_far_wall_light') as THREE.PointLight | null;
    const right = unit.group.getObjectByName('torch_right_wall_light') as THREE.PointLight | null;
    expect(far?.color.getHex()).toBe(0xffe0b8);
    expect(right?.color.getHex()).toBe(0xffd8a8);
    // Both stand on the room side of the gate, so the gate never dims them.
    expect(far!.position.z).toBeLessThan(KEYROOM_ENTRY_WALL_GATE_Z);
    expect(right!.position.z).toBeLessThan(KEYROOM_ENTRY_WALL_GATE_Z);
    unit.dispose();
  });
});
