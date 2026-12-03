// Work that can outrun work.stepMinutes runs in chunks that can be picked up again, with a log.
// A job is a list of named units. Each finished unit is written to the job's progress file at once;
// a run that nears the step length stops cleanly, and the same command run again goes on from where it stopped.
import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { writeJson, mountainTime } from './record.mjs';

export function openJob({ file, log, key, stepMinutes, fresh = false }) {
  mkdirSync(dirname(file), { recursive: true });
  let state = { key, units: {} };
  if (!fresh && existsSync(file)) {
    try { const old = JSON.parse(readFileSync(file, 'utf8')); if (old.key === key) state = old; } catch { /* a broken file starts the job again */ }
  }
  const started = Number(process.hrtime.bigint()) / 1e9;
  const say = (line) => { const l = `[${mountainTime()}] ${line}`; console.log(line); appendFileSync(log, l + '\n'); };
  say(`job ${key.slice(0, 16)}: ${Object.keys(state.units).length} unit(s) already done; step length ${stepMinutes} min`);
  return {
    say,
    done: (name) => name in state.units,
    get: (name) => state.units[name],
    all: () => state.units,
    /** True while there is time left in this step for a unit of about `seconds`. */
    timeFor(seconds = 0) { const used = Number(process.hrtime.bigint()) / 1e9 - started; return used + seconds < stepMinutes * 60 * 0.92; },
    /** Runs a unit unless it is done. Returns its result, or undefined if the step has no time left for it. */
    async unit(name, seconds, fn) {
      if (name in state.units) return state.units[name];
      // a unit longer than a whole step still runs, as the only unit of its step
      if (!this.timeFor(seconds) && this.ran > 0) { this.stopped = true; return undefined; }
      this.ran++;
      const t0 = Number(process.hrtime.bigint()) / 1e9;
      const result = await fn();
      const took = Number(process.hrtime.bigint()) / 1e9 - t0;
      state.units[name] = { ...result, unitSeconds: Math.round(took * 100) / 100 };
      writeJson(file, state);
      say(`done ${name} in ${took.toFixed(1)} s`);
      return state.units[name];
    },
    stopped: false,
    ran: 0,
  };
}
