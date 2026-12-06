// npx vite-node tools/escape-sand-check.ts — no renderer, camera mutation or asset writes.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildEscapeUnit } from '../src/world/escape';
import { applyEscapeHeroAsset, ESCAPE_HERO_SPECS, stripStretchedTriangles } from '../src/world/escape/heroLoader';
import { ESCAPE_SAND_CONES } from '../src/world/escape/spec';

const seed = JSON.parse(readFileSync('config/showcase.json', 'utf8')).seed;
const unit = buildEscapeUnit({ seed, tier: 'film', initialProgress: 0.55 });
const get = (name: string) => unit.group.getObjectByName(name) as THREE.Mesh;
const targets = {
  group: unit.group, sandConesMesh: get('escape_sand_cones'), doorwayHeapMesh: unit.doorwayHeapMesh,
  brokenLintelsMesh: get('escape_broken_lintels'), fallingKingMesh: get('escape_falling_king'),
  fallenKingMesh: get('escape_fallen_king'), ceilingChunksMesh: get('escape_falling_ceiling_chunks') as THREE.InstancedMesh,
  rubbleBlocksMesh: get('escape_falling_rubble_blocks') as THREE.InstancedMesh,
};
for (const spec of ESCAPE_HERO_SPECS) {
  const b = Uint8Array.from(readFileSync('public/assets/escape/' + spec.glb));
  const scene = (await new GLTFLoader().parseAsync(b.buffer, '')).scene;
  const geom = (scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry;
  stripStretchedTriangles(geom);
  applyEscapeHeroAsset(targets, { spec, geometry: geom, material: new THREE.MeshStandardMaterial(), dispose() {} });
}
const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
const float = (x: number | undefined) => x === undefined ? null : Number(x.toFixed(5));
const steps = [];
for (const time of [0, 2.4, 5]) {
  for (const progress of [0, 0.35, 0.55, 0.8, 1]) {
    unit.setEscapeProgress(progress); unit.update(time); unit.group.updateMatrixWorld(true);
    const mounds = ESCAPE_SAND_CONES.map(c => {
      ray.set(new THREE.Vector3(c.centre[0], 6, c.centre[2]), down);
      const top = ray.intersectObject(targets.sandConesMesh, false)[0]?.point.y;
      const sheet = ray.intersectObject(unit.sandFloodInteriorMesh, false)[0]?.point.y;
      return { id: c.id, top: float(top), sheet: float(sheet), relief: float(top === undefined || sheet === undefined ? undefined : top - sheet) };
    });
    steps.push({ time, progress, mounds });
  }
}
// A geometry-only cross-check at the fitted return camera. This counts escape-overlay solids
// whether or not a gallery wall is nearer. It cannot measure pixel brightness or certify lighting.
unit.setEscapeProgress(0.55); unit.update(2.4); unit.group.updateMatrixWorld(true);
const camera = new THREE.PerspectiveCamera(62.22, 16 / 9, 0.05, 140);
camera.position.set(0, -1.85, -104.5); camera.lookAt(0, -1.542, -95.393); camera.updateMatrixWorld(true);
const opaque: THREE.Mesh[] = [];
unit.group.traverseVisible(o => {
  if (o instanceof THREE.Mesh && !Array.isArray(o.material) && o.material.visible && !o.material.transparent) opaque.push(o);
});
const counts: Record<string, number> = {};
for (let y = 0; y < 5; y++) for (let x = 0; x < 24; x++) {
  ray.setFromCamera(new THREE.Vector2(-1 + 2 * (x + 0.5) / 24, 1 - 0.5 * (y + 0.5) / 5), camera);
  ray.near = camera.near; ray.far = camera.far;
  const hit = ray.intersectObjects(opaque, false)[0], key = hit?.object.name ?? 'no escape solid';
  counts[key] = (counts[key] ?? 0) + 1;
}
console.log(JSON.stringify({ seed, steps, fittedUpperQuarterEscapeOnly: { rays: 120, hits: counts } }, null, 2));
unit.dispose();
