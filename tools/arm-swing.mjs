// The shared arm-swing walk for emulator runs (Ruling 538rh item 3): an emulated wearer on TRACKED HANDS walks by
// truly swinging both arms, as src/walk/session-input.ts gives a tracked hand to walk (Rulings 538ps, 538pz, 538qw):
// each hand to and fro along the way he looks, the two against each other, the head turned the way he goes; a
// brisk swing is a run. Nothing but what a headset tracks is set: the head's place and turn and the two hands'
// places. No stick, no controller, no walker placed by this file's walk, no game code changed or imported.
// It drives the kit's own tools/lib/emulator.mjs (iwer, Quest 3 profile). The emulator is not a headset: nothing
// this file prints is a number from a headset.
//
// As a library (three lines):
//   import { openEmulator, wearer } from './lib/emulator.mjs'; import { armSwinger } from './arm-swing.mjs';
//   const e = await openEmulator({ tier: 'rough' }); const w = wearer(e, config); await e.enter(); const s = armSwinger(e, w, config); await s.begin();
//   const t = await s.walkWay([[22.6, 53.2], [21.5, 51.0]], { run: false }); // t.reached, t.ticks, t.walker, t.left
// and the two checks: `await s.stopDistance({ mps: 1.0 })` and `await s.bodyTurn({ seconds: 0.5, sign: 1 })`.
//
// From the shell (dist built first: npm run build):
//   node tools/arm-swing.mjs --to 22.6,53.2 --to 21.5,51.0            walk from the game's start through the points
//   node tools/arm-swing.mjs --place 4.6,28.6,0 --to 4.2,20 --run     the TEST places the walker first (said in the output), then he runs
//   node tools/arm-swing.mjs --to 26.4,52.7 --to 25.6,51.0 --check --toward 20.9,50.2   walk, then the two checks, looking to the point
//   options: --stop 0.3 (how near the arms stop) --coast 0.05 --room 0.3 --size 320x180 --tier rough --record <file>
//            --turn-limit 0.05 --stop-limit 0.1 (metres, the two checks' limits)
// The two checks (Ruling 538ri item 3), made where he stands after the walk, tracked hands, one tick to a frame:
//   stop distance  both arms swung at 1.0 m/s for 2 s (he needs about 2.5 m of open floor ahead), then both hands
//                  held still: the metres he still moves before he rests;
//   body turn      hands hanging at his sides and turning with him, no swing: the body turned 90 degrees in 0.5 s
//                  and in 1.0 s, to the left and to the right: the metres he moves (he should not move).
// Exit 0 when every point was reached and every check asked for held, 1 when he was held short of a point, a
// check failed or the run broke off with an error (printed as ERROR), 2 on a wrong argument.
//
// The feel it is written to is the one of merge code 494qm (candidate/arm-swing-538qw): the walker's speed follows
// the swing and he stops within 0.1 s of the arms stopping. On a build before that merge he walks on about 0.43 m
// after the arms stop: pass coastM 0.43 (--coast 0.43) there.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer, f3, emulatorVersion, headQuat } from './lib/emulator.mjs';

/**
 * Gives the wearer `w` of emulator `e` an arm-swing walk.
 *
 * opts.pose     where the two hands are carried when they do nothing, in the headset's floor space with the head
 *               over its middle (default: before him at his waist). The object is kept, not copied: change
 *               `s.pose.right` to carry a hand elsewhere. The places do not turn with the head.
 * opts.headY    the head's height above the floor (default 1.6).
 * opts.coastM   how far short of `stop` the arms stop swinging (default 0.05).
 * opts.roomM    how far from the middle of his floor space a real step may take him (default 0.3; 0 for none).
 *               After a walk he makes up what is left with one real step: the head's place in the floor space
 *               moves and the session moves the walker with it.
 * opts.walkMps, opts.runMps, opts.slowMps   the speed of each hand along the way he looks: a walking swing
 *               (default 1.0), a brisk one (2.4), and the slower one of the last `slowWithinM` (0.5 over 0.6 m).
 *
 * While the swinger is in use, `w.setHead(p, ...)` takes `p` from where he stands in his floor space (his real
 * steps are added), so `w.setHead([0, 1.6, 0])`, `w.look` and `w.lookAt` keep him where he stands.
 */
