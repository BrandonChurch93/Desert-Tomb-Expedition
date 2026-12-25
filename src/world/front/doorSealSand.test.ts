import { describe, expect, it } from 'vitest';
import { buildFrontUnit } from './index';
import { FRONT_SOLIDS } from './spec';
import { BlockoutScene } from '../../scenes/blockout';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import { WalkSimulation } from '../../walk/simulation';
import { SoundEventRouter } from '../../audio/soundEvents';

describe('Tomb Front — door seal wind-blown sand cover & brush feedback (Ruling 538re)', () => {
  it('mounts front_door_seal_sand over the seal socket and clears it when setDoorSealBrushed(true) fires', () => {
    const unit = buildFrontUnit({ seed: 2026 });
    try {
      const sand = unit.group.getObjectByName('front_door_seal_sand');
      expect(sand).toBeTruthy();
      expect(sand!.visible).toBe(true);
      expect(sand!.userData.partId).toBe('front.tomb-door-slab-with-its-round-socket-ring');

      // Seated over the bronze seal socket at [0, 0.9, 0.32..0.38]
      const [sx, sy, sz] = FRONT_SOLIDS.sealSocket.worldCentre;
      expect(Math.abs(sand!.position.x - sx)).toBeLessThan(0.05);
      expect(Math.abs(sand!.position.y - sy)).toBeLessThan(0.05);
      expect(sand!.position.z).toBeGreaterThanOrEqual(sz);
      expect(sand!.position.z).toBeLessThan(sz + 0.08);

      // Order 495dy: must carry non-zero vertex colors so vertexColors:true sandDriftsMat never renders pure black
      const geom = (sand as unknown as { geometry: { attributes: { color?: { count: number; getX(i: number): number } } } }).geometry;
      expect(geom.attributes.color).toBeTruthy();
      expect(geom.attributes.color!.count).toBeGreaterThan(0);
      expect(geom.attributes.color!.getX(0)).toBeGreaterThan(0.5);

      unit.setDoorSealBrushed(true);
      expect(sand!.visible).toBe(false);

      // Restores cleanly on reset / unbrushed state
      unit.setDoorSealBrushed(false);
      expect(sand!.visible).toBe(true);
    } finally {
      unit.dispose();
    }
  });

  it('BlockoutScene.syncFromMechanisms() syncs doorSealBrushed to front_door_seal_sand without altering gate logic', () => {
    const scene = new BlockoutScene(2026);
    try {
      const sand = scene.frontUnit.group.getObjectByName('front_door_seal_sand');
      expect(sand).toBeTruthy();

      const mech = createInitialMechanismState(2026);
      scene.syncFromMechanisms(mech);
      expect(sand!.visible).toBe(true);

      mech.doorSealBrushed = true;
      scene.syncFromMechanisms(mech);
      expect(sand!.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });

  it('fires existing brush-on-stone sound cue H26 when doorSealBrushed transitions false -> true', () => {
    const sim = new WalkSimulation(2026);
    const router = new SoundEventRouter({ seed: 2026 });
    const prev = sim.snapshot();
    router.step(null, prev);

    sim.state.mechanisms.doorSealBrushed = true;
    const next = sim.snapshot();
    const hit = router.step(prev, next);
    expect(hit.plays.map((p) => p.cue)).toContain('H26');

    // Does not repeat on subsequent frames
    const after = router.step(next, next);
    expect(after.plays.map((p) => p.cue)).not.toContain('H26');
  });
});
