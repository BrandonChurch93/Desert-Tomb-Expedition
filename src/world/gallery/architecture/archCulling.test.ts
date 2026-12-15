// Guard: at playable detail the hall's stone is culled against the camera, each part by a sphere round ALL of its
// instances. Culling was off for every part, so a picture that looked away from the hall (the burial chamber's own
// views) still paid for all of the hall's stone. A sphere round the one shared model would be wrong the other way:
// it stands at one place only, and the part would vanish while its other instances were in the picture.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARCH_CULL_PAD_M, ARCH_CULL_PAD_SAND_M, ARCH_NEVER_CULLED, archCulledAtTier, archPageTier, setArchCullSphere } from './loader';

const HERE = dirname(fileURLToPath(import.meta.url));
const loaderSource = readFileSync(resolve(HERE, 'loader.ts'), 'utf8');
const unitSource = readFileSync(resolve(HERE, '../index.ts'), 'utf8');

/** A part like the hall's pillars: one model, sixteen places down both sides of a hall 34 m long. */
function pillars(): { mesh: THREE.InstancedMesh; places: THREE.Vector3[] } {
  const geometry = new THREE.BoxGeometry(0.9, 6.5, 0.9);
  geometry.translate(0, 3.25, 0);
  const places: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) for (const x of [-3.95, 3.95]) places.push(new THREE.Vector3(x, -3.5, -73.85 - i * 4.0));
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), places.length);
  const m = new THREE.Matrix4();
  places.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
  mesh.updateMatrixWorld(true);
  return { mesh, places };
}

function cameraAt(p: [number, number, number], lookAt: [number, number, number], vfovDeg = 43.94): THREE.Frustum {
  const camera = new THREE.PerspectiveCamera(vfovDeg, 16 / 9, 0.05, 400);
  camera.position.set(...p);
  camera.lookAt(...lookAt);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
}

