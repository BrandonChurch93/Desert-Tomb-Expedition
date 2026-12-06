import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildEscapeUnit } from '../escape';
import {
  COLLAPSE_AIR_CEIL_Y,
  COLLAPSE_AIR_DROP,
  COLLAPSE_AIR_MAX_PIECES,
  COLLAPSE_AIR_OPENINGS,
  collapseAirFallCycle,
  collapseAirInGallery,
  collapseAirStrength,
  createCollapseAir,
} from './collapseAir';

function sceneWith(progress: number, active: boolean, t: number) {
  const scene = new THREE.Scene();
  const escape = buildEscapeUnit({ seed: 1922, tier: 'rough', initialProgress: progress, initialActive: active });
  escape.update(t);
  const air = createCollapseAir(1922);
  scene.add(escape.group, air.group);
  scene.updateMatrixWorld(true);
  return { scene, escape, air };
}

describe('collapse air (art trial)', () => {
  it('stands below the escape’s own five gallery openings', () => {
    expect(COLLAPSE_AIR_OPENINGS.map((o) => o.id)).toEqual([
      'curtain_a7_cone1',
      'curtain_a7_cone2',
      'curtain_a7_cone3',
      'curtain_a7_flank_l',
      'curtain_a7_flank_r',
    ]);
    for (const o of COLLAPSE_AIR_OPENINGS) expect(collapseAirInGallery(o.topPosition[0], o.topPosition[2])).toBe(true);
  });

  it('adds no light and no glow of its own', () => {
    const { air } = sceneWith(0.55, true, 2.4);
    let lights = 0;
    air.group.traverse((o) => {
      if ((o as THREE.Light).isLight) lights++;
    });
    expect(lights).toBe(0);
    expect(air.material.lights).toBe(true);
    expect(air.material.blending).toBe(THREE.NormalBlending);
    expect(air.material.depthWrite).toBe(false);
    expect(air.material.fragmentShader).not.toMatch(/emissive/i);
    // outdoor sky, sun and moon are left out of a closed room's air
    expect(air.material.vertexShader).not.toMatch(/ambientLightColor;|hemisphereLights\[|directionalLights\[/);
    expect(air.meshes.length).toBe(COLLAPSE_AIR_OPENINGS.length + 1);
  });

  it('is nothing at all when the escape is off, and follows the escape’s curtains when it is on', () => {
    expect(collapseAirStrength(false, 0.78)).toBe(0);
    expect(collapseAirStrength(true, 0.14)).toBe(0);
    expect(collapseAirStrength(true, 0.78)).toBeCloseTo(1, 9);
    expect(collapseAirStrength(true, 0.14 + 0.64 * 0.084)).toBeCloseTo(0.6 + 0.4 * 0.084, 6);
    let last = 0;
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const s = collapseAirStrength(true, 0.14 + 0.64 * p);
      expect(s).toBeGreaterThanOrEqual(last - 1e-9);
      last = s;
    }

    const off = sceneWith(0.55, false, 2.4);
    off.air.refresh(off.scene);
    expect(off.air.material.uniforms.uStrength.value).toBe(0);
    for (const p of off.air.material.uniforms.uPieces.value as THREE.Vector4[]) expect(p.w).toBe(0);

    const on = sceneWith(0.55, true, 2.4);
    on.air.refresh(on.scene);
    expect(on.air.material.uniforms.uStrength.value).toBeCloseTo(0.6 + 0.4 * 0.55, 6);

    const empty = createCollapseAir(1922);
    const bare = new THREE.Scene();
    bare.add(empty.group);
    empty.refresh(bare);
    expect(empty.material.uniforms.uStrength.value).toBe(0);
  });

  it('reads each falling gallery piece where the escape has it now', () => {
    const { scene, escape, air } = sceneWith(0.55, true, 2.4);
    air.refresh(scene);
    const pieces = (air.material.uniforms.uPieces.value as THREE.Vector4[]).filter((p) => p.w > 0);
    expect(pieces.length).toBeGreaterThan(0);
    expect(pieces.length).toBeLessThanOrEqual(COLLAPSE_AIR_MAX_PIECES);
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const want: number[][] = [];
    for (const name of ['escape_falling_ceiling_chunks', 'escape_falling_rubble_blocks']) {
      const mesh = escape.group.getObjectByName(name) as THREE.InstancedMesh;
      const drop = name.includes('ceiling') ? COLLAPSE_AIR_DROP.chunk : COLLAPSE_AIR_DROP.rubble;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        at.setFromMatrixPosition(m);
        if (!collapseAirInGallery(at.x, at.z)) continue;
        // every gallery piece lies between the ceiling line and its floor line
        expect(at.y).toBeLessThanOrEqual(COLLAPSE_AIR_CEIL_Y + 1e-6);
        expect(at.y).toBeGreaterThanOrEqual(COLLAPSE_AIR_CEIL_Y - drop - 1e-6);
        want.push([at.x, at.z, collapseAirFallCycle(at.y, drop), drop]);
      }
    }
    expect(pieces.length).toBe(Math.min(want.length, COLLAPSE_AIR_MAX_PIECES));
    pieces.forEach((p, i) => {
      expect(p.x).toBeCloseTo(want[i][0], 5);
      expect(p.y).toBeCloseTo(want[i][1], 5);
      expect(p.z).toBeCloseTo(want[i][2], 5);
    });
  });

  it('turns the escape’s fall line round exactly', () => {
    for (const c of [0, 0.1, 0.5, 0.93, 1]) {
      const y = COLLAPSE_AIR_CEIL_Y - COLLAPSE_AIR_DROP.chunk * c * c;
      expect(collapseAirFallCycle(y, COLLAPSE_AIR_DROP.chunk)).toBeCloseTo(c, 9);
    }
  });

  it('keeps nothing between frames: one frame gives one state in any order', () => {
    const { scene, escape, air } = sceneWith(0.55, true, 2.4);
    const read = () => JSON.stringify([air.material.uniforms.uStrength.value, air.material.uniforms.uFloorY.value, air.material.uniforms.uPieces.value]);
    air.setTime(2.4);
    air.refresh(scene);
    const first = read();
    escape.setEscapeProgress(0.92);
    escape.update(9.7);
    scene.updateMatrixWorld(true);
    air.refresh(scene);
    expect(read()).not.toBe(first);
    escape.setEscapeProgress(0.55);
    escape.update(2.4);
    scene.updateMatrixWorld(true);
    air.refresh(scene);
    expect(read()).toBe(first);
  });

  it('builds the same sprites from the same seed', () => {
    const a = createCollapseAir(1922).meshes.map((m) => Array.from(m.geometry.getAttribute('aSeed').array));
    const b = createCollapseAir(1922).meshes.map((m) => Array.from(m.geometry.getAttribute('aSeed').array));
    const c = createCollapseAir(7).meshes.map((m) => Array.from(m.geometry.getAttribute('aSeed').array));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
});
