import { describe, expect, it } from 'vitest';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildGalleryLookSample } from './index';

/**
 * Ruling 538nq. In live play (desktop keys, headset hands) the scene hands the hall the time 0 on every sync, so
 * the fire of a lit wall torch is drawn for the time 0 for ever: measured in a hand-driven headset-emulator
 * session, its time values and its light stood still. The hall's play clock (Ruling 538nn) therefore feeds the
 * fire of the wall torches too.
 */

const FRAME_MS = 1000 / 72;
const FIRST_LIT: readonly boolean[] = new Array(16).fill(false).map((_, i) => i === 0);

function noAssets(): BlenderAssetIo {
  return {
    loadGlb: async (url) => { throw new Error(`not for this test: ${url}`); },
    loadTexture: async (url) => { throw new Error(`not for this test: ${url}`); },
  };
}

interface Hall {
  readonly gallery: ReturnType<typeof buildGalleryLookSample>;
  readonly now: { ms: number };
}

/** A hall as a test builds it. `live`: the play clock reads `now.ms`; else it is switched off. */
function hall(live: boolean): Hall {
  const now = { ms: 1000 };
  const gallery = buildGalleryLookSample({ seed: 1, io: noAssets(), liveClockNowMs: live ? () => now.ms : null });
  return { gallery, now };
}

/** One sync of live play, as the scene makes it: the flag, then the torches, both with the time 0. */
function playSync(h: Hall, stepMs = FRAME_MS): void {
  h.now.ms += stepMs;
  h.gallery.setSmallScorpionsScattered(true, 0);
  h.gallery.setLitTorches(FIRST_LIT, 0);
}

const strength = (h: Hall, i = 0): number => h.gallery.lights[i]!.intensity;

describe('Area 7 Gallery: the fire of the wall torches keeps time in live play (Ruling 538nq)', () => {
  it('lets a lit wall torch flicker in live play, where every sync hands the hall the time 0', () => {
    const h = hall(true);
    const seen = new Set<number>();
    for (let f = 0; f < 72 * 2; f++) {
      playSync(h);
      seen.add(Math.round(strength(h) * 1e6));
    }
    // Two seconds of play: the light of the lit torch takes many strengths, not one.
    expect(seen.size).toBeGreaterThan(40);
    // A torch that is out stays out.
    expect(strength(h, 1)).toBe(0);
    h.gallery.dispose();
  });

  it('draws in play the fire the film draws at the same time', () => {
    const play = hall(true);
    const film = hall(false);
    const frames = 72 * 3;
    for (let f = 0; f < frames; f++) playSync(play);
    // The first sync starts the clock; each later one adds one frame of real time.
    const playS = ((frames - 1) * FRAME_MS) / 1000;
    film.gallery.setLitTorches(FIRST_LIT, playS);
    expect(strength(play)).toBeCloseTo(strength(film), 6);
    expect(strength(play)).toBeGreaterThan(0);
    play.gallery.dispose();
    film.gallery.dispose();
  });

  it('adds nothing where the play clock is off (stills, the film, tests): the fire is drawn for the time handed over', () => {
    const h = hall(false);
    const seen = new Set<number>();
    for (let f = 0; f < 72 * 2; f++) {
      playSync(h);
      seen.add(strength(h));
    }
    expect(seen.size).toBe(1);
    expect(strength(h)).toBeGreaterThan(0);
    h.gallery.dispose();
  });

  it('follows the scene exactly while the scene itself keeps time (the film), with the play clock on', () => {
    const play = hall(true);
    const film = hall(false);
    for (let k = 0; k <= 120; k++) {
      const t = 2 + k / 60;
      play.now.ms += 50; // real time passes too; it must not be added while the scene's time moves
      play.gallery.setLitTorches(FIRST_LIT, t);
      film.gallery.setLitTorches(FIRST_LIT, t);
      expect(strength(play)).toBe(strength(film));
    }
    play.gallery.dispose();
    film.gallery.dispose();
  });
});