describe('the hall\'s stone is culled at playable detail by a sphere round all of its instances', () => {
  it('holds every corner of the model at every one of its places, with the pad to spare', () => {
    const { mesh, places } = pillars();
    const sphere = setArchCullSphere(mesh);
    expect(mesh.boundingSphere).toBe(sphere);
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.getAttribute('position') as THREE.BufferAttribute);
    for (const place of places) {
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        const corner = new THREE.Vector3(x, y, z).add(place);
        expect(sphere.center.distanceTo(corner)).toBeLessThanOrEqual(sphere.radius - ARCH_CULL_PAD_M + 1e-4);
      }
    }
  });

  it('keeps three\'s own centre for an instanced mesh (the draw order is sorted by it, culled or not) and is no looser than the furthest corner', () => {
    const { mesh, places } = pillars();
    const own = pillars().mesh;
    own.computeBoundingSphere();
    const sphere = setArchCullSphere(mesh);
    expect(sphere.center.toArray()).toEqual((own.boundingSphere as THREE.Sphere).center.toArray());
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.getAttribute('position') as THREE.BufferAttribute);
    let furthest = 0;
    for (const place of places) {
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        furthest = Math.max(furthest, sphere.center.distanceTo(new THREE.Vector3(x, y, z).add(place)));
      }
    }
    expect(sphere.radius).toBeCloseTo(furthest + ARCH_CULL_PAD_M, 5);
    // no looser than three's own union of spheres
    expect(sphere.radius).toBeLessThanOrEqual((own.boundingSphere as THREE.Sphere).radius + ARCH_CULL_PAD_M + 1e-6);
  });

  it('gives the sand, whose shader slides its lip 0.54 m, more room than that', () => {
    expect(ARCH_CULL_PAD_SAND_M).toBeGreaterThan(0.54);
    const { mesh } = pillars();
    const tight = setArchCullSphere(mesh).radius;
    expect(setArchCullSphere(mesh, ARCH_CULL_PAD_SAND_M).radius).toBeGreaterThan(tight + 0.5);
  });

  it('is not the sphere of the one shared model (that one misses the far instances)', () => {
    const { mesh, places } = pillars();
    mesh.geometry.computeBoundingSphere();
    const one = mesh.geometry.boundingSphere as THREE.Sphere;
    const far = places[places.length - 1]!;
    expect(one.containsPoint(far)).toBe(false);
    expect(setArchCullSphere(mesh).containsPoint(far)).toBe(true);
  });

  it('keeps the part in a picture that shows only its farthest instance, and drops it from one that looks away', () => {
    const { mesh } = pillars();
    setArchCullSphere(mesh);
    mesh.frustumCulled = true;
    // close before the last pillar on the left, looking at it
    expect(cameraAt([-2.0, -1.85, -101.85], [-3.95, -1.0, -101.85]).intersectsObject(mesh)).toBe(true);
    // the burial chamber's test camera: north of the hall, looking north, the whole hall behind it
    expect(cameraAt([0.0, -1.85, -105.5], [0.0, -2.05, -112.5]).intersectsObject(mesh)).toBe(false);
    // the same place, turned round to look south down the hall
    expect(cameraAt([0.0, -1.85, -105.5], [0.0, -1.85, -90.0]).intersectsObject(mesh)).toBe(true);
  });

  it('culls at playable detail only', () => {
    expect(archCulledAtTier('rough')).toBe(true);
    expect(archCulledAtTier('film')).toBe(false);
    expect(archCulledAtTier('preview')).toBe(false);
  });

  it('starts at the tier the page was opened at, so a film picture of another room is not culled', () => {
    // the engine names the tier to the Gallery only in the Gallery's own views (isPhase3View, the kings' close views)
    expect(archPageTier('?mode=capture&scene=blockout&tier=film&seed=42')).toBe('film');
    expect(archCulledAtTier(archPageTier('?mode=capture&tier=film'))).toBe(false);
    expect(archCulledAtTier(archPageTier('?mode=live&tier=preview'))).toBe(false);
    // a page that names no tier is at playable detail (src/main.ts: repair('tier', q.get('tier'), TIERS, 'rough'))
    expect(archPageTier('')).toBe('rough');
    expect(archPageTier('?mode=live')).toBe('rough');
    expect(archPageTier('?tier=')).toBe('rough');
    expect(archPageTier('?tier=rough')).toBe('rough');
    expect(archPageTier(null)).toBe('rough');
    // it fails open: a name that is not exactly 'rough' is never culled at, whatever the engine makes of it
    expect(archCulledAtTier(archPageTier('?tier=flim'))).toBe(false);
    expect(archCulledAtTier(archPageTier('?tier=ROUGH'))).toBe(false);
    expect(unitSource).toMatch(/let lastTier = archPageTier\(\);/);
  });

  it('never culls the four flat sheets that close the hall: they carry the work done once for each picture', () => {
    // every part of the stone carries that work in its onBeforeRender; a culled part does not do it
    expect(loaderSource).toMatch(/for \(const mesh of meshes\) \{\n\s+const lampList = lampListOfMesh\.get\(mesh\);\n\s+mesh\.onBeforeRender = \(renderer, scene, camera\) => \{\n\s+doorwayScissor\.update\(/);
    expect([...ARCH_NEVER_CULLED].sort()).toEqual(['arch_ceiling', 'arch_floor', 'arch_wall_side']);
    // 8 triangles: two side walls, a floor and a ceiling of 2 triangles each (placement.json)
    const placement = JSON.parse(readFileSync(resolve(HERE, '../../../../public/assets/gallery/architecture/placement.json'), 'utf8')) as { placements: Array<{ part: string }> };
    const count = (part: string): number => placement.placements.filter((p) => p.part === part).length;
    expect([count('wall_side'), count('floor'), count('ceiling')]).toEqual([2, 1, 1]);
  });

  it('is what the loader does for every part and the rubble, and the unit passes the tier on', () => {
    // the one place culling is still switched off: the never-culled sheets, inside cullByTier
    expect(loaderSource.match(/mesh\.frustumCulled = false/g)).toHaveLength(1);
    expect(loaderSource).toMatch(/if \(ARCH_NEVER_CULLED\.includes\(mesh\.name\)\) \{\n\s+mesh\.frustumCulled = false;\n\s+return;/);
    expect(loaderSource).toMatch(/mesh\.instanceMatrix\.needsUpdate = true;\n\s+cullByTier\(mesh, partName === 'sand' \? ARCH_CULL_PAD_SAND_M : ARCH_CULL_PAD_M\);/);
    expect(loaderSource).toMatch(/cullByTier\(rubbleMesh\);/);
    expect(loaderSource).toMatch(/for \(const mesh of culledParts\) mesh\.frustumCulled = culled;/);
    expect(unitSource).toMatch(/builtArch\?\.setTier\(tier\);/);
    expect(unitSource).toMatch(/loaded\.setTier\(lastTier\);/);
  });
});
