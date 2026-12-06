// Round 41A regression, scene side: ordinary play gives the gallery alone its own time.
// `syncFromMechanisms(m, messages, galleryPlayTimeS)` hands the play time to the gallery's flames, lit air and low
// dust and to no other room; left out (every still, take, seek and stepped capture) the gallery takes the scene's
// stepped time exactly as before. The browser side of the same guard is tests/gallery-play-clock.test.mjs.

import { describe, it, expect, vi } from 'vitest';
import { BlockoutScene } from '../../scenes/blockout';
import { createInitialMechanismState } from '../../scenes/mechanisms';

function lastTime(spy: { mock: { calls: unknown[][] } }, arg: number): unknown {
  const calls = spy.mock.calls;
  return calls[calls.length - 1]?.[arg];
}

describe('gallery play clock (round 41A): the play time reaches the gallery alone', () => {
  it('hands a play time to the gallery and leaves the ramp and the bridge on the scene time', () => {
    const scene = new BlockoutScene();
    const mech = createInitialMechanismState(1);
    const gallery = vi.spyOn(scene.galleryUnit, 'setLitTorches');
    const ramp = vi.spyOn(scene.rampUnit, 'setFiresLit');
    const bridge = vi.spyOn(scene.bridgeUnit, 'setFiresLit');
    const rampUpdate = vi.spyOn(scene.rampUnit, 'update');
    const bridgeUpdate = vi.spyOn(scene.bridgeUnit, 'update');

    scene.syncFromMechanisms(mech, [], 7.5);

    expect(gallery).toHaveBeenCalledTimes(1);
    expect(lastTime(gallery, 1)).toBe(7.5);
    // No other room is advanced by play: their fires stay at the scene's stepped time (0 on a page never stepped),
    // and no room's own update runs.
    expect(ramp).toHaveBeenCalledTimes(1);
    expect(ramp.mock.calls[0]).toContain(0);
    expect(ramp.mock.calls[0]).not.toContain(7.5);
    expect(bridge).toHaveBeenCalledTimes(1);
    expect(bridge.mock.calls[0]).toContain(0);
    expect(bridge.mock.calls[0]).not.toContain(7.5);
    expect(rampUpdate).not.toHaveBeenCalled();
    expect(bridgeUpdate).not.toHaveBeenCalled();
  });

  it('without a play time (stills, takes, seeks, stepped capture) the gallery takes the scene time, as before', () => {
    const scene = new BlockoutScene();
    const mech = createInitialMechanismState(1);
    const gallery = vi.spyOn(scene.galleryUnit, 'setLitTorches');

    // A page that has been played: the last thing the gallery was given was a play time.
    scene.syncFromMechanisms(mech, [], 12.25);
    expect(lastTime(gallery, 1)).toBe(12.25);

    // Then a capture: two arguments, or an explicit null. The play time leaves no trace.
    scene.syncFromMechanisms(mech);
    expect(lastTime(gallery, 1)).toBe(0);
    scene.syncFromMechanisms(mech, [], null);
    expect(lastTime(gallery, 1)).toBe(0);

    // A stepped capture moves the scene time (tick 120 at 60 Hz = 2 s); the gallery follows that, not the play time.
    scene.step(120, 1 / 60);
    scene.syncFromMechanisms(mech);
    expect(lastTime(gallery, 1)).toBe(2);
    scene.syncFromMechanisms(mech, [], null);
    expect(lastTime(gallery, 1)).toBe(2);
  });

  it('a play time of zero is a time, not a missing one', () => {
    const scene = new BlockoutScene();
    const mech = createInitialMechanismState(1);
    const gallery = vi.spyOn(scene.galleryUnit, 'setLitTorches');
    scene.step(120, 1 / 60);
    scene.syncFromMechanisms(mech, [], 0);
    expect(lastTime(gallery, 1)).toBe(0);
  });
});
