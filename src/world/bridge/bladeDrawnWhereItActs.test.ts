// Rulings 538pm item 4 and 538qa item 2: the blade a player SEES and the blade that SETS HIM BACK swing together.
// The drawn blade is the bridge unit's pivot (`update(t)`, t = tick x dt, as `blockoutCore.step` calls it). The
// acting blade is the collider `Bronze blade N`, moved from the walk's `bladeAnglesRad` by `syncBridgeBladeColliders`.
// Before the cure the two ran on their own speeds and phases: a player standing in a blade's line saw it pass
// through his body with no set-back, and was set back with the drawn blade elsewhere.
//
// A walker stands one minute in each blade's line, at the deck's middle and at each deck edge, and is put back
// after each set-back. Read by x only: at every place of its swing the drawn blade hangs within the body's height.
//   (a) at every set-back tick the drawn blade touches the walker (asserted, with the layout row's width);
//   (b) the ticks with the drawn blade inside the walker and no set-back (printed, and held to what was measured);
//   (c) the longest lead, in ticks, from the drawn blade entering the walker to the set-back (the same).
// Ruling 538qd: the acting blade now swings the drawn 1.75 m (it swung 3.16 m), so the two are in one place at
// every tick (bladeActsWhereDrawn.test.ts). Two things follow, both measured here:
//   (a) The walk settles a tick's set-back on the blade as it stood, and was drawn, the tick before
//       (src/walk/live-step.ts: the blade is asked about, then the tick is stepped). So (a) is asserted on the
//       frame the walker was hit in, the drawn blade of the tick before: 0 clear in every case. On the set-back's
//       own tick the drawn blade has gone one tick on: on the last tick of a pass it is clear of the walker by at
//       most one tick's travel (1.75 m x 1.4 rad/s / 60 = 0.041 m). That count is printed and held to what was
//       measured, 1 a pass, and to that distance. With the 3.16 m swing it was 0: the acting blade then reached
//       wider than the drawn one.
//   (b), (c) are not 0: the made blade is 1.68 m wide and the layout's row, which acts, 1.5 m.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import layout from '../../../world/layout.json';
import { BRIDGE_SHAFT, buildLayoutColliders, syncBridgeBladeColliders } from '../../scenes/colliders';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import { buildBridgeUnit, BRIDGE_BLADES } from './index';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const BODY_HALF_M = config.walk.bodyWidthM / 2;
/** Half the width of the made blade: the POSITION bounds of public/assets/bridge_keyroom/bridge_blade.glb. */
const MADE_HALF_M = 0.84;
/** One tick's travel of a blade at its fastest: 1.75 m x 1.4 rad/s / 60. */
const ONE_TICK_M = 0.041;
const still = { forward: 0, right: 0, turn: 0, run: false };
interface Solid { name: string; centre: number[]; size: number[] }
const area5 = (layout.areas as unknown as { id: string; solids: Solid[] }[]).find((a) => String(a.id) === '5')!;
const TICKS = 3600; // one minute
const EDGE_M = BRIDGE_SHAFT.deckHalfWidthM; // 0.8: the last place the deck is under the walker
const PLACES = [{ name: 'deck middle', x: 0 }, { name: 'left deck edge', x: -EDGE_M }, { name: 'right deck edge', x: EDGE_M }];

