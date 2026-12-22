import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import {
  buildLayoutColliders,
  floorHeightAt,
  resolveHorizontalCollision,
  type BoxCollider,
} from '../scenes/colliders';
import { FRONT_LOOSE_ROCKS } from '../world/front/spec';
import { dropHeldLive, liveNumbers, stepLiveTicks } from './live-step';
import { WalkSimulation } from './simulation';

const RADIUS = config.walk.bodyWidthM * 0.5; // 0.20 m
const EYE = config.walk.eyeHeightM; // 1.65 m

interface GapStopCase {
  rank: number;
  area: string;
  a: string;
  b: string;
  start: readonly [number, number];
  mouth: readonly [number, number];
  escapeOnly?: boolean;
  expectWalkOverProp?: string;
}

/**
 * The 17 real solid-gap stops identified by the Ruling 538nr audit and assigned
 * for single-author collider-only remediation under Ruling 538nw.
 */
const REAL_GAP_STOPS: readonly GapStopCase[] = [
  {
    rank: 1,
    area: '2:front',
    a: 'Loose rock 5 at the canyon mouth',
    b: 'Loose rock 6 at the canyon mouth',
    start: [0.15, 10.78],
    mouth: [-0.70, 10.78],
  },
  {
    rank: 2,
    area: '4a:treasury',
    a: 'Spoked wheel leaning on the carved wall',
    b: 'Gold vessels in a heap on drifted sand (about 12)',
    start: [8.78, -41.25],
    mouth: [8.18, -41.85],
    expectWalkOverProp: 'Gold vessels in a heap on drifted sand (about 12)',
  },
  {
    rank: 3,
    area: '4:pillars',
    a: 'Oil trough, left',
    b: 'Bronze mirror on a stand, left',
    start: [-1.61, -37.54],
    mouth: [-2.21, -38.15],
  },
  {
    rank: 4,
    area: '5:bridge',
    a: 'Painted gilded pillar, left of the far door',
    b: 'Gilded surround of the far doorway, left',
    start: [-0.49, -64.32],
    mouth: [-1.09, -64.92],
  },
  {
    rank: 5,
    area: '5:bridge',
    a: 'Painted gilded pillar, right of the far door',
    b: 'Gilded surround of the far doorway, right',
    start: [0.49, -64.32],
    mouth: [1.09, -64.92],
  },
  {
    rank: 6,
    area: '1:camp / 2:front',
    a: 'Cliff, left of the straight canyon',
    b: 'Loose rock 5 at the canyon mouth',
    start: [-1.18, 9.59],
    mouth: [-1.18, 10.44],
  },
  {
    rank: 7,
    area: '1:camp / 2:front',
    a: 'Cliff, right of the straight canyon',
    b: 'Loose rock 7 at the canyon mouth',
    start: [0.60, 11.20],
    mouth: [1.20, 10.60],
  },
  {
    rank: 8,
    area: '1:camp / 2:front',
    a: 'Cliff, left of the straight canyon',
    b: 'Loose rock 8 at the canyon mouth',
    start: [-0.60, 12.08],
    mouth: [-1.20, 11.48],
  },
  {
    rank: 9,
    area: '3:ramp',
    a: 'Ramp right wall with painted relief',
    b: 'Brazier on a tripod',
    start: [1.57, -6.18],
    mouth: [2.17, -5.57],
  },
  {
    rank: 10,
    area: '7:gallery / 9:escape',
    a: 'Plinth, left 7',
    b: 'Sand cone on the gallery floor, 1',
    start: [-3.10, -95.17],
    mouth: [-2.50, -95.78],
    escapeOnly: true,
  },
  {
    rank: 11,
    area: '5:bridge',
    a: 'Bridge chamber left wall',
    b: 'Small oil basin on the near ledge',
    start: [-2.05, -56.05],
    mouth: [-2.65, -55.45],
  },
  {
    rank: 12,
    area: '4a:treasury',
    a: 'Treasury carved wall (left as you enter)',
    b: 'Gold vessels in a heap on drifted sand (about 12)',
    start: [5.83, -41.50],
    mouth: [6.43, -42.10],
    expectWalkOverProp: 'Gold vessels in a heap on drifted sand (about 12)',
  },
  {
    rank: 13,
    area: '4a:treasury',
    a: 'Chest, lower right of the stack',
    b: 'Clay jar, right foreground',
    start: [8.61, -39.38],
    mouth: [9.22, -38.78],
  },
  {
    rank: 14,
    area: '1:camp',
    a: 'Cliff, left of the straight canyon',
    b: 'Cliff, left of the bent canyon, out to the face at the mouth',
    start: [-0.60, 22.05],
    mouth: [-1.45, 22.05],
  },
  {
    rank: 15,
    area: '4a:treasury',
    a: 'Treasury back wall',
    b: 'Chest at the back, by the black',
    start: [10.97, -40.71],
    mouth: [11.57, -40.11],
  },
  {
    rank: 16,
    area: '2:front',
    a: 'Loose rock 3 at the canyon mouth',
    b: 'Loose rock 4 at the canyon mouth',
    start: [2.90, 9.72],
    mouth: [2.30, 9.12],
  },
  {
    rank: 17,
    area: '4a:treasury',
    a: 'Chest, lower left of the stack',
    b: 'Chest, lower right of the stack',
    start: [10.35, -39.03],
    mouth: [9.75, -39.64],
  },
];

