// spider.js: stand-in giant tarantula-type spider (true sizes in metres) and its scripted performance.
// Proportions read off the accepted reference pictures (DS S1, SR1 08 Spider).
import { DEG, clamp, lerp, smooth, wob, once, faceRate } from './creature-rig.js';

const seg = (l, r0, r1 = r0, o = {}) => ({ t: 'seg', l, r0, r1, ...o });
const ell = (s, p = [0, 0, 0], o = {}) => ({ t: 'ell', s, p, ...o });
const cone = (l, r, p = [0, 0, 0], rot = [0, 0, 0], o = {}) => ({ t: 'cone', l, r, p, rot, ...o });
const ball = (r, p = [0, 0, 0]) => ({ t: 'ell', s: [r * 2, r * 2, r * 2], p, dark: true });

const legL = [[0.22, 0.60, 0.68, 0.66], [0.22, 0.55, 0.62, 0.60], [0.20, 0.52, 0.58, 0.58], [0.22, 0.60, 0.70, 0.70]];
const legHome = [[0.8, 1.6], [1.45, 0.8], [1.5, -0.4], [1.0, -1.55]];
const hipZ = [0.27, 0.09, -0.09, -0.27];
// Alternating tetrapods, rear leg of each tetrapod leading by 6 percent of the cycle per leg.
const phaseL = [0.68, 0.12, 0.56, 0.0], phaseR = [0.18, 0.62, 0.06, 0.5];
const legs = [];
for (let p = 0; p < 4; p++) for (const side of [1, -1]) {
  legs.push({ name: `leg${side > 0 ? 'L' : 'R'}${p + 1}`, side, pair: p, hip: [0.3 * side, -0.08, hipZ[p]], L: legL[p],
    home: [legHome[p][0] * side, legHome[p][1]], phase: (side > 0 ? phaseL : phaseR)[p], phi0: 35 * DEG, phiK: 0.45, r: 0.105, blunt: true });
}
const joints = [
  { name: 'abdomen', parent: 'body', pivot: [0, 0.03, -0.38], rest: [8 * DEG, Math.PI, 0], dir: -1, w: 9, z: 0.33, lag: 0.1, drag: 0.07, dragY: 0.1,
    shapes: [ball(0.16), ell([0.86, 0.8, 1.08], [0, 0.04, 0.58]), cone(0.14, 0.05, [0.07, -0.1, 1.08]), cone(0.14, 0.05, [-0.07, -0.1, 1.08])] },
];
for (const side of [1, -1]) {
  const n = side > 0 ? 'L' : 'R';
  joints.push({ name: `palp${n}1`, parent: 'body', pivot: [0.17 * side, -0.06, 0.38], rest: [18 * DEG, 20 * DEG * side, 0], w: 12, z: 0.5, lag: 0.05, drag: 0.03, shapes: [ball(0.09), seg(0.36, 0.075)] });
  joints.push({ name: `palp${n}2`, parent: `palp${n}1`, pivot: [0, 0, 0.36], rest: [-75 * DEG, 0, 0], w: 12, z: 0.5, lag: 0.05, shapes: [ball(0.085), seg(0.42, 0.07, 0.06)] });
  joints.push({ name: `chel${n}`, parent: 'body', pivot: [0.095 * side, -0.02, 0.4], rest: [-42 * DEG, 0, 0], w: 16, z: 0.6, shapes: [seg(0.26, 0.095, 0.085)] });
  joints.push({ name: `fang${n}`, parent: `chel${n}`, pivot: [0, -0.03, 0.27], rest: [-118 * DEG, 0, 0], w: 22, z: 0.6, shapes: [cone(0.24, 0.04, [0, 0, 0], [0, 0, 0], { dark: true })] });
}

export const spiderDef = {
  name: 'spider', rideHeight: 0.72,
  body: { sag: 0.04, tilt: 0.7, shift: 0.5, w: 7.5, z: 0.38,
    shapes: [ell([0.72, 0.38, 0.88], [0, 0, 0]), ell([0.4, 0.2, 0.4], [0, 0.1, 0.12], { dark: true }), ell([0.16, 0.08, 0.1], [0, 0.17, 0.3], { dark: true })] },
  legs, joints,
  gait: { vWalk: 0.9, f0: 0.95, fMax: 3.0, dutySlow: 0.78, dutyWalk: 0.6, dutyMin: 0.5, swMin: 0.14, swMax: 0.5, liftH: 0.17, minStep: 0.05,
    settleOn: 0.25, settleOff: 0.08, settleRate: 0.9, urgentErr: 0.2, liftRef: 0.6, stretchLift: 0.95, turnRadius: 1.3, accelTau: 0.25, impDecay: 3.5 },
};

