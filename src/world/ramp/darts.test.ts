// The darts of the Entry Ramp's wall trap, drawn flying: where each one is at a time, read by code.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildRampUnit } from './index';
import { RAMP_DARTS_PART_ID } from './darts';
import {
  RAMP_BOUNDS,
  RAMP_DARTS,
  RAMP_DART_AIM_OFFSET_M,
  RAMP_DART_EMBED_M,
  RAMP_DART_HOLES,
  RAMP_DART_LENGTH_M,
  RAMP_DART_SPEED_MPS,
  RAMP_TRAP_REARM_WAIT_S,
  RAMP_TRAP_STONE,
  rampDartHoleCentre,
  rampDartPose,
  rampFloorY,
} from './spec';
import { isPartStandIn } from '../../parts/register';

const layout = JSON.parse(readFileSync('world/layout.json', 'utf8')) as unknown;
const config = JSON.parse(readFileSync('config/showcase.json', 'utf8')) as { walk: { runSpeedMps: number } };

function findByName(node: unknown, name: string): { centre: number[]; size: number[] } | null {
  if (Array.isArray(node)) {
    for (const v of node) {
      const hit = findByName(v, name);
      if (hit) return hit;
    }
  } else if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>;
    if (o.name === name && Array.isArray(o.centre)) return o as unknown as { centre: number[]; size: number[] };
    for (const v of Object.values(o)) {
      const hit = findByName(v, name);
      if (hit) return hit;
    }
  }
  return null;
}

