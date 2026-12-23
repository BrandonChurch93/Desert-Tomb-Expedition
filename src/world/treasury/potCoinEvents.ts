// Pure, deterministic Area 4a (Side Treasury) pot and coin sound event emitter (Ruling 538ro part B, item 2).
// Emits the seven events waited on by sound cues P07, P09, P10, P11, P12, P17, and P18.
// Zero DOM, zero WebAudio, zero Math.random; lives strictly inside src/world/treasury/.

import { TREASURY_AMPHORAE, TREASURY_AREA_ID, TREASURY_GOLD_HEAP } from './spec';

export type TreasurySoundVec3 = readonly [number, number, number];

export type TreasurySoundEventName =
  | 'treasury_pot_pickup'
  | 'treasury_pot_smash'
  | 'treasury_pot_prybar_break'
  | 'treasury_shards_scatter'
  | 'treasury_jar_break'
  | 'treasury_coins_drop'
  | 'treasury_coin_single_drop';

export type TreasurySoundCueId = 'P07' | 'P09' | 'P10' | 'P11' | 'P12' | 'P17' | 'P18';

export type TreasuryPotSizeClass = 1 | 2 | 3 | 4 | 5;

export type TreasuryBreakCause = 'pot_smash' | 'pot_prybar' | 'jar_break';

export interface TreasurySoundEvent {
  readonly event: TreasurySoundEventName;
  readonly cue: TreasurySoundCueId;
  readonly tick: number;
  readonly position: TreasurySoundVec3;
  readonly spatial: true;
  readonly areaId: typeof TREASURY_AREA_ID;
  readonly propId: string;
  /** 1..5 size bucket for P09 ('Five sizes') or jar/pot class; undefined for coin events. */
  readonly sizeClass?: TreasuryPotSizeClass;
  /** Break cause for P11 ('After any break'). */
  readonly sourceBreak?: TreasuryBreakCause;
  /** Coin count for P17 (>= 2) or P18 (1). */
  readonly coinCount?: number;
}

export interface TreasuryWalkEventLike {
  readonly tick: number;
  readonly type: 'tool' | 'mechanism';
  readonly cue: string;
  readonly detail: string;
}

export type TreasurySoundEventListener = (event: TreasurySoundEvent) => void;

/** Exact 1-to-1 mapping between the 7 Treasury pot/coin event names and sound/cues.json IDs. */
export const TREASURY_POT_COIN_CUE_MAP: Readonly<Record<TreasurySoundEventName, TreasurySoundCueId>> = {
  treasury_pot_pickup: 'P07',
  treasury_pot_smash: 'P09',
  treasury_pot_prybar_break: 'P10',
  treasury_shards_scatter: 'P11',
  treasury_jar_break: 'P12',
  treasury_coins_drop: 'P17',
  treasury_coin_single_drop: 'P18',
};

/** Default loose clay pot world position beside the south-wall clay jars cluster (matches 494qu). */
export const TREASURY_POT_DEFAULT_POS: TreasurySoundVec3 = [8.45, -3.2, -37.85];

/** Default coins world position at the south-west edge of TREASURY_GOLD_HEAP (matches 494qu). */
export const TREASURY_COINS_DEFAULT_POS: TreasurySoundVec3 = [
  TREASURY_GOLD_HEAP.centre[0] - 0.382,
  TREASURY_GOLD_HEAP.centre[1] + 0.1,
  TREASURY_GOLD_HEAP.centre[2] + TREASURY_GOLD_HEAP.size[2] * 0.5 - 0.1,
];

function copyPos(p: TreasurySoundVec3): TreasurySoundVec3 {
  return [p[0], p[1], p[2]];
}

function clampSizeClass(sizeClass: number | undefined): TreasuryPotSizeClass {
  if (sizeClass === undefined || !Number.isFinite(sizeClass)) return 3;
  const rounded = Math.round(sizeClass);
  if (rounded <= 1) return 1;
  if (rounded >= 5) return 5;
  return rounded as TreasuryPotSizeClass;
}

function jarPositionById(jarId: string): TreasurySoundVec3 {
  const found = TREASURY_AMPHORAE.find((a) => a.id === jarId) ?? TREASURY_AMPHORAE[0];
  return [found.centre[0], found.centre[1] + 0.1, found.centre[2]];
}

