// Timing evidence only: this cannot judge the picture, contact, frame rate or XR.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const trace = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const frames = trace.frames;
assert.ok(Array.isArray(frames) && frames.length, 'no frame observations');
const events = (trace.useEvents || []).filter(e => e.action === 'light_pillars_oil');
assert.equal(events.length, 1, 'expected one aimed oil ignition');
const edge = events[0].tick;
assert.ok(Number.isInteger(edge), 'missing ignition tick');
const target = edge + 18;
const hold = frames.find(f => f.tick === target);
const before = frames.filter(f => f.tick < target).sort((a,b) => b.tick-a.tick)[0];
const after = frames.filter(f => f.tick > target).sort((a,b) => a.tick-b.tick)[0];
const base = frames.find(f => f.tick < edge && f.oil?.lit === false);
const pose = f => f.walker && ['x','y','z','yaw','pitch'].map(k => f.walker[k]);
const camera = base && pose(base);
const sameCamera = camera?.every(Number.isFinite) && frames.every(f =>
  pose(f)?.every((n, i) => Number.isFinite(n) && Math.abs(n-camera[i]) < 1e-6));
const timed = Boolean(hold && hold.handsLoaded === true && hold.oil?.lit === true &&
  Number.isFinite(hold.dipAgeS) && Math.abs(hold.dipAgeS - 0.30) < 0.001 && sameCamera);
console.log(JSON.stringify({ignitionTick:edge, requiredTick:target, observed:!!hold,
  previousTick:before?.tick ?? null, nextTick:after?.tick ?? null,
  fixedWalkerPose:!!sameCamera, timingEvidence:timed, visualGrip:'not evaluated'}, null, 2));
if (!timed) process.exitCode = 1;
