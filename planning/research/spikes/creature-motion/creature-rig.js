// creature-rig.js
// Shared procedural rig for rigid-segment arthropods (no skinning, no clips).
// Only dependency: three (math classes only; no DOM, runs in Node and in the page).
//
// Conventions
//   World: Y up, metres, seconds. Body frame: +Z forward, +X left, +Y up (dorsal).
//   Every rigid part has a pivot frame: origin at its proximal joint, +Z along the segment
//   toward its distal end, +Y on the dorsal (knee-up) side, +X the hinge axis.
//   Angles in radians. pitch > 0 lifts a segment tip, yaw > 0 swings it toward +X (left).
import * as THREE from 'three';

const V3 = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export const DEG = Math.PI / 180;
const wrapPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export { wrapPi };

// Second-order spring, semi-implicit Euler. s = {x, v}.
export function spring(s, target, w, z, dt) {
  s.v += (w * w * (target - s.x) - 2 * z * w * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
}
const S = (x = 0) => ({ x, v: 0 });

// Deterministic slow wobble in -1..1 (sum of sines), for idle life. No random numbers anywhere.
export function wob(t, seed = 0, rate = 1) {
  return (Math.sin(t * 1.7 * rate + seed * 3.1) + Math.sin(t * 2.9 * rate + seed * 5.3) * 0.6 + Math.sin(t * 0.83 * rate + seed * 1.9) * 0.8) / 2.4;
}

// Keyframe track: keys = [[time, value], ...], smoothstep between keys.
export function key(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; return lerp(a[1], b[1], smooth(a[0], b[0], t)); }
  }
  return keys[keys.length - 1][1];
}

// Step lift profile: fast lift (peak at about 31 percent of the swing), zero vertical speed at the plant.
export function liftProfile(s) { const u = Math.pow(clamp(s, 0, 1), 0.6); return 0.5 - 0.5 * Math.cos(2 * Math.PI * u); }

// Planar leg solve. Plane coordinates: r = outward from the coxa end, y = body up.
// Target (R, Y) is the foot tip. phi is the last segment's lean from straight down (positive = tip outward).
// Knee is always on the dorsal side of the hip-ankle chord (arthropod "knee up and out").
export function solveLegPlane(L1, L2, L3, R, Y, phi) {
  const ar = R - L3 * Math.sin(phi), ay = Y + L3 * Math.cos(phi);
  let D = Math.hypot(ar, ay);
  const max = (L1 + L2) * 0.999, min = Math.abs(L1 - L2) * 1.02 + 1e-4;
  let fail = 0;
  if (D > max) { D = max; fail = 1; } else if (D < min) { D = min; fail = 2; }
  const stretch = D / (L1 + L2);
  const alpha = Math.atan2(ay, ar);
  const A = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
  const femur = alpha + A;                                  // elevation of femur above the r axis
  const kr = L1 * Math.cos(femur), ky = L1 * Math.sin(femur);
  const aR = D * Math.cos(alpha), aY = D * Math.sin(alpha);  // ankle after clamping
  const tibia = Math.atan2(aY - ky, aR - kr);
  const tarsus = phi - Math.PI / 2;
  // signed bends (positive = flexed the arthropod way, i.e. distal segment rotates downward)
  const kneeBend = wrapPi(femur - tibia), ankleBend = wrapPi(tibia - tarsus);
  return { femur, tibia, tarsus, kr, ky, aR, aY, stretch, fail, kneeBend, ankleBend };
}

const _v = new V3(), _v2 = new V3(), _q = new Q(), _q2 = new Q(), _e = new E();
const qYX = (yaw, pitch, roll = 0, out = new Q()) => out.setFromEuler(_e.set(-pitch, yaw, roll, 'YXZ'));

