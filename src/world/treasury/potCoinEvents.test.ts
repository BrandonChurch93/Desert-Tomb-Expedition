// Unit proof for Ruling 538ro part B, item 2: Area 4a pot & coin sound events (P07, P09, P10, P11, P12, P17, P18).

import { describe, it, expect } from 'vitest';
import {
  buildTreasuryUnit,
  TREASURY_AREA_ID,
  TREASURY_BOUNDS,
  TREASURY_COINS_DEFAULT_POS,
  TREASURY_POT_COIN_CUE_MAP,
  TREASURY_POT_DEFAULT_POS,
  TreasuryPotCoinEmitter,
  toTreasuryWalkEvent,
  type TreasuryPotSizeClass,
  type TreasurySoundEvent,
} from './index';
import { TREASURY_AMPHORAE } from './spec';

function expectInsideTreasury(pos: readonly [number, number, number]): void {
  expect(pos[0]).toBeGreaterThanOrEqual(TREASURY_BOUNDS.min[0]);
  expect(pos[0]).toBeLessThanOrEqual(TREASURY_BOUNDS.max[0]);
  expect(pos[1]).toBeGreaterThanOrEqual(TREASURY_BOUNDS.min[1]);
  expect(pos[1]).toBeLessThanOrEqual(TREASURY_BOUNDS.max[1]);
  expect(pos[2]).toBeGreaterThanOrEqual(TREASURY_BOUNDS.min[2]);
  expect(pos[2]).toBeLessThanOrEqual(TREASURY_BOUNDS.max[2]);
}

