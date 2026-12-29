import { Mesh, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { ScorpionRig } from '../creatures/scorpion';
import { buildLayoutColliders } from '../scenes/colliders';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { DesktopEncounter } from '../walk/desktopEncounter';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';
import { WalkSimulation } from '../walk/simulation';
import { SWING_DRIVE, SWING_END, SWING_WIND, withDesktopPrybar } from './desktopPrybar';
import { buildExplorerHandsPair, buildPryBar } from './models';

const nums = liveNumbers(showcaseConfig);
const idleInput = { forward: 0, right: 0, turn: 0, run: false };

function markCollisionTags(rig: ScorpionRig, bar: { root: import('three').Object3D }): void {
  rig.root.traverse((o) => {
    if (o instanceof Mesh && o.name.startsWith('scorpion_') && o.name !== 'scorpion_contact_shadow') {
      o.userData.heroAsset = 'blender_scorpion_r1';
    }
  });
  bar.root.traverse((o) => {
    if (o instanceof Mesh) {
      o.userData.heroTool = true;
      o.userData.toolId = 'prybar';
    }
  });
}

function runSingleSwing(
  walkerZ: number,
  scorpionPos: [number, number, number],
  scorpionAction: 'rest' | 'hiss' | 'back_away',
): { hits: number; events: string[] } {
  const sim = new WalkSimulation(showcaseConfig.seed, 60);
  const colliders = buildLayoutColliders();
  const s = sim.state;
  s.areaId = '7';
  s.stateId = 'gallery_scorpion_fight';
  s.walker.x = 0;
  s.walker.y = -3.5;
  s.walker.eyeY = -3.5 + showcaseConfig.walk.eyeHeightM;
  s.walker.z = walkerZ;
  s.walker.yaw = 0; // level view facing -Z
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionPosition = [...scorpionPos];
  s.tools.inventory.prybar.location = 'main_hand';
  s.tools.inventory.torch.location = scorpionAction === 'back_away' ? 'main_hand' : 'rides_at';
  s.tools.inventory.torch.lit = scorpionAction === 'back_away';

  const rig = new ScorpionRig(showcaseConfig.seed);
  const pair = buildExplorerHandsPair({ seed: showcaseConfig.seed });
  const bar = buildPryBar({ seed: showcaseConfig.seed });
  markCollisionTags(rig, bar);

  const encounter = new DesktopEncounter();
  const camera = new PerspectiveCamera(75, 16 / 9, 0.05, 300);

  try {
    // Put encounter into driving mode first, then set the target scorpion pose
    encounter.stepCreature(s, rig);
    rig.setAction({ action: 'emerge', targetXZ: [scorpionPos[0], scorpionPos[2]] });
    for (let i = 0; i < 240; i++) rig.advancePose();
    if (scorpionAction === 'back_away' || scorpionAction === 'hiss') {
      rig.setAction({ action: scorpionAction });
      for (let i = 0; i < 60; i++) rig.advancePose();
    }
    rig.bodyGroup.position.set(scorpionPos[0], rig.bodyGroup.position.y, scorpionPos[2]);
    rig.root.updateMatrixWorld(true);
    s.mechanisms.scorpionPosition = [rig.bodyGroup.position.x, rig.bodyGroup.position.y, rig.bodyGroup.position.z];

    const startEvents = s.events.length;
    const sw = encounter.use(s);
    expect(sw?.action).toBe('swing_prybar');

    const totalTicks = Math.ceil((SWING_END + 0.05) * 60);
    for (let i = 0; i < totalTicks; i++) {
      stepLiveTicks(sim, colliders, nums, idleInput, 1, () => {
        s.walker.eyeY = -3.5 + showcaseConfig.walk.eyeHeightM;
        rig.bodyGroup.position.set(scorpionPos[0], rig.bodyGroup.position.y, scorpionPos[2]);
        rig.root.updateMatrixWorld(true);
        camera.position.set(s.walker.x, s.walker.eyeY, s.walker.z);
        camera.rotation.set(0, s.walker.yaw, 0, 'YXZ'); // level view (pitch = 0)
        camera.updateMatrixWorld(true);
        if (encounter.needsContact(s)) {
          withDesktopPrybar(
            camera,
            pair,
            bar.root,
            () => encounter.testMounted(s, rig, bar.root),
            encounter.age(s),
          );
        }
      });
    }

    return {
      hits: s.mechanisms.scorpionHitsTaken,
      events: s.events.slice(startEvents).map((e) => e.detail),
    };
  } finally {
    rig.dispose();
    pair.dispose();
    bar.dispose();
  }
}

describe('Ruling 538ni: desktop pry-bar close swing real MeshBVH contact', () => {
  it('lands a real-contact hit on the scorpion shell at 1.31 m with a level view (rest and back_away)', () => {
    const scorpPos: [number, number, number] = [0, -2.9, -102.99];
    const resRest = runSingleSwing(-101.68, scorpPos, 'rest');
    expect(resRest.hits).toBe(1);
    expect(resRest.events.some((d) => /Desktop pry bar:.*scorpion_/.test(d))).toBe(true);

    const resBack = runSingleSwing(-101.68, scorpPos, 'back_away');
    expect(resBack.hits).toBe(1);
    expect(resBack.events.some((d) => /Desktop pry bar:.*scorpion_/.test(d))).toBe(true);
  });

  it('preserves the raised forward peak pose during drive (keeping 4.18 m claw hits) before chopping down', () => {
    const pair = buildExplorerHandsPair({ seed: showcaseConfig.seed });
    const bar = buildPryBar({ seed: showcaseConfig.seed });
    const camera = new PerspectiveCamera(75, 16 / 9, 0.05, 300);
    camera.position.set(0, -1.82, -94.66);
    camera.rotation.set(0, 0, 0, 'YXZ');
    camera.updateMatrixWorld(true);
    try {
      const peakAge = SWING_WIND + 0.55 * (SWING_DRIVE - SWING_WIND);
      const peakPos = new Vector3();
      withDesktopPrybar(camera, pair, bar.root, () => {
        pair.right.root.getWorldPosition(peakPos);
      }, peakAge);
      const chopPos = new Vector3();
      withDesktopPrybar(camera, pair, bar.root, () => {
        pair.right.root.getWorldPosition(chopPos);
      }, SWING_DRIVE);
      // Forward peak reaches forward (-1.15 m in Z) at raised height (-0.15 m below eye)
      expect(peakPos.z - camera.position.z).toBeLessThan(-1.1);
      expect(peakPos.y - camera.position.y).toBeGreaterThan(-0.2);
      // Downward chop finishes low (-0.69 m below eye) to strike the low scorpion shell at 1.31 m
      expect(chopPos.y - camera.position.y).toBeCloseTo(-0.69, 2);
      expect(chopPos.y).toBeLessThan(peakPos.y - 0.5);
    } finally {
      pair.dispose();
      bar.dispose();
    }
  });

  it('keeps a 7.6 m swing a clean miss with zero hits', () => {
    const res = runSingleSwing(SCORPION_FIGHT_POS[2] + 7.6, [...SCORPION_FIGHT_POS], 'rest');
    expect(res.hits).toBe(0);
  });

  it('Order 254: counts desktop swings whenever the strike prompt shows — touching, between claws, beside body, looking up, and outer reach (0.0–4.15 m)', () => {
    const scorpPos: [number, number, number] = [...SCORPION_FIGHT_POS];
    const runAt = (wx: number, wz: number, yaw: number, pitch = 0) => {
      const sim = new WalkSimulation(showcaseConfig.seed, 60);
      const colliders = buildLayoutColliders();
      const s = sim.state;
      s.areaId = '7';
      s.stateId = 'gallery_scorpion_fight';
      s.walker.x = wx; s.walker.y = -3.5; s.walker.eyeY = -3.5 + showcaseConfig.walk.eyeHeightM;
      s.walker.z = wz; s.walker.yaw = yaw; s.walker.pitch = pitch;
      s.mechanisms.scorpionEmerged = true;
      s.mechanisms.scorpionPosition = [...scorpPos];
      s.tools.inventory.prybar.location = 'main_hand';

      const rig = new ScorpionRig(showcaseConfig.seed);
      const pair = buildExplorerHandsPair({ seed: showcaseConfig.seed });
      const bar = buildPryBar({ seed: showcaseConfig.seed });
      markCollisionTags(rig, bar);
      const encounter = new DesktopEncounter();
      const camera = new PerspectiveCamera(75, 16 / 9, 0.05, 300);

      try {
        encounter.stepCreature(s, rig);
        rig.setAction({ action: 'emerge', targetXZ: [scorpPos[0], scorpPos[2]] });
        for (let i = 0; i < 240; i++) rig.advancePose();
        rig.bodyGroup.position.set(scorpPos[0], rig.bodyGroup.position.y, scorpPos[2]);
        rig.root.updateMatrixWorld(true);
        s.mechanisms.scorpionPosition = [rig.bodyGroup.position.x, rig.bodyGroup.position.y, rig.bodyGroup.position.z];

        const sw = encounter.use(s);
        expect(sw?.action).toBe('swing_prybar');
        const totalTicks = Math.ceil((SWING_END + 0.05) * 60);
        for (let i = 0; i < totalTicks; i++) {
          stepLiveTicks(sim, colliders, nums, idleInput, 1, () => {
            s.walker.eyeY = -3.5 + showcaseConfig.walk.eyeHeightM;
            rig.bodyGroup.position.set(scorpPos[0], rig.bodyGroup.position.y, scorpPos[2]);
            rig.root.updateMatrixWorld(true);
            camera.position.set(s.walker.x, s.walker.eyeY, s.walker.z);
            camera.rotation.set(pitch, s.walker.yaw, 0, 'YXZ');
            camera.updateMatrixWorld(true);
            if (encounter.needsContact(s)) {
              withDesktopPrybar(camera, pair, bar.root, () => encounter.testMounted(s, rig, bar.root), encounter.age(s));
            }
          });
        }
        return { hits: s.mechanisms.scorpionHitsTaken, hasSwingEvent: s.events.some((e) => e.detail === 'Desktop pry bar: swing') };
      } finally {
        rig.dispose(); pair.dispose(); bar.dispose();
      }
    };

    const spots: Array<[string, number, number, number, number]> = [
      ['contact 0.0m',     0,     scorpPos[2],        0, 0],
      ['touching 0.5m',    0,     scorpPos[2] + 0.5,  0, 0],
      ['touching 1.0m',    0,     scorpPos[2] + 1.0,  0, 0],
      ['between claws L', -0.35,  scorpPos[2] + 1.15, Math.atan2(-0.35, 1.15), 0],
      ['between claws R',  0.35,  scorpPos[2] + 1.15, Math.atan2( 0.35, 1.15), 0],
      ['beside body L',   -1.6,   scorpPos[2],       -Math.PI / 2, 0],
      ['beside collider',  2.55,  scorpPos[2],        Math.PI / 2, 0],
      ['looking up 1.45m', 0,     scorpPos[2] + 1.45, 0, 0.25],
      ['mid reach 3.0m',   0,     scorpPos[2] + 3.0,  0, 0],
      ['outer reach 4.1m', 0,     scorpPos[2] + 4.1,  0, 0],
      ['normal stand 4.9m', 0,    scorpPos[2] + 4.9,  0, 0],
    ];
    for (const [label, wx, wz, yaw, pitch] of spots) {
      const r = runAt(wx, wz, yaw, pitch);
      expect(r.hasSwingEvent, label).toBe(true);
      expect(r.hits, label).toBe(1);
    }
  });
});
