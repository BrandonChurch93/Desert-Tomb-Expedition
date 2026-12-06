// The quality clock's rules, as plain functions with no clock of their own, so that tests
// never wait on wall time (kit/05-ARCHITECTURE.md, Tests; kit/shared/quality-bar.md, rules 6 to 10, 24, 25).
// The script decides nothing: it counts, logs and reports.
// The shape of kit/CLOCK.json is the planner's (version 1). The build adds four fields to it:
// bootId, phase, waitingForBrandon and build.hoursByPhase.

// Fills what a file written by the planner does not hold yet. Changes nothing that is there.
export function normalise(clock, config) {
  const c = structuredClone(clock);
  c.version ??= 1;
  c.quality ??= {};
  c.quality.added ??= [];
  c.quality.usedHours ??= 0;
  c.quality.startedAt ??= null;
  c.quality.running ??= false;
  c.quality.buildTeamDone ??= false;
  c.quality.check ??= 'not reached';
  c.lastTickAt ??= null;
  c.lastStatusAt ??= null;
  c.log ??= [];
  c.bootId ??= null;            // which start of the machine the last tick ran on
  c.phase ??= null;             // the phase the build is in, for the measured build time
  c.waitingForBrandon ??= false; // rule 7: the clock does not run while the build waits for Brandon
  c.build ??= {};
  c.build.hoursByPhase ??= {};  // a measurement only: build work has no hour cap
  // The config is where every number lives: the file follows it.
  c.quality.hours = config.quality.hours;
  c.quality.pickedOn = config.quality.pickedOn;
  return c;
}

// The longest gap between two ticks that still counts as one running task.
export function maxGapSeconds(config) {
  return config.work.statusMaxGapMinutes * config.work.overrunFactor * 60;
}

export function limitHours(clock) {
  return clock.quality.hours + clock.quality.added.reduce((a, e) => a + e.hours, 0);
}

// One tick. `now` is epoch milliseconds, `bootId` names this start of the machine.
// opts: { start, phase, quality: 'on'|'off', waiting: 'on'|'off', buildDone, addHours, words, check, status }
export function tick(clock, config, now, bootId, opts = {}) {
  const c = normalise(clock, config);
  const iso = new Date(now).toISOString();
  const note = (text) => c.log.push({ at: iso, text });
  let elapsed = 0;
  let why = '';
  if (c.lastTickAt === null) why = 'first tick';
  else if (opts.start) why = 'start of a task: the time in which no task was running is not counted';
  else if (c.bootId !== null && bootId !== null && c.bootId !== bootId) why = 'the machine was started again since the last tick: a tick after a restart adds no time';
  else {
    const gap = (now - Date.parse(c.lastTickAt)) / 1000;
    if (gap < 0) why = 'the last tick is later than now: nothing counted';
    else if (gap > maxGapSeconds(config)) why = `no tick for ${Math.round(gap / 60)} minutes, more than ${Math.round(maxGapSeconds(config) / 60)}: no task is taken to have been running, nothing counted`;
    else elapsed = gap;
  }
  const added = { qualitySeconds: 0, buildSeconds: 0, why };
  if (elapsed > 0 && !c.waitingForBrandon) {
    if (c.phase !== null) {
      const k = String(c.phase);
      c.build.hoursByPhase[k] = (c.build.hoursByPhase[k] || 0) + elapsed / 3600;
      added.buildSeconds = elapsed;
    }
    if (c.quality.running) {
      c.quality.usedHours += elapsed / 3600;
      added.qualitySeconds = elapsed;
    }
  }
  if (why && why !== 'first tick') note(`Tick added no time: ${why}.`);
  // Changes of state take hold after the time up to now has been counted under the old state.
  if (opts.phase !== undefined && opts.phase !== null && String(opts.phase) !== String(c.phase)) {
    note(`Phase set to ${opts.phase}${c.phase === null ? '' : ` (was ${c.phase})`}.`);
    c.phase = opts.phase;
  }
  if (opts.waiting === 'on' && !c.waitingForBrandon) { c.waitingForBrandon = true; note('The build waits for Brandon: the clock does not run (rule 7).'); }
  if (opts.waiting === 'off' && c.waitingForBrandon) { c.waitingForBrandon = false; note('The wait for Brandon is over.'); }
  if (opts.quality === 'on' && !c.quality.running) {
    c.quality.running = true;
    if (!c.quality.startedAt) { c.quality.startedAt = iso; note('The quality clock starts: the first unit has no stand-in left in it (rule 8).'); }
    else note('The quality team is working: the quality clock runs (rule 7).');
  }
  if (opts.quality === 'off' && c.quality.running) { c.quality.running = false; note('The quality team is not working: the quality clock stands (rule 7).'); }
  if (opts.buildDone && !c.quality.buildTeamDone) { c.quality.buildTeamDone = true; note('The build team has finished: the half held back is free for the finished film (rules 9 and 52).'); }
  if (opts.check && opts.check !== c.quality.check) {
    if (!['not reached', 'waiting', 'answered'].includes(opts.check)) throw new Error('--check takes: "not reached", waiting or answered');
    note(`Quality check: ${opts.check} (was ${c.quality.check}).`);
    c.quality.check = opts.check;
  }
  if (opts.addHours !== undefined && opts.addHours !== null) {
    const hours = Number(opts.addHours);
    if (!Number.isFinite(hours) || hours <= 0) throw new Error('--add-hours needs a number above 0');
    if (!opts.words) throw new Error('--add-hours needs --words with Brandon\'s own words and their time');
    c.quality.added.push({ at: iso, hours, words: opts.words });
    note(`Hours added: ${hours}. New limit: ${limitHours(c)} hours (rules 24 and 25). His words: ${opts.words}`);
  }
  if (opts.status) c.lastStatusAt = iso;
  c.lastTickAt = iso;
  c.bootId = bootId;
  if (c.log.length > 400) c.log = c.log.slice(-400);
  return { clock: c, added };
}

