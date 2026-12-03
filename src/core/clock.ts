// The fixed clock (kit/05-ARCHITECTURE.md, Determinism): the world steps clock.tickHz times a second.
// live: ticks follow real time in whole ticks, at most clock.maxCatchUpTicks for one drawn frame.
// tests: the test steps the ticks itself. capture: time is the frame index over clock.captureFps.

export interface ClockNumbers { tickHz: number; physicsSubsteps: number; captureFps: number; maxCatchUpTicks: number }

export class FixedClock {
  readonly tickHz: number;
  readonly physicsSubsteps: number;
  readonly captureFps: number;
  readonly maxCatchUpTicks: number;
  /** Whole ticks stepped so far. */
  tick = 0;
  /** True once a test or a capture has taken the clock: it no longer follows real time. */
  stepped = false;
  private lastRealMs: number | null = null;
  private owedMs = 0;

  constructor(n: ClockNumbers) {
    this.tickHz = n.tickHz; this.physicsSubsteps = n.physicsSubsteps; this.captureFps = n.captureFps; this.maxCatchUpTicks = n.maxCatchUpTicks;
  }
  get tickSeconds(): number { return 1 / this.tickHz; }
  get physicsStepSeconds(): number { return 1 / (this.tickHz * this.physicsSubsteps); }
  get ticksPerFrame(): number { return this.tickHz / this.captureFps; }
  /** In capture, time is the frame index over captureFps: the tick a frame lands on. */
  tickOfFrame(frame: number): number { return frame * this.ticksPerFrame; }
  secondsOfTick(tick: number): number { return tick / this.tickHz; }

  /**
   * Live only. Given the real time now (from src/core/realtime.ts), returns how many whole ticks to step for this
   * drawn frame: never more than maxCatchUpTicks. Time beyond that is dropped, so a slow machine runs slow and
   * never skips or spirals.
   */
  followRealTime(realNowMs: number): number {
    if (this.stepped) return 0;
    if (this.lastRealMs === null) { this.lastRealMs = realNowMs; return 0; }
    const tickMs = 1000 / this.tickHz;
    this.owedMs += Math.max(0, realNowMs - this.lastRealMs);
    this.lastRealMs = realNowMs;
    let n = Math.floor(this.owedMs / tickMs);
    if (n > this.maxCatchUpTicks) { n = this.maxCatchUpTicks; this.owedMs = 0; } else { this.owedMs -= n * tickMs; }
    return n;
  }
  /**
   * Live only: how far the time followed stands past the last whole tick, as a part of one tick, 0 to 1.
   * It never reaches the state: a session's draw alone blends the last two ticks by it. 1 once the clock is taken.
   */
  get owedFraction(): number {
    if (this.stepped) return 1;
    return Math.max(0, Math.min(1, this.owedMs / (1000 / this.tickHz)));
  }
  /** Stops following real time (tests, capture). */
  takeOver(): void { this.stepped = true; this.lastRealMs = null; this.owedMs = 0; }
  /** Gives the clock back to real time (live). */
  release(): void { this.stepped = false; this.lastRealMs = null; this.owedMs = 0; }
  /** Counts ticks that the world has stepped. */
  advance(ticks: number): void { this.tick += ticks; }
}
