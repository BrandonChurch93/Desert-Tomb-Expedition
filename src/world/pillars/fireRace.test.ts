// The drawn fire race of the Hall of Pillars (area 4). kit/02-SUBJECT.md line 94: "Fire races round the whole room
// from the point of lighting"; world/layout.json area 4: "fire runs round the hall 6 s". Checked by code on the
// built unit: the flame cards' own instance sizes and the four trough lights, driven by a live press and live ticks.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildPillarsUnit } from './index';
import {
  PILLARS_FIRE_RACE, PILLARS_FIRE_RACE_LENGTH_M, PILLARS_LIGHTING, PILLARS_SCONCES,
  pillarsFireRaceAlong, pillarsFireRaceBurn, pillarsFireRaceReached,
} from './spec';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildLayoutColliders } from '../../scenes/colliders';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const n = liveNumbers(config);

/** Height of flame card `i` as it stands in the mesh now (the y size of its instance matrix). */
function cardHeights(unit: ReturnType<typeof buildPillarsUnit>, name: string): number[] {
  const mesh = unit.group.getObjectByName(name) as THREE.InstancedMesh;
  const mat = new THREE.Matrix4(); const col = new THREE.Vector3();
  const out: number[] = [];
  for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, mat); out.push(col.setFromMatrixColumn(mat, 1).length()); }
  return out;
}
function cardPlaces(unit: ReturnType<typeof buildPillarsUnit>): Array<{ x: number; z: number }> {
  // every flame at full size, to read where each card's foot stands
  const mesh = unit.group.getObjectByName('pillars_flames_core') as THREE.InstancedMesh;
  const mat = new THREE.Matrix4(); const p = new THREE.Vector3();
  const out: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, mat); p.setFromMatrixPosition(mat); out.push({ x: p.x, z: p.z }); }
  return out;
}

describe('Hall of Pillars: the path of the fire race (spec)', () => {
  it('runs 49.65 m: down the left trough, across the far end, back up the right trough', () => {
    expect(PILLARS_FIRE_RACE_LENGTH_M).toBeCloseTo(22.2 + 5.1 + 22.35, 6);
    expect(pillarsFireRaceAlong(-2.55, PILLARS_FIRE_RACE.leftStartZ)).toBe(0);
    expect(pillarsFireRaceAlong(-2.55, PILLARS_FIRE_RACE.leftEndZ)).toBeCloseTo(22.2 / 49.65, 6);
    expect(pillarsFireRaceAlong(2.55, PILLARS_FIRE_RACE.rightStartZ)).toBeCloseTo(27.3 / 49.65, 6);
    expect(pillarsFireRaceAlong(2.55, PILLARS_FIRE_RACE.rightEndZ)).toBeCloseTo(1, 6);
    // further along the run is always later: left side by falling z, right side by rising z
    expect(pillarsFireRaceAlong(-2.55, -40)).toBeGreaterThan(pillarsFireRaceAlong(-2.55, -35));
    expect(pillarsFireRaceAlong(2.55, -35)).toBeGreaterThan(pillarsFireRaceAlong(2.55, -45));
    expect(pillarsFireRaceAlong(2.55, -51)).toBeGreaterThan(pillarsFireRaceAlong(-2.55, -51));
  });
  it('nothing burns at progress 0, all burns at progress 1, and a flame only grows', () => {
    for (const along of [0, 0.01, 0.3, 0.447, 0.55, 0.9, 1]) {
      expect(pillarsFireRaceBurn(0, along)).toBe(0);
      expect(pillarsFireRaceBurn(1, along)).toBe(1);
      let last = 0;
      for (let p = 0; p <= 1.0001; p += 0.01) {
        const b = pillarsFireRaceBurn(p, along);
        expect(b).toBeGreaterThanOrEqual(last); last = b;
      }
    }
    expect(pillarsFireRaceReached(0.2, -2.55, -32)).toBe(true);
    expect(pillarsFireRaceReached(0.2, 2.55, -32)).toBe(false);
  });
});