describe('the ramp darts', () => {
  it('the hole rows are the rows of world/layout.json, and the holes are where the unit draws its hole row', () => {
    const left = findByName(layout, 'Dart hole row, left wall')!;
    const right = findByName(layout, 'Dart hole row, right wall')!;
    expect([...RAMP_DART_HOLES.leftCentre]).toEqual(left.centre);
    expect([...RAMP_DART_HOLES.rightCentre]).toEqual(right.centre);
    expect(RAMP_DART_HOLES.rowLength).toBe(left.size[2]);

    // The hole row in code (`ramp_dart_holes`) is gone (Ruling 538rp, 494rz); the holes drawn are the made ramp's.
    // The end holes' rims lie inside the layout's row on both walls: along the slope and across its height.
    const r = RAMP_DART_HOLES.holeDiameter / 2;
    expect(RAMP_DART_HOLES.holeDiameter).toBeLessThanOrEqual(left.size[1]);
    for (const [side, row] of [['left', left], ['right', right]] as const) {
      const first = rampDartHoleCentre(side, 0);
      const last = rampDartHoleCentre(side, RAMP_DART_HOLES.holeCountPerWall - 1);
      const span = Math.hypot(last[1] - first[1], last[2] - first[2]);
      expect(span + 2 * r).toBeLessThanOrEqual(row.size[2]);
      expect(span + 2 * r).toBeGreaterThan(row.size[2] - 0.5);
      // the row is centred on the layout's row
      expect((first[1] + last[1]) / 2).toBeCloseTo(row.centre[1], 6);
      expect((first[2] + last[2]) / 2).toBeCloseTo(row.centre[2], 6);
      expect(first[0]).toBe(row.centre[0]);
    }
    const unit = buildRampUnit({ tier: 'rough', initialFiresLit: [false, false, false, false] });
    try {
      expect(unit.meshes.map((m) => m.name)).not.toContain('ramp_dart_holes');
    } finally {
      unit.dispose();
    }
  });

  it('one dart for each hole: 7 from each wall, each leaving its own hole and striking the wall across, beside the facing hole', () => {
    expect(RAMP_DARTS.length).toBe(2 * RAMP_DART_HOLES.holeCountPerWall);
    expect(RAMP_DARTS.filter((d) => d.side === 'left').length).toBe(7);
    for (const d of RAMP_DARTS) {
      const dir = d.side === 'left' ? 1 : -1;
      expect(d.hole[0]).toBe(dir * -2.24);
      // 1.4 m above the sloped floor, within the 0.14 m height of the layout's row.
      expect(Math.abs(d.hole[1] - rampFloorY(d.hole[2]) - 1.4)).toBeLessThan(0.07);
      // At rest: the head 0.04 m into the far wall's face, the rest of the dart in the corridor.
      const head = d.struck[0] + dir * (RAMP_DART_LENGTH_M / 2);
      expect(head).toBeCloseTo(dir * (RAMP_BOUNDS.halfWidth + RAMP_DART_EMBED_M), 9);
      expect(Math.abs(d.struck[0] - dir * (RAMP_DART_LENGTH_M / 2))).toBeLessThan(RAMP_BOUNDS.halfWidth);
      // Beside the facing hole, not in it.
      const facing = rampDartHoleCentre(d.side === 'left' ? 'right' : 'left', d.index % RAMP_DART_HOLES.holeCountPerWall);
      const off = Math.hypot(d.struck[1] - facing[1], d.struck[2] - facing[2]);
      expect(off).toBeCloseTo(RAMP_DART_AIM_OFFSET_M, 9);
      expect(off).toBeGreaterThan(RAMP_DART_HOLES.holeDiameter / 2);
      // The head points along the flight: +x from the left wall, -x from the right.
      expect(Math.sign(Math.sin(d.yaw))).toBe(dir);
      expect(Math.abs(Math.cos(d.yaw))).toBeLessThan(0.03);
      expect(d.flightS).toBeCloseTo(Math.hypot(d.struck[0] - d.hole[0], d.struck[1] - d.hole[1], d.struck[2] - d.hole[2]) / RAMP_DART_SPEED_MPS, 12);
      expect(d.flightS).toBeGreaterThan(0.3);
      expect(d.flightS).toBeLessThan(0.45);
    }
    // The rows are centred on the raised stone along the ramp (world/layout.json: "the row is centred on the raised stone").
    const zs = RAMP_DARTS.map((d) => d.hole[2]);
    expect(Math.min(...zs)).toBeLessThan(RAMP_TRAP_STONE.centre[2] - RAMP_TRAP_STONE.size[2] / 2);
    expect(Math.max(...zs)).toBeGreaterThan(RAMP_TRAP_STONE.centre[2] + RAMP_TRAP_STONE.size[2] / 2);
  });

  it('the pose: nothing before the trap fires, a straight flight at the dart speed, then at rest for good; same time, same pose', () => {
    for (const d of RAMP_DARTS) {
      expect(rampDartPose(d, 50, null).visible).toBe(false);
      expect(rampDartPose(d, 9.99, 10).visible).toBe(false);
      const start = rampDartPose(d, 10, 10);
      expect(start.visible).toBe(true);
      expect([start.x, start.y, start.z]).toEqual([...d.hole]);
      const a = rampDartPose(d, 10.1, 10);
      const b = rampDartPose(d, 10.2, 10);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.1).toBeCloseTo(RAMP_DART_SPEED_MPS, 6);
      expect(Math.abs(a.x)).toBeLessThan(RAMP_BOUNDS.halfWidth);
      expect(rampDartPose(d, 10.1, 10)).toEqual(a);
      for (const t of [10 + d.flightS, 10.5, 12, 1e6]) {
        const rest = rampDartPose(d, t, 10);
        expect(rest.visible).toBe(true);
        expect(rest.progress).toBe(1);
        expect(rest.x).toBeCloseTo(d.struck[0], 9);
        expect(rest.y).toBeCloseTo(d.struck[1], 9);
        expect(rest.z).toBeCloseTo(d.struck[2], 9);
      }
    }
    // Two darts from facing holes never share a point: at mid-corridor they are the aim offset apart along the slope.
    const n = RAMP_DART_HOLES.holeCountPerWall;
    for (let i = 0; i < n; i++) {
      const l = RAMP_DARTS[i]!;
      const r = RAMP_DARTS[n + i]!;
      let nearest = Infinity;
      for (let k = 0; k <= 200; k++) {
        const t = (k / 200) * 0.5;
        const pl = rampDartPose(l, t, 0);
        const pr = rampDartPose(r, t, 0);
        nearest = Math.min(nearest, Math.hypot(pl.x - pr.x, pl.y - pr.y, pl.z - pr.z));
      }
      expect(nearest).toBeGreaterThan(0.08);
    }
  });

  it('every dart has struck before the trap is ready again, and the wait is shorter than the fastest way back to the stone', () => {
    for (const d of RAMP_DARTS) expect(d.flightS).toBeLessThan(RAMP_TRAP_REARM_WAIT_S);
    // Set-back point [0, 0, 0] (world/layout.json, Area 3 obstacle_start) to the stone's near edge, at a run.
    const nearEdgeZ = RAMP_TRAP_STONE.centre[2] + RAMP_TRAP_STONE.size[2] / 2;
    expect(Math.abs(nearEdgeZ) / config.walk.runSpeedMps).toBeGreaterThan(RAMP_TRAP_REARM_WAIT_S + 0.5);
  });

  it('the unit keeps the time of firing it is given and clears it; the part row is built, not a stand-in', () => {
    const unit = buildRampUnit({ tier: 'rough', initialFiresLit: [false, false, false, false] });
    try {
      expect(unit.getDartsFiredAt()).toBe(null);
      unit.update(5);
      unit.setDartsFired(5);
      expect(unit.getDartsFiredAt()).toBe(5);
      unit.update(9);
      unit.setDartsFired(5);
      expect(unit.getDartsFiredAt()).toBe(5);
      unit.setDartsFired(null);
      expect(unit.getDartsFiredAt()).toBe(null);
      unit.setDartsFired(-1e6);
      expect(unit.getDartsFiredAt()).toBe(-1e6);
    } finally {
      unit.dispose();
    }
    expect(RAMP_DARTS_PART_ID).toBe('ramp.darts');
    expect(isPartStandIn(RAMP_DARTS_PART_ID)).toBe(false);
  });
});
