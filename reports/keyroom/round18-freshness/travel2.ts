// Round 18, git-ignored: the slab as drawn against world/layout.json's slab, through the whole travel. Measures only.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { buildKeyroomUnit } from '../../../src/world/keyroom/index';
import { KEYROOM_SPIKED_CEILING, KEYROOM_TORCHES } from '../../../src/world/keyroom/spec';
import { CEILING_DROP_SPEED_MPS, CEILING_SPIKE_REST_HEIGHT_M } from '../../../src/scenes/mechanisms';
const L = JSON.parse(readFileSync('world/layout.json', 'utf8'));
const a6 = L.areas.find((a: any) => String(a.id) === '6');
const S = a6.solids.find((s: any) => s.name === 'Spiked ceiling slab');
const B = a6.solids.find((s: any) => /^Bronze spikes/.test(s.name));
const F = a6.fires.find((f: any) => /far wall/.test(f.name));
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const eye = cfg.walk.eyeHeightM;
const u = buildKeyroomUnit({ tier: 'film' });
const wb = u.meshes.find((x) => x.name === 'keyroom_wall_blocks')!;
const p = wb.geometry.getAttribute('position');
let face = -1e9;
for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (x > -2.3 && x < 1.1 && z < -69.0 && z > -69.45) face = Math.max(face, z); }
const f = (v: number) => v.toFixed(3);
console.log(`layout slab: x ${f(S.centre[0] - S.size[0] / 2)}..${f(S.centre[0] + S.size[0] / 2)} z ${f(S.centre[2] - S.size[2] / 2)}..${f(S.centre[2] + S.size[2] / 2)} underside at rest y ${f(S.centre[1] - S.size[1] / 2)}; spikes block x ${f(B.centre[0] - B.size[0] / 2)}..${f(B.centre[0] + B.size[0] / 2)} z ${f(B.centre[2] - B.size[2] / 2)}..${f(B.centre[2] + B.size[2] / 2)} depth ${B.size[1]}`);
console.log(`layout far fire p ${F.p.join(', ')}; drawn far flame ${KEYROOM_TORCHES[0].flamePos.join(', ')} (bracket ${KEYROOM_TORCHES[0].bracketPos.join(', ')})`);
console.log(`lining face z ${f(face)}; mechanism: ${CEILING_DROP_SPEED_MPS} m/s; set-back when ${CEILING_SPIKE_REST_HEIGHT_M} - drop <= eye ${eye}: drop ${f(CEILING_SPIKE_REST_HEIGHT_M - eye)} m after ${((CEILING_SPIKE_REST_HEIGHT_M - eye) / CEILING_DROP_SPEED_MPS).toFixed(1)} s`);
console.log('drop m | layout underside y | drawn slab underside y | drawn slab x | drawn slab z | dx,dz from layout | spikes x | spikes z | lowest tip y | tip under underside m | slab to lining m | slab to far flame m | reached by');
const rest = KEYROOM_SPIKED_CEILING.restUndersideY, low = KEYROOM_SPIKED_CEILING.minUndersideY;
let worst = { lining: 1e9, flame: 1e9, dx: 0, dz: 0, tip: 0 };
for (let k = 0; k <= 30; k++) {
  const drop = ((rest - low) * k) / 30;
  u.setCeilingHeight(rest - drop); u.update(k * 0.37); u.group.updateMatrixWorld(true);
  const slab = new THREE.Box3(), spikes = new THREE.Box3(), fl = new THREE.Box3();
  for (const m of u.meshes) {
    if (/spiked_slab/.test(m.name)) slab.union(new THREE.Box3().setFromObject(m, true));
    if (/spikes/.test(m.name)) spikes.union(new THREE.Box3().setFromObject(m, true));
    if (/flame/.test(m.name)) { const b = new THREE.Box3().setFromObject(m, true); if (b.min.z < -69.3) fl.union(b); }
  }
  const lay = S.centre[1] - S.size[1] / 2 - drop;
  const dx = Math.max(Math.abs(slab.min.x - (S.centre[0] - S.size[0] / 2)), Math.abs(slab.max.x - (S.centre[0] + S.size[0] / 2)));
  const dz = Math.max(Math.abs(slab.min.z - (S.centre[2] - S.size[2] / 2)), Math.abs(slab.max.z - (S.centre[2] + S.size[2] / 2)));
  const all = slab.clone().union(spikes);
  const gl = all.min.z - face, gf = all.min.z - fl.max.z;
  worst = { lining: Math.min(worst.lining, gl), flame: Math.min(worst.flame, gf), dx: Math.max(worst.dx, dx), dz: Math.max(worst.dz, dz), tip: Math.max(worst.tip, slab.min.y - spikes.min.y) };
  const by = drop === 0 ? 'engine: mechanisms.keyroom still (rest)' : Math.abs(drop - 0.7) < 1e-9 ? 'engine: keyroom.fit, keyroom.test stills' : drop <= CEILING_SPIKE_REST_HEIGHT_M - eye + 1e-9 ? 'engine: walk, before the set-back' : 'code only (the walk sets the walker back before it)';
  if (k % 3 === 0 || Math.abs(drop - 0.7) < 1e-9) console.log(`${drop.toFixed(2)} | ${f(lay)} | ${f(slab.min.y)} | ${f(slab.min.x)}..${f(slab.max.x)} | ${f(slab.min.z)}..${f(slab.max.z)} | ${f(dx)}, ${f(dz)} | ${f(spikes.min.x)}..${f(spikes.max.x)} | ${f(spikes.min.z)}..${f(spikes.max.z)} | ${f(spikes.min.y)} | ${f(slab.min.y - spikes.min.y)} | ${f(gl)} | ${f(gf)} | ${by}`);
}
console.log(`over 31 heights: least slab-to-lining ${f(worst.lining)} m; least slab-to-far-flame ${f(worst.flame)} m; greatest dx ${f(worst.dx)} dz ${f(worst.dz)} m from the layout's slab; longest tip under the underside ${f(worst.tip)} m`);
