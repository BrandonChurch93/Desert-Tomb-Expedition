// Order 495et: the Key Room's dim floor fill for the room with no fire light at all.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gateBridgeSpill, keyroomBridgeHold } from './bridgeSpillGate';
import { KEYROOM_BOUNDS, KEYROOM_TORCH_LIGHT } from './spec';
import {
  KEYROOM_UNLIT_FILL_FULL_BELOW,
  KEYROOM_UNLIT_FILL_OFF_ABOVE,
  KEYROOM_UNLIT_FLOOR,
  KEYROOM_UNLIT_SAMPLE_POINTS,
  applyKeyroomUnlitFill,
  keyroomFireLight,
  keyroomUnlitFillNow,
  keyroomUnlitFillShare,
  noteKeyroomPointLights,
  pointLightFalloff,
  wearKeyroomUnlitFill,
  type UnlitFillLightEntry,
} from './unlitFill';

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.set(0.3, -1.9, -61);
camera.rotation.set(-0.1, 0.4, 0);
camera.updateMatrixWorld(true);

/** A light entry as three hands it over: world position taken into the camera's view space. */
function entry(world: readonly [number, number, number], hex: number, strength: number, reach: number, decay: number): UnlitFillLightEntry {
  return {
    position: new THREE.Vector3(...world).applyMatrix4(camera.matrixWorldInverse),
    color: new THREE.Color(hex).multiplyScalar(strength),
    distance: reach,
    decay,
  };
}

// The lights of the walk as their sources give them.
const carriedTorchAtEntry = entry([0.25, -2.2, -65.4], 0xff9838, 16, 11.5, 2);
const carriedTorchLeftBehind = entry([0, -3.42, -52.987], 0xff9838, 16, 11.5, 2);
const bridgeBowls = [entry([-2.1, -2.9, -64.2], 0xffa44a, 16.5, 18, 1.46), entry([2.1, -2.9, -64.2], 0xffa44a, 16.5, 18, 1.46)];
const wallTorch = entry([1.0, -1.8, -68], 0xffa648, KEYROOM_TORCH_LIGHT.baseIntensity * 0.94, KEYROOM_TORCH_LIGHT.distance * 1.15, 1.45);
const hallTroughs = [-33, -37, -41, -45].map((z) => entry([0, -3.2, z], 0xffa24a, 7.2, 26, 1.35));
const world = camera.matrixWorld.elements;

