// scorpion.js: stand-in giant scorpion (true sizes in metres) and its scripted performance.
// Proportions read off the accepted reference pictures (DS S1, DS S3, SR3 09 Scorpion A).
import { DEG, clamp, lerp, smooth, key, wob, once, faceRate, wrapPi } from './creature-rig.js';

const seg = (l, r0, r1 = r0, o = {}) => ({ t: 'seg', l, r0, r1, ...o });
const ell = (s, p = [0, 0, 0], o = {}) => ({ t: 'ell', s, p, ...o });
const cone = (l, r, p = [0, 0, 0], rot = [0, 0, 0], o = {}) => ({ t: 'cone', l, r, p, rot, ...o });
const ball = (r, p = [0, 0, 0]) => ({ t: 'ell', s: [r * 2, r * 2, r * 2], p, dark: true });

const legL = [[0.30, 0.55, 0.62, 0.58], [0.30, 0.62, 0.72, 0.64], [0.32, 0.64, 0.74, 0.66], [0.34, 0.80, 0.90, 0.80]];
const legHome = [[1.5, 1.25], [2.0, 0.45], [2.0, -0.6], [1.6, -1.65]];
const hipZ = [0.42, 0.14, -0.14, -0.42];
// Alternating tetrapods (L1 R2 L3 R4 / R1 L2 R3 L4); within a tetrapod the rear leg leads and each leg
// further forward lags by 10 percent of the cycle (L4, R3, L2, R1). Lift phases for the left side:
const phaseL = [0.8, 0.2, 0.6, 0.0], phaseR = [0.3, 0.7, 0.1, 0.5];
const legs = [];
for (let p = 0; p < 4; p++) for (const side of [1, -1]) {
  legs.push({ name: `leg${side > 0 ? 'L' : 'R'}${p + 1}`, side, pair: p, hip: [0.5 * side, -0.1, hipZ[p]], L: legL[p],
    home: [legHome[p][0] * side, legHome[p][1]], phase: (side > 0 ? phaseL : phaseR)[p], phi0: 20 * DEG, phiK: 0.5, r: 0.085 });
}

const tailLen = [0.72, 0.72, 0.74, 0.76, 0.80], tailRest = [40, 32, 32, 32, 32].map(d => d * DEG);
const joints = [
  { name: 'meso', parent: 'body', pivot: [0, 0, -0.5], rest: [0, Math.PI, 0], dir: -1, w: 14, z: 0.6, lag: 0.03, drag: 0.02,
    shapes: [ell([1.36, 0.5, 2.0], [0, 0, 0.85]), ell([1.05, 0.42, 0.9], [0, 0.02, 1.6])] },
];
tailLen.forEach((l, i) => joints.push({ name: `tail${i + 1}`, parent: i ? `tail${i}` : 'meso', pivot: i ? [0, 0, tailLen[i - 1]] : [0, 0.05, 1.9],
  rest: [tailRest[i], 0, 0], dir: -1, w: 13 - i * 1.3, z: 0.42, lag: 0.04 + i * 0.02, drag: 0.03 + i * 0.01,
  shapes: [ball(0.2 - i * 0.012), ell([0.4 - i * 0.025, 0.36 - i * 0.02, l * 0.95], [0, 0, l * 0.5])] }));
joints.push({ name: 'sting', parent: 'tail5', pivot: [0, 0, 0.8], rest: [55 * DEG, 0, 0], dir: -1, w: 9, z: 0.4, lag: 0.12, drag: 0.07,
  shapes: [ball(0.15), ell([0.42, 0.4, 0.6], [0, 0, 0.3]), cone(0.5, 0.1, [0, 0.03, 0.55], [-55, 0, 0])] });
for (const side of [1, -1]) {
  const n = side > 0 ? 'L' : 'R';
  joints.push({ name: `claw${n}_arm1`, parent: 'body', pivot: [0.36 * side, -0.05, 0.6], rest: [-4 * DEG, 42 * DEG * side, 0], w: 9, z: 0.5, lag: 0.05, drag: 0.04, shapes: [ball(0.2), seg(0.9, 0.17, 0.2)] });
  joints.push({ name: `claw${n}_arm2`, parent: `claw${n}_arm1`, pivot: [0, 0, 0.9], rest: [0, -72 * DEG * side, 0], w: 9, z: 0.5, lag: 0.06, drag: 0.04, shapes: [ball(0.22), seg(0.95, 0.19, 0.22)] });
  joints.push({ name: `claw${n}_hand`, parent: `claw${n}_arm2`, pivot: [0, 0, 0.95], rest: [0, 14 * DEG * side, 0], w: 8, z: 0.45, lag: 0.08, drag: 0.05,
    shapes: [ball(0.2), ell([0.86, 0.44, 1.0], [0.02 * side, 0, 0.46]), seg(0.42, 0.17, 0.13, { p: [0.27 * side, 0, 0.72], rot: [0, 4 * side, 0] }), cone(0.5, 0.13, [0.3 * side, 0, 1.14], [0, -34 * side, 0])] });
  joints.push({ name: `claw${n}_finger`, parent: `claw${n}_hand`, pivot: [-0.2 * side, 0, 0.74], rest: [0, 4 * DEG * side, 0], w: 14, z: 0.6, shapes: [ball(0.14), seg(0.4, 0.14, 0.11, { p: [0, 0, 0], rot: [0, -6 * side, 0] }), cone(0.46, 0.11, [-0.042 * side, 0, 0.4], [0, 30 * side, 0])] });
}