export const spiderStage = {
  blocks: [[0.9, 1.9, 0.4, 1.3, 0.16], [-1.9, -1.0, -0.3, 0.7, 0.22], [-0.6, 0.5, -2.4, -1.5, 0.12], [0.8, 1.8, -2.0, -1.1, 0.2], [-2.2, -1.2, -2.6, -1.6, 0.15]],
  tall: [],
  cameras: { walker: { pos: [0, 1.65, 5.2], look: [0, 1.0, 0], fov: 54 }, low: { pos: [5.5, 0.4, 2.0], look: [0, 1.15, -0.4], fov: 54 } },
  frames: 800,
};

export const spiderBeats = [
  ['hang and drop on the line', 0.0, 1.8], ['land and absorb', 1.8, 3.0], ['turn to face the camera', 3.0, 5.4], ['rear 1', 6.0, 8.2], ['strike 1', 8.2, 9.4],
  ['flinch from the light', 9.8, 12.2], ['hit reaction', 12.6, 14.2], ['advance (walk)', 14.2, 16.3], ['rear 2, strike 2', 16.3, 19.6], ['final hit, roll, death', 20.0, 26.67],
];
const CAM = [0, 1.2, 5.2];
const DROP_YAW = 118 * DEG, HIT2 = 20.0;
export function spiderInit(rig) { rig.place(0.1, -0.2, 150 * DEG, 5.0); rig.air = true; }

