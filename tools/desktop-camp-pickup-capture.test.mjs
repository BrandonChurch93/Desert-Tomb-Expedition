import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  CAMP_TARGETS,
  ORDINARY_DESKTOP_BINDINGS,
  assertDesktopCarryState,
  chooseTurnKey,
  computeLampYawErrorDeg,
} from './desktop-camp-pickup-capture.mjs';

test('driver bindings match actual ordinary desktop listeners in src/main.ts', () => {
  const mainSrc = readFileSync(resolve('src/main.ts'), 'utf8');
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.walkForward}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.turnLeft}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.turnRight}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.interact}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.dropHeld}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.lookDownMouseDrag.pressEvent}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.lookDownMouseDrag.moveEvent}'`));
  assert.match(mainSrc, new RegExp(`'${ORDINARY_DESKTOP_BINDINGS.lookDownMouseDrag.releaseEvent}'`));
  assert.match(mainSrc, /pitchDelta\s*-=\s*e\.movementY\s*\*\s*0\.0025/);
});

test('lamp turn direction chooses ArrowRight when lamp yaw is smaller than walker yaw (R34 pose -> lamp)', () => {
  const r34Walker = { x: 23.683, z: 54.657, yaw: 1.332, pitch: -0.1 };
  const lamp = computeLampYawErrorDeg(r34Walker);
  assert.ok(lamp.signedYawErrorDeg < -85, `expected ~ -91.4 deg, got ${lamp.signedYawErrorDeg}`);
  assert.equal(chooseTurnKey(lamp.signedYawErrorRad), 'ArrowRight');
  assert.equal(chooseTurnKey(0.02), null);
  assert.equal(chooseTurnKey(0.4), 'ArrowLeft');
});

test('rejects both R32 failure states, unlit carry, off-axis R34 lamp pose, non-look-down drop, and stale frames', () => {
  // R32 failure 1: torch unlit + disc in main_hand + prybar in camp_crate
  const r32Carry = {
    tick: 16,
    walker: { x: 25.2, z: 54.9, yaw: 1.384, pitch: -0.1 },
    tools: {
      inventory: {
        torch: { location: 'other_hand', lit: false },
        prybar: { location: 'camp_crate', lit: false },
        disc: { location: 'main_hand', lit: false },
      },
    },
  };
  const g1 = assertDesktopCarryState('both_lit_carry', r32Carry, { freshDrawsAfterMutation: 2 });
  assert.equal(g1.ok, false);
  assert.ok(g1.reasons.some((r) => r.includes('torch.lit=false')));
  assert.ok(g1.reasons.some((r) => r.includes('prybar.location=camp_crate')));

  // R32 failure 2: torch unlit + disc dropped + prybar still in camp_crate + level pitch
  const r32Drop = {
    tick: 17,
    walker: { x: 25.2, z: 54.9, yaw: 1.384, pitch: -0.1 },
    tools: {
      inventory: {
        torch: { location: 'other_hand', lit: false },
        prybar: { location: 'camp_crate', lit: false },
        disc: { location: 'ground', lit: false },
      },
    },
  };
  const g2 = assertDesktopCarryState('right_dropped_left_lit_lookdown', r32Drop, { freshDrawsAfterMutation: 2 });
  assert.equal(g2.ok, false);
  assert.ok(g2.reasons.some((r) => r.includes('torch.lit=false')));
  assert.ok(g2.reasons.some((r) => r.includes('prybar.location=camp_crate')));
  assert.ok(g2.reasons.some((r) => r.includes('not_looking_down')));

  // R34 off-axis lamp pose (-91.4 deg) must also be rejected for both_lit_carry
  const r34OffAxis = {
    tick: 90,
    walker: { x: 23.683, z: 54.657, yaw: 1.332, pitch: -0.1 },
    tools: {
      inventory: {
        torch: { location: 'other_hand', lit: true },
        prybar: { location: 'main_hand', lit: false },
        disc: { location: 'rides_at', lit: false },
      },
    },
  };
  const g3 = assertDesktopCarryState('both_lit_carry', r34OffAxis, { freshDrawsAfterMutation: 2 });
  assert.equal(g3.ok, false);
  assert.ok(g3.reasons.some((r) => r.includes('not_facing_lamp')));

  // Genuine lit carry facing lamp passes only with >= 2 fresh draws
  const genuineBoth = {
    tick: 120,
    walker: { x: 23.683, z: 54.657, yaw: -0.25, pitch: -0.1 },
    tools: {
      inventory: {
        torch: { location: 'other_hand', lit: true },
        prybar: { location: 'main_hand', lit: false },
        disc: { location: 'rides_at', lit: false },
      },
    },
  };
  assert.equal(assertDesktopCarryState('both_lit_carry', genuineBoth, { freshDrawsAfterMutation: 1 }).ok, false);
  assert.deepEqual(
    assertDesktopCarryState('both_lit_carry', genuineBoth, {
      freshDrawsAfterMutation: CAMP_TARGETS.minFreshDrawsAfterMutation,
    }),
    { ok: true, reasons: [] },
  );

  // Genuine drop with ordinary look-down passes
  const genuineDrop = {
    tick: 125,
    walker: { x: 23.683, z: 54.657, yaw: -0.25, pitch: -0.85 },
    tools: {
      inventory: {
        torch: { location: 'other_hand', lit: true },
        prybar: { location: 'ground', lit: false },
        disc: { location: 'rides_at', lit: false },
      },
    },
  };
  assert.deepEqual(
    assertDesktopCarryState('right_dropped_left_lit_lookdown', genuineDrop, {
      freshDrawsAfterMutation: CAMP_TARGETS.minFreshDrawsAfterMutation,
    }),
    { ok: true, reasons: [] },
  );
});