export const scorpionDef = {
  name: 'scorpion', rideHeight: 0.62,
  body: { sag: 0.05, tilt: 0.7, shift: 0.5, w: 7, z: 0.6,
    shapes: [ell([1.3, 0.5, 1.5], [0, 0, 0.05]), ell([0.5, 0.3, 0.5], [0, -0.05, 0.75]), ell([0.9, 0.3, 0.8], [0, 0.12, 0.1], { dark: true })] },
  legs, joints,
  // vWalk and f0: see RESULTS.md (real scorpions scaled by size). Duty factor 0.58 at walking speed.
  gait: { vWalk: 1.0, f0: 0.75, fMax: 2.2, dutySlow: 0.78, dutyWalk: 0.58, dutyMin: 0.5, swMin: 0.2, swMax: 0.62, liftH: 0.2, minStep: 0.06,
    settleOn: 0.3, settleOff: 0.1, settleRate: 0.8, urgentErr: 0.25, liftRef: 0.8, stretchLift: 0.93, turnRadius: 1.6, accelTau: 0.35, impDecay: 3.2 },
};

// Stage: flat floor with low blocks the feet must find, and one tall block to come out from behind.
export const scorpionStage = {
  blocks: [ // [x0, x1, z0, z1, height]
    [-3.9, -2.9, 0.3, 1.4, 0.2], [-2.3, -1.1, -3.2, -1.9, 0.14], [-1.3, -0.5, 0.9, 1.9, 0.26], [0.9, 2.3, -2.6, -1.4, 0.18], [-1.2, 1.2, -4.6, -3.2, 0.22],
  ],
  tall: [[-7.9, -3.6, 1.3, 2.3, 3.0]],
  cameras: { walker: { pos: [0, 1.65, 5.6], look: [0, 1.05, 0], fov: 56 }, low: { pos: [6.2, 0.45, 2.2], look: [-1.4, 1.0, -0.7], fov: 46 } },
  frames: 855,
};
export function stageGround(stage) {
  return (x, z) => { let h = 0; for (const b of stage.blocks) if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) h = Math.max(h, b[4]); return h; };
}

const TAIL = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'];
// Tail shape that puts the sting tip at (forward f, height h) from the tail base, in the tail's own plane.
// Cumulative segment angles are a, a+c, a+2c ... measured from "straight back"; coarse search, cheap, done once per strike.
export function solveTail(f, h, stingExtra) {
  let best = null;
  for (let a = 30; a <= 150; a += 1) for (let c = 4; c <= 46; c += 1) {
    let u = 0, y = 0, th = 0;
    for (let i = 0; i < 5; i++) { th = (a + i * c) * DEG; u += tailLen[i] * Math.cos(th); y += tailLen[i] * Math.sin(th); }
    th += stingExtra; u += 0.95 * Math.cos(th); y += 0.95 * Math.sin(th);
    const e = Math.hypot(-u - f, y - h) + Math.abs(c - 26) * 0.004;
    if (!best || e < best.e) best = { a: a * DEG, c: c * DEG, e };
  }
  return best;
}

export function scorpionInit(rig) { rig.place(-7.9, -0.75, 90 * DEG); }
const SHIFT = 1.5;   // the walk starts 1.5 m further back so the body is hidden behind the tall block; later beats are shifted by this much

// Times in seconds. Each line below is one beat of the performance.
export const scorpionBeats = [
  ['walk out from behind the block', 0.0, 8.3], ['turn to face the camera', 8.3, 11.1], ['threat display', 11.1, 13.3],
  ['tail strike 1 (wind-up, snap, recovery)', 13.3, 15.3], ['hit reaction', 15.5, 17.1], ['back away from fire', 17.1, 21.1],
  ['tail strike 2', 21.4, 23.4], ['final hit, collapse, death', 23.8, 28.5],
];
const CAM = [0, 1.2, 5.6], FIRE = [2.4, 0.5, 3.4];