export function spiderScript(rig, t, dt, ctx) {
  const c = rig.cmd, o = rig.offT, b = rig.base;
  c.fwd = 0; c.strafe = 0; c.turn = 0;
  for (const k in o) o[k] = 0;
  rig.offW = 8; rig.offZ = 0.62;
  const J = {}; const add = (n, p = 0, y = 0) => { const a = J[n] || (J[n] = [0, 0]); a[0] += p * DEG; a[1] += y * DEG; };
  for (const j of rig.joints) add(j.def.name);
  const both = (n, p, y = 0) => { add(n.replace('#', 'L'), p, y); add(n.replace('#', 'R'), p, -y); };

  // 1. hang, drop on the line, land
  if (!ctx.landed) {
    rig.air = true; rig.gaitOn = false;
    const vy = t < 0.6 ? 0 : -clamp(lerp(2.1, 4.4, (rig.hgt.x - 0.95) / 1.1), 2.1, 4.4) * smooth(0.6, 1.0, t);
    rig.hgt.x += vy * dt; rig.hgt.v = vy;
    b.yaw = lerp(150 * DEG, DROP_YAW, smooth(0.3, 1.7, t));
    o.x = 0.1 * Math.sin(t * 2.6); o.roll = 5 * DEG * Math.sin(t * 2.6 + 0.6); o.pitch = -6 * DEG + 4 * DEG * Math.sin(t * 2.1);
    const reach = smooth(2.6, 1.5, rig.hgt.x);
    for (const l of rig.legs) {
      const fb = (l.def.pair === 0 || l.def.pair === 3) ? 1 : 0;
      rig.setPose(l, { yaw: l.homeYaw, R: lerp(l.homeR * 0.62, l.homeR * 1.04, reach), Y: lerp(-0.2 - 0.1 * fb, -0.6 - 0.07 * fb, reach) + 0.04 * Math.sin(t * 9 + l.i) * (1 - reach), phi: lerp(0.75, 0.45, reach) }, 9, 0.7);
      if (dt === 0) for (const k of ['yaw', 'R', 'Y', 'phi']) { l.ps[k].x = l.pose[k]; l.cur[k] = l.pose[k]; }
    }
    rig.props.line = [b.x, 7.5, b.z];
  }
  if (t > 0.8 && !ctx.allDown) {
    let down = 0;
    for (const l of rig.legs) {
      if (l.state === 2 && l.tip.y <= rig.ground(l.tip.x, l.tip.z) + 0.02) {
        rig.plantNow(l);
        if (!ctx.landed) { ctx.landed = true; ctx.tLand = t; rig.air = false; rig.hgtW = 7.5; rig.hgtZ = 0.36; rig.jointByName.abdomen.p.v -= 2.4; }
      }
      if (l.state !== 2) down++;
    }
    if (down === 8) { ctx.allDown = true; rig.gaitOn = true; }
    else if (ctx.landed) for (const l of rig.legs) if (l.state === 2) { l.pose.Y -= 0.012; }   // late legs keep reaching for the floor
  }
  const tl = ctx.tLand ?? 99;
  rig.props.line = t < tl + 0.25 ? [b.x, 7.5, b.z] : null;
  if (ctx.landed && t < tl + 1.2) { o.pitch = -5 * DEG * (1 - smooth(tl, tl + 1.0, t)); o.y = -0.24 * smooth(tl, tl + 0.16, t) * (1 - smooth(tl + 0.2, tl + 1.1, t)); }   // absorb: the body sinks into the legs, then pushes back up

  // 2. turn to the camera
  const facing = t >= 3.0 && t < HIT2;
  if (facing) c.turn = faceRate(rig, CAM[0], CAM[2], 1.15) * smooth(3.0, 3.4, t);

  // 3. rear and strike, twice
  const rearAt = (t0, t1) => smooth(t0, t0 + 0.8, t) * (1 - smooth(t1, t1 + 0.2, t));
  const strikeAt = (t1) => smooth(t1, t1 + 0.2, t) * (1 - smooth(t1 + 0.35, t1 + 1.1, t));
  const R1 = [6.0, 8.2], R2 = [16.4, 18.3];
  const rear = rearAt(...R1) + rearAt(...R2), strike = strikeAt(R1[1]) + strikeAt(R2[1]);
  const inRear = (t >= R1[0] && t < R1[1] - 0.05) || (t >= R2[0] && t < R2[1] - 0.05);   // the legs start down just before the body
  const slam = (t >= R1[1] - 0.05 && t < R1[1]) || (t >= R2[1] - 0.05 && t < R2[1]);
  // 4. light swings in, spider flinches back with front legs raised as a shield
  const lightIn = smooth(9.6, 10.4, t) * (1 - smooth(11.6, 12.4, t));
  rig.props.light = t >= 9.4 && t < 12.6 ? [lerp(2.6, 0.5, lightIn), lerp(1.7, 1.1, lightIn), lerp(5.0, 2.4, lightIn)] : null;
  const flinch = smooth(9.95, 10.15, t) * (1 - smooth(11.5, 12.2, t));
  if (t >= 10.0 && t < 11.2) c.fwd = -1.1 * smooth(10.0, 10.15, t) * (1 - smooth(10.7, 11.2, t));
  // 5. hit, advance
  rig.props.hit = null;
  once(ctx, 'hit1', t >= 12.6, () => rig.hit(-1.9, -0.5, { roll: 1.8, pitch: 0.6, y: -1.0, yaw: -0.7, joints: 2.5 }));
  if (t >= 12.5 && t < 12.75) rig.props.hit = [b.x + 0.7, 0.8, b.z + 0.9];
  if (t >= 14.2 && t < 16.2) c.fwd = 0.9 * smooth(14.2, 14.6, t) * (1 - smooth(15.8, 16.2, t));
  // 6. final hit and death
  once(ctx, 'hit2', t >= HIT2, () => rig.hit(1.5, -1.7, { roll: -2.5, pitch: 1.2, y: 1.2, yaw: 1.0, joints: 3.5 }));
  if (t >= HIT2 - 0.1 && t < HIT2 + 0.15) rig.props.hit = [b.x - 0.6, 0.8, b.z + 0.9];
  const dead = smooth(HIT2 + 0.1, HIT2 + 1.2, t);

  // body
  const breath = wob(t, 3, 1.2);
  o.pitch += (40 * rear - 11 * strike + 13 * flinch) * DEG;
  o.y += 0.1 * rear - 0.1 * strike - 0.1 * flinch + 0.012 * breath * (1 - dead);
  o.z += -0.22 * rear + 0.45 * strike - 0.12 * flinch;
  if (inRear) { o.roll += 2.5 * DEG * wob(t, 5, 1.5); o.yaw += 3 * DEG * wob(t, 6, 1.1); }
  if (strike > 0.01 && t < R2[1] + 0.5 && (t < R1[1] + 0.5 || t > R2[1])) { rig.offW = 19; rig.offZ = 0.5; }

  // front legs: raised in the rear, slammed down in the strike, raised as a shield in the flinch
  for (const l of rig.legs) {
    const p = l.def.pair, s = l.def.side;
    if (p > 1 || t < 3 || t >= HIT2) continue;
    if (inRear) {
      const wv = 0.07 * wob(t, 10 + l.i, 2.2);
      rig.setPose(l, p === 0 ? { yaw: 30 * DEG * s, R: 1.12 + wv, Y: 1.0 + wv, phi: 2.0 } : { yaw: 66 * DEG * s, R: 1.12 + wv, Y: 0.52 - wv, phi: 1.75 }, p === 0 ? 7.5 : 6.5, 0.6);
    } else if (slam && l.state === 2) rig.setPose(l, null, p === 0 ? 0.2 : 0.23);
    else if (p === 0 && t >= 9.95 && t < 11.5) rig.setPose(l, { yaw: 16 * DEG * s, R: 1.0, Y: 0.5 + 0.04 * wob(t, l.i, 3), phi: 1.6 }, 13, 0.55);
    else if (l.state === 2) rig.setPose(l, null, 0.3);
  }

  // abdomen, feelers, fangs
  add('abdomen', 26 * rear - 8 * strike + 10 * flinch + 2 * breath * (1 - dead), 3 * wob(t, 8, 0.8) * (1 - dead));
  const tap = (ctx.landed ? 1 : 0.3) * (1 - dead);
  add('palpL1', (9 * Math.max(0, Math.sin(t * 6.3)) + 30 * rear + 20 * flinch) * tap, 0); add('palpR1', (9 * Math.max(0, Math.sin(t * 6.3 + 2.2)) + 30 * rear + 20 * flinch) * tap, 0);
  both('palp#2', 25 * rear - 20 * strike, 0);
  both('chel#', 30 * rear + 12 * flinch - 6 * strike, 6 * rear);
  both('fang#', 78 * rear * (1 - strike) + 30 * flinch + 10 * strike, 0);

  // death: knocked over, rolls onto its back, legs curl in tight one after another, twitches die out
  if (t >= HIT2 + 0.1) {
    rig.gaitOn = false;
    const roll = smooth(HIT2 + 0.1, HIT2 + 1.3, t);
    o.roll = -172 * DEG * roll; o.pitch = -8 * DEG * roll;
    rig.hgtOverride = lerp(0.72, 0.3, smooth(HIT2 + 0.5, HIT2 + 1.4, t)) + 0.48 * Math.sin(Math.PI * roll); rig.hgtW = 10; rig.hgtZ = 0.6; rig.offW = 6.5; rig.offZ = 0.7;
    rig.legs.forEach((l, i) => {
      const t0 = HIT2 + 0.15 + ((i * 3) % 8) * 0.045 + (l.def.side < 0 ? 0.12 : 0);
      if ((t >= t0 || l.sol.stretch > 0.88) && l.state !== 1) {
        const tight = smooth(t0, t0 + 2.6, t), tw = Math.exp(-Math.max(0, t - t0) * 0.9) * Math.sin((t - t0) * 14 + i * 1.3) * 0.09;
        const a0 = l.L[3] * 0.72;
        const up = smooth(0.4, 0.8, roll);     // while still upright the legs buckle under the body; once it is over they curl up over the belly
        rig.setPose(l, { yaw: lerp(l.homeYaw, 90 * DEG * l.def.side, 0.35), R: lerp(l.def.side > 0 ? 0.6 : 0.75, lerp(0.25, -0.1, tight) - a0, up) + tw, Y: lerp(l.def.side > 0 ? -0.3 : -0.5, lerp(-0.75, -0.5, tight) - a0, up) + tw, phi: lerp(-0.3, -0.8, up) }, 9, 0.6);
      }
    });
    add('abdomen', 10 * dead, 6 * dead); both('fang#', 40 * dead * (1 - smooth(HIT2 + 2.6, HIT2 + 4.6, t)), 0); both('palp#1', -25 * dead, 0); both('palp#2', -30 * dead, 0);
  }
  for (const n in J) rig.setJoint(n, J[n][0], J[n][1]);
}
