import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applyGalleryNeighbourFire,
  applyGalleryUpperShade,
  createGalleryAir,
  createGalleryCeilingOpening,
  createGalleryPolishUniforms,
  GALLERY_PLINTH_GRID,
  GALLERY_POLISH,
  galleryCrackStations,
  galleryNeighbourFireAt,
  galleryPoolGainAt,
  seatKingOnPlinth,
  setGalleryPolishLit,
} from './polish';
import { GALLERY_PILLAR_RADIUS, GALLERY_PILLAR_X, GALLERY_PILLAR_Z, GALLERY_TORCHES, LOOK_SAMPLE_TORCHES_LIT } from './spec';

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

  it("lets another pillar's fire reach only the face of a gold shaft that is turned to it (round 34A)", () => {
    const lit = LOOK_SAMPLE_TORCHES_LIT;
    const none = GALLERY_TORCHES.map(() => false);
    const r = GALLERY_PILLAR_RADIUS;
    // pillar 3 on the left (z = -80.85): its face toward the camera is turned to the fire of pillar 2
    const z3 = GALLERY_PILLAR_Z[2];
    const turned = galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, z3 + r, lit);
    expect(turned).toBeGreaterThan(0.1);
    expect(turned).toBeLessThanOrEqual(GALLERY_POLISH.neighbourFireCap);
    // the wall side of the same shaft faces no fire of another pillar: nothing
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X - r, -1.0, z3, lit)).toBe(0);
    // no fire lit: nothing anywhere (the far end stays black)
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, z3 + r, none)).toBe(0);
    // the flaring top and the foot take none; the first pillar's face toward the camera (the foreground) takes none
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, 1.6, z3 + r, lit)).toBe(0);
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -3.0, z3 + r, lit)).toBe(0);
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, GALLERY_PILLAR_Z[0] + r, lit)).toBe(0);
    // a fire reaches the next shaft and little farther: the first unlit pillar's near face takes some, the sixth
    // next to none, the seventh none
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, GALLERY_PILLAR_Z[4] + r, lit)).toBeGreaterThan(0.1);
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, GALLERY_PILLAR_Z[5] + r, lit)).toBeLessThan(0.01);
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, GALLERY_PILLAR_Z[6] + r, lit)).toBe(0);
    expect(galleryNeighbourFireAt(-GALLERY_PILLAR_X, -1.0, GALLERY_PILLAR_Z[6] + r, lit)).toBe(0);
    // the shader is written on the pillar's material and keeps its key apart from the plain one
    const m = new THREE.MeshStandardMaterial();
    applyGalleryUpperShade(m);
    const plain = m.customProgramCacheKey();
    applyGalleryNeighbourFire(m, createGalleryPolishUniforms([]));
    expect(m.customProgramCacheKey()).not.toBe(plain);
    const shader = { uniforms: {} as Record<string, unknown>, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <opaque_fragment>' };
    m.onBeforeCompile(shader as never, null as never);
    expect(shader.fragmentShader).toContain('uniform vec3 uNeighbourTorch[ 16 ];');
    expect(shader.fragmentShader.match(/#include <opaque_fragment>/g)).toHaveLength(1);
    expect(shader.uniforms.uNeighbourTorch).toBeDefined();
    m.dispose();
  });
});
