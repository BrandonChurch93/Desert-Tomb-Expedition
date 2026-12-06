// Camp / canyon ground, round 2 (trial): the court's ground and the better surface, measured from their own points.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { campGroundHeight } from './ground';
import {
  CAMP_GROUND_COURT_MESH,
  CAMP_GROUND_SURFACE_MESH,
  COURT_CREST_Y,
  bentStripUv,
  buildCampCourtGround,
  buildCampGroundRound2,
  buildCampGroundSurface,
  campCourtHeight,
  campCourtTone,
  campGroundPaleness,
  campGroundTone,
  campSandHeightSampler,
  campSurfaceHeight,
  courtOff,
  CAMP_GROUND_COURT_RIM_DEPTH,
  driftRimCover,
  nearerBentSlab,
  recolourCourtGround,
  straightStripUv,
} from './groundSurface';

const FLOOR = -1.2;
const EYE = 0.45;
const S = Math.sin((35 * Math.PI) / 180);
const C = Math.cos((35 * Math.PI) / 180);
const bent = (along: number, side: number): [number, number] => [along * S + side * C, 22 + along * C - side * S];

describe('camp ground round 2: the court (trial)', () => {
  it('lies under the court slab wherever the slab is', () => {
    for (let z = 0; z <= 13; z += 0.5) for (let x = -3.5; x <= 3.5; x += 0.5) expect(campCourtHeight(x, z)).toBeLessThan(FLOOR - 0.02);
  });

  it('stops every downward line of sight from the walker’s eye in the court and the canyon', () => {
    // from eyes on the route's middle, lines falling as little as 1 in 50, in every direction that leaves the slab:
    // the ground must stand at or above the line somewhere before the surface ends
    let lines = 0;
    let escaped = 0;
    for (const ez of [2, 6, 10, 14, 18]) {
      for (let a = 0; a < 360; a += 3) {
        const dx = Math.sin((a * Math.PI) / 180);
        const dz = Math.cos((a * Math.PI) / 180);
        for (const fall of [0.02, 0.05, 0.1, 0.2, 0.4]) {
          let met = false;
          let left = false;
          for (let s = 0; s < 60; s += 0.1) {
            const x = dx * s;
            const z = ez + dz * s;
            if (z > 11) {
              left = false; // the canyon's rock stands there: not this ground's to stop
              break;
            }
            const off = courtOff(x, z);
            if (off <= 0) continue;
            left = true;
            if (off > 14) break;
            if (campCourtHeight(x, z) >= EYE - fall * s) {
              met = true;
              break;
            }
          }
          if (left) {
            lines++;
            if (!met) escaped++;
          }
        }
      }
    }
    expect(lines).toBeGreaterThan(1000);
    expect(escaped).toBe(0);
  });

  it('has its crest above the eye all the way round, and ends below the floor on the far side', () => {
    expect(COURT_CREST_Y).toBeGreaterThan(EYE + 0.2);
    for (let z = 0; z <= 9; z += 1) for (const x of [-12, 12]) expect(campCourtHeight(x, z)).toBeGreaterThan(EYE + 0.1);
    for (let x = -3; x <= 3; x += 1) expect(campCourtHeight(x, -8.5)).toBeGreaterThan(EYE + 0.1);
    expect(campCourtHeight(17.5, 4)).toBeLessThan(FLOOR - 1);
  });

  it('is one net facing up; with the surface it carries the court slab’s own mapping and colours', () => {
    const plain = buildCampCourtGround(false);
    expect(plain.getAttribute('color')).toBeUndefined();
    const g = buildCampCourtGround(true);
    const pos = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    const index = g.getIndex()!;
    expect(index.count / 3).toBeGreaterThan(5000);
    expect(index.count / 3).toBeLessThan(9000);
    for (let i = 0; i < pos.count; i += 37) {
      const [u, v] = straightStripUv(pos.getX(i), pos.getZ(i));
      expect(uv.getX(i)).toBeCloseTo(u, 5);
      expect(uv.getY(i)).toBeCloseTo(v, 5);
    }
    // the strip's colour at the slab's edge, the pale sand four metres off
    expect(campCourtTone(3.5, 5)[2]).toBeLessThan(1.6);
    expect(campCourtTone(8, 5)[2]).toBeGreaterThan(9);
  });
});