/** A walker standing at `x` in blade `b`'s line for a minute, put back there after each set-back. */
function stand(b: number, x: number) {
  const solid = area5.solids.find((s) => s.name === `Bronze blade ${b + 1}`)!;
  const touch = solid.size[0] / 2 + BODY_HALF_M; // (a): the layout row's half width and the body's
  const inside = MADE_HALF_M + BODY_HALF_M; // (b), (c): the made blade's half width and the body's
  const bridge = buildBridgeUnit({ seed: config.seed, tier: 'rough' });
  const sim = new WalkSimulation(config.seed, HZ);
  const colliders = buildLayoutColliders();
  const box = colliders.find((c) => c.areaId === '5' && c.name === solid.name)!;
  const m = sim.state.mechanisms;
  m.bridgeChainPulled = true;
  m.bridgeSwingProgress = 1;
  const w = sim.state.walker;
  const put = () => { w.x = x; w.y = -3.5; w.z = solid.centre[2]; w.eyeY = w.y + config.walk.eyeHeightM; };
  put();
  const out = { otherSide: 0, setBacks: 0, setBacksDrawnClear: 0, setBacksDrawnClearSameTick: 0, clearSameTickM: 0, passes: 0, passesNoSetBack: 0, insideNoSetBack: 0, longestLead: 0, longestNoSetBack: 0 };
  let inPass = false; let passHit = false; let lead = 0; let quiet = 0;
  for (let i = 0; i < TICKS; i++) {
    const before = sim.state.danger.setBackCount;
    bridge.update(sim.state.tick / HZ);
    const xSeen = Math.sin(bridge.blades[b].pivotGroup.rotation.z) * BRIDGE_BLADES[b].chainLength; // the frame he stands in
    stepLiveTicks(sim, colliders, live, still, 1);
    bridge.update(sim.state.tick / HZ);
    syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
    const xDrawn = Math.sin(bridge.blades[b].pivotGroup.rotation.z) * BRIDGE_BLADES[b].chainLength;
    if (xDrawn * box.centre[0] < -1e-9) out.otherSide += 1;
    const setBack = sim.state.danger.setBackCount !== before;
    const drawnIn = Math.abs(xDrawn - x) <= inside;
    if (drawnIn && !inPass) { out.passes += 1; passHit = i === 0; lead = 0; } // in at the first tick: no entering to time
    if (drawnIn && !setBack) { out.insideNoSetBack += 1; quiet += 1; out.longestNoSetBack = Math.max(out.longestNoSetBack, quiet); } else quiet = 0;
    if (drawnIn && !passHit && !setBack) lead += 1;
    if (setBack) {
      expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_blade');
      expect(w.z).not.toBe(solid.centre[2]); // he was taken out of the line
      out.setBacks += 1;
      if (Math.abs(xSeen - x) > touch) out.setBacksDrawnClear += 1;
      if (Math.abs(xDrawn - x) > touch) {
        out.setBacksDrawnClearSameTick += 1;
        out.clearSameTickM = Math.max(out.clearSameTickM, Math.abs(xDrawn - x) - touch);
      }
      if (drawnIn && !passHit) out.longestLead = Math.max(out.longestLead, lead);
      passHit = true;
      put();
    }
    if (!drawnIn && inPass && !passHit) out.passesNoSetBack += 1;
    inPass = drawnIn;
  }
  bridge.dispose();
  return out;
}

/** What was measured with the cure in, for (b) and (c): [ticks inside with no set-back, longest lead in ticks]. */
const MEASURED: Record<string, readonly [number, number]> = {
  'deck middle': [145, 4],
  'left deck edge': [59, 4],
  'right deck edge': [62, 4],
};

describe('Blade Bridge: the drawn blade is where the acting blade is (Rulings 538pm item 4, 538qa item 2)', () => {
  for (let b = 0; b < 4; b++) {
    for (const place of PLACES) {
      it(`blade ${b + 1}, walker standing at the ${place.name}: set back with the drawn blade touching him, each pass`, () => {
        const r = stand(b, place.x);
        console.log(`blade ${b + 1}, ${place.name} (x ${place.x}), ${TICKS} ticks: ${JSON.stringify(r)}`);
        expect(r.passes).toBeGreaterThan(10);
        expect(r.setBacks).toBeGreaterThan(10);
        expect(r.otherSide).toBe(0); // never on opposite sides of the bridge's middle
        expect(r.setBacksDrawnClear).toBe(0); // (a) no set-back with the drawn blade he was hit in clear of the walker
        expect(r.setBacksDrawnClearSameTick).toBeLessThanOrEqual(r.passes); // one tick on: the last tick of a pass at most
        expect(r.clearSameTickM).toBeLessThanOrEqual(ONE_TICK_M); // and then clear by one tick's travel at most
        expect(r.passesNoSetBack).toBe(0); // no pass of the drawn blade over the walker without a set-back
        // (b), (c): the made blade is 0.09 m wider to each side than the row that acts
        expect(r.insideNoSetBack).toBeLessThanOrEqual(MEASURED[place.name][0]); // (b)
        expect(r.longestLead).toBeLessThanOrEqual(MEASURED[place.name][1]); // (c)
      });
    }
  }
});