function obbCorners(o: BoxCollider): [number, number][] {
  const hx = o.size[0] / 2;
  const hz = o.size[2] / 2;
  const turn = o.drawnYaw ? -o.turnYRad : o.turnYRad;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return [
    [-hx, -hz],
    [hx, -hz],
    [hx, hz],
    [-hx, hz],
  ].map(([lx, lz]) => [o.centre[0] + lx * c - lz * s, o.centre[2] + lx * s + lz * c]);
}

function pointSegDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  let t = lenSq > 1e-12 ? ((px - ax) * abx + (pz - az) * abz) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * abx), pz - (az + t * abz));
}

function pointInPoly(px: number, pz: number, poly: [number, number][]): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % 4];
    const cross = (bx - ax) * (pz - az) - (bz - az) * (px - ax);
    if (Math.abs(cross) < 1e-10) continue;
    if (sign === 0) sign = cross > 0 ? 1 : -1;
    else if ((cross > 0 ? 1 : -1) !== sign) return false;
  }
  return true;
}

function segsIntersect(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): boolean {
  const ccw = (p: [number, number], q: [number, number], r: [number, number]) =>
    (r[1] - p[1]) * (q[0] - p[0]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = ccw(a, b, c);
  const d2 = ccw(a, b, d);
  const d3 = ccw(c, d, a);
  const d4 = ccw(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function obbGap(a: BoxCollider, b: BoxCollider): number {
  const pa = obbCorners(a);
  const pb = obbCorners(b);
  for (const p of pa) if (pointInPoly(p[0], p[1], pb)) return 0;
  for (const p of pb) if (pointInPoly(p[0], p[1], pa)) return 0;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      if (segsIntersect(pa[i], pa[(i + 1) % 4], pb[j], pb[(j + 1) % 4])) return 0;
    }
  }
  let best = Infinity;
  for (const p of pa) {
    for (let j = 0; j < 4; j++) {
      best = Math.min(best, pointSegDist(p[0], p[1], pb[j][0], pb[j][1], pb[(j + 1) % 4][0], pb[(j + 1) % 4][1]));
    }
  }
  for (const p of pb) {
    for (let i = 0; i < 4; i++) {
      best = Math.min(best, pointSegDist(p[0], p[1], pa[i][0], pa[i][1], pa[(i + 1) % 4][0], pa[(i + 1) % 4][1]));
    }
  }
  return best;
}

describe('Ruling 538nw: 17 real solid-gap stops cleared by collider-only fixes', () => {
  for (const tc of REAL_GAP_STOPS) {
    it(`Rank #${tc.rank} [${tc.area}] ${tc.a} <-> ${tc.b}`, () => {
      const cols = buildLayoutColliders();
      if (tc.escapeOnly) {
        for (const c of cols) if (c.escapeOnly) c.active = true;
      }

      const colA = cols.find((c) => c.name === tc.a);
      const colB = cols.find((c) => c.name === tc.b);
      expect(colA, `missing collider ${tc.a}`).toBeDefined();
      expect(colB, `missing collider ${tc.b}`).toBeDefined();

      // 1) Either the low prop is walk-over ('floor', 494ly model) or the narrow 0.005..0.400 m gap is closed flush (0 m).
      if (tc.expectWalkOverProp) {
        const low = cols.find((c) => c.name === tc.expectWalkOverProp)!;
        expect(low.category).toBe('floor');
      } else {
        const gap = obbGap(colA!, colB!);
        expect(gap === 0 || gap > 0.4).toBe(true);
      }

      // 2) Walk directly toward the seam mouth from the open approach point: must not wedge into a 0.005..0.400 m pinch pocket.
      let [x, z] = tc.start;
      let hitBoth = false;
      for (let step = 0; step < 30; step++) {
        const dx = tc.mouth[0] - x;
        const dz = tc.mouth[1] - z;
        const d = Math.hypot(dx, dz);
        if (d < 0.01) break;
        const tx = x + (dx / d) * Math.min(0.04, d);
        const tz = z + (dz / d) * Math.min(0.04, d);
        const r = resolveHorizontalCollision(tx, floorHeightAt(tx, tz), tz, RADIUS, EYE, cols);
        if (r.collidedWith.includes(tc.a) && r.collidedWith.includes(tc.b)) hitBoth = true;
        const moved = Math.hypot(r.x - x, r.z - z);
        x = r.x;
        z = r.z;
        if (moved < 0.002) break;
      }

      if (tc.expectWalkOverProp) {
        expect(hitBoth).toBe(false);
      } else {
        // After closing the seam flush, verify the walker can slide freely out of the corner (+/-60 deg from inward vector) without wedging.
        const inAng = Math.atan2(tc.mouth[1] - tc.start[1], tc.mouth[0] - tc.start[0]);
        let maxSlide = 0;
        for (const side of [-1, 1]) {
          let px = x;
          let pz = z;
          const sang = inAng + side * (Math.PI / 3);
          for (let s = 0; s < 15; s++) {
            const tx = px + Math.cos(sang) * 0.04;
            const tz = pz + Math.sin(sang) * 0.04;
            const r = resolveHorizontalCollision(tx, floorHeightAt(tx, tz), tz, RADIUS, EYE, cols);
            px = r.x;
            pz = r.z;
          }
          maxSlide = Math.max(maxSlide, Math.hypot(px - x, pz - z));
        }
        expect(maxSlide).toBeGreaterThan(0.15);
      }
    });
  }
});

describe('Ruling 538nw King 7 sustained objection: Area 2 loose rocks 4/5/7/8 stay solid so desktop drop stops short', () => {
  const DROP_CASES: readonly { rock: number; from: readonly [number, number] }[] = [
    { rock: 4, from: [1.34, 9.4] },
    { rock: 5, from: [-0.24, 10.6] },
    { rock: 7, from: [0.24, 10.8] },
    { rock: 8, from: [-1.0, 12.26] },
  ];

  for (const tc of DROP_CASES) {
    it(`Loose rock ${tc.rock}: desktop dropHeldLive stops short and never rests inside the drawn rock`, () => {
      const rock = FRONT_LOOSE_ROCKS.find((r) => r.index === tc.rock)!;
      const nums = liveNumbers(config);
      const cols = buildLayoutColliders();
      const col = cols.find((c) => c.areaId === '2' && c.name === rock.name)!;
      expect(col.category).toBe('obstacle');

      const sim = new WalkSimulation(config.seed, nums.tickHz);
      const s = sim.state;
      s.areaId = '2';
      s.walker.x = tc.from[0];
      s.walker.z = tc.from[1];
      s.walker.y = floorHeightAt(tc.from[0], tc.from[1]);
      s.tools.inventory.prybar.location = 'main_hand';

      const dx = rock.centre[0] - s.walker.x;
      const dz = rock.centre[2] - s.walker.z;
      stepLiveTicks(
        sim,
        cols,
        nums,
        { forward: 0, right: 0, turn: 0, run: false, yawDelta: Math.atan2(-dx, -dz) - s.walker.yaw },
        1,
      );

      const res = dropHeldLive(sim, cols, nums);
      expect(res.action).toBe('drop');
      const at = s.tools.positions.prybar;
      const insideDrawnRock =
        Math.abs(at[0] - rock.centre[0]) < rock.size[0] / 2 &&
        Math.abs(at[2] - rock.centre[2]) < rock.size[2] / 2 &&
        at[1] > rock.centre[1] - rock.size[1] / 2 &&
        at[1] < rock.centre[1] + rock.size[1] / 2;
      expect(insideDrawnRock).toBe(false);
    });
  }
});
