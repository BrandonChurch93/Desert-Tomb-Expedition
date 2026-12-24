/**
 * The Entry Ramp's browser-backed runs (tools/ramp-three-emu.mjs, tools/ramp-keys-page.mjs, and the climb back out
 * in the escape by three ways, tools/ramp-climb-out.mjs) are kept so that another helper can run them again. They need a browser, so they are not run here; this test keeps what can be
 * checked without one: they parse, they lean on nothing outside tools/lib, their stone and torch places are the
 * ramp's own, and the whole way with nothing set never puts the walker anywhere, sets no number and asks for no section.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RAMP_TRAP_STONE, RAMP_WALL_TORCHES } from '../src/world/ramp/spec';

const ROOT = join(import.meta.dirname, '..');
const SCRIPTS = ['tools/ramp-three-emu.mjs', 'tools/ramp-keys-page.mjs'];
const CLIMB_OUT = 'tools/ramp-climb-out.mjs';
const KEPT = [...SCRIPTS, CLIMB_OUT];
const text = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const node = (args) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 60000 });

describe("the Entry Ramp's browser-backed runs are kept for another helper", () => {
  it.each(KEPT)('%s parses', (rel) => {
    const r = node(['--check', rel]);
    expect(r.status, r.stderr).toBe(0);
  });

  it.each(KEPT)("%s leans only on node's own modules and tools/lib, and writes only under out/work", (rel) => {
    const from = [...text(rel).matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    expect(from.length).toBeGreaterThan(2);
    for (const f of from) expect(f.startsWith('node:') || f.startsWith('./lib/'), f).toBe(true);
    expect(text(rel)).toContain("'out', 'work', 'ramp-three'");
    expect(text(rel)).not.toMatch(/screenshot\(/);
  });

  it.each(SCRIPTS)("%s stands at the ramp's own stone and wall torches", (rel) => {
    const t = text(rel);
    const stone = /const STONE = \{ centre: \[([^\]]+)\], size: \[([^\]]+)\] \};/.exec(t);
    expect(stone).not.toBeNull();
    const nums = (s) => s.split(',').map(Number);
    nums(stone[1]).forEach((v, i) => expect(v).toBeCloseTo(RAMP_TRAP_STONE.centre[i], 3));
    nums(stone[2]).forEach((v, i) => expect(v).toBeCloseTo(RAMP_TRAP_STONE.size[i], 3));
    const fires = /const TORCH_FIRE = \[(.+)\];/.exec(t);
    expect(fires).not.toBeNull();
    const got = JSON.parse(`[${fires[1]}]`);
    expect(got.length).toBe(RAMP_WALL_TORCHES.length);
    got.forEach((p, i) => p.forEach((v, k) => expect(v).toBeCloseTo(RAMP_WALL_TORCHES[i].firePoint[k], 3)));
  });

  it('the whole way with nothing set puts the walker nowhere, sets no number and asks for no section', () => {
    const t = text('tools/ramp-three-emu.mjs');
    const a = t.indexOf('\nif (WHOLE) {');
    const b = t.indexOf('\ntry {', a);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    const whole = t.slice(a, b);
    expect(whole.length).toBeGreaterThan(4000);
    // the two ways of setting are shut for the run: a call of either throws and is counted
    expect(whole).toMatch(/e\.place = async \(\) => \{ forbidden \+= 1; throw/);
    expect(whole).toMatch(/e\.mech = async \(\) => \{ forbidden \+= 1; throw/);
    for (const call of [/\bput\(/, /e\.place\(/, /e\.mech\(/, /ensureDeferredForZ/, /waitForDeferredLoads/, /sessionPlace\(/, /sessionMechanisms\(/, /keyboard\./]) expect(whole, String(call)).not.toMatch(call);
    expect(whole).toContain('process.exit(out.wholeOk ? 0 : 1);');
  });

  it('a whole way is run alone, one input a session: any other asking is refused before a browser is opened', () => {
    for (const asked of ['whole:both', 'whole:controller,hand']) {
      const r = node(['tools/ramp-three-emu.mjs', 'refused', asked]);
      expect(r.status, asked).toBe(2);
      expect(r.stderr).toContain('a whole way is run alone');
    }
  });

  it('the climb back out (Ruling 538ua): the way is asked for by name, and nothing is set once the climb begins', () => {
    const r = node([CLIMB_OUT, 'refused', 'both']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('say the way');
    const t = text(CLIMB_OUT);
    const a = t.indexOf('// ---- the climb, by the way alone: nothing set from here on');
    expect(a).toBeGreaterThan(0);
    const climb = t.slice(a);
    expect(climb.length).toBeGreaterThan(2000);
    for (const call of [/\bput\(/, /e\.place\(/, /e\.mech\(/, /ensureDeferredForZ/, /sessionPlace/, /sessionMechanisms/, /sessionTestStart/]) expect(climb, String(call)).not.toMatch(call);
    // the keys way: the session is left and the clock given back before the climb, and only then
    const seed = t.slice(0, a);
    expect(seed).toMatch(/if \(WAY_BY === 'keys'\) await e\.exit\(\);/);
    expect(seed).toMatch(/await call\('sessionTestRelease'\)/);
    expect(seed.indexOf("await e.exit()")).toBeLessThan(seed.indexOf("call('sessionTestRelease')"));
  });

  it('the climb back out (job 494xd): each lift try is recorded, and a try told to wait is followed by a wait for gallery_kings_far that only reads', () => {
    const t = text(CLIMB_OUT);
    const a = t.indexOf('let s = await state(); let tries = 0;');
    const b = t.indexOf('const okPut2 = ', a);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    const liftPart = t.slice(a, b);
    // the tries are recorded, try by try, into the record and into a row of the report
    expect(liftPart).toContain('liftTries.push({ try: tries + 1, tick: s.tick,');
    expect(liftPart).toContain('out.liftTries = liftTries;');
    expect(liftPart).toContain("row('the mask lift, try by try");
    expect(liftPart).toMatch(/for \(; tries < 40 && !s\.escape; tries\+\+\) \{/); // the most tries stays 40
    // the wait: begun only by a try that was told to wait, it reads the two groups of the escape's gate and is bounded
    const w0 = liftPart.indexOf('// ---- the wait for the escape gate: read only');
    const w1 = liftPart.indexOf('// ---- the wait ends', w0);
    expect(w0).toBeGreaterThan(0);
    expect(w1).toBeGreaterThan(w0);
    const wait = liftPart.slice(w0, w1);
    expect(wait).toContain("includes('lift_mask_waiting')");
    expect(wait).toContain("call('deferredLoadStatus')");
    expect(wait).toContain("'gallery_kings_far'");
    expect(wait).toContain("'escape'");
    expect(wait).toContain('LIFT_WAIT_S * 1000');
    for (const set of [/e\.mech\(/, /e\.place\(/, /\bput\(/, /ensureDeferredForZ/, /waitForDeferredLoads/, /sessionPlace/, /sessionMechanisms/, /triggerGroupById/]) expect(wait, String(set)).not.toMatch(set);
    expect(liftPart).toContain('out.liftWait = liftWait;');
    expect(t).toMatch(/const LIFT_WAIT_S = Number\(process\.env\.RAMP_LIFT_WAIT_S \|\| \d+\);/);
    expect(t).toContain('//   RAMP_LIFT_WAIT_S=');
  });

  it('the climb back out (job 494xp): RAMP_LIFT_ONLY=1 stops the run after the lift, before the walker is put at the hall doorway', () => {
    const t = text(CLIMB_OUT);
    expect(t).toContain("const LIFT_ONLY = process.env.RAMP_LIFT_ONLY === '1';");
    expect(t).toContain('//   RAMP_LIFT_ONLY=1');
    const lifted = t.indexOf('out.liftTries = liftTries; out.liftWait = liftWait;');
    const stop = t.indexOf('  if (LIFT_ONLY) row(', lifted);
    const put2 = t.indexOf('const okPut2 = ', lifted);
    const climb = t.indexOf('// ---- the climb, by the way alone: nothing set from here on', lifted);
    const shut = t.indexOf('\n  } // ---- RAMP_LIFT_ONLY: the climb is left out to here', climb);
    const errors = t.indexOf('out.pageErrors = ', climb);
    expect(lifted).toBeGreaterThan(0);
    // the stop comes after the lift is recorded and before anything of the start or the climb; the page errors are still told
    expect(stop).toBeGreaterThan(lifted);
    expect(put2).toBeGreaterThan(stop);
    expect(climb).toBeGreaterThan(put2);
    expect(shut).toBeGreaterThan(climb);
    expect(errors).toBeGreaterThan(shut);
    const line = t.slice(stop, t.indexOf('\n', stop));
    expect(line.endsWith(' else {')).toBe(true);
    // it passes only if the hand itself lifted the mask, never by the patch
    expect(line).toContain("liftTries.some((x) => x.actions.includes('lift_mask'))");
    expect(line).toContain("s.mask === 'main_hand'");
    for (const set of [/e\.mech\(/, /e\.place\(/, /\bput\(/, /sessionPlace/, /sessionMechanisms/]) expect(line, String(set)).not.toMatch(set);
  });
});