describe('Area 4a pot & coin sound events (P07, P09, P10, P11, P12, P17, P18)', () => {
  it('maps all seven event names 1-to-1 to sound/cues.json IDs P07, P09, P10, P11, P12, P17, P18', () => {
    expect(TREASURY_POT_COIN_CUE_MAP).toEqual({
      treasury_pot_pickup: 'P07',
      treasury_pot_smash: 'P09',
      treasury_pot_prybar_break: 'P10',
      treasury_shards_scatter: 'P11',
      treasury_jar_break: 'P12',
      treasury_coins_drop: 'P17',
      treasury_coin_single_drop: 'P18',
    });
    expect(Object.keys(TREASURY_POT_COIN_CUE_MAP)).toHaveLength(7);
  });

  it('emits all seven spatial events inside TREASURY_BOUNDS via push subscribers and pull drain', () => {
    const emitter = new TreasuryPotCoinEmitter();
    const pushed: TreasurySoundEvent[] = [];
    const unsubscribe = emitter.subscribe((ev) => pushed.push(ev));

    // P07: pot picked up
    emitter.emitPotPickup(10, 'pot_a', TREASURY_POT_DEFAULT_POS, 2);
    // P09 + automatic P11: pot smashes on stone (five sizes)
    emitter.emitPotSmash(20, 'pot_a', TREASURY_POT_DEFAULT_POS, 2);
    // P10 + automatic P11: pot broken by pry bar
    emitter.emitPotPrybarBreak(30, 'pot_b', [8.6, -3.2, -38.1], 4);
    // P12 + automatic P11: big storage jar breaks
    emitter.emitJarBreak(40, TREASURY_AMPHORAE[0].id);
    // P17: coins poured or dropped
    emitter.emitCoinsDrop(50, 'treasury_gold_coins', TREASURY_COINS_DEFAULT_POS, 15);
    // P18: one coin on stone
    emitter.emitSingleCoinDrop(60, 'treasury_single_coin', TREASURY_COINS_DEFAULT_POS);

    unsubscribe();

    const drained = emitter.drain();
    expect(drained).toEqual(pushed);
    expect(emitter.pendingCount()).toBe(0);
    expect(emitter.drain()).toEqual([]);

    const cues = drained.map((e) => e.cue);
    expect(cues).toEqual(['P07', 'P09', 'P11', 'P10', 'P11', 'P12', 'P11', 'P17', 'P18']);

    const uniqueCues = new Set(cues);
    expect(uniqueCues).toEqual(new Set(['P07', 'P09', 'P10', 'P11', 'P12', 'P17', 'P18']));

    for (const ev of drained) {
      expect(ev.spatial).toBe(true);
      expect(ev.areaId).toBe(TREASURY_AREA_ID);
      expectInsideTreasury(ev.position);
      expect(TREASURY_POT_COIN_CUE_MAP[ev.event]).toBe(ev.cue);
    }

    // Automatic P11 shards follow-up carries each break's sourceBreak and exact position
    const shards = drained.filter((e) => e.cue === 'P11');
    expect(shards.map((s) => s.sourceBreak)).toEqual(['pot_smash', 'pot_prybar', 'jar_break']);
    expect(shards[2].position).toEqual([
      TREASURY_AMPHORAE[0].centre[0],
      TREASURY_AMPHORAE[0].centre[1] + 0.1,
      TREASURY_AMPHORAE[0].centre[2],
    ]);
  });

  it('supports all 5 pot size classes for P09, prevents double-breaking the same jar/pot, and routes coinCount === 1 to P18', () => {
    const emitter = new TreasuryPotCoinEmitter();
    for (const size of [1, 2, 3, 4, 5] as TreasuryPotSizeClass[]) {
      const res = emitter.emitPotSmash(size * 10, `pot_${size}`, TREASURY_POT_DEFAULT_POS, size);
      expect(res).not.toBeNull();
      expect(res![0].sizeClass).toBe(size);
      expect(res![1].cue).toBe('P11');
    }

    // Double-breaking same pot or same jar is ignored until reset
    expect(emitter.emitPotSmash(99, 'pot_1')).toBeNull();
    expect(emitter.emitPotPrybarBreak(100, 'pot_1')).toBeNull();
    expect(emitter.emitJarBreak(101, TREASURY_AMPHORAE[1].id)).not.toBeNull();
    expect(emitter.emitJarBreak(102, TREASURY_AMPHORAE[1].id)).toBeNull();

    // coinCount === 1 routes to P18; coinCount >= 2 routes to P17
    const one = emitter.emitCoinsDrop(110, 'single', TREASURY_COINS_DEFAULT_POS, 1);
    expect(one.event).toBe('treasury_coin_single_drop');
    expect(one.cue).toBe('P18');
    expect(one.coinCount).toBe(1);

    const many = emitter.emitCoinsDrop(111, 'pile', TREASURY_COINS_DEFAULT_POS, 8);
    expect(many.event).toBe('treasury_coins_drop');
    expect(many.cue).toBe('P17');
    expect(many.coinCount).toBe(8);

    // Reset allows jars and pots to break again
    emitter.reset();
    expect(emitter.pendingCount()).toBe(0);
    expect(emitter.emitJarBreak(120, TREASURY_AMPHORAE[1].id)).not.toBeNull();
  });

  it('translates 494qu WalkEvents via ingestWalkEvents (with automatic P11 shards) and exports toTreasuryWalkEvent', () => {
    const emitter = new TreasuryPotCoinEmitter();
    const walkEvents = [
      { tick: 1, detail: 'treasury_pot_pickup', cue: 'P07' },
      { tick: 2, detail: 'treasury_pot_smash', cue: 'P09' },
      { tick: 3, detail: 'treasury_jar_break', cue: 'P12' },
      { tick: 4, detail: 'treasury_coins_drop', cue: 'P17' },
      { tick: 5, detail: 'treasury_coin_single_drop', cue: 'P18' },
      { tick: 6, detail: 'unrelated_event', cue: 'H01' },
    ];

    const nextIdx = emitter.ingestWalkEvents(walkEvents, 0);
    expect(nextIdx).toBe(walkEvents.length);
    const out = emitter.drain();
    expect(out.map((e) => e.cue)).toEqual(['P07', 'P09', 'P11', 'P12', 'P11', 'P17', 'P18']);

    const roundTrip = toTreasuryWalkEvent(out[0]);
    expect(roundTrip).toEqual({
      tick: 1,
      type: 'tool',
      cue: 'P07',
      detail: 'treasury_pot_pickup',
    });
  });

  it('exposes potCoinEvents on buildTreasuryUnit() and clears subscribers/queue on dispose()', () => {
    const unit = buildTreasuryUnit({ tier: 'rough' });
    const received: TreasurySoundEvent[] = [];
    unit.potCoinEvents.subscribe((ev) => received.push(ev));

    unit.potCoinEvents.emitSingleCoinDrop(77);
    expect(received).toHaveLength(1);
    expect(received[0].cue).toBe('P18');
    expect(unit.potCoinEvents.pendingCount()).toBe(1);

    unit.dispose();
    expect(unit.potCoinEvents.pendingCount()).toBe(0);
    // Subscriber was cleared on dispose
    unit.potCoinEvents.emitPotPickup(78);
    expect(received).toHaveLength(1);
  });
});