describe('Key Room unlit floor fill (Order 495et)', () => {
  it('the falloff is three\'s own', () => {
    expect(pointLightFalloff(2, 0, 2)).toBeCloseTo(0.25, 12);
    expect(pointLightFalloff(0.01, 0, 2)).toBe(100);
    expect(pointLightFalloff(5, 10, 2)).toBeCloseTo((1 / 25) * (1 - 0.0625) ** 2, 12);
    expect(pointLightFalloff(10, 10, 2)).toBe(0);
    expect(pointLightFalloff(12, 10, 2)).toBe(0);
  });

  it('reads the fire light in the room, not at the camera', () => {
    expect(KEYROOM_UNLIT_SAMPLE_POINTS.length).toBe(2);
    for (const p of KEYROOM_UNLIT_SAMPLE_POINTS) {
      for (let a = 0; a < 3; a++) {
        expect(p[a]).toBeGreaterThanOrEqual(KEYROOM_BOUNDS.min[a]);
        expect(p[a]).toBeLessThanOrEqual(KEYROOM_BOUNDS.max[a]);
      }
    }
    const one = entry([-0.6, -2, -66], 0xffffff, 1, 0, 2);
    // 2 m from the room's centre, white, strength 1: luminance 1 times 1/4 at the centre; the doorway point is nearer.
    expect(keyroomFireLight([one], world, [KEYROOM_UNLIT_SAMPLE_POINTS[0]])).toBeCloseTo(0.25, 6);
    expect(keyroomFireLight([one], world)).toBeGreaterThan(0.25);
    expect(keyroomFireLight([], world)).toBe(0);
  });

  it('is on in full with no fire near, and off with any fire of the walk reaching the room', () => {
    expect(keyroomUnlitFillShare(keyroomFireLight([], world), 0)).toBe(1);
    // The torch left on the near side of the Bridge and the Hall of Pillars' oil troughs: the darkest state reachable.
    const darkest = keyroomFireLight([carriedTorchLeftBehind, ...hallTroughs], world);
    expect(darkest).toBeLessThan(KEYROOM_UNLIT_FILL_FULL_BELOW);
    expect(keyroomUnlitFillShare(darkest, 0)).toBe(1);
    // The judged states and the lit Bridge: off, with room to spare.
    expect(keyroomFireLight([carriedTorchAtEntry], world)).toBeGreaterThan(2 * KEYROOM_UNLIT_FILL_OFF_ABOVE);
    expect(keyroomFireLight(bridgeBowls, world)).toBeGreaterThan(2 * KEYROOM_UNLIT_FILL_OFF_ABOVE);
    expect(keyroomFireLight([wallTorch], world)).toBeGreaterThan(2 * KEYROOM_UNLIT_FILL_OFF_ABOVE);
    expect(keyroomUnlitFillShare(keyroomFireLight([carriedTorchAtEntry, ...hallTroughs], world), 0)).toBe(0);
    expect(keyroomUnlitFillShare(keyroomFireLight([...bridgeBowls, ...hallTroughs], world), 0)).toBe(0);
    // A burning wall torch switches it off by the hold alone.
    expect(keyroomUnlitFillShare(0, 0.5)).toBe(0);
    expect(keyroomUnlitFillShare(0, 1)).toBe(0);
  });

  it('fades without a step between its two marks', () => {
    const lo = KEYROOM_UNLIT_FILL_FULL_BELOW;
    const hi = KEYROOM_UNLIT_FILL_OFF_ABOVE;
    expect(keyroomUnlitFillShare(lo, 0)).toBe(1);
    expect(keyroomUnlitFillShare(hi, 0)).toBe(0);
    expect(keyroomUnlitFillShare((lo + hi) / 2, 0)).toBeCloseTo(0.5, 12);
    expect(keyroomUnlitFillShare(Number.NaN, 0)).toBe(0);
    let last = 1;
    for (let e = 0; e <= 0.4; e += 0.005) {
      const s = keyroomUnlitFillShare(e, 0);
      expect(s).toBeLessThanOrEqual(last);
      expect(last - s).toBeLessThan(0.03);
      last = s;
    }
  });

  it('is cool and dim: bluer than red, and under the Gallery\'s unlit floor', () => {
    const [r, g, b] = KEYROOM_UNLIT_FLOOR;
    expect(b).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(r);
    // Order 495ew, lead's ruling of Dec 25 2026: the upper bound is 1.4 times the Gallery's value (was 1 times).
    expect(r).toBeLessThanOrEqual(0.0055 * 1.4);
    expect(g).toBeLessThanOrEqual(0.007 * 1.4);
    expect(b).toBeLessThanOrEqual(0.011 * 1.4);
  });

  it('goes on a dark material and comes off leaving exactly what was there', () => {
    const stone = new THREE.MeshStandardMaterial({ color: 0x998877 });
    stone.emissive.setRGB(0, 0, 0);
    stone.emissiveIntensity = 0;
    expect(wearKeyroomUnlitFill(stone, 0)).toBe(0);
    expect(stone.emissiveIntensity).toBe(0);
    expect(wearKeyroomUnlitFill(stone, 1)).toBe(1);
    expect([stone.emissive.r, stone.emissive.g, stone.emissive.b]).toEqual([...KEYROOM_UNLIT_FLOOR]);
    expect(stone.emissiveIntensity).toBe(1);
    expect(wearKeyroomUnlitFill(stone, 0.5)).toBe(0.5);
    expect(stone.emissive.b).toBeCloseTo(KEYROOM_UNLIT_FLOOR[2] / 2, 12);
    expect(wearKeyroomUnlitFill(stone, 0)).toBe(0);
    expect([stone.emissive.r, stone.emissive.g, stone.emissive.b, stone.emissiveIntensity]).toEqual([0, 0, 0, 0]);
    // A base set while the fill is off is the one that comes back.
    stone.emissiveIntensity = 1;
    wearKeyroomUnlitFill(stone, 1);
    wearKeyroomUnlitFill(stone, 0);
    expect([stone.emissive.r, stone.emissive.g, stone.emissive.b, stone.emissiveIntensity]).toEqual([0, 0, 0, 1]);
  });

  it('leaves alone what glows by itself or cannot glow', () => {
    const fire = new THREE.MeshStandardMaterial({ emissive: 0xff8800, emissiveIntensity: 2 });
    expect(wearKeyroomUnlitFill(fire, 1)).toBe(0);
    expect(fire.emissive.getHex()).toBe(0xff8800);
    expect(fire.emissiveIntensity).toBe(2);
    const mapped = new THREE.MeshStandardMaterial();
    mapped.emissiveMap = new THREE.Texture();
    expect(wearKeyroomUnlitFill(mapped, 1)).toBe(0);
    const basic = new THREE.MeshBasicMaterial();
    expect(wearKeyroomUnlitFill(basic, 1)).toBe(0);
  });

  it('a gated material wears the share of the frame in hand, worked out once a frame', () => {
    const renderer = (frame: number): THREE.WebGLRenderer => ({ info: { render: { frame } } }) as unknown as THREE.WebGLRenderer;
    const draw = (m: THREE.Material, frame: number): void => {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
      m.onBeforeRender(renderer(frame), new THREE.Scene(), camera, mesh.geometry, mesh, null as unknown as THREE.Group);
    };
    keyroomBridgeHold.value = 0;
    const stone = new THREE.MeshStandardMaterial();
    const lambert = new THREE.MeshLambertMaterial();
    expect(gateBridgeSpill(stone)).toBe(true);
    expect(gateBridgeSpill(lambert)).toBe(true);

    // three's list is one array, refilled in place before each frame is drawn.
    const list: UnlitFillLightEntry[] = [carriedTorchLeftBehind, ...hallTroughs];
    noteKeyroomPointLights(list);
    draw(stone, 9001);
    draw(lambert, 9001);
    expect(keyroomUnlitFillNow()).toBe(1);
    expect(stone.emissive.b).toBe(KEYROOM_UNLIT_FLOOR[2]);
    expect(lambert.emissive.b).toBe(KEYROOM_UNLIT_FLOOR[2]);

    // The walker's torch comes in: off from the very next frame, on every material, exactly.
    list.push(carriedTorchAtEntry);
    draw(stone, 9001);
    expect(stone.emissive.b).toBe(KEYROOM_UNLIT_FLOOR[2]);
    draw(stone, 9002);
    draw(lambert, 9002);
    expect(keyroomUnlitFillNow()).toBe(0);
    expect([stone.emissive.r, stone.emissive.g, stone.emissive.b]).toEqual([0, 0, 0]);
    expect([lambert.emissive.r, lambert.emissive.g, lambert.emissive.b]).toEqual([0, 0, 0]);

    // Torch gone again, but a wall torch of the room burns: stays off.
    list.pop();
    keyroomBridgeHold.value = 0.5;
    draw(stone, 9003);
    expect(keyroomUnlitFillNow()).toBe(0);
    expect(stone.emissive.b).toBe(0);
    keyroomBridgeHold.value = 0;
    draw(stone, 9004);
    expect(stone.emissive.b).toBe(KEYROOM_UNLIT_FLOOR[2]);
    // Without a frame count the share is worked out at every draw.
    expect(applyKeyroomUnlitFill(stone, camera, 1)).toBe(0);
    expect(stone.emissive.b).toBe(0);
    noteKeyroomPointLights([]);
  });
});
