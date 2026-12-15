import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TREASURY_ASSET, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { attachTreasuryFallenFigure, type LoadedTreasuryFallenFigure } from './fallenFigureAsset';
import { TREASURY_BOUNDS, TREASURY_SPOKED_WHEEL } from './spec';
import { createTreasuryTextureAtlas } from './textures';

const tolerance = 0.001; // metres; allow a sub-millimetre modelling gap
const wheel = new THREE.Vector3(...TREASURY_SPOKED_WHEEL.centre);
const wheelRadius = TREASURY_SPOKED_WHEEL.diameter / 2; // encloses the tilted rim, spokes and hub
const io: BlenderAssetIo = {
  async loadGlb(url) {
    const bytes = Uint8Array.from(readFileSync(join('public', url)));
    return (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene;
  },
  async loadTexture(url) {
    const bytes = readFileSync(join('public', url));
    if (bytes.length === 0) throw new Error(`empty texture: ${url}`);
    return new THREE.Texture();
  },
};

// Test the *placed triangles*, not a rotated bounding box or a distance between pivots.
function measure(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  const floor = new THREE.Vector3(0, Infinity, 0), wall = new THREE.Vector3(0, 0, Infinity);
  const triangle = new THREE.Triangle(), nearest = new THREE.Vector3();
  let clearance = Infinity, triangles = 0;
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const pos = o.geometry.getAttribute('position'), index = o.geometry.index;
    const vertices = Array.from({ length: pos.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    const vertex = (i: number) => vertices[index ? index.getX(i) : i];
    for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
      triangle.set(vertex(i), vertex(i + 1), vertex(i + 2));
      for (const p of [triangle.a, triangle.b, triangle.c]) {
        if (p.y < floor.y) floor.copy(p);
        if (p.z < wall.z) wall.copy(p);
      }
      triangle.closestPointToPoint(wheel, nearest);
      clearance = Math.min(clearance, nearest.distanceTo(wheel) - wheelRadius);
      triangles++;
    }
  });
  return { floor, wall, clearance, triangles };
}

// A point on an infinite plane isn't evidence of support. Cast back to the real room
// at the same transverse coordinates; reject a missing surface or an unrelated face.
function gapToShell(shell: THREE.Object3D, p: THREE.Vector3, normal: THREE.Vector3) {
  const start = p.clone().addScaledVector(normal, 0.025);
  const hit = new THREE.Raycaster(start, normal.clone().negate(), 0, 0.05).intersectObject(shell, true)[0];
  if (!hit?.face || hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(normal) < 0.99)
    return Infinity;
  return p.clone().sub(hit.point).dot(normal);
}

const up = new THREE.Vector3(0, 1, 0), forward = new THREE.Vector3(0, 0, 1);
let shell: THREE.Object3D, atlas: ReturnType<typeof createTreasuryTextureAtlas>;
beforeAll(async () => {
  shell = await io.loadGlb(TREASURY_ASSET.glb);
  shell.updateWorldMatrix(true, true);
  atlas = createTreasuryTextureAtlas(1, 'rough');
});
afterAll(() => {
  atlas?.dispose();
  shell?.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
  });
});

for (const tier of ['rough', 'film'] as const) describe(tier + ' treasury figure in the game loader', () => {
  let figure: LoadedTreasuryFallenFigure;
  beforeAll(async () => {
    const scene = new THREE.Group();
    const loaded = await attachTreasuryFallenFigure(scene, atlas, io, tier);
    if (!loaded || loaded.object.parent !== scene) throw new Error('figure not attached: ' + tier);
    figure = loaded;
  });
  afterAll(() => figure?.dispose());
  it('rests on the actual floor and rear wall while clearing the whole wheel', () => {
    const m = measure(figure.object);
    expect(m.triangles).toBe(figure.triangles);
    expect(m.triangles).toBeGreaterThan(0);
    if (tier === 'rough') expect(m.triangles).toBeLessThanOrEqual(13_000);
    expect(m.floor.y).toBeGreaterThanOrEqual(TREASURY_BOUNDS.floorLevel - tolerance);
    expect(m.wall.z).toBeGreaterThanOrEqual(TREASURY_BOUNDS.min[2] - tolerance);
    expect(Math.abs(gapToShell(shell, m.floor, up))).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(gapToShell(shell, m.wall, forward))).toBeLessThanOrEqual(tolerance);
    expect(m.wall.y - m.floor.y).toBeGreaterThan(0.8); // wall supports upper body, not another foot
    expect(m.clearance).toBeGreaterThan(0.12); // lower bound, not exact distance to the tilted torus
  });
  it('detects a lifted sole, a buried shoulder and a missing support', () => {
    const root = figure.object, original = root.position.clone();
    try {
      root.position.y += 0.005;
      root.position.z -= 0.005;
      const m = measure(root);
      expect(gapToShell(shell, m.floor, up)).toBeGreaterThan(tolerance);
      expect(gapToShell(shell, m.wall, forward)).toBeLessThan(-tolerance);
      expect(gapToShell(new THREE.Group(), m.floor, up)).toBe(Infinity);
    } finally { root.position.copy(original); root.updateWorldMatrix(true, true); }
  });
});
