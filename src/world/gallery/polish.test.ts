import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildGallerySandHeap,
  createGalleryAir,
  createGalleryCeilingOpening,
  createGalleryPolishUniforms,
  GALLERY_PLINTH_GRID,
  GALLERY_POLISH,
  GALLERY_SAND_HEAP,
  galleryCrackStations,
  galleryPoolGainAt,
  gallerySandHeapHeight,
  seatKingOnPlinth,
  setGalleryPolishLit,
} from './polish';
import { GALLERY_TORCHES, LOOK_SAMPLE_TORCHES_LIT } from './spec';

describe('gallery light and air polish (in work)', () => {
  it('gathers the floor light into pools: high beside a lit torch, low between pools and at the dark far end', () => {
    const lit = [...LOOK_SAMPLE_TORCHES_LIT];
    const litTorch = GALLERY_TORCHES.find((t) => lit[t.index])!;
    const unlit = GALLERY_TORCHES.filter((t) => !lit[t.index]);
    expect(unlit.length).toBeGreaterThan(0);
    const farZ = Math.min(...unlit.map((t) => t.firePoint[2]));
    const atTorch = galleryPoolGainAt(litTorch.firePoint[0] * GALLERY_POLISH.poolInsetShare, litTorch.firePoint[2], lit);
    const farEnd = galleryPoolGainAt(0, farZ, lit);
    expect(atTorch).toBeGreaterThan(1.5);
    expect(farEnd).toBeLessThan(GALLERY_POLISH.poolLow + 0.05);
    // no torch lit: no pool anywhere
    expect(galleryPoolGainAt(0, litTorch.firePoint[2], lit.map(() => false))).toBe(GALLERY_POLISH.poolLow);
  });

  it('marks a pool for each lit torch only and keeps unused plinth slots out of reach', () => {
    const u = createGalleryPolishUniforms([{ x: -3.45, z: -75.4, halfX: 0.8, halfZ: 0.6 }]);
    expect(u.uPoolTorch.value).toHaveLength(16);
    expect(u.uPoolPlinth.value).toHaveLength(16);
    expect(u.uPoolTorch.value.every((v) => v.z === 0)).toBe(true);
    setGalleryPolishLit(u, LOOK_SAMPLE_TORCHES_LIT);
    GALLERY_TORCHES.forEach((t, i) => expect(u.uPoolTorch.value[i].z).toBe(LOOK_SAMPLE_TORCHES_LIT[t.index] ? 1 : 0));
    expect(u.uPoolPlinth.value[1].y).toBeGreaterThan(1e5);
  });

  it('builds the crack as a hairline: flat under the ceiling, a few cm wide, no light shaft, same for a seed', () => {
    const a = createGalleryCeilingOpening(7);
    const b = createGalleryCeilingOpening(7);
    const stone = a.group.getObjectByName('gallery_ceiling_opening_stone') as THREE.Mesh;
    const box = (stone.geometry as THREE.BufferGeometry).boundingBox!;
    expect(box.max.y).toBeLessThanOrEqual(GALLERY_POLISH.ceilingY);
    expect(box.max.y - box.min.y).toBeLessThan(0.01); // no hanging lips
    // a diagonal run across the vault, not down its length, and over the sand cone
    expect(box.max.x - box.min.x).toBeGreaterThan(4.5);
    expect(box.max.z - box.min.z).toBeGreaterThan(2.5);
    expect(box.max.z - box.min.z).toBeLessThan(5);
    const mid = (a.stations[10].z + a.stations[11].z) / 2;
    expect(mid).toBeCloseTo(-85.0, 5);
    expect((a.stations[10].x + a.stations[11].x) / 2).toBeCloseTo(0, 5);
    // the sand has its stream, dark while no torch burns
    const stream = a.group.getObjectByName('gallery_sand_stream') as THREE.Mesh;
    expect((stream.material as THREE.ShaderMaterial).uniforms.uShare.value).toBe(0);
    a.update(1, 1);
    expect((stream.material as THREE.ShaderMaterial).uniforms.uShare.value).toBeGreaterThan(0.3);
    expect(galleryCrackStations(7, [0, 3, -87.35])).toEqual(b.stations);
    expect(GALLERY_POLISH.crackHairHalfM[0] * 2).toBeGreaterThanOrEqual(0.03);
    expect(GALLERY_POLISH.crackHairHalfM[1] * 2).toBeLessThanOrEqual(0.35); // a fissure that reads from the hall's entrance
    // black all along: no golden strip
    const col = (stone.geometry as THREE.BufferGeometry).getAttribute('color');
    let maxC = 0;
    for (let i = 0; i < col.count; i++) maxC = Math.max(maxC, col.getX(i), col.getY(i), col.getZ(i));
    expect(maxC).toBeLessThan(0.01);
    // broken plaster beside the black: pale at the break, soot at its outer edge, lying against the ceiling
    const lip = a.group.getObjectByName('gallery_ceiling_opening_lip') as THREE.Mesh;
    const lipCol = (lip.geometry as THREE.BufferGeometry).getAttribute('color');
    let lipMax = 0;
    let lipMin = 1;
    for (let i = 0; i < lipCol.count; i++) {
      lipMax = Math.max(lipMax, lipCol.getX(i));
      lipMin = Math.min(lipMin, lipCol.getX(i));
    }
    // round 12: the lip is no pale outline, only a chipped edge a little lighter than the soot
    expect(lipMax).toBeGreaterThan(0.04);
    expect(lipMax).toBeLessThan(0.1);
    expect(lipMin).toBeLessThan(0.01);
    (lip.geometry as THREE.BufferGeometry).computeBoundingBox();
    const lipBox = (lip.geometry as THREE.BufferGeometry).boundingBox as THREE.Box3;
    expect(lipBox.max.y - lipBox.min.y).toBeLessThan(0.01);
    expect(lipBox.max.y).toBeLessThan(3.0);
    // no beam under it
    expect(a.group.getObjectByName('gallery_ceiling_opening_shaft_0')).toBeUndefined();
    a.dispose();
    b.dispose();
  });

  it('pours the sand heap at rest: a crown, slopes of rest, a hollow skirt and a thin apron that fade out, dark with no torch', () => {
    const H = GALLERY_SAND_HEAP;
    const { geometry, core } = buildGallerySandHeap();
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    const col = geometry.getAttribute('color') as THREE.BufferAttribute;
    const nrm = geometry.getAttribute('normal') as THREE.BufferAttribute;
    const bake = geometry.getAttribute('aBake') as THREE.BufferAttribute;
    // the crown stands where the heap before stood (0.65 m), over the heap's middle
    expect(pos.getY(0)).toBeGreaterThan(0.64);
    expect(pos.getY(0)).toBeLessThan(0.68);
    expect(Math.hypot(pos.getX(0), pos.getZ(0))).toBe(0);
    // the upper slope lies at the angle of rest: the fall between 0.15 and 0.4 m out is the slope's own, at every turn
    // (the apron is taken off: it is the same at both places only where it has not begun to thin)
    for (const th of [0, 1, 2, 3, 4, 5, 6]) {
      const fall = (gallerySandHeapHeight(0.15, th) - gallerySandHeapHeight(0.4, th)) / 0.25;
      expect(fall).toBeGreaterThan(H.slope - 0.07);
      expect(fall).toBeLessThan(H.slope + 0.07);
      // no pyramid: the lower slope is hollow. Where a straight side would meet the floor (the foot line) sand still
      // stands, and the fall there is under half the slope of rest and goes on easing outward
      const footQ = H.crownM / H.slope;
      expect(gallerySandHeapHeight(footQ, th)).toBeGreaterThan(0.06);
      const fallAtFoot = (gallerySandHeapHeight(footQ - 0.05, th) - gallerySandHeapHeight(footQ + 0.05, th)) / 0.1;
      const fallBeyond = (gallerySandHeapHeight(footQ + 0.2, th) - gallerySandHeapHeight(footQ + 0.3, th)) / 0.1;
      expect(fallAtFoot).toBeLessThan(H.slope * 0.62);
      expect(fallBeyond).toBeLessThan(fallAtFoot);
      expect(fallBeyond).toBeLessThan(H.slope * 0.3);
    }
    // sand that hides the floor ends inside 1.2 m of the middle; thin sand that lets the flagstones show runs out
    // unevenly past 1.25 m; the rim is gone altogether
    let solidR = 0;
    let thinR = 0;
    let thinLeast = Infinity;
    let rimAlpha = 0;
    let up = 1;
    const reachAt = new Array<number>(H.turns).fill(0);
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getZ(i));
      if (col.getW(i) > 0.9) solidR = Math.max(solidR, r);
      if (col.getW(i) > 0.08) {
        thinR = Math.max(thinR, r);
        if (i > 0) reachAt[(i - 1) % H.turns] = Math.max(reachAt[(i - 1) % H.turns], r);
      }
      if (i >= pos.count - H.turns) rimAlpha = Math.max(rimAlpha, col.getW(i));
      up = Math.min(up, nrm.getY(i));
      expect(pos.getY(i)).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(bake.getX(i))).toBe(true);
      expect(bake.getX(i)).toBeGreaterThan(0.25);
      expect(bake.getX(i)).toBeLessThan(2.2);
    }
    for (const r of reachAt) thinLeast = Math.min(thinLeast, r);
    expect(solidR).toBeGreaterThan(0.6);
    expect(solidR).toBeLessThan(1.2);
    expect(thinR).toBeGreaterThan(1.25);
    expect(thinR).toBeLessThan(H.rimM * 1.25);
    expect(thinR - thinLeast).toBeGreaterThan(0.2); // an uneven reach: tongues, not a ring
    expect(rimAlpha).toBe(0);
    expect(up).toBeGreaterThan(0.3); // every face looks up and out: no fold, no seam
    // the triangles are no more than the heap before had (96 x 40 x 2)
    expect(geometry.getIndex()!.count / 3).toBeLessThanOrEqual(7680);
    expect(core.getIndex()!.count / 3).toBeLessThanOrEqual(5184);
    // the depth-only core lies under the surface at every one of its points, so it never cuts a hole in the heap
    const cp = core.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < 1 + H.turns * H.coreRings; i++) {
      expect(cp.getX(i)).toBe(pos.getX(i));
      expect(cp.getZ(i)).toBe(pos.getZ(i));
      expect(pos.getY(i) - cp.getY(i)).toBeCloseTo(H.coreUnderM, 5);
    }
    // the same heap every time
    const again = buildGallerySandHeap();
    expect(Array.from((again.geometry.getAttribute('position') as THREE.BufferAttribute).array)).toEqual(Array.from(pos.array));
    // in the hall: no light of its own with the torches out, firelight with them lit
    const rig = createGalleryCeilingOpening(7);
    const mound = rig.group.getObjectByName('gallery_sand_mound') as THREE.Mesh;
    const mat = mound.material as THREE.MeshStandardMaterial;
    expect(mat.map).toBeNull();
    expect(mat.emissiveIntensity).toBe(0);
    rig.update(1, 1);
    expect(mat.emissiveIntensity).toBeCloseTo(H.firelightGain, 6);
    expect(mound.position.toArray()).toEqual([0, -3.5, -85]);
    rig.dispose();
    geometry.dispose();
    core.dispose();
    again.geometry.dispose();
    again.core.dispose();
  });

  it('hangs the low mist and the webs on the lit torches: none lit, none shows', () => {
    const air = createGalleryAir(7);
    expect(air.mistCards).toBe(GALLERY_POLISH.mistCards);
    expect(air.webSheets).toBe(10); // 3 runs of strands + 2 fans a side
    expect(air.mistPuffs).toBe(GALLERY_POLISH.mistPuffs);
    const webs = air.group.getObjectByName('gallery_cobweb_drapes') as THREE.Mesh;
    const mist = air.group.getObjectByName('gallery_floor_mist_4') as THREE.Mesh;
    expect(webs.visible).toBe(false);
    expect((mist.material as THREE.ShaderMaterial).visible).toBe(false);
    air.update(0, 1);
    expect(webs.visible).toBe(true);
    expect((mist.material as THREE.ShaderMaterial).uniforms.uShare.value).toBeGreaterThan(0.03);
    // webs and haze add light only: no opaque ribbon or card
    expect((webs.material as THREE.ShaderMaterial).blending).toBe(THREE.AdditiveBlending);
    // the mist lies low: between 0.05 and 1.3 m over the floor at y -3.5
    const mb = new THREE.Box3().setFromObject(mist);
    expect(mb.min.y).toBeGreaterThanOrEqual(-3.5 + 0.04);
    expect(mb.max.y).toBeLessThanOrEqual(-3.5 + 1.31);
    air.dispose();
  });

  it('seats a king whose base overhangs inside its plinth top and leaves a seated one alone', () => {
    const G = GALLERY_PLINTH_GRID;
    const make = (x: number, z: number): THREE.Group => {
      const root = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.8));
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 1.4)); // arms may overhang; only the foot counts
      body.position.y = 1.4;
      root.add(base, body);
      root.position.set(x, -2.775, z);
      return root;
    };
    const over = make(G.x + 0.55, G.z0 - G.stepZ + 0.4);
    const res = seatKingOnPlinth(over)!;
    expect(res.plinth).toEqual([G.x, G.z0 - G.stepZ]);
    expect(res.wider).toBe(false);
    expect(over.position.x + 0.45).toBeLessThanOrEqual(G.x + G.halfX - 0.03 + 1e-6);
    expect(over.position.z + 0.4).toBeLessThanOrEqual(G.z0 - G.stepZ + G.halfZ - 0.03 + 1e-6);
    const fine = make(-G.x, G.z0);
    const res2 = seatKingOnPlinth(fine)!;
    expect(res2.movedM).toEqual([0, 0]);
  });
});