describe('camp ground round 2: the better surface (trial)', () => {
  it('continues each slab’s own mapping off its edge', () => {
    // the slabs' corners, by a box's rule
    expect(straightStripUv(-3.5, 0)).toEqual([0, 1]);
    expect(straightStripUv(3.5, 22)).toEqual([1, 0]);
    const [u0, v0] = bentStripUv(...bent(-1.2, -1.25));
    const [u1, v1] = bentStripUv(...bent(8.4, 1.25));
    expect(u0).toBeCloseTo(0, 9);
    expect(v0).toBeCloseTo(1, 9);
    expect(u1).toBeCloseTo(1, 9);
    expect(v1).toBeCloseTo(0, 9);
    // one metre of ground is the same step of the picture on and off the slab
    const a = bentStripUv(...bent(4, 1.25));
    const b = bentStripUv(...bent(4, 2.25));
    expect(b[0] - a[0]).toBeCloseTo(1 / 2.5, 9);
    expect(nearerBentSlab(...bent(4, 2))).toBe(true);
    expect(nearerBentSlab(-5, 21)).toBe(false);
  });

  it('keeps round 1’s heights where the camp’s sand does not lie, and no point is shared across the two mappings', () => {
    const g = buildCampGroundSurface(null);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i += 23) expect(pos.getY(i)).toBeCloseTo(campGroundHeight(pos.getX(i), pos.getZ(i)), 5);
    expect(g.getIndex()!.count / 3).toBeGreaterThan(9448);
    expect(g.getIndex()!.count / 3).toBeLessThan(13000);
    expect(pos.count).toBeGreaterThan(4800);
  });

  it('is the strip’s colour beside the strip, wholly pale before it goes under the camp’s sand', () => {
    const beside = campGroundTone(...bent(3, 1.4));
    expect(beside[0]).toBeGreaterThan(0.97);
    expect(beside[2]).toBeLessThan(1.3);
    expect(campGroundPaleness(...bent(3, 1.4))).toBe(0);
    expect(campGroundPaleness(...bent(15.4, 0))).toBe(1);
    // laid on the camp's sand while it has colour to lose; under it by 10.5 cm once it has none; no step on the way
    const flat = (x: number, z: number): number | null => ((x * S + (z - 22) * C) >= 9.7 ? -1.3 : null);
    for (let side = -6; side <= 6; side += 0.5) {
      let before = campSurfaceHeight(...bent(7, side), flat);
      for (let along = 7.1; along <= 15.5; along += 0.1) {
        const [x, z] = bent(along, side);
        const pale = campGroundPaleness(x, z);
        const y = campSurfaceHeight(x, z, flat);
        expect(Math.abs(y - before)).toBeLessThan(0.08);
        before = y;
        if (along >= 9.7 && pale < 0.8) expect(y).toBeCloseTo(-1.3 + 0.025, 6);
        if (along >= 9.7 && pale >= 1) expect(y).toBeCloseTo(-1.3 - 0.105, 6);
        if (pale >= 0.8) expect(campGroundTone(x, z)[2]).toBeCloseTo(9.86, 5);
      }
    }
    // under the bent slab's top to its very end
    for (let side = -1.25; side <= 1.25; side += 0.25) expect(campSurfaceHeight(...bent(8.4, side), flat)).toBeLessThan(FLOOR - 0.005);
  });

  it('reads the camp sand’s height from a mesh', () => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(40, 40, 4, 4).rotateX(-Math.PI / 2).translate(0, -1.31, 30));
    const at = campSandHeightSampler(plane);
    expect(at(1.3, 29.2)).toBeCloseTo(-1.31, 5);
    expect(at(100, 29.2)).toBeNull();
  });

  it('builds the meshes the switches ask for, under a row the parts list already has', () => {
    const { meshes, dispose } = buildCampGroundRound2(new THREE.MeshStandardMaterial(), null);
    expect(meshes.map((m) => m.name).sort()).toEqual([CAMP_GROUND_SURFACE_MESH, CAMP_GROUND_COURT_MESH].sort());
    for (const m of meshes) {
      expect(m.castShadow).toBe(false);
      expect((m.material as THREE.Material).name).toBe('camp_ground_rippled_sand');
    }
    dispose();
  });
});