/** Convert a TreasurySoundEvent into the WalkEvent shape stored on FullWalkState.events. */
export function toTreasuryWalkEvent(ev: TreasurySoundEvent): TreasuryWalkEventLike {
  const type: 'tool' | 'mechanism' =
    ev.event === 'treasury_pot_pickup' ||
    ev.event === 'treasury_coins_drop' ||
    ev.event === 'treasury_coin_single_drop'
      ? 'tool'
      : 'mechanism';
  return {
    tick: ev.tick,
    type,
    cue: ev.cue,
    detail: ev.event,
  };
}

/**
 * Deterministic event emitter for Area 4a pot and coin interactions.
 * Supports both push subscribers (`subscribe`) and frame-stepped pull draining (`drain`),
 * plus translation of WalkEvents emitted by `494qu` (`ingestWalkEvents`).
 */
export class TreasuryPotCoinEmitter {
  private readonly listeners = new Set<TreasurySoundEventListener>();
  private readonly queue: TreasurySoundEvent[] = [];
  private readonly brokenJarIds = new Set<string>();
  private readonly brokenPotIds = new Set<string>();

  subscribe(listener: TreasurySoundEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Pull and clear all pending events emitted since the previous drain. */
  drain(): TreasurySoundEvent[] {
    if (this.queue.length === 0) return [];
    const out = this.queue.slice();
    this.queue.length = 0;
    return out;
  }

  pendingCount(): number {
    return this.queue.length;
  }

  reset(): void {
    this.queue.length = 0;
    this.brokenJarIds.clear();
    this.brokenPotIds.clear();
  }

  dispose(): void {
    this.listeners.clear();
    this.reset();
  }

  private emit(ev: TreasurySoundEvent): TreasurySoundEvent {
    this.queue.push(ev);
    for (const listener of this.listeners) {
      listener(ev);
    }
    return ev;
  }

  /** P07 — Pot picked up (Fired clay, hollow. The treasury). */
  emitPotPickup(
    tick: number,
    propId = 'treasury_clay_pot_01',
    position: TreasurySoundVec3 = TREASURY_POT_DEFAULT_POS,
    sizeClass: TreasuryPotSizeClass = 3,
  ): TreasurySoundEvent {
    return this.emit({
      event: 'treasury_pot_pickup',
      cue: 'P07',
      tick,
      position: copyPos(position),
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId,
      sizeClass: clampSizeClass(sizeClass),
    });
  }

  /** P09 — Pot smashes on stone (thrown or dropped, five sizes) + automatic P11 shards scatter. */
  emitPotSmash(
    tick: number,
    propId = 'treasury_clay_pot_01',
    position: TreasurySoundVec3 = TREASURY_POT_DEFAULT_POS,
    sizeClass: TreasuryPotSizeClass = 3,
  ): readonly [TreasurySoundEvent, TreasurySoundEvent] | null {
    if (this.brokenPotIds.has(propId)) return null;
    this.brokenPotIds.add(propId);
    const pos = copyPos(position);
    const clamped = clampSizeClass(sizeClass);
    const smash = this.emit({
      event: 'treasury_pot_smash',
      cue: 'P09',
      tick,
      position: pos,
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId,
      sizeClass: clamped,
    });
    const shards = this.emitShardsScatter(tick, propId, pos, 'pot_smash', clamped);
    return [smash, shards];
  }

  /** P10 — Pot broken by the pry bar + automatic P11 shards scatter. */
  emitPotPrybarBreak(
    tick: number,
    propId = 'treasury_clay_pot_01',
    position: TreasurySoundVec3 = TREASURY_POT_DEFAULT_POS,
    sizeClass: TreasuryPotSizeClass = 3,
  ): readonly [TreasurySoundEvent, TreasurySoundEvent] | null {
    if (this.brokenPotIds.has(propId)) return null;
    this.brokenPotIds.add(propId);
    const pos = copyPos(position);
    const clamped = clampSizeClass(sizeClass);
    const brk = this.emit({
      event: 'treasury_pot_prybar_break',
      cue: 'P10',
      tick,
      position: pos,
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId,
      sizeClass: clamped,
    });
    const shards = this.emitShardsScatter(tick, propId, pos, 'pot_prybar', clamped);
    return [brk, shards];
  }

  /** P11 — Shards scatter and settle (After any break). */
  emitShardsScatter(
    tick: number,
    propId: string,
    position: TreasurySoundVec3 = TREASURY_POT_DEFAULT_POS,
    sourceBreak: TreasuryBreakCause = 'pot_smash',
    sizeClass?: TreasuryPotSizeClass,
  ): TreasurySoundEvent {
    return this.emit({
      event: 'treasury_shards_scatter',
      cue: 'P11',
      tick,
      position: copyPos(position),
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId,
      sourceBreak,
      ...(sizeClass !== undefined ? { sizeClass: clampSizeClass(sizeClass) } : {}),
    });
  }

  /** P12 — Big storage jar breaks (spills grain) + automatic P11 shards scatter. */
  emitJarBreak(
    tick: number,
    jarId: string = TREASURY_AMPHORAE[0].id,
    position?: TreasurySoundVec3,
  ): readonly [TreasurySoundEvent, TreasurySoundEvent] | null {
    if (this.brokenJarIds.has(jarId)) return null;
    this.brokenJarIds.add(jarId);
    const pos = copyPos(position ?? jarPositionById(jarId));
    const jarEv = this.emit({
      event: 'treasury_jar_break',
      cue: 'P12',
      tick,
      position: pos,
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId: jarId,
      sizeClass: 5,
    });
    const shards = this.emitShardsScatter(tick, jarId, pos, 'jar_break', 5);
    return [jarEv, shards];
  }

  /**
   * P17 — Coins poured or dropped (`coinCount >= 2`).
   * Routes to P18 (`treasury_coin_single_drop`) when `coinCount === 1`.
   */
  emitCoinsDrop(
    tick: number,
    propId = 'treasury_gold_coins',
    position: TreasurySoundVec3 = TREASURY_COINS_DEFAULT_POS,
    coinCount = 12,
  ): TreasurySoundEvent {
    const count = Math.max(1, Math.round(Number.isFinite(coinCount) ? coinCount : 12));
    if (count === 1) {
      return this.emitSingleCoinDrop(tick, propId, position);
    }
    return this.emit({
      event: 'treasury_coins_drop',
      cue: 'P17',
      tick,
      position: copyPos(position),
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId,
      coinCount: count,
    });
  }

  /** P18 — One coin on stone (It rings, spins and settles). */
  emitSingleCoinDrop(
    tick: number,
    propId = 'treasury_single_coin',
    position: TreasurySoundVec3 = TREASURY_COINS_DEFAULT_POS,
  ): TreasurySoundEvent {
    return this.emit({
      event: 'treasury_coin_single_drop',
      cue: 'P18',
      tick,
      position: copyPos(position),
      spatial: true,
      areaId: TREASURY_AREA_ID,
      propId,
      coinCount: 1,
    });
  }

  /**
   * Translate new WalkEvents (e.g. from FullWalkState.events emitted by 494qu) starting at `fromIndex`
   * into spatial TreasurySoundEvents, including automatic P11 shards follow-up after any break.
   * Returns the next index to pass on the following frame.
   */
  ingestWalkEvents(
    events: readonly { readonly tick: number; readonly detail: string; readonly cue?: string }[],
    fromIndex = 0,
  ): number {
    const start = fromIndex < 0 || fromIndex > events.length ? 0 : fromIndex;
    for (let i = start; i < events.length; i++) {
      const ev = events[i];
      switch (ev.detail) {
        case 'treasury_pot_pickup':
          this.emitPotPickup(ev.tick);
          break;
        case 'treasury_pot_smash':
          this.emitPotSmash(ev.tick);
          break;
        case 'treasury_pot_prybar_break':
          this.emitPotPrybarBreak(ev.tick);
          break;
        case 'treasury_shards_scatter':
          this.emitShardsScatter(ev.tick, 'treasury_clay_pot_01');
          break;
        case 'treasury_jar_break': {
          const nextJar =
            TREASURY_AMPHORAE.find((a) => !this.brokenJarIds.has(a.id))?.id ??
            `${TREASURY_AMPHORAE[0].id}_${ev.tick}`;
          this.emitJarBreak(ev.tick, nextJar);
          break;
        }
        case 'treasury_coins_drop':
          this.emitCoinsDrop(ev.tick);
          break;
        case 'treasury_coin_single_drop':
          this.emitSingleCoinDrop(ev.tick);
          break;
        default:
          break;
      }
    }
    return events.length;
  }
}
