// The tracked tool tools/camp-hand-play.mjs (lead's job 494st, Dec 22, 2026, 9:55 PM: "make ... a tracked test, or a
// tracked tool with a test that runs it, so it is in the repository and another helper can re-run it").
// Two parts.
// 1. Always, in node, no page: the tool is held to what it says of itself. It starts cold (it never places the
//    walker and never sets a mechanism), and the places and reaches written into it are the game's own.
// 2. On request only: the tool itself is run, on the built page, in the headset emulator (iwer, Quest 3 profile):
//      npm run build
//      CAMP_HAND_PLAY=swing npx vitest run src/world/camp/campHandPlayTool.test.ts
//      CAMP_HAND_PLAY=swing,controller,hand ...        (one run after the other, never two browsers at once)
//      CAMP_HAND_PLAY_RECORD=<dir>                     (each run's lines kept as <dir>/camp-hand-play-<mode>.txt)
//    It is not part of a plain `npx vitest run`: a run opens a browser and takes many minutes (see the note
//    reports/camp/candidate-camp-hand-play-tool-494st.md for the times measured).
// The emulator is not a headset: nothing here is a headset's number.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CAMP_CRATE_LIDS } from './campCrates';
import { CAMP_CRATE_BAR_TOUCH_M, CAMP_LAMP_TOUCH_M } from './campTouchUse';
import { CAMP_MAP_REST, CAMP_OIL_LAMP } from './spec';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TOOL = 'tools/camp-hand-play.mjs';
const source = readFileSync(new URL(`../../../${TOOL}`, import.meta.url), 'utf8');
/** The tool without its comments: what runs. */
const code = source.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');

const one = (name: string): number => {
  const m = source.match(new RegExp(`^const ${name} = (-?[\\d.]+);`, 'm'));
  if (!m) throw new Error(`${TOOL}: no line "const ${name} = <number>;"`);
  return Number(m[1]);
};
const three = (name: string): number[] => {
  const m = source.match(new RegExp(`^const ${name} = (\\[[^\\]]+\\]);`, 'm'));
  if (!m) throw new Error(`${TOOL}: no line "const ${name} = [..];"`);
  return JSON.parse(m[1]) as number[];
};

describe('tools/camp-hand-play.mjs is what it says it is', () => {
  it('starts cold: it never places the walker, never sets a mechanism and never seeds the session', () => {
    expect(code.length).toBeGreaterThan(10_000);
    expect(code).not.toMatch(/\.place\s*\(/);
    expect(code).not.toMatch(/\.mech\s*\(/);
    expect(code).not.toMatch(/sessionPlace|seed/i);
    expect(code).toMatch(/openEmulator\(/);
    expect(code).toMatch(/\.enter\(\)/);
  });

  it('its two touch reaches are the game\'s: the torch at the flame and the pry bar at a lid', () => {
    expect(one('LAMP_TOUCH_M')).toBe(CAMP_LAMP_TOUCH_M);
    expect(one('BAR_TOUCH_M')).toBe(CAMP_CRATE_BAR_TOUCH_M);
  });

  it('its flame and its map\'s place on the table are the game\'s', () => {
    expect(three('FLAME')).toEqual([...CAMP_OIL_LAMP.firePoint]);
    expect(three('MAP_REST')).toEqual([...CAMP_MAP_REST]);
  });

  it('its three crates are the three the game lets him lever, box for box', () => {
    const rows = [...source.matchAll(/^ {2}(\w+): \{ centre: (\[[^\]]+\]), size: (\[[^\]]+\]), turn: (-?[\d.]+) \* DEG,/gm)];
    const open = CAMP_CRATE_LIDS.filter((c) => !c.blocked);
    expect(rows.map((r) => r[1]).sort()).toEqual(open.map((c) => c.id).sort());
    for (const r of rows) {
      const lid = open.find((c) => c.id === r[1])!;
      const centre = JSON.parse(r[2]) as number[], size = JSON.parse(r[3]) as number[];
      for (let i = 0; i < 3; i++) {
        expect(Math.abs(centre[i] - lid.centre[i]), `${r[1]} centre ${i}`).toBeLessThan(0.0006); // the tool's are written to the millimetre
        expect(size[i], `${r[1]} size ${i}`).toBe(lid.size[i]);
      }
      expect((Number(r[4]) * Math.PI) / 180).toBeCloseTo(lid.turnYRad, 9);
    }
  });
});

const asked = (process.env.CAMP_HAND_PLAY ?? '').split(',').map((s) => s.trim()).filter(Boolean);
if (asked.length > 0) {
  describe('tools/camp-hand-play.mjs run on the built page in the headset emulator (asked for by CAMP_HAND_PLAY)', () => {
    for (const mode of asked) {
      it(`--mode ${mode}: exit 0, every check passes, 8 of 8 steps work`, async () => {
        const args = [TOOL, '--mode', mode];
        if (process.env.CAMP_HAND_PLAY_RECORD) args.push('--record', `${process.env.CAMP_HAND_PLAY_RECORD}/camp-hand-play-${mode}.txt`);
        const began = Date.now();
        const run = await new Promise<{ status: number | null; out: string }>((resolve, reject) => {
          const child = spawn(process.execPath, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
          let out = '';
          child.stdout.on('data', (d: Buffer) => { out += d.toString('utf8'); });
          child.stderr.on('data', (d: Buffer) => { out += d.toString('utf8'); });
          child.on('error', reject);
          child.on('close', (status) => resolve({ status, out }));
        });
        const lines = run.out.split('\n').filter((l) => l.startsWith('XRCAMP '));
        for (const l of lines) if (/^XRCAMP (\d\. |check FAIL|ERROR|tracked hands alone|ticks in all)/.test(l)) console.log(l.slice(0, 400));
        console.log(`CAMPHANDPLAY --mode ${mode}: exit ${run.status}, ${((Date.now() - began) / 1000).toFixed(1)} s, ${lines.length} lines`);
        expect(lines.filter((l) => l.includes('check FAIL') || l.startsWith('XRCAMP ERROR'))).toEqual([]);
        expect(lines.at(-1) ?? '').toMatch(/checks: (\d+) of \1 pass; .*: 8 of 8 work$/);
        expect(run.status).toBe(0);
      }, 120 * 60_000);
    }
  });
}
