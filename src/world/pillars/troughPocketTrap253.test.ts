import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildLayoutColliders,
  escapeCeilingChunkColliders,
  resolveHorizontalCollision,
  syncEscapeFallenColumnColliders,
} from '../../scenes/colliders';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';

const cfg = JSON.parse(readFileSync('./config/showcase.json', 'utf8'));
const nums = liveNumbers(cfg);
const BODY_R = nums.bodyWidthM * 0.5;
const EYE_H = nums.eyeHeightM;
const FLOOR_Y = -3.5;

function placeInPillars(sim: WalkSimulation, x: number, z: number, yaw = 0, escapeActive = false): void {
  sim.state.areaId = '4';
  sim.state.walker.x = x;
  sim.state.walker.y = FLOOR_Y;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = FLOOR_Y + EYE_H;
  sim.state.walker.yaw = yaw;
  sim.state.walker.pitch = 0;
  sim.state.mechanisms.pillarsOilLit = true;
  sim.state.mechanisms.pillarsOilFireProgress = 1;
  if (escapeActive) {
    sim.state.mechanisms.escapeActive = true;
    sim.state.mechanisms.escapePillarsFallen = 3;
    sim.state.mechanisms.pillarsFarDoorOpenProgress = 1;
    sim.state.mechanisms.sunBeamHitsSeal = true;
  }
}

