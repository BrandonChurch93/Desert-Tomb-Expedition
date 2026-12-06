// Round 27, git-ignored: falling escape pieces that can stand right of the +x post from the R26 hands stand, over unit time (by code, nothing drawn).
import * as THREE from 'three';
import { BlockoutScene } from '../../../src/scenes/blockout';
import { cloneMechanismState } from '../../../src/scenes/mechanisms';
import { WalkSimulation, buildFullRouteScript } from '../../../src/walk/simulation';
const got: any = {};
const sim = new WalkSimulation(1922, 60);
sim.onTick = (s: any) => { if (s.tick === 19310) got.m = cloneMechanismState(s.mechanisms); };
sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
const scene = new BlockoutScene(1922);
const aspect = 1360 / 765;
const cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan((71.06 * Math.PI) / 360) / aspect) * 180 / Math.PI, aspect, 0.05, 400);
cam.position.set(-0.068, -1.85, -75.895); cam.rotation.set(-0.1, -3.1300547, 0, 'YXZ'); cam.updateMatrixWorld(true);
const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
scene.syncFromMechanisms(got.m, []);
const seen = new Map<string, string[]>();
for (let tick = 19258; tick <= 19340; tick += 2) {
  scene.step(tick, 1 / 60); scene.root.updateMatrixWorld(true);
  for (const name of ['escape_falling_rubble_blocks', 'escape_falling_ceiling_chunks']) {
    const o: any = scene.root.getObjectByName(name); if (!o) { if (tick === 19258) console.log('no mesh named', name); continue; }
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); m4.decompose(p, q, s);
      const n = p.clone().project(cam); if (n.z > 1) continue;
      const px = (n.x + 1) / 2 * 1360, py = (1 - n.y) / 2 * 765;
      if (px < 1040 || px > 1260 || py < 60 || py > 300) continue;
      const k = `${name} #${i} x ${p.x.toFixed(2)} z ${p.z.toFixed(2)} dist ${p.distanceTo(cam.position).toFixed(2)} m scale ${s.x.toFixed(2)}`;
      if (!seen.has(k)) seen.set(k, []); seen.get(k)!.push(`${tick}:(${px.toFixed(0)},${py.toFixed(0)})y${p.y.toFixed(2)}`);
    }
  }
}
for (const [k, v] of seen) console.log(k, '\n   ', v.join(' '));
const names = new Set<string>(); scene.escapeUnit.group.traverse((o: any) => { if (o.isInstancedMesh) names.add(`${o.name} count ${o.count}`); }); console.log([...names].join('; '));
