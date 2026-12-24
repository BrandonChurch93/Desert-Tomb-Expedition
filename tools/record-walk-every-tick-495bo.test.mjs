// Order 495bo: the film recorder tells the scene of every tick. The page's `step` hands the walk's state to the
// scene once, at the end of a call (engine.ts, stepBlockoutAutopilot), so the recorder steps one tick a call. With
// longer calls, what the scene notes at a tick would hang on how the steps were cut and on what was drawn before
// (MEASURED 1:16 PM MST Dec 24 on the engine fix alone: 57 px, up to 17 of 255, between two pieces at tick 16,821
// that differed only in an earlier draw; a small scorpion of the Gallery stood in two places). No browser here.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const recorder = readFileSync(join(ROOT, 'tools/record-walk.mjs'), 'utf8');
const engine = readFileSync(join(ROOT, 'src/core/engine.ts'), 'utf8');

describe('Order 495bo: the film recorder steps the walk one tick a call', () => {
  it('every step of the walk goes through the one-tick helper', () => {
    expect(recorder).toContain('window.__DTE__.step(1)');
    expect(recorder).not.toMatch(/call\('step'/);
    expect(recorder).not.toMatch(/__DTE__\.step\((?!1\))/);
    const uses = recorder.match(/await stepTicks\(/g) ?? [];
    expect(uses.length).toBe(2); // the undrawn way to a tick, and the way from one frame to the next
  });

  it('the reason still holds: the page hands the walk to the scene once at the end of a step call', () => {
    const from = engine.indexOf('stepBlockoutAutopilot(ticks = 1): void {');
    expect(from).toBeGreaterThan(0);
    const to = engine.indexOf('\n  }\n', from);
    const body = engine.slice(from, to);
    expect((body.match(/this\.syncBlockoutVisuals\(\)/g) ?? []).length).toBe(1);
    expect(body.trimEnd().endsWith('this.syncBlockoutVisuals();')).toBe(true);
  });

  it('no wall clock decides a step', () => {
    const from = recorder.indexOf('const stepTicks =');
    const line = recorder.slice(from, recorder.indexOf('\n', from));
    expect(line).not.toMatch(/Date\.now|performance\.now|setTimeout/);
  });
});
