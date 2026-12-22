// The quiet re-ask for the hall's made parts whose files failed to load (Ruling 538mt): the flame picture and the
// mirror beam's two files. Checked by code on the built unit with a file reader that refuses a set number of times
// and a clock the test holds. No picture is opened.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildPillarsUnit } from './index';
import { HALL_TROUGH_FLAME_PLUME_URL } from './troughFlamesLoader';
import { HALL_MIRROR_BEAMS_GLB_URL, HALL_MIRROR_BEAMS_PART_ID, HALL_MIRROR_BEAM_PROFILE_URL } from './mirrorBeamsLoader';
import { quietReAsk } from './quietReAsk';
import { sectionRetryWaitMs, setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';

type Unit = ReturnType<typeof buildPillarsUnit>;
const FLAMES = ['pillars_flames_core', 'pillars_flames_outer'] as const;
const CORNERS_PER_LEG = 72;

/** A clock the test holds: each wait is noted and ends only when the test lets it. */
function heldClock() {
  const waits: number[] = [];
  const ends: Array<() => void> = [];
  let going = true;
  return {
    waits,
    rule: {
      sleep: (ms: number): Promise<void> => new Promise<void>((end) => { waits.push(ms); ends.push(end); }),
      keepGoing: (): boolean => going,
    },
    /** Ends the oldest wait still held. */
    endWait: (): void => { ends.shift()?.(); },
    held: (): number => ends.length,
    stop: (): void => { going = false; },
  };
}
// Under Rulings 538pa and 538pe, live-play refusal of hall_pillars.glb holds blenderReady, so this fixture serves it.
/** The hall's file reader: the flame picture and the beam's files are refused the first `refuse[url]` asks. */
function io(refuse: Record<string, number>, asked: string[] = []) {
  const left = { ...refuse };
  const turn = (url: string): void => {
    asked.push(url);
    if ((left[url] ?? 0) > 0) { left[url] -= 1; throw new Error('refused'); }
  };
  return {
    loadGlb: async (url: string): Promise<THREE.Object3D> => {
      turn(url);
      if (url !== HALL_MIRROR_BEAMS_GLB_URL && url !== '/assets/pillars_treasury/hall_pillars.glb') {
        throw new Error('no other model in this test');
      }
      const file = readFileSync(new URL(`../../../public${url}`, import.meta.url));
      return (await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '')).scene;
    },
    loadTexture: async (url: string): Promise<THREE.Texture> => {
      turn(url);
      const tex = new THREE.Texture();
      (tex as THREE.Texture & { image: unknown }).image = url === HALL_MIRROR_BEAM_PROFILE_URL ? { width: 4, height: 256 } : { width: 512, height: 256 };
      return tex;
    },
  };
}
const count = (asked: string[], url: string): number => asked.filter((u) => u === url).length;
const flameFlags = (u: Unit): boolean[] => {
  syncStandInFlags(u.group);
  return FLAMES.map((n) => (u.group.getObjectByName(n) as THREE.Mesh).userData.isStandIn === true);
};
const beam = (u: Unit): THREE.Mesh => u.group.getObjectByName('pillars_mirror_beams') as THREE.Mesh;
const beamRow = (u: Unit) => {
  syncStandInFlags(u.group);
  return collectMeshInventory(u.group).find((r) => r.resolvedPartId === HALL_MIRROR_BEAMS_PART_ID)!;
};

afterEach(() => { setSectionLoadRetry(null); });