export class Rig {
  // def: see scorpion.js / spider.js. ground(x, z) -> floor height in metres.
  constructor(def, ground) {
    this.def = def; this.ground = ground || (() => 0);
    this.time = 0;
    this.partNames = ['body']; this.partPos = [new V3()]; this.partQuat = [new Q()];
    const addPart = (n) => { this.partNames.push(n); this.partPos.push(new V3()); this.partQuat.push(new Q()); return this.partNames.length - 1; };
    this.legs = def.legs.map((d, i) => {
      const hip = new V3(...d.hip);
      const hx = d.home[0] - hip.x, hz = d.home[1] - hip.z;
      return {
        i, def: d, hip, L: d.L, homeYaw: Math.atan2(hx, hz), homeR: Math.hypot(hx, hz) - d.L[0],
        home: new V3(d.home[0], 0, d.home[1]),
        state: 0 /* 0 stance, 1 swing, 2 pose */, plantId: 0, foot: new V3(), from: new V3(), target: new V3(),
        s: 0, T: 0.3, liftH: 0, nextLift: d.phase, tip: new V3(), err: 0,
        cur: { yaw: 0, R: 0, Y: 0, phi: d.phi0 }, pose: null, ps: { yaw: S(), R: S(), Y: S(), phi: S() }, pw: 10, pz: 0.8,
        sol: null, parts: ['coxa', 'femur', 'tibia', 'tarsus'].map(s => addPart(`${d.name}_${s}`)),
        // neighbours for the lift rule: same-side adjacent legs and the opposite leg of the pair
        nb: [],
      };
    });
    for (const l of this.legs) for (const m of this.legs) {
      if (m === l) continue;
      if ((m.def.side === l.def.side && Math.abs(m.def.pair - l.def.pair) === 1) || (m.def.side !== l.def.side && m.def.pair === l.def.pair)) l.nb.push(m);
    }
    this.joints = (def.joints || []).map(d => ({
      def: d, part: addPart(d.name), parent: -1, pivot: new V3(...d.pivot),
      p: S(), y: S(), r: S(), tp: 0, ty: 0, tr: 0, w: d.w || 10, z: d.z || 0.5,
    }));
    this.jointByName = {};
    for (const j of this.joints) { j.parent = this.partNames.indexOf(j.def.parent); this.jointByName[j.def.name] = j; }
    this.base = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, w: 0, ix: 0, iz: 0, iw: 0 };
    this.cmd = { fwd: 0, strafe: 0, turn: 0 };
    this.off = { x: S(), y: S(), z: S(), pitch: S(), roll: S(), yaw: S() };          // sprung body offsets (script targets)
    this.offT = { x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }; this.offW = 9; this.offZ = 0.75;
    this.hgt = S(def.rideHeight); this.pit = S(); this.rol = S(); this.swx = S(); this.swz = S();
    this.air = false; this.hgtOverride = null; this.hgtW = def.body.w || 8; this.hgtZ = def.body.z || 0.6;
    this.phase = 0; this.settling = false; this.gaitOn = true;
    this.root = { pos: new V3(), quat: new Q(), prevPos: new V3(), vel: new V3(), yawRate: 0, pitchRate: 0, prevYaw: 0, prevPitch: 0 };
    this.events = []; this.props = {}; this.stats = { urgent: 0, freq: 0, beta: 0, speed: 0 };
    this.aim = null;
  }

  place(x, z, yaw, height) {
    const b = this.base; b.x = x; b.z = z; b.yaw = yaw;
    for (const l of this.legs) { this.homeWorld(l, 0, l.foot); l.foot.y = this.ground(l.foot.x, l.foot.z); l.state = 0; }
    this.hgt.x = height ?? (this.def.rideHeight + this.legs.reduce((a, l) => a + l.foot.y, 0) / this.legs.length);
    this.solve(0);
    this.root.prevPos.copy(this.root.pos);
  }

  // Where this leg's foot should land if it were lifted now. tau = look-ahead seconds.
  homeWorld(l, tau, out) {
    const b = this.base, g = this.def.gait;
    const k = (1 - Math.exp(-g.impDecay * tau)) / g.impDecay;
    const yaw = b.yaw + b.w * tau + b.iw * k;
    const px = b.x + b.vx * tau + b.ix * k, pz = b.z + b.vz * tau + b.iz * k;
    const s = Math.sin(yaw), c = Math.cos(yaw), h = l.home, sc = (this.homeScale || 1) * (l.hs ?? 1);
    out.set(px + h.z * s * sc + h.x * c * sc, 0, pz + h.z * c * sc - h.x * s * sc);
    out.y = this.ground(out.x, out.z);
    return out;
  }

  hit(vx, vz, opt = {}) {           // shove: world velocity kick plus rotational kicks on the sprung offsets
    const b = this.base; b.ix += vx; b.iz += vz; b.iw += opt.yaw || 0;
    this.off.roll.v += opt.roll || 0; this.off.pitch.v += opt.pitch || 0; this.off.y.v += opt.y || 0;
    let k = 0; for (const j of this.joints) { k++; j.y.v += (opt.joints || 0) * Math.sin(k * 2.4); j.p.v += (opt.joints || 0) * 0.6 * Math.cos(k * 1.7); }
  }

  setPose(l, pose, w, z = 0.8) {      // with pose = null, w is the swing time back to the ground
    if (pose && !w) w = 10;   // pose = {yaw, R, Y, phi} relative to the hip in the body frame, or null to hand the leg back to the gait
    if (pose) {
      if (l.state !== 2) { for (const k of ['yaw', 'R', 'Y', 'phi']) { l.ps[k].x = l.cur[k]; l.ps[k].v = 0; } l.state = 2; }
      l.pose = pose; l.pw = w; l.pz = z;
    } else if (l.state === 2) { l.pose = null; this.startSwing(l, w || this.def.gait.swMax * 0.8); }
  }
  plantNow(l) { l.foot.copy(l.tip); l.foot.y = this.ground(l.tip.x, l.tip.z); l.state = 0; l.pose = null; l.plantId++; this.events.push({ t: this.time, leg: l.i, x: l.foot.x, y: l.foot.y, z: l.foot.z, type: 'plant' }); }

  startSwing(l, T) {
    l.phiFrom = l.state === 2 ? l.cur.phi : null;          // coming out of a pose: blend the last segment's angle, no pop
    l.hs = Math.min(1, (l.hs ?? 1) + 0.2);
    l.from.copy(l.state === 2 ? l.tip : l.foot); l.state = 1; l.s = 0; l.T = T;
    this.events.push({ t: this.time, leg: l.i, type: 'lift' });
  }

  setJoint(name, pitch = 0, yaw = 0, roll = 0) { const j = this.jointByName[name]; j.tp = pitch; j.ty = yaw; j.tr = roll; }

  // Direction of a world point in the body frame: {yaw, pitch, dist}
  aimAngles(p) {
    _v.set(p[0], p[1], p[2]).sub(this.root.pos).applyQuaternion(_q.copy(this.root.quat).invert());
    return { yaw: Math.atan2(_v.x, _v.z), pitch: Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), dist: _v.length(), local: _v.clone() };
  }

  step(dt) {
    this.time += dt;
    const b = this.base, c = this.cmd, g = this.def.gait;
    // 1. base motion: commanded body-frame velocity, smoothed, plus decaying shove velocity
    const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw);
    const dvx = c.fwd * sy + c.strafe * cy, dvz = c.fwd * cy - c.strafe * sy;
    const k = 1 - Math.exp(-dt / g.accelTau);
    b.vx += (dvx - b.vx) * k; b.vz += (dvz - b.vz) * k; b.w += (c.turn - b.w) * k;
    const dec = Math.exp(-g.impDecay * dt); b.ix *= dec; b.iz *= dec; b.iw *= dec;
    b.x += (b.vx + b.ix) * dt; b.z += (b.vz + b.iz) * dt; b.yaw += (b.w + b.iw) * dt;

    // 2. gait clock: frequency and duty factor from speed
    const m = Math.hypot(b.vx + b.ix, b.vz + b.iz) + Math.abs(b.w + b.iw) * g.turnRadius;
    const mn = m / g.vWalk;
    let f = mn > 0.05 ? g.f0 * (0.45 + 0.55 * mn) : 0;
    const beta = clamp(g.dutySlow - (g.dutySlow - g.dutyWalk) * mn, g.dutyMin, g.dutySlow);
    let maxErr = 0;
    for (const l of this.legs) {
      if (l.state !== 0) continue;
      this.homeWorld(l, clamp(0.5 * beta / Math.max(f, g.f0 * 0.5) + g.swMin, 0, 0.9), _v);
      l.err = Math.hypot(_v.x - l.foot.x, _v.z - l.foot.z); maxErr = Math.max(maxErr, l.err);
    }
    if (f < g.f0 * g.settleRate) {
      if (this.settling ? maxErr > g.settleOff : maxErr > g.settleOn) { this.settling = true; f = g.f0 * g.settleRate; } else this.settling = false;
    } else this.settling = false;
    if (!this.gaitOn) f = 0;
    f = Math.min(f, g.fMax);
    this.phase += f * dt;
    const Tsw = clamp((1 - beta) / Math.max(f, 1e-3), g.swMin, g.swMax), Tst = beta / Math.max(f, g.f0 * 0.5);
    this.stats.freq = f; this.stats.beta = beta; this.stats.speed = m;

    // 3. legs: lift decisions, swing arcs, plants
    const errLift = m * (beta / Math.max(f, g.f0 * 0.5) + g.swMin);
    for (const l of this.legs) {
      if (l.state === 0 && this.gaitOn) {
        const nbFree = l.nb.every(n => n.state === 0);
        let lift = false, T = Tsw;
        // normal lift: the leg's slot in the gait cycle. While the body is moving a slot is never skipped (short first steps);
        // when standing, a leg only steps if its foot is off its rest position.
        if (this.phase >= l.nextLift) { while (l.nextLift <= this.phase) l.nextLift += 1; if (l.err > g.minStep || mn > 0.1) lift = true; }
        // catch step: foot far behind where it should be (shove, sudden turn) or leg close to full stretch
        const st = l.sol ? l.sol.stretch : 0;
        if (!lift && ((nbFree && (l.err > 1.3 * errLift + g.urgentErr || st > g.stretchLift)) || st > 0.965)) { lift = true; T = Math.min(Tsw, g.swMin * 1.3); this.stats.urgent++; if (l.nextLift - this.phase < 0.5) l.nextLift += 1; }   // a catch step uses up the leg's next slot
        if (lift) this.startSwing(l, T);
      }
      if (l.state === 1) {
        l.s += dt / l.T;
        // landing spot out of reach (body reared or thrown): pull the landing spot in toward the body
        if (l.s > 0.35 && l.sol && l.sol.stretch > 0.93) l.hs = Math.max(0.55, (l.hs ?? 1) - dt * 4);
        this.homeWorld(l, Math.max(0, 1 - l.s) * l.T + 0.5 * Tst, l.target);
        if (l.s >= 1) {
          l.foot.copy(l.target); l.state = 0; l.plantId++; l.phiFrom = null;
          this.events.push({ t: this.time, leg: l.i, x: l.foot.x, y: l.foot.y, z: l.foot.z, type: 'plant' });
        } else {
          const e = smoother(l.s);
          const mx = (l.from.x + l.target.x) / 2, mz = (l.from.z + l.target.z) / 2;
          const fy = l.phiFrom != null ? Math.min(l.from.y, l.target.y) : l.from.y;   // coming down from a raised pose is not an obstacle
          const base = lerp(l.from.y, l.target.y, e);
          const obst = Math.max(this.ground(mx, mz), this.ground(lerp(l.from.x, l.target.x, 0.25), lerp(l.from.z, l.target.z, 0.25)), this.ground(lerp(l.from.x, l.target.x, 0.75), lerp(l.from.z, l.target.z, 0.75)), fy, l.target.y);
          const far = Math.hypot(l.target.x - l.from.x, l.target.z - l.from.z);
          const H = g.liftH * clamp(0.3 + far / g.liftRef, 0.3, 1.15) * (l.phiFrom != null ? 0.4 : 1) + Math.max(0, obst - Math.min(fy, l.target.y));
          l.foot.set(lerp(l.from.x, l.target.x, e), base + H * liftProfile(l.s), lerp(l.from.z, l.target.z, e));
        }
      }
    }
    this.solve(dt);
  }

  // Body pose from the planted feet, sprung; then legs (IK) and spring joints (FK). dt = 0 means no spring integration.
  solve(dt) {
    const b = this.base, d = this.def, r = this.root;
    // feet -> height, pitch, roll targets
    let n = 0, sw = 0, my = 0, sx = 0, sz = 0, sxx = 0, szz = 0, sxy = 0, szy = 0, cx = 0, cz = 0;
    const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw);
    for (const l of this.legs) {
      if (l.state === 1) sw++;
      if (l.state !== 0) continue;
      const dx = l.foot.x - b.x, dz = l.foot.z - b.z;
      const lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;      // body-frame x (left), z (forward)
      n++; my += l.foot.y; sx += lx; sz += lz; sxx += lx * lx; szz += lz * lz; sxy += lx * l.foot.y; szy += lz * l.foot.y;
      cx += lx - l.home.x; cz += lz - l.home.z;
    }
    let tH = this.hgt.x, tP = 0, tR = 0, tsx = 0, tsz = 0;
    if (n >= 3) {
      my /= n; sx /= n; sz /= n;
      const vxx = sxx / n - sx * sx, vzz = szz / n - sz * sz;
      const slopeX = vxx > 1e-4 ? (sxy / n - sx * my) / vxx : 0, slopeZ = vzz > 1e-4 ? (szy / n - sz * my) / vzz : 0;
      tH = my + d.rideHeight - d.body.sag * sw / this.legs.length;
      tP = Math.atan(slopeZ) * d.body.tilt; tR = Math.atan(slopeX) * d.body.tilt;
      tsx = clamp(cx / n * d.body.shift, -0.2, 0.2); tsz = clamp(cz / n * d.body.shift, -0.2, 0.2);
    }
    if (this.hgtOverride !== null) tH = this.hgtOverride;
    if (dt > 0) {
      if (!this.air) spring(this.hgt, tH, this.hgtW, this.hgtZ, dt);
      spring(this.pit, tP, 7, 0.7, dt); spring(this.rol, tR, 7, 0.7, dt);
      spring(this.swx, tsx, 6, 0.7, dt); spring(this.swz, tsz, 6, 0.7, dt);
      for (const k in this.off) spring(this.off[k], this.offT[k], this.offW, this.offZ, dt);
    }
    const o = this.off, ox = o.x.x + this.swx.x, oz = o.z.x + this.swz.x;
    r.pos.set(b.x + oz * sy + ox * cy, this.hgt.x + o.y.x, b.z + oz * cy - ox * sy);
    const yawT = b.yaw + o.yaw.x, pitchT = this.pit.x + o.pitch.x;
    qYX(yawT, pitchT, this.rol.x + o.roll.x, r.quat);
    if (dt > 0) {
      const a = 1 - Math.exp(-dt * 40);
      _v.copy(r.pos).sub(r.prevPos).divideScalar(dt); r.vel.lerp(_v, a);
      r.yawRate += (wrapPi(yawT - r.prevYaw) / dt - r.yawRate) * a; r.pitchRate += ((pitchT - r.prevPitch) / dt - r.pitchRate) * a;
    }
    r.prevPos.copy(r.pos); r.prevYaw = yawT; r.prevPitch = pitchT;
    this.partPos[0].copy(r.pos); this.partQuat[0].copy(r.quat);
    const inv = _q2.copy(r.quat).invert();

    // legs
    for (const l of this.legs) {
      const L = l.L, cu = l.cur;
      if (l.state !== 2) {
        _v.copy(l.foot).sub(r.pos).applyQuaternion(inv).sub(l.hip);
        cu.yaw = l.homeYaw + wrapPi(Math.atan2(_v.x, _v.z) - l.homeYaw);
        cu.R = Math.hypot(_v.x, _v.z) - L[0]; cu.Y = _v.y;
        // last segment leans from WORLD down (so feet stay set to the floor when the body pitches or rolls)
        _v2.set(0, -1, 0).applyQuaternion(inv);
        const tilt = Math.atan2(_v2.x * Math.sin(cu.yaw) + _v2.z * Math.cos(cu.yaw), -_v2.y);
        let phi = clamp(l.def.phi0 + l.def.phiK * (cu.R - l.homeR) + clamp(tilt, -0.9, 0.9), -0.4, 1.45);
        if (l.state === 1 && l.phiFrom != null) phi = lerp(l.phiFrom, phi, smoother(Math.min(1, l.s)));
        cu.phi = phi;
      } else if (dt > 0) {
        for (const k of ['yaw', 'R', 'Y', 'phi']) cu[k] = spring(l.ps[k], l.pose[k], l.pw, l.pz, dt);
      }
      const s = l.sol = solveLegPlane(L[1], L[2], L[3], cu.R, cu.Y, cu.phi);
      const sn = Math.sin(cu.yaw), cs = Math.cos(cu.yaw);
      const P = (rr, yy, out) => out.set(l.hip.x + (L[0] + rr) * sn, l.hip.y + yy, l.hip.z + (L[0] + rr) * cs).applyQuaternion(r.quat).add(r.pos);
      const pp = this.partPos, pq = this.partQuat, ids = l.parts;
      pp[ids[0]].copy(l.hip).applyQuaternion(r.quat).add(r.pos); pq[ids[0]].copy(r.quat).multiply(qYX(cu.yaw, 0, 0, _q));
      P(0, 0, pp[ids[1]]); pq[ids[1]].copy(r.quat).multiply(qYX(cu.yaw, s.femur, 0, _q));
      P(s.kr, s.ky, pp[ids[2]]); pq[ids[2]].copy(r.quat).multiply(qYX(cu.yaw, s.tibia, 0, _q));
      P(s.aR, s.aY, pp[ids[3]]); pq[ids[3]].copy(r.quat).multiply(qYX(cu.yaw, s.tarsus, 0, _q));
      P(s.aR + L[3] * Math.sin(cu.phi), s.aY - L[3] * Math.cos(cu.phi), l.tip);
    }

    // spring joints: targets + velocity lag (follow-through), integrated per joint
    _v.copy(r.vel).applyQuaternion(inv); const lvx = _v.x, lvy = _v.y;
    for (const j of this.joints) {
      const jd = j.def;
      if (dt > 0) {
        const lag = jd.lag || 0;
        const dir = jd.dir ?? 1;      // +1 for parts that point forward from their pivot, -1 for parts that trail behind
        const ty = j.ty - lag * r.yawRate - (jd.drag || 0) * lvx * dir;
        const tp = j.tp - (jd.dragY ?? jd.drag ?? 0) * lvy - lag * 0.5 * r.pitchRate * dir;
        spring(j.p, tp, j.w, j.z, dt); spring(j.y, ty, j.w, j.z, dt); spring(j.r, j.tr, j.w, j.z, dt);
      }
      qYX((jd.rest[1] || 0) + j.y.x, (jd.rest[0] || 0) + j.p.x, (jd.rest[2] || 0) + j.r.x, _q);
      this.partPos[j.part].copy(j.pivot).applyQuaternion(this.partQuat[j.parent]).add(this.partPos[j.parent]);
      this.partQuat[j.part].copy(this.partQuat[j.parent]).multiply(_q);
    }
  }

  // World position of a point given in a part's pivot frame.
  partPoint(name, local, out = new V3()) { const i = this.partNames.indexOf(name); return out.set(...local).applyQuaternion(this.partQuat[i]).add(this.partPos[i]); }

  capture() {
    const n = this.partNames.length, a = new Float32Array(n * 7);
    for (let i = 0; i < n; i++) { const p = this.partPos[i], q = this.partQuat[i]; a.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7); }
    const b = this.base, o = this.off;
    return {
      parts: a,
      legs: this.legs.map(l => ({ st: l.state, id: l.plantId, tip: [l.tip.x, l.tip.y, l.tip.z], stretch: l.sol.stretch, fail: l.sol.fail, knee: l.sol.kneeBend, ankle: l.sol.ankleBend, kr: l.sol.kr, femur: l.sol.femur, R: l.cur.R, Y: l.cur.Y, phi: l.cur.phi, s: l.s })),
      root: { x: this.root.pos.x, y: this.root.pos.y, z: this.root.pos.z, yaw: b.yaw + o.yaw.x, pitch: this.pit.x + o.pitch.x, roll: this.rol.x + o.roll.x },
      gait: { ...this.stats }, props: JSON.parse(JSON.stringify(this.props)),
    };
  }
}

// Run a scripted performance with a fixed step from frame 0 and cache every frame. Same result in Node and in the page.
export function simulate(rig, script, nFrames, fps = 30, sub = 4) {
  const frames = [], dt = 1 / fps / sub, ctx = { fired: {} };
  script(rig, 0, 0, ctx); rig.solve(0);
  frames.push(rig.capture());
  for (let f = 1; f < nFrames; f++) {
    for (let s = 0; s < sub; s++) { const t = (f - 1 + (s + 1) / sub) / fps; script(rig, t, dt, ctx); rig.step(dt); }
    frames.push(rig.capture());
  }
  return { frames, events: rig.events, partNames: rig.partNames, fps };
}
export const once = (ctx, name, cond, fn) => { if (cond && !ctx.fired[name]) { ctx.fired[name] = true; fn(); } };

// Turn the body toward a world point (returns yaw rate command).
export function faceRate(rig, px, pz, maxRate, gain = 2.5) {
  const b = rig.base, err = wrapPi(Math.atan2(px - b.x, pz - b.z) - b.yaw);
  return clamp(err * gain, -maxRate, maxRate);
}
