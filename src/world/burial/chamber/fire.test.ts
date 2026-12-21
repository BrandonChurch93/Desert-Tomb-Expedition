// Trench fire and haze of the built burial chamber: where the tongues stand, that the same seed gives the same
// fire, and that lighting and putting out the fires shows and hides the whole rig.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import {
  BURIAL_HAZE_LEVELS,
  BURIAL_TRENCH_FIRE_ROWS,
  createBurialTrenchFire,
  layOutBurialTrenchFire,
  shouldDrawBurialTrenchFire,
} from './fire';

const layout = JSON.parse(readFileSync('world/layout.json', 'utf8')) as {
  areas: { unit?: string; bounds: { min: number[]; max: number[] }; fires?: { p?: number[]; centre?: number[] }[] }[];
};
const area = layout.areas.find((a) => a.unit === 'burial')!;

describe('burial chamber trench fire', () => {
  it('stands every tongue inside the chamber, on the three fire rows', () => {
    const tongues = layOutBurialTrenchFire(1922);
    expect(tongues.length).toBeGreaterThan(60);
    for (const t of tongues) {
      for (let k = 0; k < 3; k++) {
        expect(t.position[k]).toBeGreaterThanOrEqual(area.bounds.min[k]);
        expect(t.position[k]).toBeLessThanOrEqual(area.bounds.max[k]);
      }
      const onRow = BURIAL_TRENCH_FIRE_ROWS.some((r) => {
        const along = Math.abs(r.to[0] - r.from[0]) > 0.01 ? 0 : 2;
        const across = along === 0 ? 2 : 0;
        return (
          Math.abs(t.position[across] - r.from[across]) <= 0.05 &&
          t.position[along] >= Math.min(r.from[along], r.to[along]) - 0.05 &&
          t.position[along] <= Math.max(r.from[along], r.to[along]) + 0.05
        );
      });
      expect(onRow).toBe(true);
      expect(t.height).toBeGreaterThan(0.15);
      expect(t.height).toBeLessThan(0.85);
    }
  });

  it('gives the same fire for the same seed and another for another seed', () => {
    expect(layOutBurialTrenchFire(7)).toEqual(layOutBurialTrenchFire(7));
    expect(layOutBurialTrenchFire(7)).not.toEqual(layOutBurialTrenchFire(8));
  });

  it('draws sculpted tongues and soft haze, shown only while the fires burn', () => {
    const rig = createBurialTrenchFire(1922);
    const flames = rig.group.children.filter((c) => c.name.startsWith('burial_chamber_flame')) as THREE.InstancedMesh[];
    const haze = rig.group.children.filter((c) => c.name === 'burial_chamber_haze') as THREE.Mesh[];
    expect(flames).toHaveLength(2);
    expect(haze).toHaveLength(BURIAL_HAZE_LEVELS.length);
    for (const f of flames) {
      expect(f.count).toBe(rig.tongueCount);
      // a tongue is a closed round form, not a flat card: it has width on both level axes
      f.geometry.computeBoundingBox();
      const size = f.geometry.boundingBox!.getSize(new THREE.Vector3());
      expect(size.x).toBeGreaterThan(0.5);
      expect(size.z).toBeGreaterThan(0.5);
      expect((f.material as THREE.ShaderMaterial).blending).toBe(THREE.AdditiveBlending);
    }
    for (const h of haze) expect((h.material as THREE.ShaderMaterial).fragmentShader).toContain('smoothstep(0.32, 0.96, r)');
    rig.setLit(false);
    expect(rig.group.visible).toBe(false);
    expect(rig.group.scale.x).toBe(0);
    rig.setLit(true, 1.1);
    rig.update(2.5);
    expect(rig.group.visible).toBe(true);
    expect(rig.group.scale.x).toBe(1);
    expect((flames[0].material as THREE.ShaderMaterial).uniforms.uPhase.value).toBeCloseTo(7.75, 5);
    rig.dispose();
  });

  it('draws only when oil is lit and visible inside Burial or through the south doorway (Ruling 538ix)', () => {
    const makeCam = (pos: [number, number, number], target: [number, number, number], fov = 55): THREE.PerspectiveCamera => {
      const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 200);
      cam.position.set(pos[0], pos[1], pos[2]);
      cam.lookAt(target[0], target[1], target[2]);
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();
      return cam;
    };

    // Unlit oil: never drawn, even inside Burial
    const insideCam = makeCam([0, -1.9, -108.4], [0, -1.9, -112]);
    expect(shouldDrawBurialTrenchFire(false, [0, -1.9, -108.4], insideCam)).toBe(false);
    // Lit inside Burial: always drawn
    expect(shouldDrawBurialTrenchFire(true, [0, -1.9, -108.4], insideCam)).toBe(true);

    // Gallery looking north through south doorway when lit: drawn
    const galleryNorth = makeCam([0, -1.9, -98.0], [0, -2.0, -108.0]);
    expect(shouldDrawBurialTrenchFire(true, [0, -1.9, -98.0], galleryNorth)).toBe(true);

    // Escape in Gallery facing south away from doorway: not drawn
    const escapeSouth = makeCam([0, -1.9, -87.7], [0, -1.9, -70.0]);
    expect(shouldDrawBurialTrenchFire(true, [0, -1.9, -87.7], escapeSouth)).toBe(false);

    // Outside tomb / south of Key Room on escape: not drawn even if facing north
    const escapeBridgeNorth = makeCam([0, -1.9, -59.0], [0, -1.9, -108.0]);
    expect(shouldDrawBurialTrenchFire(true, [0, -1.9, -59.0], escapeBridgeNorth)).toBe(false);

    // Escape look-back in Gallery (z=-96): padded portal box turns fire ON before actual doorway x=+-1.1 enters view
    const realDoorway = new THREE.Box3(new THREE.Vector3(-1.1, -3.5, -105.05), new THREE.Vector3(1.1, -1.0, -104.95));
    let firstFireDeg = -1;
    let firstDoorwayDeg = -1;
    const proj = new THREE.Matrix4();
    const frustum = new THREE.Frustum();
    for (let deg = 180; deg >= 0; deg -= 1) {
      const yaw = -(deg * Math.PI) / 180;
      const cam = makeCam([0, -1.9, -96.0], [-Math.sin(yaw) * 10, -1.9, -96.0 - Math.cos(yaw) * 10]);
      if (firstFireDeg < 0 && shouldDrawBurialTrenchFire(true, [0, -1.9, -96.0], cam)) firstFireDeg = deg;
      proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      frustum.setFromProjectionMatrix(proj);
      if (firstDoorwayDeg < 0 && frustum.intersectsBox(realDoorway)) firstDoorwayDeg = deg;
    }
    expect(firstFireDeg).toBeGreaterThan(firstDoorwayDeg);

    // Rig integration: setViewer hides lit fire when facing away in escape:gallery, restores on look-back
    const rig = createBurialTrenchFire(1922);
    rig.setLit(true, 1.0);
    rig.setViewer([0, -1.9, -87.7], escapeSouth);
    expect(rig.group.visible).toBe(false);
    rig.setViewer([0, -1.9, -98.0], galleryNorth);
    expect(rig.group.visible).toBe(true);
    rig.dispose();
  });
});