describe('Hall of Pillars: a quiet re-ask for a made part\'s files (Ruling 538mt)', () => {
  it('the waits are the section rule\'s: 1 s, 2 s, 4 s, 8 s, 16 s, then 30 s each time', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 20].map(sectionRetryWaitMs)).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000]);
  });

  it('flame picture refused twice in live play: the hall is ready with the flame drawn by code, the picture is asked again after 1 s and 2 s, and the third ask puts the picture on', async () => {
    const clock = heldClock();
    setSectionLoadRetry(clock.rule);
    const asked: string[] = [];
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: io({ [HALL_TROUGH_FLAME_PLUME_URL]: 2 }, asked) });
    try {
      await unit.blenderReady; // the hall does not wait for the re-ask
      expect(count(asked, HALL_TROUGH_FLAME_PLUME_URL)).toBe(1);
      expect(flameFlags(unit)).toEqual([true, true]);
      expect(FLAMES.map((n) => unit.group.getObjectByName(n)!.visible)).toEqual([true, true]); // a lit trough shows fire
      expect(clock.waits).toEqual([1000]);

      clock.endWait();
      await vi.waitFor(() => expect(clock.waits).toEqual([1000, 2000]));
      expect(count(asked, HALL_TROUGH_FLAME_PLUME_URL)).toBe(2);
      expect(flameFlags(unit)).toEqual([true, true]);

      clock.endWait();
      await vi.waitFor(() => expect(flameFlags(unit)).toEqual([false, false]));
      expect(count(asked, HALL_TROUGH_FLAME_PLUME_URL)).toBe(3);
      expect(FLAMES.map((n) => unit.group.getObjectByName(n)!.visible)).toEqual([true, true]);
      expect(clock.waits).toEqual([1000, 2000]); // loaded: nothing more is asked
      expect(clock.held()).toBe(0);
    } finally { unit.dispose(); }
  });

  it('beam model refused once in live play: the legs made in code are drawn and counted, then the made legs come on with the same legs drawn', async () => {
    const clock = heldClock();
    setSectionLoadRetry(clock.rule);
    const asked: string[] = [];
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: io({ [HALL_MIRROR_BEAMS_GLB_URL]: 1 }, asked) });
    try {
      await unit.blenderReady;
      unit.setBeamLegs(2);
      expect(beamRow(unit).visibleStandInCount).toBe(1);
      expect(beam(unit).geometry.drawRange.count).toBe(2 * CORNERS_PER_LEG);
      expect((beam(unit).material as THREE.ShaderMaterial).uniforms.uHasProfileMap.value).toBe(0);

      clock.endWait();
      await vi.waitFor(() => expect(beamRow(unit).visibleStandInCount).toBe(0));
      expect(count(asked, HALL_MIRROR_BEAMS_GLB_URL)).toBe(2);
      expect(count(asked, HALL_MIRROR_BEAM_PROFILE_URL)).toBe(2);
      expect((beam(unit).material as THREE.ShaderMaterial).uniforms.uHasProfileMap.value).toBe(1);
      expect(beam(unit).visible).toBe(true);
      expect(beam(unit).geometry.drawRange.count).toBe(2 * CORNERS_PER_LEG);
      unit.setBeamLegs(3);
      expect(beam(unit).geometry.drawRange.count).toBe(3 * CORNERS_PER_LEG);
      expect(clock.waits).toEqual([1000]);
    } finally { unit.dispose(); }
  });

  it('where the scene has set no rule (capture, tests, the film) each file is asked once, as before', async () => {
    const asked: string[] = [];
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: io({ [HALL_TROUGH_FLAME_PLUME_URL]: 9, [HALL_MIRROR_BEAMS_GLB_URL]: 9 }, asked) });
    try {
      await unit.blenderReady;
      await new Promise((r) => setTimeout(r, 20));
      expect(count(asked, HALL_TROUGH_FLAME_PLUME_URL)).toBe(1);
      expect(count(asked, HALL_MIRROR_BEAMS_GLB_URL)).toBe(1);
      expect(flameFlags(unit)).toEqual([true, true]);
    } finally { unit.dispose(); }
  });

  it('once the hall is gone, or the scene says stop, nothing more is asked', async () => {
    const clock = heldClock();
    setSectionLoadRetry(clock.rule);
    const asked: string[] = [];
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, blenderAssets: io({ [HALL_TROUGH_FLAME_PLUME_URL]: 9 }, asked) });
    await unit.blenderReady;
    expect(clock.waits).toEqual([1000]);
    unit.dispose();
    clock.endWait();
    await new Promise((r) => setTimeout(r, 20));
    expect(count(asked, HALL_TROUGH_FLAME_PLUME_URL)).toBe(1);
    expect(clock.waits).toEqual([1000]);

    const second = heldClock();
    setSectionLoadRetry(second.rule);
    let tries = 0;
    quietReAsk(async () => { tries += 1; return false; }, () => false);
    second.endWait();
    await vi.waitFor(() => expect(tries).toBe(1));
    await vi.waitFor(() => expect(second.waits).toEqual([1000, 2000]));
    second.stop();
    second.endWait();
    await new Promise((r) => setTimeout(r, 20));
    expect(tries).toBe(1);
    expect(second.waits).toEqual([1000, 2000]);
  });

  it('the re-ask holds no door, shows no cue and touches no light', () => {
    const source = readFileSync(new URL('./quietReAsk.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/Light\b|\.visible\s*=|intensity|onFailed|onLoaded|THREE/);
    const hall = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(hall.split('quietReAsk(once, () => disposed)').length - 1).toBe(2);
  });
});
