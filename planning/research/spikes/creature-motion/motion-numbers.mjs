// motion-numbers.mjs: timing numbers for the fast actions, from the cached frames (node motion-numbers.mjs). Writes out/motion-numbers.json
import fs from 'node:fs';
import * as THREE from 'three';
import { perform } from './perform.js';
const fps = 30, out = {};
const pt = (P, fr, name, local) => { const i = P.sim.partNames.indexOf(name) * 7, a = fr.parts; return new THREE.Vector3(...local).applyQuaternion(new THREE.Quaternion(a[i + 3], a[i + 4], a[i + 5], a[i + 6])).add(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); };
const speedSeries = (P, name, local, f0, f1) => { const r = []; for (let f = f0 + 1; f <= f1; f++) r.push({ f, v: pt(P, P.sim.frames[f], name, local).distanceTo(pt(P, P.sim.frames[f - 1], name, local)) * fps }); return r; };
const peak = (s) => s.reduce((a, b) => (b.v > a.v ? b : a));
const rootSpeed = (P, f) => { const a = P.sim.frames[f].root, b = P.sim.frames[f - 1].root; return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * fps; };
const maxPartSpeed = (P, f) => { const a = P.sim.frames[f].parts, b = P.sim.frames[f - 1].parts; let m = 0; for (let i = 0; i < a.length; i += 7) m = Math.max(m, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) * fps); return m; };
const stillAfter = (P, f0, lim) => { for (let f = f0; f < P.sim.frames.length - 15; f++) { let ok = true; for (let k = 0; k < 15; k++) if (maxPartSpeed(P, f + k) > lim) { ok = false; break; } if (ok) return f; } return null; };
const plantsIn = (P, t0, t1) => P.sim.events.filter(e => e.type === 'plant' && e.t >= t0 && e.t < t1).length;
{
  const P = perform('scorpion'), F = P.sim.frames, tip = [0, 0.03, 1.05], o = out.scorpion = {};
  for (const [nm, a, b] of [['strike1', 13.3, 15.3], ['strike2', 21.4, 23.4]]) {
    const s = speedSeries(P, 'sting', tip, Math.round(a * fps), Math.round(b * fps)), pk = peak(s);
    let low = { y: 9 }; for (let f = Math.round(a * fps); f <= Math.round(b * fps); f++) { const p = pt(P, F[f], 'sting', tip); if (p.y < low.y) low = { y: p.y, f, ahead: Math.hypot(p.x - F[f].root.x, p.z - F[f].root.z) }; }
    const start = s.find(x => x.v > 1.0), fast = s.filter(x => x.v > pk.v * 0.5);
    o[nm] = { stingTipPeakSpeed_mps: +pk.v.toFixed(1), peakAt_s: +(pk.f / fps).toFixed(2), framesAboveHalfPeak: fast.length, lowestTip_m: +low.y.toFixed(2), lowestAt_s: +(low.f / fps).toFixed(2), tipDistanceFromBodyCentreAtLowest_m: +low.ahead.toFixed(2), bodyPeakSpeed_mps: +Math.max(...Array.from({ length: Math.round((b - a) * fps) }, (_, k) => rootSpeed(P, Math.round(a * fps) + k + 1))).toFixed(2) };
  }
  for (const [nm, th] of [['hit1', 15.5], ['hit2', 23.8]]) { const f0 = Math.round(th * fps); let pk = 0, pkf = 0; for (let f = f0; f < f0 + 45; f++) { const v = rootSpeed(P, f); if (v > pk) { pk = v; pkf = f; } }
    const a = F[f0 - 1].root, b = F[Math.min(F.length - 1, f0 + 45)].root; let rollPk = 0; for (let f = f0; f < f0 + 45; f++) rollPk = Math.max(rollPk, Math.abs(F[f].root.roll - a.roll) * 57.3);
    o[nm] = { bodyPeakSpeed_mps: +pk.toFixed(2), peakAfterHit_s: +((pkf - f0) / fps).toFixed(2), bodyShiftIn1p5s_m: +Math.hypot(b.x - a.x, b.z - a.z).toFixed(2), peakRoll_deg: +rollPk.toFixed(1), footPlantsIn1p5s: plantsIn(P, th, th + 1.5) }; }
  const st = stillAfter(P, Math.round(23.8 * fps), 0.02); o.death = { lastMotionOver2cmPerS_s: st ? +(st / fps).toFixed(2) : 'still moving at the end', secondsFromFinalHit: st ? +(st / fps - 23.8).toFixed(2) : null };
  const tailTip = speedSeries(P, 'sting', tip, 75, 210); o.walk = { stingTipSpeedRange_mps: [+Math.min(...tailTip.map(x => x.v)).toFixed(2), +Math.max(...tailTip.map(x => x.v)).toFixed(2)], bodyHeightRange_m: [+Math.min(...F.slice(75, 210).map(f => f.root.y)).toFixed(3), +Math.max(...F.slice(75, 210).map(f => f.root.y)).toFixed(3)], bodyRollRange_deg: [+(Math.min(...F.slice(75, 210).map(f => f.root.roll)) * 57.3).toFixed(2), +(Math.max(...F.slice(75, 210).map(f => f.root.roll)) * 57.3).toFixed(2)], bodyPitchRange_deg: [+(Math.min(...F.slice(75, 210).map(f => f.root.pitch)) * 57.3).toFixed(2), +(Math.max(...F.slice(75, 210).map(f => f.root.pitch)) * 57.3).toFixed(2)] };
}
{
  const P = perform('spider'), F = P.sim.frames, o = out.spider = {};
  let land = null, pkFall = 0; for (let f = 1; f < 120; f++) { const vy = (F[f].root.y - F[f - 1].root.y) * fps; pkFall = Math.min(pkFall, vy); if (!land && F[f].legs.some(l => l.st === 0)) land = f; }
  let low = { y: 9 }; for (let f = land; f < land + 45; f++) if (F[f].root.y < low.y) low = { y: F[f].root.y, f };
  o.drop = { startHeight_m: +F[0].root.y.toFixed(2), peakFallSpeed_mps: +(-pkFall).toFixed(2), freeFallSpeedFromThatHeight_mps: +Math.sqrt(2 * 9.81 * (F[0].root.y - 0.72)).toFixed(2), firstFootDown_s: +(land / fps).toFixed(2), lowestBody_m: +low.y.toFixed(2), lowestAt_s: +(low.f / fps).toFixed(2), rideHeight_m: 0.72, settledAt_s: +(stillAfter(P, land, 0.05) / fps).toFixed(2) };
  for (const [nm, a, b] of [['strike1', 8.1, 9.4], ['strike2', 18.2, 19.5]]) { const s = speedSeries(P, 'legL1_tarsus', [0, 0, P.def.legs[0].L[3]], Math.round(a * fps), Math.round(b * fps)), pk = peak(s); const fg = speedSeries(P, 'fangL', [0, 0, 0.24], Math.round(a * fps), Math.round(b * fps)), pf = peak(fg); let pr = 0; for (let f = Math.round(a * fps) + 1; f <= Math.round(b * fps); f++) pr = Math.max(pr, Math.abs(F[f].root.pitch - F[f - 1].root.pitch) * 57.3 * fps);
    o[nm] = { frontFootPeakSpeed_mps: +pk.v.toFixed(1), peakAt_s: +(pk.f / fps).toFixed(2), framesAboveHalfPeak: s.filter(x => x.v > pk.v * 0.5).length, fangTipPeakSpeed_mps: +pf.v.toFixed(1), bodyPitchRatePeak_degPerS: +pr.toFixed(0) }; }
  for (const [nm, th] of [['hit1', 12.6], ['hit2', 20.0]]) { const f0 = Math.round(th * fps); let pk = 0, pkf = 0; for (let f = f0; f < f0 + 45; f++) { const v = rootSpeed(P, f); if (v > pk) { pk = v; pkf = f; } }
    const a = F[f0 - 1].root, b = F[f0 + 45].root; let rollPk = 0; for (let f = f0; f < f0 + 45; f++) rollPk = Math.max(rollPk, Math.abs(F[f].root.roll - a.roll) * 57.3);
    o[nm] = { bodyPeakSpeed_mps: +pk.toFixed(2), peakAfterHit_s: +((pkf - f0) / fps).toFixed(2), bodyShiftIn1p5s_m: +Math.hypot(b.x - a.x, b.z - a.z).toFixed(2), peakRoll_deg: +rollPk.toFixed(1), footPlantsIn1p5s: plantsIn(P, th, th + 1.5) }; }
  const fl = Math.round(9.95 * fps); let pk = 0; for (let f = fl; f < fl + 40; f++) pk = Math.max(pk, rootSpeed(P, f)); o.flinch = { bodyPeakSpeed_mps: +pk.toFixed(2), bodyShift_m: +Math.hypot(F[fl + 60].root.x - F[fl].root.x, F[fl + 60].root.z - F[fl].root.z).toFixed(2), footPlants: plantsIn(P, 9.95, 11.95) };
  const st = stillAfter(P, Math.round(20.0 * fps), 0.02); o.death = { lastMotionOver2cmPerS_s: st ? +(st / fps).toFixed(2) : 'still moving at the end', secondsFromFinalHit: st ? +(st / fps - 20.0).toFixed(2) : null };
}
fs.writeFileSync('out/motion-numbers.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
