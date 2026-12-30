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
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionSample,
} from '../../walk/session-input';

const live = liveNumbers(config);
const sess = sessionNumbers(config);

function quatYawPitch(yaw: number, pitch = 0): [number, number, number, number] {
  const cy = Math.cos(yaw / 2);
  const sy = Math.sin(yaw / 2);
  const cp = Math.cos(pitch / 2);
  const sp = Math.sin(pitch / 2);
  return [cy * sp, sy * cp, -sy * sp, cy * cp];
}

function setupBurialArrival(sim: WalkSimulation, colliders: ReturnType<typeof buildLayoutColliders>) {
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

  for (const c of colliders) {
    if (/door|leaf|gate|slab/i.test(c.name) && !/surround|frame|jamb|lintel/i.test(c.name)) {
      c.active = false;
    }
  }
  const syncAll = () => {
    syncScorpionCollider(colliders, s.mechanisms.scorpionEmerged, s.mechanisms.scorpionDefeated, s.mechanisms.escapeActive, s.mechanisms.scorpionPosition);
    syncBridgeBladeColliders(colliders, s.mechanisms.bladeAnglesRad, s.mechanisms.bladeFallen);
  };
  syncAll();
  return syncAll;
}

describe('Order 396: first-time-player controllers + desktop pass (Burial doorway -> Canyon Mouth)', () => {
  it('controllers (trigger and grip): plays Burial oil, unlock, lid, mask, and full escape run to Canyon Mouth', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const colliders = buildLayoutColliders();
    const rig = newSessionRigState();
    const s = sim.state;
    const syncAll = setupBurialArrival(sim, colliders);

    const ctrlSample = (
      headYaw: number,
      headPitch = 0,
      opts: {
        leftStick?: [number, number];
        leftRun?: boolean;
        rightTrigger?: number;
        rightGrip?: number;
        leftGrip?: number;
        handPitch?: number;
      } = {},
    ): SessionSample => {
      const hq = quatYawPitch(headYaw, headPitch);
      const cq = quatYawPitch(headYaw, opts.handPitch ?? 0);
      const c = Math.cos(headYaw);
      const sn = Math.sin(headYaw);
      const toFloor = (lx: number, ly: number, lz: number): [number, number, number] => [
        lx * c + lz * sn,
        ly,
        -lx * sn + lz * c,
      ];
      return {
        head: { position: [0, 1.65, 0], quaternion: hq },
        left: {
          kind: 'controller',
          position: toFloor(-0.26, 1.12, -0.34),
          quaternion: cq,
          squeeze: opts.leftGrip ?? 0,
          pinch: 0,
          stick: opts.leftStick ?? [0, 0],
          stickPressed: opts.leftRun ?? false,
        },
        right: {
          kind: 'controller',
          position: toFloor(0.26, 1.12, -0.34),
          quaternion: cq,
          squeeze: opts.rightGrip ?? 0,
          pinch: opts.rightTrigger ?? 0,
          stick: [0, 0],
          stickPressed: false,
        },
      };
    };

    const prompts = () =>
      liveInteractionPrompts(s, live.eyeHeightM, true, live).map((p) =>
        formatSessionInteractionPrompt(p, true, 'controller').text,
      );

    const walkStickTo = (targetX: number, targetZ: number, run = false, maxTicks = 1800) => {
      const seenPrompts = new Set<string>();
      let stuck = 0;
      let lastDist = Math.hypot(targetX - s.walker.x, targetZ - s.walker.z);
      for (let t = 0; t < maxTicks; t++) {
        syncAll();
        const dx = targetX - s.walker.x;
        const dz = targetZ - s.walker.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.45) {
          return { reached: true, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenPrompts: [...seenPrompts] };
        }
        const yaw = Math.atan2(-dx, -dz);
        stepSessionFrame(sim, colliders, live, sess, rig, ctrlSample(yaw, 0, { leftStick: [0, -1], leftRun: run }), 1);
        if (t % 30 === 0) {
          for (const p of prompts()) seenPrompts.add(p);
          if (Math.abs(dist - lastDist) < 0.05) stuck += 30;
          else stuck = 0;
          lastDist = dist;
          if (stuck >= 180) {
            return { reached: false, stuck: true, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenPrompts: [...seenPrompts] };
          }
        }
      }
      return { reached: false, timeout: true, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenPrompts: [...seenPrompts] };
    };

    const tapTrigger = (yaw = 0, headPitch = 0, handPitch = 0) => {
      const r1 = stepSessionFrame(sim, colliders, live, sess, rig, ctrlSample(yaw, headPitch, { rightTrigger: 1, handPitch }), 1);
      const r2 = stepSessionFrame(sim, colliders, live, sess, rig, ctrlSample(yaw, headPitch, { rightTrigger: 0, handPitch }), 1);
      return [...r1.actions, ...r2.actions].map((a) => `${a.action}:${a.detail}`);
    };

    const tapGrip = (yaw = 0, headPitch = 0, handPitch = 0) => {
      const r1 = stepSessionFrame(sim, colliders, live, sess, rig, ctrlSample(yaw, headPitch, { rightGrip: 1, handPitch }), 1);
      const r2 = stepSessionFrame(sim, colliders, live, sess, rig, ctrlSample(yaw, headPitch, { rightGrip: 0, handPitch }), 1);
      return [...r1.actions, ...r2.actions].map((a) => `${a.action}:${a.detail}`);
    };

    // 1. Walk into dark Burial Chamber
    const w1 = walkStickTo(0, -105.6, false, 600);
    console.log('CTRL_1_DARK:', JSON.stringify(w1), 'prompts:', JSON.stringify(prompts()), 'oilLit:', s.mechanisms.burialOilLit);
    if (!s.mechanisms.burialOilLit) {
      const aOil = tapTrigger(0);
      console.log('CTRL_1B_OIL_TRIGGER:', JSON.stringify(aOil), 'oilLit:', s.mechanisms.burialOilLit);
    }

    // 2. Walk to dais front [0, -108.63] and press trigger to unlock
    const w2 = walkStickTo(0, -108.63, false, 600);
    console.log('CTRL_2_DAIS_FRONT:', JSON.stringify(w2), 'prompts:', JSON.stringify(prompts()));
    const aUnlock = tapTrigger(0);
    console.log('CTRL_2B_UNLOCK:', JSON.stringify(aUnlock), 'unlocked:', s.mechanisms.sarcophagusUnlocked, 'prybar:', s.tools.inventory.prybar.location, 'prompts:', JSON.stringify(prompts()));

    // 3. Press trigger to push lid
    const aLid = tapTrigger(0);
    console.log('CTRL_3_LID:', JSON.stringify(aLid), 'lid:', s.mechanisms.sarcophagusLidOpenProgress, 'prybar:', s.tools.inventory.prybar.location);
    for (let i = 0; i < 420 && s.mechanisms.sarcophagusLidOpenProgress < 1; i++) {
      stepSessionFrame(sim, colliders, live, sess, rig, ctrlSample(0), 1);
    }
    console.log('CTRL_3B_LID_OPEN:', s.mechanisms.sarcophagusLidOpenProgress.toFixed(2), 'prompts:', JSON.stringify(prompts()));

    // 4. Test NATURAL level gaze (headPitch=0, handPitch=0) at dais front [0, -108.2] with TRIGGER!
    const aMaskLevelTrigger = tapTrigger(0, 0, 0);
    expect(s.mechanisms.maskLifted, `level trigger failed: ${JSON.stringify(aMaskLevelTrigger)}`).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // 4b. Also verify in a fresh Burial state that tapping controller GRIP/SQUEEZE on
    //     "Squeeze to lift golden mask" keeps the mask in hand on grip release!
    {
      const simGrip = new WalkSimulation(config.seed, config.clock.tickHz);
      const colGrip = buildLayoutColliders();
      const rigGrip = newSessionRigState();
      setupBurialArrival(simGrip, colGrip);
      simGrip.state.areaId = '8';
      simGrip.state.walker.x = 0;
      simGrip.state.walker.y = -2.9;
      simGrip.state.walker.z = -108.63;
      simGrip.state.mechanisms.burialOilLit = true;
      simGrip.state.mechanisms.burialOilFireProgress = 1;
      simGrip.state.mechanisms.sarcophagusUnlocked = true;
      simGrip.state.mechanisms.sarcophagusLidOpenProgress = 1;
      const r1 = stepSessionFrame(simGrip, colGrip, live, sess, rigGrip, ctrlSample(0, 0, { rightGrip: 1 }), 1);
      const r2 = stepSessionFrame(simGrip, colGrip, live, sess, rigGrip, ctrlSample(0, 0, { rightGrip: 0 }), 1);
      const acts = [...r1.actions, ...r2.actions].map((a) => `${a.action}:${a.detail}`);
      expect(simGrip.state.mechanisms.maskLifted).toBe(true);
      expect(acts.some((a) => a.startsWith('drop:'))).toBe(false);
      expect(simGrip.state.tools.inventory.mask.location).toBe('main_hand');
    }

    // 5. Escape run back to Canyon Mouth with controller stick!
    const legs: Array<[string, number, number]> = [
      ['BURIAL_TO_KEYROOM', 0, -65.0],
      ['BRIDGE_SPAN', 0, -52.5],
      ['PILLARS_TO_RAMP', 0, -24.0],
      ['RAMP_TO_COURT', 0, 0.0],
      ['COURT_BEND', 0, 14.0],
      ['COURT_TO_CANYON', 4.589, 29.3],
    ];
    for (const [name, tx, tz] of legs) {
      const res = walkStickTo(tx, tz, true, 1800);
      expect(res.reached, `controller leg ${name} failed: ${JSON.stringify(res)}`).toBe(true);
      expect(s.tools.inventory.mask.location).toBe('main_hand');
    }
    expect(s.stateId).toBe('escape_canyon_mouth');
    expect(s.tools.inventory.mask.location).toBe('main_hand');
  });

  it('desktop (WASD + Shift + E): plays Burial oil, unlock, lid, mask, and full escape run to Canyon Mouth', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const colliders = buildLayoutColliders();
    const s = sim.state;
    const syncAll = setupBurialArrival(sim, colliders);

    const prompts = () => liveInteractionPrompts(s, live.eyeHeightM, false, live).map((p) => p.text);

    const walkDesktopTo = (targetX: number, targetZ: number, run = false, maxTicks = 1800) => {
      const seenPrompts = new Set<string>();
      for (let t = 0; t < maxTicks; t++) {
        syncAll();
        const dx = targetX - s.walker.x;
        const dz = targetZ - s.walker.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.45) {
          return { reached: true, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenPrompts: [...seenPrompts] };
        }
        s.walker.yaw = Math.atan2(-dx, -dz);
        stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run }, 1);
        if (t % 30 === 0) {
          for (const p of prompts()) seenPrompts.add(p);
        }
      }
      return { reached: false, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), area: s.areaId, seenPrompts: [...seenPrompts] };
    };

    const d1 = walkDesktopTo(0, -105.6, false, 600);
    console.log('DESK_1_DARK:', JSON.stringify(d1), 'prompts:', JSON.stringify(prompts()));
    const eOil = interactLive(sim, live);
    console.log('DESK_1B_OIL:', eOil, 'prompts:', JSON.stringify(prompts()));

    const d2 = walkDesktopTo(0, -108.63, false, 600);
    console.log('DESK_2_DAIS:', JSON.stringify(d2), 'prompts:', JSON.stringify(prompts()));
    const eUnlock = interactLive(sim, live);
    console.log('DESK_2B_UNLOCK:', eUnlock, 'prompts:', JSON.stringify(prompts()));
    const eLid = interactLive(sim, live);
    console.log('DESK_3_LID:', eLid);
    for (let i = 0; i < 420 && s.mechanisms.sarcophagusLidOpenProgress < 1; i++) {
      stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    }
    console.log('DESK_3B_LID_OPEN:', s.mechanisms.sarcophagusLidOpenProgress.toFixed(2), 'prompts:', JSON.stringify(prompts()));
    const eMask = interactLive(sim, live);
    console.log('DESK_4_MASK:', eMask, 'maskLoc:', s.tools.inventory.mask.location);

    const legs: Array<[string, number, number]> = [
      ['BURIAL_TO_KEYROOM', 0, -65.0],
      ['BRIDGE_SPAN', 0, -52.5],
      ['PILLARS_TO_RAMP', 0, -24.0],
      ['RAMP_TO_COURT', 0, 0.0],
      ['COURT_BEND', 0, 14.0],
      ['COURT_TO_CANYON', 4.589, 29.3],
    ];
    const desktopEscapePrompts = new Set<string>();
    for (const [name, tx, tz] of legs) {
      const res = walkDesktopTo(tx, tz, true, 1800);
      for (const p of res.seenPrompts) desktopEscapePrompts.add(p);
      expect(res.reached, `desktop leg ${name} failed: ${JSON.stringify(res)}`).toBe(true);
    }
    expect([...desktopEscapePrompts]).not.toContain('Q: Stand torch in holder');
    expect(s.stateId).toBe('escape_canyon_mouth');
    expect(s.tools.inventory.mask.location).toBe('main_hand');
  });
});
