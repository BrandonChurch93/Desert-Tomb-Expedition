import { describe, it, expect } from 'vitest';
import config from '../../../config/showcase.json';
import {
  buildLayoutColliders,
  syncBridgeBladeColliders,
  syncScorpionCollider,
} from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import {
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  liveNumbers,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionSample,
} from '../../walk/session-input';

const live = liveNumbers(config);
const sess = sessionNumbers(config);

function quatYaw(yaw: number): [number, number, number, number] {
  return [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
}

function handSample(
  headYaw: number,
  leftPos: [number, number, number],
  rightPos: [number, number, number],
  leftPinch = 0,
  rightPinch = 0,
): SessionSample {
  const q = quatYaw(headYaw);
  return {
    head: { position: [0, 1.65, 0], quaternion: q },
    left: { kind: 'hand', position: leftPos, quaternion: q, squeeze: 0, pinch: leftPinch, stick: [0, 0], stickPressed: false },
    right: { kind: 'hand', position: rightPos, quaternion: q, squeeze: 0, pinch: rightPinch, stick: [0, 0], stickPressed: false },
  };
}

describe('Order 391: tracked-hands first-time player pass (Burial -> Canyon Mouth escape)', () => {
  it('plays Burial oil, unlock, lid, mask, and full escape run back to Canyon Mouth with tracked hands', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const colliders = buildLayoutColliders();
    const rig = newSessionRigState();

    // Legitimate arrival at Burial doorway [0, -103.5] after completing Areas 1–7
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -103.5;
    s.walker.yaw = 0;
    s.walker.eyeY = -3.5 + live.eyeHeightM;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.key.location = 'rides_at';
    s.mechanisms.doorSunDiscTurned = true;
    s.mechanisms.tombDoorOpenProgress = 1;
    s.mechanisms.pillarsOilLit = true;
    s.mechanisms.sunBeamHitsSeal = true;
    s.mechanisms.pillarsFarDoorOpenProgress = 1;
    s.mechanisms.bridgeSwingProgress = 1;
    s.mechanisms.keyRoomGearsJammed = true;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = true;
    s.mechanisms.burialOilLit = false;
    s.mechanisms.burialOilFireProgress = 0;
    s.mechanisms.sarcophagusUnlocked = false;
    s.mechanisms.sarcophagusLidOpenProgress = 0;

    // Sync colliders for open doors & defeated scorpion
    const syncAll = () => {
      syncScorpionCollider(colliders, s.mechanisms.scorpionEmerged, s.mechanisms.scorpionDefeated, s.mechanisms.escapeActive, s.mechanisms.scorpionPosition);
      syncBridgeBladeColliders(colliders, s.mechanisms.bladeAnglesRad, s.mechanisms.bladeFallen);
    };
    // Open prior doors just as syncBlockoutVisuals does when doorOpenProgress === 1
    for (const c of colliders) {
      if (/door|leaf|gate|slab/i.test(c.name) && !/surround|frame|jamb|lintel/i.test(c.name)) {
        c.active = false;
      }
    }
    syncAll();

    const prompts = () =>
      liveInteractionPrompts(s, live.eyeHeightM, true, live).map((p) => ({
        text: formatSessionInteractionPrompt(p, true, 'hand').text,
        pos: p.worldPosition.map((v) => Number(v.toFixed(2))),
        dist: Number((p.walkerDistanceM ?? 0).toFixed(2)),
      }));

    let tSec = 0;
    const armSwingToZ = (targetZ: number, dirSign: -1 | 1, maxTicks = 2400, fast = false) => {
      const yaw = dirSign < 0 ? 0 : Math.PI;
      const freq = fast ? 2.4 : 1.5;
      const ampZ = fast ? 0.16 : 0.11;
      const ampY = fast ? 0.12 : 0.08;
      let stuckTicks = 0;
      let lastZ = s.walker.z;
      const seenAreas = new Set<string>([s.areaId]);
      const seenPrompts = new Set<string>();
      for (let t = 0; t < maxTicks; t++) {
        syncAll();
        if ((dirSign < 0 && s.walker.z <= targetZ) || (dirSign > 0 && s.walker.z >= targetZ)) {
          return { reached: true, ticks: t, x: +s.walker.x.toFixed(2), y: +s.walker.y.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenAreas: [...seenAreas], seenPrompts: [...seenPrompts], setBacks: s.danger.setBackCount };
        }
        tSec += 1 / 60;
        const w = Math.sin(2 * Math.PI * freq * tSec);
        const c = Math.cos(yaw);
        const sn = Math.sin(yaw);
        const toFloor = (lx: number, ly: number, lz: number): [number, number, number] => [
          lx * c + lz * sn,
          ly,
          -lx * sn + lz * c,
        ];
        const lPos = toFloor(-0.26, 1.08 + w * ampY, -0.32 - w * ampZ);
        const rPos = toFloor( 0.26, 1.08 - w * ampY, -0.32 + w * ampZ);
        stepSessionFrame(sim, colliders, live, sess, rig, handSample(yaw, lPos, rPos), 1);
        seenAreas.add(s.areaId);
        if (t % 30 === 0) {
          for (const p of prompts()) seenPrompts.add(p.text);
          if (Math.abs(s.walker.z - lastZ) < 0.02) stuckTicks += 30;
          else stuckTicks = 0;
          lastZ = s.walker.z;
          if (stuckTicks >= 180) {
            return { reached: false, stuck: true, ticks: t, x: +s.walker.x.toFixed(2), y: +s.walker.y.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenAreas: [...seenAreas], seenPrompts: [...seenPrompts], setBacks: s.danger.setBackCount };
          }
        }
      }
      return { reached: false, timeout: true, x: +s.walker.x.toFixed(2), y: +s.walker.y.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenAreas: [...seenAreas], seenPrompts: [...seenPrompts], setBacks: s.danger.setBackCount };
    };

    const pinch = (yaw: number, side: 'left' | 'right' = 'right') => {
      const c = Math.cos(yaw);
      const sn = Math.sin(yaw);
      const toFloor = (lx: number, ly: number, lz: number): [number, number, number] => [
        lx * c + lz * sn,
        ly,
        -lx * sn + lz * c,
      ];
      const l = toFloor(-0.26, 1.15, -0.35);
      const r = toFloor( 0.26, 1.15, -0.35);
      const r1 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(yaw, l, r, side === 'left' ? 1 : 0, side === 'right' ? 1 : 0), 1);
      const r2 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(yaw, l, r, 0, 0), 1);
      return [...r1.actions, ...r2.actions].map((a) => `${a.action}:${a.detail}`);
    };

    // 1. Walk into Burial Chamber dark and light oil channel with a tap-pinch
    const wOil = armSwingToZ(-105.6, -1, 400, false);
    expect(wOil.reached).toBe(true);
    const pOil = pinch(0, 'right');
    expect(s.mechanisms.burialOilLit).toBe(true);
    expect(pOil.some((a) => a.startsWith('drop:'))).toBe(false);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    // 2. Walk up to dais front [-108.63] and tap-pinch unlock
    const wDais = armSwingToZ(-108.63, -1, 400, false);
    expect(wDais.reached).toBe(true);
    const pUnlock = pinch(0, 'right');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);
    expect(pUnlock.some((a) => a.startsWith('drop:'))).toBe(false);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    // 3. Tap-pinch to push lid & wait for slide
    const pLid = pinch(0, 'right');
    expect(pLid.some((a) => a.startsWith('drop:'))).toBe(false);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    for (let i = 0; i < 420 && s.mechanisms.sarcophagusLidOpenProgress < 1; i++) {
      stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.35], [0.26, 1.15, -0.35]), 1);
    }
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(1);
    expect(prompts().some((p) => p.text === 'Pinch to lift golden mask')).toBe(true);

    // 4. Tap-pinch to lift golden mask — mask MUST stay in hand when fingers open!
    const pMask = pinch(0, 'right');
    expect(s.mechanisms.maskLifted).toBe(true);
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(pMask.some((a) => a.startsWith('drop:'))).toBe(false);
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // 5. Turn 180 and arm-swing run ALL THE WAY OUT to Canyon Mouth (z >= 25),
    // steering onto the Blade Bridge side ledge (x = 1.9) when crossing Area 5!
    const steerTo = (targetX: number, targetZ: number, maxTicks = 2400) => {
      const seenAreas = new Set<string>([s.areaId]);
      const seenPrompts = new Set<string>();
      let stuckTicks = 0;
      let lastDist = Math.hypot(targetX - s.walker.x, targetZ - s.walker.z);
      for (let t = 0; t < maxTicks; t++) {
        syncAll();
        const dx = targetX - s.walker.x;
        const dz = targetZ - s.walker.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.6) {
          return { reached: true, ticks: t, x: +s.walker.x.toFixed(2), y: +s.walker.y.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenAreas: [...seenAreas], seenPrompts: [...seenPrompts], setBacks: s.danger.setBackCount };
        }
        const yaw = Math.atan2(-dx, -dz);
        tSec += 1 / 60;
        const w = Math.sin(2 * Math.PI * 2.4 * tSec);
        const c = Math.cos(yaw);
        const sn = Math.sin(yaw);
        const toFloor = (lx: number, ly: number, lz: number): [number, number, number] => [
          lx * c + lz * sn,
          ly,
          -lx * sn + lz * c,
        ];
        stepSessionFrame(sim, colliders, live, sess, rig, handSample(yaw, toFloor(-0.26, 1.08 + w * 0.12, -0.32 - w * 0.16), toFloor(0.26, 1.08 - w * 0.12, -0.32 + w * 0.16)), 1);
        seenAreas.add(s.areaId);
        if (t % 30 === 0) {
          for (const p of prompts()) seenPrompts.add(p.text);
          if (Math.abs(dist - lastDist) < 0.05) stuckTicks += 30;
          else stuckTicks = 0;
          lastDist = dist;
          if (stuckTicks >= 180) {
            return { reached: false, stuck: true, ticks: t, x: +s.walker.x.toFixed(2), y: +s.walker.y.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenAreas: [...seenAreas], seenPrompts: [...seenPrompts], setBacks: s.danger.setBackCount };
          }
        }
      }
      return { reached: false, timeout: true, x: +s.walker.x.toFixed(2), y: +s.walker.y.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenAreas: [...seenAreas], seenPrompts: [...seenPrompts], setBacks: s.danger.setBackCount };
    };

    const legs: Array<[string, number, number]> = [
      ['BURIAL_TO_KEYROOM', 0, -65.0],
      ['BRIDGE_SPAN', 0, -52.5],
      ['PILLARS_TO_RAMP', 0, -24.0],
      ['RAMP_TO_COURT', 0, 0.0],
      ['COURT_BEND', 0, 14.0],
      ['COURT_TO_CANYON', 4.589, 29.3],
    ];
    let wEsc: any = { reached: true };
    const allEscapePrompts = new Set<string>();
    for (const [name, tx, tz] of legs) {
      wEsc = steerTo(tx, tz, 1800);
      for (const p of wEsc.seenPrompts) allEscapePrompts.add(p);
      expect(wEsc.reached, `leg ${name} failed at ${JSON.stringify(wEsc)}`).toBe(true);
    }
    expect([...allEscapePrompts]).not.toContain('Pinch to light wall torch');
    expect(s.tools.inventory.mask.location).toBe('main_hand');
    expect(s.visitedStates).toContain('escape_canyon_mouth');
  });
});