describe('Hall of Pillars: the fire race as drawn by the built unit', () => {
  it('the race never shows or hides a light: only lighting the troughs does, as before the race was drawn', () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, blenderAssets: false });
    const shown = (): number => unit.lights.filter((l) => l.visible).length;
    try {
      unit.update(0);
      expect(shown()).toBe(1); // the roof hole's light
      unit.setTroughsLit(true); unit.setTroughFireProgress(0); unit.update(0.1);
      expect(shown()).toBe(5);
      for (let p = 0; p <= 1.0001; p += 0.02) {
        unit.setTroughFireProgress(p); unit.update(0.1 + p * 6);
        expect(shown()).toBe(5);
      }
      unit.setTroughsLit(false); unit.update(7);
      expect(shown()).toBe(1);
    } finally { unit.dispose(); }
  });
  it('a unit never told the progress draws every fire (staged views and the old calls keep their look)', () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: false });
    try {
      unit.update(0.5);
      expect(Math.min(...unit.getTroughFireDrawn().flames)).toBe(1);
      expect(Math.min(...cardHeights(unit, 'pillars_flames_core'))).toBeGreaterThan(0.2);
      for (const l of unit.lights.slice(1)) { expect(l.visible).toBe(true); expect(l.intensity).toBeGreaterThan(2); }
    } finally { unit.dispose(); }
  });
  it('unlit troughs draw no fire whatever the progress', () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, blenderAssets: false });
    try {
      unit.setTroughFireProgress(0.5); unit.update(0.5);
      expect(Math.max(...unit.getTroughFireDrawn().flames)).toBe(0);
      expect(unit.group.getObjectByName('pillars_flames_core')!.visible).toBe(false);
      for (const l of unit.lights.slice(1)) { expect(l.visible).toBe(false); expect(l.intensity).toBe(0); }
    } finally { unit.dispose(); }
  });
  it('a live press lights the left trough and the drawn fire runs round the hall in 6 s', () => {
    const sim = new WalkSimulation(config.seed);
    const colliders = buildLayoutColliders();
    const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    sim.runScript(full.slice(0, full.findIndex((c) => c.targetStateId === 'pillars_entry') + 1));
    const m = sim.state.mechanisms;
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, blenderAssets: false });
    try {
      // the same two lines as src/scenes/blockoutCore.ts (area 4), then the frame's update
      const draw = (t: number): void => {
        unit.setTroughsLit(m.pillarsOilLit); unit.setTroughFireProgress(m.pillarsOilFireProgress); unit.update(t);
      };
      const full1 = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: false });
      full1.update(0); const places = cardPlaces(full1); full1.dispose();
      const count = places.length;
      expect(count).toBeGreaterThan(20);

      draw(0);
      expect(unit.group.getObjectByName('pillars_flames_core')!.visible).toBe(false);

      expect(interactLive(sim, n).action).toBe('light_pillars_oil');
      // first time (s) each card and each light is drawn with some size
      const firstCard: number[] = new Array(count).fill(-1);
      const firstLight: number[] = [-1, -1, -1, -1];
      let lastStanding = 0;
      const idle = { forward: 0, right: 0, turn: 0, run: false };
      for (let tick = 0; tick <= 6.2 * n.tickHz; tick++) {
        const t = tick / n.tickHz;
        draw(t);
        const core = cardHeights(unit, 'pillars_flames_core');
        const outer = cardHeights(unit, 'pillars_flames_outer');
        let standing = 0;
        for (let i = 0; i < count; i++) {
          expect(core[i]! > 0).toBe(outer[i]! > 0);
          if (core[i]! > 0) { standing += 1; if (firstCard[i]! < 0) firstCard[i] = t; }
        }
        expect(standing).toBeGreaterThanOrEqual(lastStanding); // no flame goes out again
        lastStanding = standing;
        unit.lights.slice(1).forEach((l, i) => {
          expect(l.visible).toBe(true); // shown from the press on; without strength until the fire reaches it
          if (l.intensity > 0 && firstLight[i]! < 0) firstLight[i] = t;
        });
        stepLiveTicks(sim, colliders, n, idle, 1);
      }
      expect(m.pillarsOilFireProgress).toBe(1);
      expect(lastStanding).toBe(count);
      expect(Math.min(...unit.getTroughFireDrawn().flames)).toBe(1);

      // each card stands up when the fire has run the path to it: 6 s over 49.65 m (and the 4 percent rise)
      const expected = (x: number, z: number): number => (6 * pillarsFireRaceAlong(x, z)) / (1 + PILLARS_FIRE_RACE.riseShare);
      for (let i = 0; i < count; i++) {
        expect(firstCard[i]).toBeGreaterThanOrEqual(0);
        expect(Math.abs(firstCard[i]! - expected(places[i]!.x, places[i]!.z))).toBeLessThan(0.06);
      }
      // order on the troughs: left side from the entry to the far door, then the right side from the far door back
      const trough = places.map((p, i) => ({ ...p, t: firstCard[i]! })).filter((p) => Math.abs(Math.abs(p.x) - 2.55) < 0.1);
      const left = trough.filter((p) => p.x < 0).sort((a, b) => b.z - a.z);
      const right = trough.filter((p) => p.x > 0).sort((a, b) => a.z - b.z);
      expect(left.length).toBeGreaterThan(8); expect(right.length).toBeGreaterThan(8);
      for (let i = 1; i < left.length; i++) expect(left[i]!.t).toBeGreaterThanOrEqual(left[i - 1]!.t);
      for (let i = 1; i < right.length; i++) expect(right[i]!.t).toBeGreaterThanOrEqual(right[i - 1]!.t);
      expect(left[0]!.t).toBeLessThan(0.2);                       // by the walker at once
      expect(left[left.length - 1]!.t).toBeLessThan(right[0]!.t); // the left trough burns whole before the right starts
      expect(right[right.length - 1]!.t).toBeGreaterThan(5.4);    // the entry end of the right trough is last
      expect(right[right.length - 1]!.t).toBeLessThan(6.0);
      // the wall sconces come on as the fire passes them
      expect(places.filter((p) => Math.abs(p.x) > 4).length).toBe(PILLARS_SCONCES.length);

      // the four trough lights in the order of the run: left near, left far bowl, right far bowl, right near
      const ids = PILLARS_LIGHTING.troughFireLights.map((l) => l.id);
      expect(ids).toEqual(['trough_light_left_near', 'trough_light_left_far', 'trough_light_right_near', 'trough_light_right_far']);
      const [ln, lf, rn, rf] = firstLight as [number, number, number, number];
      expect(ln).toBeGreaterThan(0.4); expect(ln).toBeLessThan(lf);
      expect(lf).toBeLessThan(rf); expect(rf).toBeLessThan(rn); expect(rn).toBeLessThan(6.0);
      PILLARS_LIGHTING.troughFireLights.forEach((l, i) => {
        expect(Math.abs(firstLight[i]! - expected(l.pos[0], l.pos[2]))).toBeLessThan(0.06);
      });
    } finally { unit.dispose(); }
  });
});
