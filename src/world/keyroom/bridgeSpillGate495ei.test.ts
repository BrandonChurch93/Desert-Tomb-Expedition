// Order 495ei: once the Key Room's own wall torches burn, its entry wall holds back the Bridge's fire light,
// so the room is lit by its two torches and its limestone reads pale instead of flat orange. The gate adds
// no shader work: the room's materials read a point-light list of their own, scaled on the CPU.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildKeyroomUnit } from './index';
import { KEYROOM_BOUNDS } from './spec';
import {
  fillKeyroomPointLights,
  gateBridgeSpill,
  gateBridgeSpillUnder,
  hasBridgeSpillGate,
  keyroomBridgeHold,
  keyroomBridgeSpillChunk,
  keyroomLightShare,
  keyroomPointLightFeed,
  keyroomTorchTint,
  setKeyroomBridgeHold,
  KEYROOM_BRIDGE_SPILL,
  KEYROOM_BRIDGE_SPILL_KEY,
  KEYROOM_BRIDGE_SPILL_RAMP_M,
  KEYROOM_ENTRY_WALL_GATE_Z,
  KEYROOM_GATE_MARK_BEGIN,
  KEYROOM_GATE_MARK_END,
  KEYROOM_GATE_UNIFORM,
  KEYROOM_PALE_TORCHES,
  type KeyroomPointLightEntry,
} from './bridgeSpillGate';

const PARS = '#include <lights_pars_begin>';
const BEGIN = '#include <lights_fragment_begin>';
const LIT = `#include <common>\n${PARS}\nvoid main() {\n${BEGIN}\n}\n`;
type FakeShader = THREE.WebGLProgramParametersWithUniforms;
const fakeShader = (fragmentShader: string, uniforms: Record<string, unknown> = {}): FakeShader =>
  ({ fragmentShader, vertexShader: '#include <common>\n#include <begin_vertex>\n', uniforms }) as unknown as FakeShader;
const fakeRenderer = (frame: number): THREE.WebGLRenderer => ({ info: { render: { frame } } }) as unknown as THREE.WebGLRenderer;
const compileShader = (m: THREE.Material, fragment: string, uniforms: Record<string, unknown> = {}, renderer = {} as THREE.WebGLRenderer): FakeShader => {
  const shader = fakeShader(fragment, uniforms);
  m.onBeforeCompile(shader, renderer);
  return shader;
};
const compile = (m: THREE.Material, fragment: string): string => compileShader(m, fragment).fragmentShader;
const draw = (m: THREE.Material, camera: THREE.Camera): void => {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
  m.onBeforeRender({} as THREE.WebGLRenderer, new THREE.Scene(), camera, mesh.geometry, mesh, null as unknown as THREE.Group);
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
/** A camera somewhere in the world, looking somewhere: the list must not depend on it. */
const cameraAt = (x: number, y: number, z: number, yaw: number): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
  camera.position.set(x, y, z);
  camera.rotation.set(0.2, yaw, 0, 'YXZ');
  camera.updateMatrixWorld(true);
  return camera;
};
/** A point light as three hands it to a shader for this camera (position in view space). */
const entry = (camera: THREE.Camera, world: [number, number, number], hex: number, strength: number, distance: number, decay: number): KeyroomPointLightEntry => ({
  position: new THREE.Vector3(...world).applyMatrix4(camera.matrixWorldInverse),
  color: new THREE.Color(hex).multiplyScalar(strength),
  distance,
  decay,
});
const zRow = (camera: THREE.Camera): [number, number, number, number] => {
  const e = camera.matrixWorld.elements;
  return [e[2], e[6], e[10], e[14]];
};
/** Bridge fire bowl, Key Room far-wall torch, Key Room right-wall torch, a carried light in the doorway. */
const stockFor = (camera: THREE.Camera): KeyroomPointLightEntry[] => [
  entry(camera, [2.1, -2.9, -64.2], 0xffa44a, 2.0, 18, 1.46),
  entry(camera, [-0.6, -1.4, -69.4], 0xffc272, 2.3, KEYROOM_PALE_TORCHES[1].reachM, 1.45),
  entry(camera, [1.2, -1.4, -67.4], 0xffa648, 3.2, KEYROOM_PALE_TORCHES[0].reachM, 1.45),
  entry(camera, [0, -2.0, KEYROOM_ENTRY_WALL_GATE_Z], 0xffb060, 1.5, 16, 1.65),
];