export function report(clock, config, now) {
  const c = normalise(clock, config);
  const limit = limitHours(c);
  const used = c.quality.usedHours;
  const half = limit / 2;
  return {
    limitHours: limit,
    usedHours: used,
    leftHours: Math.max(0, limit - used),
    started: c.quality.startedAt !== null,
    running: c.quality.running && !c.waitingForBrandon,
    waitingForBrandon: c.waitingForBrandon,
    usedUp: used >= limit,
    // Historical rule-9 counters: retained for compatibility, not a stop condition.
    halfHours: half,
    leftBeforeBuildDoneHours: c.quality.buildTeamDone ? null : Math.max(0, half - used),
    halfReached: !c.quality.buildTeamDone && used >= half,
    buildHoursByPhase: c.build.hoursByPhase,
    check: c.quality.check,
    minutesSinceStatus: c.lastStatusAt === null ? null : (now - Date.parse(c.lastStatusAt)) / 60000,
  };
}

// Owner-facing wording for both the clock and the status. The Dec 4, 2:25 PM MT
// decision in PROGRESS records Brandon's review point, not an automatic pause or extension.
export function formatQualityHours(r) {
  const state = !r.started ? 'not started'
    : r.waitingForBrandon ? 'standing: the build waits for Brandon'
    : r.running ? 'running: the quality team is working' : 'standing: the quality team is not working';
  const review = r.usedUp ? 'Graphics review due now.' : 'The graphics review is a checkpoint, not a deadline.';
  return `Quality hours: ${r.usedHours.toFixed(2)} used of ${r.limitHours}, ${r.leftHours.toFixed(2)} left until review. The clock is ${state}. ${review} Only Brandon can extend the review interval.`;
}

// Reads the Units table of kit/PROGRESS.md: the project's score is the lowest (rule 3).
export function scoresFromProgress(progressText) {
  const a = progressText.indexOf('\n## Units\n');
  if (a < 0) return { units: [], judged: [], lowest: null };
  const b = progressText.indexOf('\n## ', a + 1);
  const rows = progressText.slice(a, b < 0 ? undefined : b).split('\n').filter((l) => /^\| `/.test(l));
  const units = rows.map((l) => {
    const cells = l.split('|').slice(1, -1).map((x) => x.trim());
    const id = (/`([^`]+)`/.exec(cells[0]) || [])[1];
    const m = /^(\d+(?:\.\d+)?)\b/.exec(cells[3] || '');
    return { id, state: cells[1], score: m ? Number(m[1]) : null, scoreText: cells[3] || '' };
  });
  const judged = units.filter((u) => u.score !== null);
  const lowest = judged.length ? judged.reduce((x, y) => (y.score < x.score ? y : x)) : null;
  return { units, judged, lowest };
}
