import { describe, expect, it } from 'vitest';
import {
  BRIDGE_SHAFT,
  fallsIntoBridgeShaft,
  onBridgeDeck,
} from '../../scenes/colliders';
import { BRIDGE_DECK_SPEC } from './spec';

describe('Area 5 bridge deck solid threshold (Job 494xi)', () => {
  const freeEndRadiusM = BRIDGE_DECK_SPEC.totalLength; // 7.5 m from far-ledge hinge z = -63.5 to near lip z = -56.0
  const freeEndDropM = (p: number): number =>
    freeEndRadiusM * Math.sin((1 - p) * (Math.PI * 0.5));

  it('measures exact swingProgress where free end is within 0.03 m of rest', () => {
    const pFor003 = 1 - Math.asin(0.03 / freeEndRadiusM) / (Math.PI * 0.5);
    expect(pFor003).toBeCloseTo(0.9974535, 6);
    expect(freeEndDropM(pFor003)).toBeCloseTo(0.03, 6);
    // At Treasury repro 0.992, the free end is 0.09425 m below rest (0.72 deg tilt).
    expect(freeEndDropM(0.992)).toBeCloseTo(0.094245, 5);
  });

  it('pins both sides of the 0.99 edge (0.989 false, 0.99 and 0.992 and 1.0 true)', () => {
    expect(onBridgeDeck(0, -60, 0.989)).toBe(false);
    expect(fallsIntoBridgeShaft(0, -60, 0.989)).toBe(true);
    expect(onBridgeDeck(0, -60, 0.99)).toBe(true);
    expect(fallsIntoBridgeShaft(0, -60, 0.99)).toBe(false);
    expect(onBridgeDeck(0.0, -56.1, 0.992, 0)).toBe(true);
    expect(fallsIntoBridgeShaft(0.0, -56.1, 0.992, 0)).toBe(false);
    expect(onBridgeDeck(0.0, -56.1, 1.0, 0)).toBe(true);
    expect(fallsIntoBridgeShaft(0.0, -56.1, 1.0, 0)).toBe(false);
  });

  it('keeps the fall for a visibly-up/down deck (0.0, 0.5, 0.90, 0.95)', () => {
    for (const p of [0.0, 0.5, 0.9, 0.95]) {
      expect(onBridgeDeck(0.0, -56.1, p, 0)).toBe(false);
      expect(fallsIntoBridgeShaft(0.0, -56.1, p, 0)).toBe(true);
    }
  });

  it('preserves the pit outside |x| <= 0.80 m (Hazard 2: pit as designed)', () => {
    expect(BRIDGE_SHAFT.deckHalfWidthM).toBeCloseTo(0.8, 6);
    expect(onBridgeDeck(-0.82, -56.05, 1.0, 0)).toBe(false);
    expect(fallsIntoBridgeShaft(-0.82, -56.05, 1.0, 0)).toBe(true);
  });
});