describe('Key Room Bridge-light gate (Order 495ei)', () => {
  it('stands just outside the entry wall, between the room and the Bridge fire bowls', () => {
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeCloseTo(KEYROOM_BOUNDS.max[2] + 0.1, 6);
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeGreaterThan(KEYROOM_BOUNDS.max[2]);
    expect(KEYROOM_ENTRY_WALL_GATE_Z).toBeLessThan(-64.2 - KEYROOM_BRIDGE_SPILL_RAMP_M);
    expect(KEYROOM_BRIDGE_SPILL).toBeGreaterThan(0);
    expect(KEYROOM_BRIDGE_SPILL).toBeLessThan(0.5);
  });

  it("the shader step is three's own light step reading the room's list: one name differs, no work is added", () => {
    const stock = THREE.ShaderChunk.lights_fragment_begin;
    const chunk = keyroomBridgeSpillChunk();
    expect(chunk).not.toBeNull();
    expect(chunk!.startsWith(`${KEYROOM_GATE_MARK_BEGIN}\n`)).toBe(true);
    expect(chunk!.endsWith(`\n${KEYROOM_GATE_MARK_END}`)).toBe(true);
    const body = chunk!.slice(KEYROOM_GATE_MARK_BEGIN.length + 1, chunk!.length - KEYROOM_GATE_MARK_END.length - 1);
    // Put the one name back and the step is three's own, character for character.
    expect(body).not.toBe(stock);
    expect(body.length - stock.length).toBe('keyroomPointLights'.length - 'pointLights'.length);
    expect(body.replace('pointLight = keyroomPointLights[ i ];', 'pointLight = pointLights[ i ];')).toBe(stock);
    expect(body).not.toMatch(/\bpointLights\b/);
    // The room's list is declared with three's own light type and count.
    expect(KEYROOM_GATE_UNIFORM).toBe('#if NUM_POINT_LIGHTS > 0\nuniform PointLight keyroomPointLights[ NUM_POINT_LIGHTS ];\n#endif');
    expect(THREE.ShaderChunk.lights_pars_begin).toContain('uniform PointLight pointLights[ NUM_POINT_LIGHTS ];');
    // A three that words the read differently gets no gate at all rather than a broken shader.
    expect(keyroomBridgeSpillChunk(stock.replace('pointLight = pointLights[ i ];', 'pointLight = pointLights[i];'))).toBeNull();
    expect(keyroomBridgeSpillChunk(`${stock}\n// pointLights`)).toBeNull();
  });

  it('a light behind the entry wall reaches the room with the spill share; a light in the room or in the doorway is untouched', () => {
    expect(keyroomLightShare(1, -64.2)).toBeCloseTo(KEYROOM_BRIDGE_SPILL, 9);
    expect(keyroomLightShare(1, -60)).toBeCloseTo(KEYROOM_BRIDGE_SPILL, 9);
    expect(keyroomLightShare(0.5, -64.2)).toBeCloseTo(1 - 0.5 * (1 - KEYROOM_BRIDGE_SPILL), 9);
    expect(keyroomLightShare(0, -64.2)).toBe(1);
    expect(keyroomLightShare(1, -67.4)).toBe(1);
    expect(keyroomLightShare(1, -69.4)).toBe(1);
    expect(keyroomLightShare(1, KEYROOM_ENTRY_WALL_GATE_Z)).toBe(1);
    // A light carried out through the doorway dims smoothly: no step anywhere along the way.
    let last = 1;
    for (let z = KEYROOM_ENTRY_WALL_GATE_Z - 0.5; z <= KEYROOM_ENTRY_WALL_GATE_Z + 2; z += 0.01) {
      const s = keyroomLightShare(1, z);
      expect(s).toBeLessThanOrEqual(last + 1e-12);
      expect(last - s).toBeLessThan(0.012);
      last = s;
    }
    expect(last).toBeCloseTo(KEYROOM_BRIDGE_SPILL, 9);
  });

  it('the list keeps every light where and as it is and scales colour only, whatever the camera', () => {
    for (const camera of [cameraAt(-0.5, -1.3, -67.2, 0.4), cameraAt(0, -1.3, -62, Math.PI), cameraAt(3, 1, -80, -2.2)]) {
      const stock = stockFor(camera);
      const before = stock.map((s) => ({ p: s.position.clone(), c: s.color.clone(), d: s.distance, k: s.decay }));
      const out = fillKeyroomPointLights(stock, [], 1, zRow(camera));
      expect(out.length).toBe(stock.length);
      for (let i = 0; i < stock.length; i++) {
        // three's own entries are never written to.
        expect(stock[i].position.equals(before[i].p)).toBe(true);
        expect(stock[i].color.equals(before[i].c)).toBe(true);
        expect(out[i]).not.toBe(stock[i]);
        expect(out[i].color).not.toBe(stock[i].color);
        expect(out[i].position).toBe(stock[i].position);
        expect(out[i].distance).toBe(before[i].d);
        expect(out[i].decay).toBe(before[i].k);
      }
      // Bridge fire bowl: the spill share, hue unchanged.
      for (const ch of ['r', 'g', 'b'] as const) expect(out[0].color[ch]).toBeCloseTo(before[0].c[ch] * KEYROOM_BRIDGE_SPILL, 5);
      // The two wall torches: full strength, pale.
      const far = keyroomTorchTint(KEYROOM_PALE_TORCHES[1].from, KEYROOM_PALE_TORCHES[1].to);
      const right = keyroomTorchTint(KEYROOM_PALE_TORCHES[0].from, KEYROOM_PALE_TORCHES[0].to);
      (['r', 'g', 'b'] as const).forEach((ch, k) => {
        expect(out[1].color[ch]).toBeCloseTo(before[1].c[ch] * far[k], 5);
        expect(out[2].color[ch]).toBeCloseTo(before[2].c[ch] * right[k], 5);
        // A carried light in the doorway: untouched.
        expect(out[3].color[ch]).toBeCloseTo(before[3].c[ch], 5);
      });
    }
    // A list that shrinks is followed; entries are reused, not made anew.
    const camera = cameraAt(0, 0, 0, 0);
    const stock = stockFor(camera);
    const out = fillKeyroomPointLights(stock, [], 1, zRow(camera));
    const first = out[0];
    expect(fillKeyroomPointLights(stock.slice(0, 2), out, 0.5, zRow(camera))).toBe(out);
    expect(out.length).toBe(2);
    expect(out[0]).toBe(first);
    expect(out[0].color.r).toBeCloseTo(stock[0].color.r * (1 - 0.5 * (1 - KEYROOM_BRIDGE_SPILL)), 5);
  });

  it('the pale tint lifts green and blue towards the red and never tints darker', () => {
    expect(KEYROOM_PALE_TORCHES.map((t) => t.id)).toEqual(['torch_right_wall', 'torch_far_wall']);
    expect(KEYROOM_PALE_TORCHES[0].reachM).not.toBeCloseTo(KEYROOM_PALE_TORCHES[1].reachM, 1);
    for (const torch of KEYROOM_PALE_TORCHES) {
      const [r, g, b] = keyroomTorchTint(torch.from, torch.to);
      expect(r).toBeCloseTo(1, 6);
      expect(g).toBeGreaterThan(1);
      expect(b).toBeGreaterThan(g);
      expect(b).toBeLessThan(8);
    }
  });

  it("with no wall torch lit a gated material is handed three's own list, untouched: the room is drawn exactly as before", () => {
    const camera = cameraAt(-0.5, -1.3, -65.4, 0);
    const stock = stockFor(camera);
    const lambert = new THREE.MeshLambertMaterial();
    expect(gateBridgeSpill(lambert)).toBe(true);
    const shader = compileShader(lambert, LIT, { pointLights: { value: stock } }, fakeRenderer(7));
    const uniform = (shader.uniforms as unknown as Record<string, { value: unknown }>).keyroomPointLights;
    draw(lambert, camera);
    setKeyroomBridgeHold([false, false]);
    expect(uniform.value).toBe(stock);
    // One torch lit: the held copy; both out again: three's list again.
    setKeyroomBridgeHold([true, false]);
    const held = uniform.value as KeyroomPointLightEntry[];
    expect(held).not.toBe(stock);
    expect(held.length).toBe(stock.length);
    expect(held[0].color.r).toBeCloseTo(stock[0].color.r * (1 - 0.5 * (1 - KEYROOM_BRIDGE_SPILL)), 5);
    expect(held[0].position).toBe(stock[0].position);
    setKeyroomBridgeHold([false, false]);
    expect(uniform.value).toBe(stock);
    // Whatever three holds in its list (nothing yet, before the first program) is passed through as it is.
    expect(keyroomPointLightFeed(undefined, 1)).toBeUndefined();
    setKeyroomBridgeHold([true, true]);
    expect(keyroomPointLightFeed(undefined, 1)).toBeUndefined();
    setKeyroomBridgeHold([false, false]);
    lambert.dispose();
  });

  it('the list is worked out once a frame and follows the flicker of the next frame', () => {
    const camera = cameraAt(-0.5, -1.3, -67.2, 0.4);
    const stock = stockFor(camera);
    const lambert = new THREE.MeshLambertMaterial();
    gateBridgeSpill(lambert);
    draw(lambert, camera);
    setKeyroomBridgeHold([true, true]);
    const a = keyroomPointLightFeed(stock, 100) as KeyroomPointLightEntry[];
    const red = a[0].color.r;
    expect(red).toBeCloseTo(stock[0].color.r * KEYROOM_BRIDGE_SPILL, 5);
    // Same frame: the same list, not worked out again.
    stock[0].color.multiplyScalar(0.5);
    expect(keyroomPointLightFeed(stock, 100)).toBe(a);
    expect(a[0].color.r).toBe(red);
    // Next frame: the new strength is taken up.
    keyroomPointLightFeed(stock, 101);
    expect(a[0].color.r).toBeCloseTo(red * 0.5, 5);
    // Without a frame count it is worked out every time.
    stock[0].color.multiplyScalar(2);
    keyroomPointLightFeed(stock);
    expect(a[0].color.r).toBeCloseTo(red, 5);
    // A change of hold within a frame is taken up at once.
    keyroomPointLightFeed(stock, 102);
    setKeyroomBridgeHold([true, false]);
    keyroomPointLightFeed(stock, 102);
    expect(a[0].color.r).toBeCloseTo(stock[0].color.r * (1 - 0.5 * (1 - KEYROOM_BRIDGE_SPILL)), 5);
    setKeyroomBridgeHold([false, false]);
    lambert.dispose();
  });

  it('gates a lit material once, keeps its earlier shader step, draw step and key, and leaves unlit materials alone', () => {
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
    expect(Object.keys(shader.uniforms)).toEqual(['keyroomPointLights']);
    expect(compile(lambert, out)).toBe(out);
    expect(lambert.customProgramCacheKey().endsWith(`|${KEYROOM_BRIDGE_SPILL_KEY}`)).toBe(true);
    // A shader without both of three's light chunks is passed through unchanged, uniforms and all.
    expect(compile(lambert, 'void main() {}')).toBe('void main() {}');
    expect(compile(lambert, `${PARS}\nvoid main() {}`)).toBe(`${PARS}\nvoid main() {}`);
    expect(Object.keys(compileShader(lambert, 'void main() {}').uniforms)).toEqual([]);

    const standard = new THREE.MeshStandardMaterial();
    let drawn = 0;
    standard.onBeforeCompile = (s): void => {
      s.fragmentShader = `// earlier step\n${s.fragmentShader}`;
    };
    standard.onBeforeRender = (): void => {
      drawn++;
    };
    standard.customProgramCacheKey = (): string => 'earlier_key_v3';
    expect(gateBridgeSpill(standard)).toBe(true);
    const out2 = compile(standard, LIT);
    expect(out2.startsWith('// earlier step\n')).toBe(true);
    expect(out2).toContain(KEYROOM_GATE_MARK_BEGIN);
    expect(standard.customProgramCacheKey()).toBe(`earlier_key_v3|${KEYROOM_BRIDGE_SPILL_KEY}`);
    draw(standard, cameraAt(0, 0, 0, 0));
    expect(drawn).toBe(1);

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
      expect(out).toContain('pointLight = keyroomPointLights[ i ];');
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

  it("the room's two wall-torch lights keep their own colours and are the only lights of the room with their reach", () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const points: THREE.PointLight[] = [];
    unit.group.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) points.push(obj as THREE.PointLight);
    });
    for (const torch of KEYROOM_PALE_TORCHES) {
      const light = unit.group.getObjectByName(`${torch.id}_light`) as THREE.PointLight | null;
      expect(light).not.toBeNull();
      // The light object is as it was before this order: nothing outside the room sees a change.
      expect(light!.color.getHex()).toBe(torch.from);
      expect(light!.distance).toBeCloseTo(torch.reachM, 6);
      expect(points.filter((p) => Math.abs(p.distance - torch.reachM) < 0.001).length).toBe(1);
    }
    unit.dispose();
    setKeyroomBridgeHold([false, false]);
  });
});
