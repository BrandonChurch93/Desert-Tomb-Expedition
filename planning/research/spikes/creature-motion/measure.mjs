// measure.mjs: node measure.mjs [scorpion|spider]  -> prints and writes out/measure-<name>.json
// Everything is computed from the cached per-frame part transforms, i.e. from what is drawn.
import fs from 'node:fs';
import * as THREE from 'three';
import { perform } from './perform.js';

const names = process.argv[2] ? [process.argv[2]] : ['scorpion', 'spider'];
fs.mkdirSync('out', { recursive: true });
for (const name of names) {
  const P = perform(name), F = P.sim.frames, def = P.def, n = F.length, fps = 30;
  const beatOf = (f) => { const t = f / fps; let b = 'between beats'; for (const [nm, a, z] of P.beats) if (t >= a && t < z) b = nm; return b; };
  const idx = (nm) => P.sim.partNames.indexOf(nm);
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  const tipFromParts = (fr, leg, li) => { const i = idx(`${leg.name}_tarsus`) * 7, a = fr.parts; q.set(a[i + 3], a[i + 4], a[i + 5], a[i + 6]); return v.set(0, 0, leg.L[3]).applyQuaternion(q).add(new THREE.Vector3(a[i], a[i + 1], a[i + 2])).clone(); };
  // foot slide while planted
  let slideMax = 0, slideSum = 0, slideN = 0, slideWhere = '', slideOver1 = 0;
  const per = {}; const B = (b) => per[b] || (per[b] = { slideMax: 0, slideSum: 0, slideN: 0, reach: 0, legFrames: 0, kneeWrong: 0, ankleBack: 0, kneeOverBody: 0, inBody: 0, underFloor: 0, jumpPos: 0, jumpAng: 0 });
  let reachFull = 0, reachFail = 0, kneeWrong = 0, ankleBack = 0, kneeOver = 0, legFrames = 0, inBody = 0, underFloor = 0, worstUnder = 0;
  const bs = def.body.shapes[0].s;   // main body ellipsoid
  for (let f = 0; f < n; f++) {
    const fr = F[f], b = beatOf(f), pb = B(b);
    const rp = new THREE.Vector3(fr.root.x, fr.root.y, fr.root.z), a = fr.parts; const rq = new THREE.Quaternion(a[3], a[4], a[5], a[6]).invert();
    let frameKW = 0, frameAB = 0, frameKO = 0, frameIB = 0, frameUF = 0;
    def.legs.forEach((leg, li) => {
      const L = fr.legs[li]; legFrames++; pb.legFrames++;
      const tip = tipFromParts(fr, leg, li);
      if (f > 0) { const Lp = F[f - 1].legs[li]; if (L.st === 0 && Lp.st === 0 && L.id === Lp.id) { const d = tip.distanceTo(tipFromParts(F[f - 1], leg, li)) * 1000; slideSum += d; slideN++; pb.slideSum += d; pb.slideN++; if (d > pb.slideMax) pb.slideMax = d; if (d > 1) slideOver1++; if (d > slideMax) { slideMax = d; slideWhere = `frame ${f} ${leg.name} (${b})`; } } }
      if (L.fail) { reachFail++; pb.reach++; } else if (L.stretch > 0.985) { reachFull++; pb.reach++; }
      if (L.knee < 0) frameKW++;                    // knee bent the wrong way (never happens unless the solver is clamped)
      if (L.ankle < -35 * Math.PI / 180) frameAB++;  // last joint bent backward more than 35 degrees
      if (L.kr < -0.15) frameKO++;                  // knee more than 15 cm inboard of its hip joint, i.e. over the body instead of out
      // knee, ankle, tip inside the main body ellipsoid (grown by the leg radius), or under the floor
      for (const s of ['tibia', 'tarsus']) { const i = idx(`${leg.name}_${s}`) * 7; v.set(a[i], a[i + 1], a[i + 2]); if (v.y < -0.03 - leg.r) { frameUF++; worstUnder = Math.min(worstUnder, v.y + leg.r); } v.sub(rp).applyQuaternion(rq); const e = (v.x / (bs[0] / 2 + leg.r)) ** 2 + (v.y / (bs[1] / 2 + leg.r)) ** 2 + ((v.z - def.body.shapes[0].p[2]) / (bs[2] / 2 + leg.r)) ** 2; if (e < 1) frameIB++; }
      if (tip.y < -0.03) { frameUF++; worstUnder = Math.min(worstUnder, tip.y); }
    });
    if (frameKW) { kneeWrong++; pb.kneeWrong++; } if (frameAB) { ankleBack++; pb.ankleBack++; } if (frameKO) { kneeOver++; pb.kneeOverBody++; } if (frameIB) { inBody++; pb.inBody++; } if (frameUF) { underFloor++; pb.underFloor++; }
    if (f > 0) { const p = F[f - 1].root, c = fr.root; const dp = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) * 1000; const da = Math.max(Math.abs(c.yaw - p.yaw), Math.abs(c.pitch - p.pitch), Math.abs(c.roll - p.roll)) * 180 / Math.PI; pb.jumpPos = Math.max(pb.jumpPos, dp); pb.jumpAng = Math.max(pb.jumpAng, da);
      if (f > 1) { const pp = F[f - 2].root; const acc = Math.hypot(c.x - 2 * p.x + pp.x, c.y - 2 * p.y + pp.y, c.z - 2 * p.z + pp.z) * 1000; pb.jerk = Math.max(pb.jerk || 0, acc); } }
  }
  // step timing during the steady walk
  const walk = name === 'scorpion' ? [2.5, 7.0] : [14.8, 15.8];
  const plants = P.sim.events.filter(e => e.type === 'plant' && e.t >= walk[0] && e.t < walk[1]);
  const lifts = P.sim.events.filter(e => e.type === 'lift');
  const stepsPerSec = plants.length / (walk[1] - walk[0]);
  // duty factor per leg in the walk window, measured from frames
  const f0 = Math.round(walk[0] * fps), f1 = Math.round(walk[1] * fps);
  const duty = def.legs.map((leg, li) => { let s = 0; for (let f = f0; f < f1; f++) if (F[f].legs[li].st === 0) s++; return +(s / (f1 - f0)).toFixed(2); });
  const dist = Math.hypot(F[f1].root.x - F[f0].root.x, F[f1].root.z - F[f0].root.z);
  // lift order within the walk window (first cycle)
  const order = lifts.filter(e => e.t >= walk[0] && e.t < walk[0] + 1.6).map(e => `${def.legs[e.leg].name.slice(3)}@${e.t.toFixed(2)}`);
  const minPlanted = Math.min(...F.slice(f0, f1).map(fr => fr.legs.filter(l => l.st === 0).length));
  const out = {
    creature: name, frames: n, seconds: n / fps,
    footSlide_mm: { max: +slideMax.toFixed(4), mean: +(slideSum / slideN).toFixed(5), plantedLegFrames: slideN, framesOver1mm: slideOver1, worstAt: slideWhere },
    legReach: { legFrames, fullStretchOver98pct: reachFull, cannotReach: reachFail },
    jointLimits_frames: { kneeWrongWay: kneeWrong, lastJointBackOver35deg: ankleBack, kneeOverBody: kneeOver, legPointInsideBody: inBody, legPointUnderFloor: underFloor, worstUnderFloor_m: +worstUnder.toFixed(3) },
    walk: { window_s: walk, speed_mps: +(dist / (walk[1] - walk[0])).toFixed(3), legStepsPerSecond: +stepsPerSec.toFixed(2), strideFrequency_hz: +(stepsPerSec / 8).toFixed(3), dutyFactorPerLeg: duty, dutyMean: +(duty.reduce((a, b) => a + b) / 8).toFixed(3), minFeetPlanted: minPlanted, liftOrder: order },
    urgentSteps: P.rig.stats.urgent, totalSteps: P.sim.events.filter(e => e.type === 'plant').length,
    perBeat: Object.fromEntries(Object.entries(per).map(([k, o]) => [k, { slideMax_mm: +o.slideMax.toFixed(4), slideMean_mm: o.slideN ? +(o.slideSum / o.slideN).toFixed(5) : null, reachEvents: o.reach, kneeWrong: o.kneeWrong, lastJointBack: o.ankleBack, kneeOverBody: o.kneeOverBody, inBody: o.inBody, underFloor: o.underFloor, bodyJumpMax_mm: +o.jumpPos.toFixed(1), bodyAngleJumpMax_deg: +o.jumpAng.toFixed(2), bodyAccelMax_mm_per_frame2: +(o.jerk || 0).toFixed(1) }])),
  };
  fs.writeFileSync(`out/measure-${name}.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}