export function armSwinger(e, w, config, opts = {}) {
  const tickHz = config.clock.tickHz;
  const pose = opts.pose || { left: [-0.2, 1.1, -0.3], right: [0.2, 1.1, -0.3] };
  const headY = opts.headY === undefined ? 1.6 : opts.headY;
  const coastM = opts.coastM === undefined ? 0.05 : opts.coastM;
  const roomM = opts.roomM === undefined ? 0.3 : opts.roomM;
  const walkMps = opts.walkMps || 1.0;
  const runMps = opts.runMps || 2.4;
  const slowMps = opts.slowMps || 0.5;
  const slowWithinM = opts.slowWithinM === undefined ? 0.6 : opts.slowWithinM;
  const HALF_WALK_M = 0.25; // a walking swing: 0.25 m either side of where the hand is carried
  const HALF_RUN_M = 0.3; // a brisk swing: 0.3 m either side
  /** Where he stands in the headset's floor space, off its middle, after his real steps. */
  const offset = [0, 0];
  const realSteps = [];
  const posed = (side) => [pose[side][0] + offset[0], pose[side][1], pose[side][2] + offset[1]];
  const setHead0 = w.setHead.bind(w);
  w.setHead = async (p, yaw = w.head.yaw, pitch = 0) => setHead0(p === w.head.p ? p : [p[0] + offset[0], p[1], p[2] + offset[1]], yaw, pitch);

  /**
   * The arms come back to where they are carried one at a time, 0.05 m a frame of 4 ticks (0.75 m/s): one hand
   * moving alone is no swing, so he does not walk on it. `sw` is how far along the way he looks the left hand is
   * from its place (the right hand as far the other way). Returns the ticks it took.
   */
  const comeBack = async (sw) => {
    let ticks = 0;
    const back = [-Math.sin(w.head.yaw), -Math.cos(w.head.yaw)];
    for (const [side, sign] of [['left', 1], ['right', -1]]) {
      let a = sw;
      while (a !== 0) {
        a = Math.abs(a) <= 0.05 ? 0 : a - Math.sign(a) * 0.05;
        const p0 = posed(side);
        await e.set({ [side]: { p: [p0[0] + sign * back[0] * a, p0[1], p0[2] + sign * back[1] * a] } });
        await e.step(4, 4);
        ticks += 4;
      }
    }
    return ticks;
  };
  /** One hand at a time from `from(side)` to `to(side)`, 0.02 m a frame of 4 ticks (0.3 m/s). Returns the ticks. */
  const oneAtATime = async (from, to) => {
    let ticks = 0;
    for (const side of ['left', 'right']) {
      const a = from(side), b = to(side);
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.02));
      for (let i = 1; i <= n; i++) {
        await e.set({ [side]: { p: [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n] } });
        await e.step(4, 4);
        ticks += 4;
      }
    }
    return ticks;
  };
  const flat = (r) => [r.walker.x, r.walker.z];
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  const s = {
    pose, offset, realSteps, posed,
    /** Turns the head to look at [x, z] of the world from where the walker stands, the hands carried, 30 ticks. */
    async lookToward(point) {
      const r = await e.report();
      await w.setHead([0, headY, 0], Math.atan2(-(point[0] - r.walker.x), -(point[1] - r.walker.z)) - r.rig.yaw);
      await e.set({ left: { p: posed('left') }, right: { p: posed('right') } });
      await e.step(30, 10);
    },
    /**
     * CHECK, stop distance: both arms swung at `mps` along the way he looks for `swingTicks` ticks, one tick to a
     * frame, then both hands held still where they are. Returns { speedMps (the walker's, over the last 30 ticks
     * of the swing), walkedM (during the swing), stopM (metres he still moved after the hands stopped), stopS
     * (seconds until he last moved), ticks }. He needs open floor ahead: about mps * swingTicks / tickHz * 1.3 m.
     */
    async stopDistance({ mps = 1.0, swingTicks = 120, restTicks = 60 } = {}) {
      await s.rest();
      const yaw = w.head.yaw;
      const f = [-Math.sin(yaw), -Math.cos(yaw)];
      const half = mps >= 1.5 ? HALF_RUN_M : HALF_WALK_M;
      const p0 = flat(await e.report());
      let sw = 0, dir = 1, pEarly = p0, ticks = 1;
      for (let i = 0; i < swingTicks; i++) {
        sw += dir * mps / tickHz;
        if (Math.abs(sw) > half) { sw = Math.sign(sw) * (2 * half - Math.abs(sw)); dir = -dir; }
        const pl = posed('left'), pr = posed('right');
        await e.set({ left: { p: [pl[0] + f[0] * sw, pl[1], pl[2] + f[1] * sw] }, right: { p: [pr[0] - f[0] * sw, pr[1], pr[2] - f[1] * sw] } });
        await e.step(1, 1);
        if (i === swingTicks - 31) pEarly = flat(await e.report());
      }
      const p1 = flat(await e.report());
      let last = p1, lastMoved = 0;
      for (let i = 1; i <= restTicks; i++) {
        await e.step(1, 1);
        const p = flat(await e.report());
        if (far(p, last) > 1e-6) lastMoved = i;
        last = p;
      }
      ticks += swingTicks + restTicks;
      ticks += await comeBack(sw);
      return { speedMps: far(p1, pEarly) / (30 / tickHz), walkedM: far(p1, p0), stopM: far(last, p1), stopS: lastMoved / tickHz, ticks };
    },
    /**
     * CHECK, body turn: the hands go to his sides one at a time (`sideM` either side of the head, `sideY` above the
     * floor), he stands a second, then the body turns `degrees` in `seconds` (sign 1 to the left, -1 to the right),
     * the head on the spot and the hands going round with him, one tick to a frame; then he stands `restTicks`.
     * No arm is swung. Returns { movedTurningM, movedM (to rest), pathM (every tick's move added up), rigYawDeg
     * (how far the game turned his floor space: it should not), handMps (each hand's speed), ticks }.
     */
    async bodyTurn({ degrees = 90, seconds = 0.5, sign = 1, sideM = 0.25, sideY = 0.85, restTicks = 60 } = {}) {
      await s.rest();
      const yaw0 = w.head.yaw;
      const hp = w.head.p; // the head's place in the floor space, his real steps counted
      const atSide = (side, yaw) => { const k = side === 'right' ? sideM : -sideM; return [hp[0] + k * Math.cos(yaw), sideY, hp[2] - k * Math.sin(yaw)]; };
      let ticks = 1;
      ticks += await oneAtATime(posed, (side) => atSide(side, yaw0));
      await e.step(60, 10);
      ticks += 60;
      const ra = await e.report();
      const p0 = flat(ra);
      const n = Math.max(1, Math.round(seconds * tickHz));
      const turn = (sign * degrees * Math.PI) / 180;
      let last = p0, pathM = 0;
      for (let i = 1; i <= n; i++) {
        const yaw = yaw0 + (turn * i) / n;
        w.head = { p: hp, yaw, pitch: 0 };
        await e.set({ head: { p: hp, q: headQuat(yaw, 0) }, left: { p: atSide('left', yaw) }, right: { p: atSide('right', yaw) } });
        await e.step(1, 1);
        const p = flat(await e.report());
        pathM += far(p, last); last = p;
      }
      const p1 = last;
      for (let i = 0; i < restTicks; i++) {
        await e.step(1, 1);
        const p = flat(await e.report());
        pathM += far(p, last); last = p;
      }
      const rb = await e.report();
      ticks += n + restTicks;
      ticks += await oneAtATime((side) => atSide(side, yaw0 + turn), posed);
      return { movedTurningM: far(p1, p0), movedM: far(last, p0), pathM, rigYawDeg: ((rb.rig.yaw - ra.rig.yaw) * 180) / Math.PI, handMps: (sideM * Math.abs(turn)) / seconds, ticks };
    },
    /** Tracked hands from here on, both open unless `shut` says otherwise, carried at their places. */
    async begin(shut = { left: false, right: false }) {
      await s.rest();
      await w.setMode('hand', shut);
    },
    /** The head over where he stands, the hands carried at their places, one tick. */
    async rest() {
      await w.setHead([0, headY, 0]);
      await e.set({ left: { p: posed('left') }, right: { p: posed('right') } });
      await e.step(1);
    },
    /**
     * Swings the arms toward [x, z] until he is `stop` metres from it, then (roomM > 0) one real step for the rest.
     * Returns { ticks, walker, left (metres still to the point), stepped (the real step, metres), held (true when
     * the arms swung for 1.5 s and he came no nearer: a solid holds him), reached (left <= stop + 0.05) }.
     */
    async swingTo(point, { stop = 0.05, run = false } = {}) {
      let ticks = 0, sw = 0, dir = 1, best = Infinity, sinceBest = 0, still = 0, held = false;
      for (let i = 0; i < 6000; i++) {
        const r = await e.report();
        const dx = point[0] - r.walker.x, dz = point[1] - r.walker.z;
        const d = Math.hypot(dx, dz);
        const swingingOn = d - stop > coastM;
        if (d < best - 1e-3) { best = d; sinceBest = 0; } else if (swingingOn) sinceBest += 4;
        if (sinceBest > 90) { held = true; break; }
        const brisk = run && d - stop > 1.5;
        const frame = !brisk && d - stop > 2.0 ? 8 : 4; // ticks to a session frame
        const half = brisk ? HALF_RUN_M : HALF_WALK_M;
        let yaw = w.head.yaw;
        if (swingingOn) {
          const mps = brisk ? runMps : (d - stop > slowWithinM ? walkMps : slowMps);
          yaw = Math.atan2(-dx, -dz) - r.rig.yaw;
          still = 0;
          sw += dir * mps * (frame / tickHz);
          if (Math.abs(sw) > half) { sw = Math.sign(sw) * (2 * half - Math.abs(sw)); dir = -dir; }
        } else {
          still += frame;
          if (still >= 28) break; // he stands
        }
        const f = [-Math.sin(yaw), -Math.cos(yaw)];
        const pl = posed('left'), pr = posed('right');
        w.head = { p: w.head.p, yaw, pitch: 0 };
        await e.set({
          head: { p: w.head.p, q: headQuat(yaw, 0) },
          left: { p: [pl[0] + f[0] * sw, pl[1], pl[2] + f[1] * sw] },
          right: { p: [pr[0] - f[0] * sw, pr[1], pr[2] - f[1] * sw] },
        });
        await e.step(frame, frame);
        ticks += frame;
      }
      ticks += await comeBack(sw);
      let r = await e.report();
      let stepped = 0;
      if (!held && roomM > 0) {
        const dx = point[0] - r.walker.x, dz = point[1] - r.walker.z;
        const c = Math.cos(r.rig.yaw), sn = Math.sin(r.rig.yaw);
        const want = [offset[0] + dx * c - dz * sn, offset[1] + dx * sn + dz * c];
        const len = Math.hypot(want[0], want[1]);
        const k = len > roomM ? roomM / len : 1;
        const next = [want[0] * k, want[1] * k];
        stepped = Math.hypot(next[0] - offset[0], next[1] - offset[1]);
        offset[0] = next[0]; offset[1] = next[1];
        await w.setHead([0, headY, 0]);
        await e.set({ left: { p: posed('left') }, right: { p: posed('right') } });
        await e.step(2);
        ticks += 2;
        r = await e.report();
        realSteps.push(stepped);
      } else {
        await e.set({ left: { p: posed('left') }, right: { p: posed('right') } });
        await e.step(1);
        ticks += 1;
        r = await e.report();
      }
      const left = Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z);
      return { ticks, walker: r.walker, left, stepped, held, reached: left <= stop + 0.05 };
    },
    /**
     * From point to point, as a person steers round things. Stops at the first point he is held short of.
     * `onLeg(result, index)` is called as each point is done with.
     * Returns { reached, ticks, walker, left, at (the index of the last point tried), legs: [each swingTo's result] }.
     */
    async walkWay(points, { stop = 0.3, run = false, onLeg = null } = {}) {
      await s.rest();
      const legs = [];
      let ticks = 0, t = null;
      for (let i = 0; i < points.length; i++) {
        t = await s.swingTo(points[i], { stop, run });
        ticks += t.ticks;
        legs.push(t);
        if (onLeg) onLeg(t, i);
        if (!t.reached) return { reached: false, ticks, walker: t.walker, left: t.left, at: i, legs };
      }
      const r = await e.report();
      return { reached: true, ticks, walker: t ? t.walker : r.walker, left: t ? t.left : 0, at: points.length - 1, legs };
    },
  };
  return s;
}

