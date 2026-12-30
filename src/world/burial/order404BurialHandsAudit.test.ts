import { describe, it, expect } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders } from '../../scenes/colliders';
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
  yaw: number,
  left: [number, number, number],
  right: [number, number, number],
  leftPinch = 0,
  rightPinch = 0,
): SessionSample {
  const q = quatYaw(yaw);
  return {
    head: { position: [0, 1.65, 0], quaternion: q },
    left: { kind: 'hand', position: left, quaternion: q, squeeze: 0, pinch: leftPinch, stick: [0, 0], stickPressed: false },
    right: { kind: 'hand', position: right, quaternion: q, squeeze: 0, pinch: rightPinch, stick: [0, 0], stickPressed: false },
  };
}

function setupDoorway() {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const colliders = buildLayoutColliders();
  const rig = newSessionRigState();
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
  for (const c of colliders) {
    if (/door|leaf|gate|slab/i.test(c.name) && !/surround|frame|jamb|lintel/i.test(c.name)) {
      c.active = false;
    }
  }
  return { sim, colliders, rig, s };
}

function promptReport(s: WalkSimulation['state']) {
  const w = s.walker;
  const fx = -Math.sin(w.yaw);
  const fz = -Math.cos(w.yaw);
  return liveInteractionPrompts(s, live.eyeHeightM, true, live).map((p) => {
    const dx = p.worldPosition[0] - w.x;
    const dy = p.worldPosition[1] - w.eyeY;
    const dz = p.worldPosition[2] - w.z;
    const horiz = Math.hypot(dx, dz);
    const dot = horiz > 1e-4 ? (dx * fx + dz * fz) / horiz : 1;
    const yawDeg = +(Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI).toFixed(1);
    const pitchDeg = +(Math.atan2(dy, Math.max(0.01, horiz)) * 180 / Math.PI).toFixed(1);
    return {
      text: formatSessionInteractionPrompt(p, true, 'hand').text,
      pos: p.worldPosition.map((v) => +v.toFixed(2)),
      dist: +Math.hypot(dx, dy, dz).toFixed(2),
      yawDeg,
      pitchDeg,
    };
  });
}

describe('Order 404: tracked-hands Burial Chamber audit (doorway -> oil -> unlock -> lid -> mask)', () => {
  it('audits prompts, view angles, reach, left/right pinches, and dais walking', () => {
    const { sim, colliders, rig, s } = setupDoorway();

    // 1. Check prompts from doorway into dark Burial Chamber: ALWAYS centered, >= 1.2 m ahead, never behind head!
    for (const z of [-103.5, -104.5, -105.2, -106.0, -107.0, -108.63]) {
      s.walker.z = z;
      s.areaId = z <= -104.75 ? '8' : '7';
      s.walker.y = z <= -108.2 ? -2.9 : -3.5;
      s.walker.eyeY = s.walker.y + live.eyeHeightM;
      const rep = promptReport(s);
      expect(rep.length, `missing oil prompt at z=${z}`).toBe(1);
      expect(rep[0].text).toBe('Pinch to light oil channel');
      expect(rep[0].yawDeg, `off-axis oil prompt at z=${z}: ${JSON.stringify(rep[0])}`).toBeLessThanOrEqual(10);
      expect(rep[0].dist, `too-close oil prompt at z=${z}: ${JSON.stringify(rep[0])}`).toBeGreaterThanOrEqual(1.2);
      expect(rep[0].pitchDeg, `too-steep oil prompt at z=${z}: ${JSON.stringify(rep[0])}`).toBeGreaterThanOrEqual(-22);
    }

    // 2. Test arm-swing walk from doorway [0, -103.5] onto dais front [0, -108.63]
    s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -103.5; s.areaId = '7';
    let tSec = 0;
    for (let i = 0; i < 600 && s.walker.z > -108.6; i++) {
      tSec += 1 / 60;
      const w = Math.sin(2 * Math.PI * 1.6 * tSec);
      stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.08 + w * 0.09, -0.32 - w * 0.12], [0.26, 1.08 - w * 0.09, -0.32 + w * 0.12]), 1);
    }
    expect(s.walker.z).toBeLessThanOrEqual(-108.5);
    expect(s.mechanisms.burialOilLit).toBe(true);
    expect(promptReport(s)[0]?.text).toBe('Pinch to unlock sarcophagus');

    // 3. Test LEFT-hand tap-pinch to unlock sarcophagus (while holding torch in left hand!)
    const lUnlock1 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 1, 0), 1);
    const lUnlock2 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 0, 0), 1);
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);
    expect([...lUnlock1.actions, ...lUnlock2.actions].some((a) => a.action === 'drop')).toBe(false);
    expect(s.tools.inventory.torch.location).toBe('other_hand');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    expect(promptReport(s)[0]?.text).toBe('Pinch to push sarcophagus lid');

    // 4. Test RIGHT-hand tap-pinch to push lid
    const rLid1 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 0, 1), 1);
    const rLid2 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 0, 0), 1);
    expect([...rLid1.actions, ...rLid2.actions].some((a) => a.action === 'drop')).toBe(false);

    // Wait for lid open
    for (let i = 0; i < 420 && s.mechanisms.sarcophagusLidOpenProgress < 1; i++) {
      stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34]), 1);
    }
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(1);
    expect(promptReport(s)[0]?.text).toBe('Pinch to lift golden mask');

    // 5. Test RIGHT-hand tap-pinch to lift mask from dais front
    s.walker.x = 0; s.walker.z = -108.63; s.walker.yaw = 0;
    const rMask1 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 0, 1), 1);
    const rMask2 = stepSessionFrame(sim, colliders, live, sess, rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 0, 0), 1);
    expect([...rMask1.actions, ...rMask2.actions].some((a) => a.action === 'drop')).toBe(false);
    expect(s.mechanisms.maskLifted).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // 6. Test LEFT-hand tap-pinch to lift mask in a fresh Burial state
    {
      const f = setupDoorway();
      f.s.areaId = '8'; f.s.walker.x = 0; f.s.walker.y = -2.9; f.s.walker.z = -108.63;
      f.s.mechanisms.burialOilLit = true; f.s.mechanisms.burialOilFireProgress = 1;
      f.s.mechanisms.sarcophagusUnlocked = true; f.s.mechanisms.sarcophagusLidOpenProgress = 1;
      const m1 = stepSessionFrame(f.sim, f.colliders, live, sess, f.rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 1, 0), 1);
      const m2 = stepSessionFrame(f.sim, f.colliders, live, sess, f.rig, handSample(0, [-0.26, 1.15, -0.34], [0.26, 1.15, -0.34], 0, 0), 1);
      expect([...m1.actions, ...m2.actions].some((a) => a.action === 'drop')).toBe(false);
      expect(f.s.tools.inventory.mask.location).toBe('other_hand');
    }

    expect(s.mechanisms.maskLifted).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');
  });
});
