import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { rayLayoutSolidHit } from '../capture/filmShots';
import {
  areaIdAtPosition,
  buildLayoutColliders,
  fallsIntoBridgeShaft,
  floorHeightAt,
  resolveHorizontalCollision,
  syncEscapeFallenColumnColliders,
  type LayoutSolid,
} from '../scenes/colliders';
import { burialMaskHandReach, BURIAL_MASK_LID_OPEN_MIN } from '../world/burial/maskGrabReach';
import { BURIAL_MASK, BURIAL_SARCOPHAGUS } from '../world/burial/spec';
import { interactLive, liveInteractionPrompts, liveNumbers } from './live-step';
import { WalkSimulation } from './simulation';
import {
  ALL_RESCUE_PATHS,
  applyStuckRescue,
  nearestPointOnPath,
  newStuckRescueState,
} from './stuck-rescue';

const NUMS = liveNumbers(config);
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;

describe('Order 416 Item 1 (F09): golden burial mask is fully visible and reachable whenever its prompt shows', () => {
  it('slides the granite lid completely past the golden mask by BURIAL_MASK_LID_OPEN_MIN (0.85) and keeps it supported on the east rim', () => {
    const [restX, , ] = BURIAL_SARCOPHAGUS.lidRestCentre;
    const lidHalfW = BURIAL_SARCOPHAGUS.lidSize[0] * 0.5;
    const boxEastRimX = BURIAL_SARCOPHAGUS.boxCentre[0] + BURIAL_SARCOPHAGUS.boxSize[0] * 0.5;
    const maskEastEdgeX = BURIAL_MASK.centre[0] + BURIAL_MASK.boundsSize[0] * 0.5;

    for (const frac of [BURIAL_MASK_LID_OPEN_MIN, 1.0]) {
      const lidCenterX = restX + frac * BURIAL_SARCOPHAGUS.lidMaxSlideX;
      const lidWestEdgeX = lidCenterX - lidHalfW;
      const lidEastEdgeX = lidCenterX + lidHalfW;

      // Entire golden mask X-span is completely uncovered when the lift prompt shows
      expect(lidWestEdgeX, `lid west edge at frac=${frac}`).toBeGreaterThan(maskEastEdgeX + 0.05);
      // Lid remains supported on the sarcophagus east rim (never falls) and well inside the east wall (+4.25 m)
      expect(lidWestEdgeX, `lid still rests on east rim at frac=${frac}`).toBeLessThan(boxEastRimX - 0.2);
      expect(lidEastEdgeX, `lid clear of Burial east wall at frac=${frac}`).toBeLessThan(4.0);
    }
  });

  it('has unobstructed line of sight to the entire golden mask from dais front and west side at frac = 0.85 and 1.0', () => {
    const [lx, ly, lz] = BURIAL_SARCOPHAGUS.lidRestCentre;
    const [mx, my, mz] = BURIAL_MASK.centre;
    const [mw, , md] = BURIAL_MASK.boundsSize;

    const eyes: Array<{ label: string; pos: readonly [number, number, number] }> = [
      { label: 'dais front [0, -108.2]', pos: [0, -3.0 + EYE, -108.2] },
      { label: 'dais front close [0, -108.63]', pos: [0, -3.0 + EYE, -108.63] },
      { label: 'west side [-1.312, -110.5]', pos: [-1.312, -3.0 + EYE, -110.5] },
    ];
    const maskOffsets: Array<readonly [number, number]> = [
      [0, 0],
      [-0.45, -0.45],
      [0.45, -0.45],
      [-0.45, 0.45],
      [0.45, 0.45],
    ];

    for (const frac of [BURIAL_MASK_LID_OPEN_MIN, 1.0]) {
      const lidSolid: LayoutSolid = {
        name: 'slid sarcophagus lid',
        kind: 'stone',
        shape: 'box',
        centre: [lx + frac * BURIAL_SARCOPHAGUS.lidMaxSlideX, ly, lz],
        size: [...BURIAL_SARCOPHAGUS.lidSize],
      };

      for (const eye of eyes) {
        for (const [u, v] of maskOffsets) {
          const tx = mx + u * mw;
          const ty = my;
          const tz = mz + v * md;
          const dx = tx - eye.pos[0];
          const dy = ty - eye.pos[1];
          const dz = tz - eye.pos[2];
          const dist = Math.hypot(dx, dy, dz);
          const hit = rayLayoutSolidHit(eye.pos, [dx / dist, dy / dist, dz / dist], lidSolid);
          expect(
            hit === null || hit >= dist,
            `frac=${frac} ${eye.label} -> mask (${u}, ${v}) blocked by lid at ${hit}`,
          ).toBe(true);
        }
      }
    }
  });

  it('shows "E: Lift golden mask" and lifts cleanly at frac = 0.85 and 1.0 on desktop, and is reachable in headset', () => {
    for (const frac of [BURIAL_MASK_LID_OPEN_MIN, 1.0]) {
      const sim = new WalkSimulation(config.seed, NUMS.tickHz);
      const s = sim.state;
      s.areaId = '8';
      s.walker.x = 0;
      s.walker.z = -108.2;
      s.walker.y = floorHeightAt(0, -108.2);
      s.walker.yaw = 0;
      s.mechanisms.burialOilLit = true;
      s.mechanisms.sarcophagusUnlocked = true;
      s.mechanisms.sarcophagusLidOpenProgress = frac;
      s.tools.inventory.torch.location = 'other_hand';
      s.tools.inventory.torch.lit = true;

      const prompts = liveInteractionPrompts(s, EYE, false, NUMS);
      expect(prompts.some((p) => p.text === 'E: Lift golden mask')).toBe(true);

      const res = interactLive(sim, NUMS);
      expect(res.action).toBe('lift_mask');
      expect(s.mechanisms.maskLifted).toBe(true);

      // Headset reach from natural west-side forward reach
      const reach = burialMaskHandReach([-0.85, -2.1, -111.0], BURIAL_MASK.centre, frac, 'sarcophagus');
      expect(reach.inReach).toBe(true);
    }
  });
});