// ---- from the shell ---------------------------------------------------------------------------------------------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const points = [];
  const o = { stop: 0.3, coast: 0.05, room: 0.3, size: '320x180', tier: 'rough', run: false, place: null, record: '', check: false, toward: null, turnLimit: 0.05, stopLimit: 0.1 };
  const bad = (m) => { console.error(`arm-swing: ${m}`); process.exit(2); };
  const nums = (t, n) => { const v = String(t).split(',').map(Number); if (v.length < n || v.some((x) => !Number.isFinite(x))) bad(`not numbers: ${t}`); return v; };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--run') o.run = true;
    else if (a === '--to') points.push(nums(args[++i], 2));
    else if (a === '--place') o.place = nums(args[++i], 2);
    else if (a === '--stop') o.stop = nums(args[++i], 1)[0];
    else if (a === '--coast') o.coast = nums(args[++i], 1)[0];
    else if (a === '--room') o.room = nums(args[++i], 1)[0];
    else if (a === '--size') o.size = String(args[++i]);
    else if (a === '--tier') o.tier = String(args[++i]);
    else if (a === '--record') o.record = String(args[++i]);
    else if (a === '--check') o.check = true;
    else if (a === '--toward') o.toward = nums(args[++i], 2);
    else if (a === '--turn-limit') o.turnLimit = nums(args[++i], 1)[0];
    else if (a === '--stop-limit') o.stopLimit = nums(args[++i], 1)[0];
    else bad(`unknown argument ${a}`);
  }
  if (points.length === 0 && !o.check) bad('give at least one --to x,z, or --check');
  const size = o.size.split('x').map(Number);
  const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
  const lines = [];
  const say = (l) => { lines.push(l); console.log(`ARMSWING ${l}`); };
  const at2 = (p) => `[${f3(p[0])}, ${f3(p[1])}]`;
  const e = await openEmulator({ tier: o.tier, width: size[0], height: size[1] });
  let ok = false;
  try {
    const w = wearer(e, config);
    const r0 = await e.enter();
    say(`iwer ${emulatorVersion()}, profile metaQuest3, ${o.tier} tier, dist code ${e.code}${e.rebuilt ? ' (rebuilt)' : ''}; presenting ${r0.presenting}. The emulator is not a headset. tickHz ${config.clock.tickHz}.`);
    const s = armSwinger(e, w, config, { coastM: o.coast, roomM: o.room });
    await s.begin();
    if (o.place) {
      await e.place(o.place[0], o.place[1], o.place.length > 2 ? (o.place[2] * Math.PI) / 180 : undefined);
      await e.step(2);
      say(`the TEST placed the walker at ${at2(o.place)}${o.place.length > 2 ? `, turned ${o.place[2]} degrees` : ''}: no hand walked him there`);
    }
    const a = await e.report();
    say(`he stands at ${at2([a.walker.x, a.walker.z])}; tracked hands, no controller; arms stop ${f3(o.stop)} m from each point less ${f3(o.coast)} m; room for a real step ${f3(o.room)} m${o.run ? '; a brisk swing (a run)' : ''}`);
    const legLine = (leg, i) => say(`to ${at2(points[i])}: ${leg.ticks} ticks (${f3(leg.ticks / config.clock.tickHz)} s) of swinging the arms, now at ${at2([leg.walker.x, leg.walker.z])}, ${f3(leg.left)} m from the point${leg.stepped ? `, the last ${f3(leg.stepped)} m a real step` : ''}${leg.held ? ' | HELD: the arms swung for 1.5 s and he came no nearer' : ''}${leg.reached ? '' : ' | NOT REACHED'}`);
    ok = true;
    if (points.length > 0) {
      const t = await s.walkWay(points, { stop: o.stop, run: o.run, onLeg: legLine });
      const b = await e.report();
      const moved = Math.hypot(b.walker.x - a.walker.x, b.walker.z - a.walker.z);
      say(`${t.reached ? 'every point reached' : `held short of point ${t.at + 1} of ${points.length}`}: ${t.ticks} ticks (${f3(t.ticks / config.clock.tickHz)} s), ${f3(moved)} m from where he began as the crow flies; he ends at ${at2([b.walker.x, b.walker.z])}`);
      ok = t.reached;
    }
    if (o.check && ok) {
      if (o.toward) { await s.lookToward(o.toward); say(`he looks to ${at2(o.toward)}`); }
      const c = await e.report();
      say(`the two checks, from ${at2([c.walker.x, c.walker.z])}; one tick to a session frame`);
      const st = await s.stopDistance({ mps: 1.0 });
      const stopOk = st.stopM <= o.stopLimit && st.walkedM > 0.5;
      say(`CHECK stop distance | both arms swung at 1.000 m/s for 2.000 s: he walked ${f3(st.walkedM)} m, at ${f3(st.speedMps)} m/s over the last 0.5 s; then both hands still: ${f3(st.stopM)} m more, at rest after ${f3(st.stopS)} s | limit ${f3(o.stopLimit)} m${st.walkedM > 0.5 ? '' : ' | he did not walk on the swing, so the stop is no measure'} | ${stopOk ? 'PASS' : 'FAIL'}`);
      let turnOk = true;
      for (const [seconds, sign] of [[0.5, 1], [0.5, -1], [1.0, 1], [1.0, -1]]) {
        const bt = await s.bodyTurn({ seconds, sign });
        const good = bt.movedM <= o.turnLimit && bt.pathM <= o.turnLimit;
        if (!good) turnOk = false;
        say(`CHECK body turn | 90 degrees to the ${sign > 0 ? 'left' : 'right'} in ${seconds.toFixed(1)} s, hands at his sides (each hand ${f3(bt.handMps)} m/s), no swing: he moved ${f3(bt.movedTurningM)} m while turning, ${f3(bt.movedM)} m in all by the time he rested, ${f3(bt.pathM)} m of path; the game turned his floor space ${f3(bt.rigYawDeg)} degrees | limit ${f3(o.turnLimit)} m | ${good ? 'PASS' : 'FAIL'}`);
      }
      say(`checks: stop distance ${stopOk ? 'PASS' : 'FAIL'}, body turn ${turnOk ? 'PASS' : 'FAIL'}`);
      ok = stopOk && turnOk;
    } else if (o.check) {
      say('checks not made: he was held short of a point');
    }
  } catch (err) {
    ok = false; // a run that broke off is not a run that held
    say(`ERROR ${err && err.stack ? err.stack : err}`);
  } finally {
    await e.close();
  }
  if (o.record) writeFileSync(o.record, lines.join('\n') + '\n');
  process.exit(ok ? 0 : 1);
}