describe('Order 253: Hall of Pillars oil-trough end pockets cannot trap the player', () => {
  const endApproaches: ReadonlyArray<{
    readonly label: string;
    readonly startX: number;
    readonly startZ: number;
    readonly yaw: number;
    readonly forward: number;
    readonly right: number;
    readonly side: 'right' | 'left';
  }> = [
    // Right far (sun-door end): try strafing +X and diagonally +X/-Z into the pocket behind the right trough
    { label: 'right far straight +X', startX: 1.4, startZ: -52.5, yaw: 0, forward: 0, right: 1, side: 'right' },
    { label: 'right far diagonal +X/-Z', startX: 1.4, startZ: -51.8, yaw: 0, forward: 1, right: 1, side: 'right' },
    { label: 'right far diagonal +X/+Z', startX: 1.4, startZ: -52.6, yaw: 0, forward: -1, right: 1, side: 'right' },
    // Left far (sun-door end): mirrored approaches
    { label: 'left far straight -X', startX: -1.4, startZ: -52.5, yaw: 0, forward: 0, right: -1, side: 'left' },
    { label: 'left far diagonal -X/-Z', startX: -1.4, startZ: -51.8, yaw: 0, forward: 1, right: -1, side: 'left' },
    { label: 'left far diagonal -X/+Z', startX: -1.4, startZ: -52.6, yaw: 0, forward: -1, right: -1, side: 'left' },
    // Right near (entry-door end): try entering behind right trough at z=-28.6
    { label: 'right near straight +X', startX: 1.4, startZ: -28.6, yaw: 0, forward: 0, right: 1, side: 'right' },
    { label: 'right near diagonal +X/+Z', startX: 1.4, startZ: -29.3, yaw: 0, forward: -1, right: 1, side: 'right' },
    { label: 'right near diagonal +X/-Z', startX: 1.4, startZ: -28.4, yaw: 0, forward: 1, right: 1, side: 'right' },
    // Left near (entry-door end): mirrored approaches
    { label: 'left near straight -X', startX: -1.4, startZ: -28.6, yaw: 0, forward: 0, right: -1, side: 'left' },
    { label: 'left near diagonal -X/+Z', startX: -1.4, startZ: -29.3, yaw: 0, forward: -1, right: -1, side: 'left' },
    { label: 'left near diagonal -X/-Z', startX: -1.4, startZ: -28.4, yaw: 0, forward: 1, right: -1, side: 'left' },
  ];

  for (const escapeActive of [false, true]) {
    it(`blocks entry into all four behind-trough end pockets and lets the walker back out cleanly (${escapeActive ? 'escape' : 'way in'})`, () => {
      for (const a of endApproaches) {
        const cols = buildLayoutColliders();
        const sim = new WalkSimulation(cfg.seed);
        placeInPillars(sim, a.startX, a.startZ, a.yaw, escapeActive);
        stepLiveTicks(sim, cols, nums, { forward: a.forward, right: a.right, turn: 0, run: true }, 90);
        if (a.side === 'right') {
          expect(sim.state.walker.x, `${a.label} must not enter behind right trough`).toBeLessThanOrEqual(2.06);
        } else {
          expect(sim.state.walker.x, `${a.label} must not enter behind left trough`).toBeGreaterThanOrEqual(-2.06);
        }
        // Must back cleanly away toward the center aisle (x = 0) with opposite strafe
        const stuckX = sim.state.walker.x;
        stepLiveTicks(sim, cols, nums, { forward: 0, right: -a.right, turn: 0, run: false }, 45);
        expect(Math.abs(sim.state.walker.x), `${a.label} must move freely back toward aisle`).toBeLessThan(Math.abs(stuckX) - 0.5);
      }
    });
  }

  for (const escapeActive of [false, true]) {
    it(`leaves zero trapped or behind-end-pocket reachable cells across all of Area 4 (${escapeActive ? 'escape' : 'way in'})`, () => {
      const cols = buildLayoutColliders();
      syncEscapeFallenColumnColliders(cols, escapeActive, escapeActive ? 3 : 0);
      const eff = [...cols, ...escapeCeilingChunkColliders(escapeActive, -29)];

      const step = 0.2;
      const xs: number[] = [];
      for (let x = -4.8; x <= 4.801; x += step) xs.push(Math.round(x * 100) / 100);
      const zs: number[] = [];
      for (let z = -52.8; z <= -28.2; z += step) zs.push(Math.round(z * 100) / 100);
      const key = (ix: number, iz: number) => ix * 1000 + iz;

      const standable = new Set<number>();
      for (let ix = 0; ix < xs.length; ix++) {
        for (let iz = 0; iz < zs.length; iz++) {
          const r = resolveHorizontalCollision(xs[ix], FLOOR_Y, zs[iz], BODY_R, EYE_H, eff);
          if (Math.hypot(r.x - xs[ix], r.z - zs[iz]) < 0.002) standable.add(key(ix, iz));
        }
      }

      const startIx = xs.findIndex((x) => Math.abs(x) < 0.01);
      const startIz = zs.findIndex((z) => Math.abs(z + 40.0) < 0.01);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      const canStep = (ix: number, iz: number, nx: number, nz: number): boolean => {
        if (!standable.has(key(nx, nz))) return false;
        const r = resolveHorizontalCollision(xs[nx], FLOOR_Y, zs[nz], BODY_R, EYE_H, eff, { x: xs[ix], z: zs[iz] });
        return Math.hypot(r.x - xs[nx], r.z - zs[nz]) < 0.02;
      };

      const reachable = new Set<number>([key(startIx, startIz)]);
      const q: Array<[number, number]> = [[startIx, startIz]];
      while (q.length) {
        const [ix, iz] = q.shift()!;
        for (const [dx, dz] of dirs) {
          const nx = ix + dx;
          const nz = iz + dz;
          if (nx < 0 || nx >= xs.length || nz < 0 || nz >= zs.length) continue;
          const k = key(nx, nz);
          if (!reachable.has(k) && canStep(ix, iz, nx, nz)) {
            reachable.add(k);
            q.push([nx, nz]);
          }
        }
      }

      const canReturn = new Set<number>([key(startIx, startIz)]);
      const rq: Array<[number, number]> = [[startIx, startIz]];
      while (rq.length) {
        const [ix, iz] = rq.shift()!;
        for (const [dx, dz] of dirs) {
          const px = ix + dx;
          const pz = iz + dz;
          if (px < 0 || px >= xs.length || pz < 0 || pz >= zs.length) continue;
          const k = key(px, pz);
          if (!canReturn.has(k) && canStep(px, pz, ix, iz)) {
            canReturn.add(k);
            rq.push([px, pz]);
          }
        }
      }

      // Every reachable cell can return to the center aisle
      const trapped = [...reachable].filter((k) => !canReturn.has(k));
      expect(trapped).toEqual([]);

      // None of the four corner behind-trough pockets are reachable
      for (const k of reachable) {
        const x = xs[Math.floor(k / 1000)];
        const z = zs[k % 1000];
        const inCornerPocket = Math.abs(x) > 2.85 && (z < -48.5 || z > -31.0);
        expect(inCornerPocket, `corner pocket (${x}, ${z}) must not be reachable`).toBe(false);
      }
    });
  }

  it('keeps the right-side Treasury doorway walkway (z in [-40.45, -39.05]) open in both directions', () => {
    const cols = buildLayoutColliders();
    const sim = new WalkSimulation(cfg.seed);
    placeInPillars(sim, 0.5, -39.75, 0, false);
    // Strafe +X into Treasury (area 4a, x >= 5.0)
    stepLiveTicks(sim, cols, nums, { forward: 0, right: 1, turn: 0, run: true }, 180);
    expect(sim.state.walker.x).toBeGreaterThan(5.2);
    expect(sim.state.areaId).toBe('4a');
    // Strafe -X back into Hall of Pillars center aisle
    stepLiveTicks(sim, cols, nums, { forward: 0, right: -1, turn: 0, run: true }, 180);
    expect(sim.state.walker.x).toBeLessThan(1.0);
    expect(sim.state.areaId).toBe('4');
  });
});
