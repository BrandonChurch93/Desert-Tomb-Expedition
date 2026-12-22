import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildGalleryLookSample } from './index';
import { computeGallerySmallScorpionPose, GALLERY_SMALL_SCORPIONS } from './smallScorpions';

/**
 * Ruling 538nn. In live play (desktop keys, headset hands) the scene hands the hall the time 0 on every sync:
 * the scene's own time only moves on the film's frames. Measured in a hand-driven headset-emulator session on
 * join 494lr: the scatter flag turned true and, 528 ticks later, none of the five small scorpions had left home.
 * The hall therefore keeps a clock of its own for play, fed by real time between syncs.
 */

const DARK: readonly boolean[] = new Array(16).fill(false);
const FRAME_MS = 1000 / 72;

function fakeIo(): BlenderAssetIo {
  return {
    loadGlb: async (url) => {
      if (!/small[-_]scorpion/i.test(url)) throw new Error(`not for this test: ${url}`);
      const root = new THREE.Group();
      root.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.2), new THREE.MeshStandardMaterial()));
      return root;
    },
    loadTexture: async (url) => {
      if (!/small[-_]scorpion/i.test(url)) throw new Error(`not for this test: ${url}`);
      const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      tex.needsUpdate = true;
      return tex;
    },
  };
}

interface Hall {
  readonly gallery: ReturnType<typeof buildGalleryLookSample>;
  readonly mesh: THREE.InstancedMesh;
  readonly now: { ms: number };
}

/** A hall with its small scorpions mounted. `live`: the play clock reads `now.ms`; else it is switched off. */
async function hall(live: boolean): Promise<Hall> {
  const now = { ms: 1000 };
  const options = { seed: 1, io: fakeIo(), liveClockNowMs: live ? () => now.ms : null };
  const gallery = buildGalleryLookSample(options);
  await gallery.bay1Ready;
  const mesh = gallery.group.getObjectByName('gallery_small_scorpions_instanced') as THREE.InstancedMesh;
  expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
  expect(mesh.count).toBe(GALLERY_SMALL_SCORPIONS.length);
  return { gallery, mesh, now };
}

function places(mesh: THREE.InstancedMesh): Array<[number, number]> {
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const out: Array<[number, number]> = [];
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    p.setFromMatrixPosition(m);
    out.push([p.x, p.z]);
  }
  return out;
}

/** One sync of live play, as the scene makes it: the flag, then the torches, both with the time 0. */
function playSync(h: Hall, scattered: boolean, stepMs = FRAME_MS): void {
  h.now.ms += stepMs;
  h.gallery.setSmallScorpionsScattered(scattered, 0);
  h.gallery.setLitTorches(DARK, 0);
}

const farFrom = (a: [number, number], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[2]);

describe('Area 7 Gallery: the hall keeps time in live play (Ruling 538nn)', () => {
  it('lets the small scorpions run to their hide spots in live play, where every sync hands the hall the time 0', async () => {
    const h = await hall(true);

    // One second in the hall before the light: each stays at home (its small twitch aside).
    for (let f = 0; f < 72; f++) playSync(h, false);
    places(h.mesh).forEach((p, i) => expect(farFrom(p, GALLERY_SMALL_SCORPIONS[i]!.homePos)).toBeLessThan(0.05));

    // The light reaches the hall; four seconds of play follow.
    for (let f = 0; f < 72 * 4; f++) playSync(h, true);
    places(h.mesh).forEach((p, i) => expect(farFrom(p, GALLERY_SMALL_SCORPIONS[i]!.hidePos)).toBeLessThan(0.01));

    // The flag cleared (stills, replay): home again.
    playSync(h, false);
    places(h.mesh).forEach((p, i) => expect(farFrom(p, GALLERY_SMALL_SCORPIONS[i]!.homePos)).toBeLessThan(0.05));
    h.gallery.dispose();
  });

  it('moves on by no more than a tenth of a second over a long stall between two syncs', async () => {
    const h = await hall(true);
    playSync(h, true);
    playSync(h, true, 60000);
    // A minute of stall is not a minute of running: no scorpion is at its hide spot yet.
    places(h.mesh).forEach((p, i) => expect(farFrom(p, GALLERY_SMALL_SCORPIONS[i]!.hidePos)).toBeGreaterThan(0.5));
    // Play goes on from there and they arrive.
    for (let f = 0; f < 72 * 4; f++) playSync(h, true);
    places(h.mesh).forEach((p, i) => expect(farFrom(p, GALLERY_SMALL_SCORPIONS[i]!.hidePos)).toBeLessThan(0.01));
    h.gallery.dispose();
  });

  it('adds nothing where the play clock is off (stills, the film, tests): the time handed over is the time used', async () => {
    const h = await hall(false);
    for (let f = 0; f < 72 * 4; f++) playSync(h, true);
    // The time 0 on every sync, and no clock of the hall's own: each is drawn exactly at home, as before.
    places(h.mesh).forEach((p, i) => expect(farFrom(p, GALLERY_SMALL_SCORPIONS[i]!.homePos)).toBeLessThan(1e-4));
    h.gallery.dispose();
  });

  it('follows the scene exactly while the scene itself keeps time (the film), with the play clock on', async () => {
    const h = await hall(true);
    const startS = 2;
    h.gallery.setLitTorches(DARK, startS);
    h.gallery.setSmallScorpionsScattered(true, startS);
    for (let k = 1; k <= 120; k++) {
      const t = startS + k / 60;
      h.now.ms += 50; // real time passes too; it must not be added while the scene's time moves
      h.gallery.setSmallScorpionsScattered(true, t);
      h.gallery.setLitTorches(DARK, t);
      const drawn = places(h.mesh);
      GALLERY_SMALL_SCORPIONS.forEach((spec, i) => {
        const pose = computeGallerySmallScorpionPose(spec, i, t, startS);
        expect(drawn[i]![0]).toBeCloseTo(pose.x, 5);
        expect(drawn[i]![1]).toBeCloseTo(pose.z, 5);
      });
    }
    h.gallery.dispose();
  });
});