export function scorpionScript(rig, t, dt, ctx) {
  const c = rig.cmd, o = rig.offT, b = rig.base;
  c.fwd = 0; c.strafe = 0; c.turn = 0;
  for (const k in o) o[k] = 0;
  rig.offW = 8; rig.offZ = 0.7;
  const pose = {};                      // joint -> [pitch, yaw, roll] offsets from rest, left-side signs; mirrored for the right
  const add = (name, p = 0, y = 0, r = 0, wgt = 1) => { const a = pose[name] || (pose[name] = [0, 0, 0]); a[0] += p * DEG * wgt; a[1] += y * DEG * wgt; a[2] += r * DEG * wgt; };
  const claws = (wgt, a1p, a1y, a2p, a2y, hp, hy, open) => { for (const s of ['L', 'R']) { add(`claw${s}_arm1`, a1p, a1y, 0, wgt); add(`claw${s}_arm2`, a2p, a2y, 0, wgt); add(`claw${s}_hand`, hp, hy, 0, wgt); add(`claw${s}_finger`, 0, open, 0, wgt); } };

  // walk out: 6 m at walking speed, slowing at the end
  const walkGoalX = -0.35;
  if (t > 0.4 && t < 6.9 + SHIFT) { c.fwd = clamp((walkGoalX - b.x) * 1.6, 0, 1.0) * smooth(0.4, 1.2, t); c.turn = clamp(wrapPi(90 * DEG - b.yaw) * 2, -0.3, 0.3); }
  const tw0 = t; t -= SHIFT;
  // turn to camera, keep facing it until the fire shows
  if (t >= 6.8 && t < 15.6) c.turn = faceRate(rig, CAM[0], CAM[2], 0.85) * smooth(6.8, 7.3, t);
  // threat display weight
  const threat = Math.max(smooth(9.5, 10.3, t) * (1 - smooth(13.9, 14.1, t)), smooth(19.3, 19.9, t) * (1 - smooth(22.3, 22.5, t)));
  // strikes: wind-up w, snap s (0..1), recovery
  const strikeAt = (t0) => ({ w: smooth(t0, t0 + 0.65, t) * (1 - smooth(t0 + 0.7, t0 + 0.8, t)), s: smooth(t0 + 0.7, t0 + 0.9, t) * (1 - smooth(t0 + 1.15, t0 + 1.9, t)) });
  const s1 = strikeAt(11.8), s2 = strikeAt(19.9);
  const wind = s1.w + s2.w, snap = s1.s + s2.s;
  const fast = (t > 12.5 && t < 12.95) || (t > 20.6 && t < 21.05);
  // fire: appears and swings in, scorpion faces it, guards and backs away
  const fireIn = smooth(15.6, 16.5, t);
  const fire = [lerp(5.5, FIRE[0], fireIn), lerp(1.3, FIRE[1], fireIn) + 0.15 * Math.sin(t * 5), lerp(6.0, FIRE[2], fireIn)];
  rig.props.fire = t >= 15.6 && t < 23.5 ? fire : null;
  const guard = smooth(15.9, 16.5, t) * (1 - smooth(19.2, 19.9, t));
  if (t >= 15.6 && t < 22.3) c.turn = faceRate(rig, fire[0], fire[2], 0.9);
  if (t >= 16.3 && t < 19.3) c.fwd = -0.72 * smooth(16.3, 16.9, t) * (1 - smooth(18.8, 19.3, t));
  // hits
  rig.props.hit = null;
  once(ctx, 'hit1', t >= 14.0, () => rig.hit(2.3, -0.5, { roll: -1.6, pitch: 0.5, y: -0.9, yaw: 0.5, joints: 2.2 }));
  if (t >= 13.9 && t < 14.15) rig.props.hit = [b.x - 1.2, 0.9, b.z + 1.6];
  once(ctx, 'hit2', t >= 22.3, () => rig.hit(-1.9, -1.5, { roll: 2.2, pitch: 0.9, y: -1.2, yaw: -0.8, joints: 3.0 }));
  if (t >= 22.2 && t < 22.45) rig.props.hit = [b.x + 1.0, 1.0, b.z + 1.7];
  const dead = smooth(22.9, 23.8, t);

  // body offsets
  const breath = wob(t, 1, 1.3);
  o.y = 0.16 * threat - 0.1 * wind - 0.12 * snap + 0.012 * breath * (1 - dead) - 0.06 * guard;
  o.pitch = (7 * threat + 5 * wind - 9 * snap + 5 * guard) * DEG * (1 - dead);
  o.z = -0.28 * wind + 0.4 * snap - 0.25 * guard * (1 - smooth(16.6, 17.5, t));
  if (snap > 0.02 || wind > 0.5) { rig.offW = 12; rig.offZ = 0.55; }

  // claws: rest pose is the low forward carry. Threat spreads and opens, guard lifts them between body and fire.
  const idle = 1 - dead;
  claws(threat, 8, 28, 26, 24, -14, 10, -42);
  claws(guard, 14, 4, 8, 14, 4, 0, -24);
  claws(wind, 6, 6, 0, 6, 0, 0, -8);
  claws(snap, -10, -22, 0, -20, 0, 0, 30);       // claws clap inward as the sting comes down
  claws(dead, -9, -14, 0, -22, 0, -14, 4);
  for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : 2; add(`claw${s}_arm1`, 2.5 * wob(t, k) * idle, 3 * wob(t, k + 4) * idle); add(`claw${s}_finger`, 0, -5 * (1 + wob(t, k + 8, 2)) * idle); }

  // tail: carried arched high at rest; threat arches taller; wind-up pulls back; snap whips over the head at the aim point
  const aimP = t < 15.6 ? CAM : fire;
  const aim = rig.aimAngles(aimP);
  const st = solveTailCached(ctx, 4.0, 0.6);
  add('tail1', 9 * threat - 13 * wind, 0); add('sting', -6 * threat + 22 * wind, 0);
  for (let i = 1; i < 5; i++) add(TAIL[i], -3 * threat - 7 * wind, 0);
  if (snap > 0) {
    pose.tail1[0] = lerp(pose.tail1[0], st.a - tailRest[0], snap);
    for (let i = 1; i < 5; i++) pose[TAIL[i]][0] = lerp(pose[TAIL[i]][0], st.c - tailRest[i], snap);
    pose.sting[0] = lerp(pose.sting[0], 30 * DEG, snap);
  }
  const tailYaw = clamp(aim.yaw, -0.5, 0.5) * (0.25 * threat + 0.75 * snap) / DEG;
  add('tail1', 0, tailYaw * 0.65); add('tail2', 0, tailYaw * 0.3);
  for (let i = 0; i < 5; i++) add(TAIL[i], 1.2 * wob(t, 20 + i, 0.8) * idle, (2 + i * 0.8) * wob(t - i * 0.12, 30, 0.7) * idle);
  // death: tail topples sideways and uncurls onto the floor
  add('tail1', -46 * dead, 18 * dead, 0); add('tail1', 0, 0, 78 * smooth(23.1, 24.4, t));
  for (let i = 1; i < 5; i++) add(TAIL[i], -14 * smooth(23.3 + i * 0.15, 24.6 + i * 0.2, t), 0);
  add('sting', -20 * dead, 0);
  add('meso', -2 * threat + 3 * snap, 0);

  for (const name in pose) {
    const right = name.startsWith('clawR'), a = pose[name], j = rig.jointByName[name];
    rig.setJoint(name, a[0], right ? -a[1] : a[1], a[2]);
    if (name.startsWith('tail') || name === 'sting') { j.w = (fast ? 26 : j.def.w) * (dead > 0.3 ? 0.55 : 1); j.z = dead > 0.3 ? 0.7 : j.def.z; }
  }

  // collapse and death: body drops onto the floor, legs splay then curl in one after another, small twitches die out
  if (t >= 22.9) {
    rig.hgtOverride = lerp(rig.def.rideHeight, 0.27, smooth(22.9, 23.5, t)); rig.hgtW = 9; rig.hgtZ = 0.5;
    o.roll = 2 * DEG * dead;
    if (t > 23.2) rig.gaitOn = false;
    rig.legs.forEach((l, i) => {
      const t0 = 23.5 + ((i * 5) % 8) * 0.17;
      if ((t >= t0 || l.sol.stretch > 0.88) && l.state !== 1) {
        const tw = Math.exp(-Math.max(0, t - t0) * 1.3) * Math.sin((t - t0) * 17 + i) * 0.07;
        const side = l.def.side;
        rig.setPose(l, { yaw: lerp(l.homeYaw, 90 * DEG * side, 0.3), R: 0.26 + tw, Y: -0.12 + Math.abs(tw) * 0.8 + 0.02 * (i % 3), phi: -0.2 }, 5.5, 0.6);
      }
    });
  }
}
function solveTailCached(ctx, f, h) { return ctx.tail || (ctx.tail = solveTail(f, h, 85 * DEG)); }
