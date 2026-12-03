// npm run clock: keeps the quality clock, kit/CLOCK.json (kit/05-ARCHITECTURE.md, The quality clock;
// kit/shared/quality-bar.md, rules 6 to 10, 24 and 25; AGENTS.md, The clock). Only the lead ticks it.
// It prints, in plain words, the quality hours used and left, the project's score and the lowest unit.
//   npm run clock                       a tick
//   npm run clock -- --start            the start of a task: the time in which no task ran is not counted
//   npm run clock -- --phase 2          the phase the build is in (build time is measured, never capped)
//   npm run clock -- --quality on|off   whether the quality team is working (rule 7; the first "on" is rule 8)
//   npm run clock -- --waiting on|off   whether the build waits for Brandon (rule 7)
//   npm run clock -- --build-done       the build team has finished (rules 9 and 52)
//   npm run clock -- --check waiting    the "Quality check:" state: "not reached", waiting or answered
//   npm run clock -- --status           a status was delivered just now (the rhythm of AGENTS.md, Showing the work)
//   npm run clock -- --add-hours 12 --words "Brandon, <date and time> MT: \"...\""   (rules 24 and 25)
//   npm run clock -- --show             print only, change nothing
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normalise, tick, report, scoresFromProgress } from './lib/clock-core.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
const file = join(root, 'kit/CLOCK.json');
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };

function bootId() {
  // Which start of the machine this is. A tick after a restart adds no time.
  try { return readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch { /* not Linux */ }
  try { return 'btime-' + /btime (\d+)/.exec(readFileSync('/proc/stat', 'utf8'))[1]; } catch { return null; }
}
const mt = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Boise', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(d) + ' MT';
const h = (x) => x.toFixed(2);

let clock = normalise(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, config);
const now = Date.now();
let added = { qualitySeconds: 0, buildSeconds: 0, why: '' };
if (!has('--show')) {
  const phase = val('--phase');
  const r = tick(clock, config, now, bootId(), {
    start: has('--start'),
    phase: phase === undefined ? undefined : Number(phase),
    quality: val('--quality'),
    waiting: val('--waiting'),
    buildDone: has('--build-done'),
    check: val('--check'),
    status: has('--status'),
    addHours: val('--add-hours'),
    words: val('--words'),
  });
  clock = r.clock; added = r.added;
  writeFileSync(file, JSON.stringify(clock, null, 2) + '\n');
}
const r = report(clock, config, now);
const s = scoresFromProgress(readFileSync(join(root, 'kit/PROGRESS.md'), 'utf8'));
const out = [];
out.push(`Quality clock of ${config.name}, ${mt(new Date(now))}`);
let state;
if (!r.started) state = 'not started: it starts when the first unit has no stand-in left in it';
else if (r.usedUp) state = 'used up';
else if (r.waitingForBrandon) state = 'standing: the build waits for Brandon';
else state = r.running ? 'running: the quality team is working' : 'standing: the quality team is not working';
out.push(`- Quality hours: ${h(r.usedHours)} used of ${r.limitHours}, ${h(r.leftHours)} left. The clock is ${state}.`);
if (r.leftBeforeBuildDoneHours !== null) out.push(`- Half is held back for the finished film: until the build team has finished, ${h(r.halfHours)} hours may be used, and ${h(r.leftBeforeBuildDoneHours)} of those are left${r.halfReached ? '. That half is used: quality work rests until the build team has finished' : ''}.`);
else out.push('- The build team has finished: the half held back is in use for the finished film.');
if (s.lowest) {
  const notJudged = s.units.length - s.judged.length;
  out.push(`- Project's score: ${s.lowest.score} of 10, the lowest unit${notJudged ? ` judged so far (${notJudged} of ${s.units.length} units not judged yet)` : ''}. The aim is ${config.quality.aim}, the minimum ${config.quality.minimum}.`);
  out.push(`- Lowest unit: ${s.lowest.id}, ${s.lowest.scoreText}.`);
} else {
  out.push(`- Project's score: none yet. No unit has been judged. The aim is ${config.quality.aim}, the minimum ${config.quality.minimum}.`);
  out.push('- Lowest unit: none yet.');
}
if (r.check !== 'not reached') out.push(`- Quality check: ${r.check}.`);
const phases = Object.entries(r.buildHoursByPhase).map(([k, v]) => `Phase ${k}: ${h(v)} h`).join(', ');
out.push(`- Build time, measured only, with no cap: ${phases || 'none counted yet'}.`);
const due = config.work.statusMaxGapMinutes;
out.push(r.minutesSinceStatus === null ? '- Statuses: none delivered yet.' : `- Last status: ${r.minutesSinceStatus.toFixed(0)} minutes ago. The next is due within ${Math.max(0, due - r.minutesSinceStatus).toFixed(0)} minutes, and not sooner than ${Math.max(0, config.work.statusMinGapMinutes - r.minutesSinceStatus).toFixed(0)}.`);
if (!has('--show')) out.push(`- This tick added ${(added.qualitySeconds / 60).toFixed(1)} minutes to the quality clock and ${(added.buildSeconds / 60).toFixed(1)} minutes to the build time${added.why ? ` (${added.why})` : ''}.`);
console.log(out.join('\n'));
