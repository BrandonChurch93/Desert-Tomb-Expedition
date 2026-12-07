// From the repo root, run this file with node. Pass "-" to read the saved Status 201 trace from stdin.
// Timing analysis only: no renderer, input replay, game launch or asset writes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const input = process.argv[2] ?? 'reports/scorpion/desktop-prybar-aim-status201/lift.json';
const raw = readFileSync(input === '-' ? 0 : input);
const sha = b => createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw), '796a977b6f4ed5f1c10d63daab8879475d25ffaf0b58f17169cb97db3ee164ba');
const trace = JSON.parse(raw);
assert.equal(trace.poseVersion, 'lift');
assert.equal(trace.complete, true);
const readInput = file => {
  const bytes = readFileSync(file);
  assert.equal(sha(bytes), trace.sourceSHA256[file], file);
  return bytes.toString();
};
const cfg = JSON.parse(readInput('config/showcase.json')).clock;
const {tickHz, captureFps, maxCatchUpTicks} = cfg;
assert.deepEqual([tickHz, captureFps, maxCatchUpTicks], [60, 30, 4]);
const main = readInput('src/main.ts');
// Check the ordinary desktop loop, not the film or headset loop.
assert.match(main, /const ticks = engine\.clock\.followRealTime\(now\);[\s\S]*?if \(mode === 'live'\)[\s\S]*?engine\.stepBlockoutLive\([^;]+, ticks\);[\s\S]*?engine\.drawLive\(false\);/);
assert.deepEqual(trace.trials.map(t => t.name), ['level', 'aimed', 'aimedOffset10cm']);
const station = trace.trials[1];
const start = station.input.find(x => x.label === 'one deliberate strike').tick;
const drive = station.rows.filter(x => x.tick - start > .12 * tickHz && x.tick - start <= .30 * tickHz);
const touching = drive.filter(r => r.contacts.length > 0);
assert.deepEqual(touching.map(r => r.tick), station.contactSummary.map(r => r.tick));
assert.deepEqual(touching.map(r => [r.tick, r.contacts.length]), [[329,18],[330,33]]);
assert(touching.every(r => r.contacts.every(c => c.inFrame && c.part === 'scorpion_claw_upper_mesh_L')));
assert.deepEqual(station.damageTicks, [329]);
const ticksPerFrame = tickHz / captureFps;
const sample = (rows, stride, phase) => rows.filter(r => r.tick % stride === phase).map(r => r.tick);
const ideal30fps = Array.from({length:ticksPerFrame}, (_, phase) => sample(touching, ticksPerFrame, phase));
assert.deepEqual(ideal30fps, [[330],[329]]);
const missControls = trace.trials.filter(t => t.name !== 'aimed');
assert(missControls.every(t => t.damageTicks.length === 0 && t.rows.every(r => !r.contacts.length)));
// A legal catch-up (328 -> 332) misses both forward-contact states, but not all later overlap.
const catchUp = [328, 332];
assert.equal(catchUp[1] - catchUp[0], maxCatchUpTicks);
assert(!touching.some(r => catchUp.includes(r.tick)));
const later = station.rows.filter(r => r.tick > drive.at(-1).tick && r.contacts.length);
assert.deepEqual(later.map(r => r.tick), [331,332,333]);
assert.equal(station.rows.at(-1).hits, 1);
const positions = touching.flatMap(r => r.contacts.map(c => c.screen));
const range = i => [Math.min(...positions.map(p => p[i])), Math.max(...positions.map(p => p[i]))];
console.log(JSON.stringify({
  basis:'saved fixed-position test; mathematical sampling, not captured frames',
  tickHz, captureFps, ticksPerFrame, strikeTick:start, damageTicks:station.damageTicks,
  forwardContact:touching.map(r => ({tick:r.tick, inFramePoints:r.contacts.length, msAfterInput:(r.tick-start)*1000/tickHz})),
  forwardContactNormalizedScreen:{xFromLeft:range(0),yFromTop:range(1)},
  ideal30fps:{evenSimulationTicks:ideal30fps[0],oddSimulationTicks:ideal30fps[1]},
  possibleLiveCatchUp:{drawnTickExample:catchUp, forwardContactTicksSampled:[], note:'hypothetical, not observed'},
  afterForwardStroke:{overlapTicks:later.map(r => r.tick), additionalHits:0},
  missControls:missControls.map(t => t.name),
  actualRenderedFrames:0, ordinaryGameplayObserved:false
},null,2));
