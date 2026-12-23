/**
 * Pin tests for Job 494tf: tools/test-escape-unbroken-three-modes.mjs
 *
 * Verifies the three-mode unbroken escape runner script (desktop keys,
 * software-headset controllers, software-headset tracked hands) keeps its
 * 15-waypoint Burial-to-Canyon-Mouth route, fixed 4-tick cadence, and zero
 * post-lift place/mech patch invariants without touching world/ or sound/cues.json.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const SCRIPT_PATH = resolve(process.cwd(), 'tools/test-escape-unbroken-three-modes.mjs');

const EXPECTED_WAYPOINTS = [
  'burial_exit_start',
  'burial_door_approach',
  'burial_threshold_clear',
  'gallery_dodge_west',
  'gallery_past_rubble',
  'gallery_east_gap',
  'gallery_south_exit',
  'keyroom_exit',
  'bridge_south_entry',
  'bridge_north_exit',
  'hall_north_exit',
  'entry_ramp_exit',
  'outer_court',
  'outer_passage',
  'canyon_mouth_finish',
];

describe('tools/test-escape-unbroken-three-modes.mjs (Job 494tf)', () => {
  it('exists and passes node --check syntax validation', () => {
    expect(existsSync(SCRIPT_PATH)).toBe(true);
    expect(() => execFileSync(process.execPath, ['--check', SCRIPT_PATH], { stdio: 'pipe' })).not.toThrow();
  });

  it('defines all 15 unbroken escape waypoints from Burial Chamber to Canyon Mouth', () => {
    const src = readFileSync(SCRIPT_PATH, 'utf8');
    const names = [...src.matchAll(/\{\s*name:\s*'([^']+)'/g)].map((m) => m[1]);
    expect(names).toEqual(EXPECTED_WAYPOINTS);
    expect(names.length).toBe(15);
  });

  it('supports desktop, controller, hand, and all modes with 4-tick cadence and zero post-lift patches', () => {
    const src = readFileSync(SCRIPT_PATH, 'utf8');
    expect(src).toContain('async function runDesktopKeys()');
    expect(src).toContain('async function runControllers()');
    expect(src).toContain('async function runTrackedHands()');
    expect(src).toContain("MODE === 'all' || MODE === 'desktop'");
    expect(src).toContain("MODE === 'all' || MODE === 'controller'");
    expect(src).toContain("MODE === 'all' || MODE === 'hand'");
    expect(src).toContain('e.step(4, 4)');
    expect(src).toContain('stepLiveTicks(sim, colliders, nums,');
    expect(src).toContain('placeCallsAfterLift === 0 && mechCallsAfterLift === 0');
  });

  it('does not write to world/ or sound/cues.json', () => {
    const src = readFileSync(SCRIPT_PATH, 'utf8');
    expect(src).not.toMatch(/writeFileSync\([^)]*(?:world\/|sound\/cues\.json)/);
  });
});