describe('Order 416 Item 2: stuck-rescue nearestPointOnPath extended to areas 3–13 and night escape', () => {
  it('every polyline in ALL_RESCUE_PATHS stays inside its area, clear of all colliders (way-in and escape), and off the bridge shaft', () => {
    const colsWayIn = buildLayoutColliders().filter((c) => !/^Bronze blade [1-4]$/i.test(c.name));
    const colsEscape = buildLayoutColliders().filter((c) => !/^Bronze blade [1-4]$/i.test(c.name));
    syncEscapeFallenColumnColliders(colsEscape, true, 6);

    for (const path of ALL_RESCUE_PATHS) {
      const cols = path.escape ? colsEscape : colsWayIn;
      for (let i = 0; i < path.points.length - 1; i++) {
        const [ax, az] = path.points[i]!;
        const [bx, bz] = path.points[i + 1]!;
        const segLen = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(2, Math.ceil(segLen / 0.25));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const x = ax + (bx - ax) * t;
          const z = az + (bz - az) * t;
          const y = floorHeightAt(x, z);
          expect(areaIdAtPosition(x, z), `${path.label} t=${t.toFixed(2)} area`).toBe(path.areaId);
          const r = resolveHorizontalCollision(x, y, z, RADIUS, EYE, cols);
          expect(
            Math.hypot(r.x - x, r.z - z),
            `${path.label} (${x.toFixed(2)}, ${z.toFixed(2)}) hit: ${r.collidedWith.join(',')}`,
          ).toBeLessThan(1e-4);
          expect(
            fallsIntoBridgeShaft(x, z, 1, 0),
            `${path.label} (${x.toFixed(2)}, ${z.toFixed(2)}) over bridge shaft`,
          ).toBe(false);
        }
      }
    }
  });

  it('Hold R returns the player to the nearest path point facing forward in every indoor area (3–8, 4a) during both way-in and night escape', () => {
    const cases: Array<{
      label: string;
      areaId: string;
      x: number;
      z: number;
      expectedWayInYaw: number;
      expectedEscapeYaw: number;
      maxStepDistM: number;
    }> = [
      { label: 'Area 3 Entry Ramp', areaId: '3', x: 1.5, z: -14.0, expectedWayInYaw: 0, expectedEscapeYaw: Math.PI, maxStepDistM: 2.0 },
      { label: 'Area 4 Hall of Pillars', areaId: '4', x: -3.2, z: -41.0, expectedWayInYaw: 0, expectedEscapeYaw: Math.PI, maxStepDistM: 3.5 },
      { label: 'Area 4a Treasury', areaId: '4a', x: 7.4, z: -38.6, expectedWayInYaw: -Math.PI / 2, expectedEscapeYaw: Math.PI / 2, maxStepDistM: 2.0 },
      { label: 'Area 5 Blade Bridge', areaId: '5', x: 0.6, z: -59.5, expectedWayInYaw: 0, expectedEscapeYaw: Math.PI, maxStepDistM: 1.5 },
      { label: 'Area 6 Key Room', areaId: '6', x: 1.1, z: -67.9, expectedWayInYaw: 0, expectedEscapeYaw: Math.PI, maxStepDistM: 1.5 },
      { label: 'Area 7 Gallery of Kings', areaId: '7', x: -2.4, z: -88.0, expectedWayInYaw: 0, expectedEscapeYaw: Math.PI, maxStepDistM: 3.0 },
      { label: 'Area 8 Burial Chamber', areaId: '8', x: -1.8, z: -107.2, expectedWayInYaw: 0, expectedEscapeYaw: Math.PI, maxStepDistM: 2.5 },
    ];

    for (const escapeActive of [false, true]) {
      const cols = buildLayoutColliders().filter((c) => !/^Bronze blade [1-4]$/i.test(c.name));
      if (escapeActive) syncEscapeFallenColumnColliders(cols, true, 6);

      for (const tc of cases) {
        const sim = new WalkSimulation(config.seed, NUMS.tickHz);
        const rescue = newStuckRescueState();
        const s = sim.state;
        s.mechanisms.escapeActive = escapeActive;
        s.mechanisms.bridgeSwingProgress = 1;
        s.areaId = tc.areaId;
        s.walker.x = tc.x;
        s.walker.z = tc.z;
        s.walker.y = floorHeightAt(tc.x, tc.z);
        s.walker.yaw = 2.1; // facing sideways/backward before rescue

        const target = applyStuckRescue(rescue, s)!;
        expect(target, `${tc.label} escape=${escapeActive}`).not.toBeNull();
        expect(target.areaId).toBe(tc.areaId);

        // Rescued to the nearest point on the path (not jumping 15 m back to a doorway)
        const moveDist = Math.hypot(target.x - tc.x, target.z - tc.z);
        expect(moveDist, `${tc.label} escape=${escapeActive} moveDist`).toBeLessThanOrEqual(tc.maxStepDistM);

        // Facing forward along direction of travel
        const expectedYaw = escapeActive ? tc.expectedEscapeYaw : tc.expectedWayInYaw;
        const yawDiff = Math.abs(Math.atan2(Math.sin(target.yaw - expectedYaw), Math.cos(target.yaw - expectedYaw)));
        expect(yawDiff, `${tc.label} escape=${escapeActive} yaw`).toBeLessThan(1e-3);

        // Rescued point and 1.0 m ahead along facing yaw are clear of colliders
        const rHere = resolveHorizontalCollision(target.x, target.y, target.z, RADIUS, EYE, cols);
        expect(Math.hypot(rHere.x - target.x, rHere.z - target.z)).toBeLessThan(1e-4);
        const fwdX = target.x - Math.sin(target.yaw) * 1.0;
        const fwdZ = target.z - Math.cos(target.yaw) * 1.0;
        const rFwd = resolveHorizontalCollision(fwdX, floorHeightAt(fwdX, fwdZ), fwdZ, RADIUS, EYE, cols);
        expect(Math.hypot(rFwd.x - fwdX, rFwd.z - fwdZ), `${tc.label} escape=${escapeActive} clear ahead`).toBeLessThan(1e-4);
      }
    }
  });

  it('Area 5 Blade Bridge rescue never drops the player into the shaft before bridge extension or when escape segments break', () => {
    // 1. Way-in before bridge swings level
    {
      const sim = new WalkSimulation(config.seed, NUMS.tickHz);
      const s = sim.state;
      s.mechanisms.escapeActive = false;
      s.mechanisms.bridgeSwingProgress = 0;
      s.areaId = '5';
      s.walker.x = 1.5;
      s.walker.z = -55.8;
      s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
      const target = applyStuckRescue(newStuckRescueState(), s)!;
      expect(fallsIntoBridgeShaft(target.x, target.z, 0, 0)).toBe(false);
      expect(target.yaw).toBeCloseTo(0, 4);
    }

    // 2. Night escape with 1..5 broken bridge segments
    for (const broken of [1, 2, 3, 4, 5]) {
      const sim = new WalkSimulation(config.seed, NUMS.tickHz);
      const s = sim.state;
      s.mechanisms.escapeActive = true;
      s.mechanisms.bridgeSwingProgress = 1;
      s.mechanisms.escapeBridgeSegmentsBroken = broken;
      s.areaId = '5';
      s.walker.x = 0.5;
      s.walker.z = -62.0;
      s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
      const target = applyStuckRescue(newStuckRescueState(), s)!;
      expect(
        fallsIntoBridgeShaft(target.x, target.z, 1, broken),
        `escape broken=${broken} target=(${target.x}, ${target.z})`,
      ).toBe(false);
      expect(Math.abs(Math.atan2(Math.sin(target.yaw - Math.PI), Math.cos(target.yaw - Math.PI)))).toBeLessThan(1e-3);
    }
  });

  it('nearestPointOnPath projects cleanly onto multi-segment paths and computes forward segment yaw', () => {
    const pt = nearestPointOnPath('6', [[0, -66.6], [0.45, -67.3], [0.45, -68.5], [0, -69.0]], 1.2, -67.9);
    expect(pt.areaId).toBe('6');
    expect(pt.x).toBeCloseTo(0.45, 4);
    expect(pt.z).toBeCloseTo(-67.9, 4);
    expect(pt.yaw).toBeCloseTo(0, 4);
  });
});