describe('camp ground round 4: the court’s sand follows the drift on the slab’s rim (trial)', () => {
  // a stand-in for the front unit's drift: sand 6 cm over the floor on the slab's left half from z 1 to 6, and a
  // skirt lying under the floor on the right, which must not count
  const drift = (): THREE.Mesh => {
    const over = new THREE.PlaneGeometry(3.6, 5, 2, 2).rotateX(-Math.PI / 2).translate(-1.8, FLOOR + 0.06, 3.5);
    const under = new THREE.PlaneGeometry(3.6, 5, 2, 2).rotateX(-Math.PI / 2).translate(1.8, FLOOR - 0.05, 3.5);
    const g = new THREE.BufferGeometry();
    const a = over.toNonIndexed().getAttribute('position');
    const b = under.toNonIndexed().getAttribute('position');
    const pts = new Float32Array((a.count + b.count) * 3);
    pts.set(a.array as Float32Array, 0);
    pts.set(b.array as Float32Array, a.count * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mesh = new THREE.Mesh(g);
    mesh.updateMatrixWorld(true);
    return mesh;
  };

  it('reads from the drift’s own points where it stands over the slab’s rim, side by side', () => {
    const rim = driftRimCover(drift());
    expect(rim(-1, 3.5)).toBe(1);
    expect(rim(-1, 10)).toBe(0);
    expect(rim(1, 3.5)).toBe(0); // sand lying under the floor covers nothing
    // along the rim the cover changes over about a metre, not at a line
    const steps = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5].map((z) => rim(-1, z));
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThanOrEqual(steps[i - 1]);
    expect(steps[0]).toBe(1);
    expect(steps[steps.length - 1]).toBe(0);
    expect(steps.some((c) => c > 0 && c < 1)).toBe(true);
  });

  it('is pale from the rim on where the rim is covered, and round 3’s colour where the slab is bare', () => {
    const rim = driftRimCover(drift());
    for (const z of [2, 3.5, 5]) {
      expect(campCourtTone(-3.5, z, rim)[2]).toBeGreaterThan(9); // covered side: pale at the slab's edge
      expect(campCourtTone(3.5, z, rim)).toEqual(campCourtTone(3.5, z)); // bare side: as it was
    }
    for (const x of [-3.5, -4.5, -6, 3.5, 5]) expect(campCourtTone(x, 10, rim)).toEqual(campCourtTone(x, 10));
    // no place is less pale than it was
    for (let z = -4; z <= 12; z += 0.5) {
      for (let x = -9; x <= 9; x += 0.5) expect(campCourtTone(x, z, rim)[2]).toBeGreaterThanOrEqual(campCourtTone(x, z)[2] - 1e-9);
    }
    // without a drift to read, the court is round 3's
    expect(campCourtTone(-3.5, 3.5, null)).toEqual(campCourtTone(-3.5, 3.5));
  });

  it('round 5: counts drift lying within a metre inside the rim, and no further', () => {
    // sand over the floor from `gap` inside the left rim, 2 m wide, z 1 to 6
    const inset = (gap: number): THREE.Mesh => {
      const g = new THREE.PlaneGeometry(2, 5, 2, 2).rotateX(-Math.PI / 2).translate(-3.5 + gap + 1, FLOOR + 0.06, 3.5);
      const mesh = new THREE.Mesh(g.toNonIndexed());
      mesh.updateMatrixWorld(true);
      return mesh;
    };
    expect(driftRimCover(inset(0.5), 0)(-1, 3.5)).toBe(0); // round 4 read the rim only
    expect(driftRimCover(inset(0.5), 1)(-1, 3.5)).toBe(1);
    expect(driftRimCover(inset(0.5))(-1, 3.5)).toBe(CAMP_GROUND_COURT_RIM_DEPTH >= 0.65 ? 1 : 0);
    expect(driftRimCover(inset(1.5), 1)(-1, 3.5)).toBe(0); // a wide bare strip stays the strip's colour
    expect(driftRimCover(inset(0.5), 1)(1, 3.5)).toBe(0); // the other side is not touched
    expect(driftRimCover(inset(0.5), 1)(-1, 10)).toBe(0);
    // never less cover than round 4's reading
    for (let z = 0; z <= 13; z += 0.25) {
      for (const side of [-1, 1] as const) {
        expect(driftRimCover(drift(), 1)(side, z)).toBeGreaterThanOrEqual(driftRimCover(drift(), 0)(side, z));
      }
    }
  });

  it('changes colours only: every point and triangle of the court’s ground stays', () => {
    const was = buildCampCourtGround(true);
    const now = buildCampCourtGround(true);
    const changed = recolourCourtGround(now, driftRimCover(drift()));
    expect(changed).toBeGreaterThan(20);
    expect(changed).toBeLessThan(400);
    expect(Array.from(now.getAttribute('position').array)).toEqual(Array.from(was.getAttribute('position').array));
    expect(Array.from(now.getAttribute('uv').array)).toEqual(Array.from(was.getAttribute('uv').array));
    expect(Array.from(now.getIndex()!.array)).toEqual(Array.from(was.getIndex()!.array));
    // and only beside the covered rim: nothing changes right of the slab's middle or past z 8
    const pos = now.getAttribute('position');
    const a = was.getAttribute('color');
    const b = now.getAttribute('color');
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) > 3.5 || pos.getZ(i) > 8) expect(b.getZ(i)).toBeCloseTo(a.getZ(i), 6);
    }
  });

  it('follows the drift once it is in the scene, and is round 3’s court until then', () => {
    const { meshes, dispose } = buildCampGroundRound2(new THREE.MeshStandardMaterial(), null);
    const court = meshes.find((m) => m.name === CAMP_GROUND_COURT_MESH)!;
    const first = Array.from(court.geometry.getAttribute('color').array);
    const scene = new THREE.Scene();
    const draw = (): void =>
      (court.onBeforeRender as unknown as (r: unknown, s: THREE.Scene) => void).call(court, null, scene);
    draw();
    expect(court.userData.rimFollowed).toBeUndefined();
    expect(Array.from(court.geometry.getAttribute('color').array)).toEqual(first);
    const d = drift();
    d.name = 'front_sand_drifts_hero';
    scene.add(d);
    for (let i = 0; i < 25; i++) draw();
    expect(court.userData.rimFollowed).toBeGreaterThan(20);
    expect(Array.from(court.geometry.getAttribute('color').array)).not.toEqual(first);
    dispose();
  });
});
