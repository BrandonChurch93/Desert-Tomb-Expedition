// The one place that reads real time. Only the live clock may use it, to follow real time in whole ticks.
// Nothing here reaches a pixel or a decision except through FixedClock.followRealTime (kit/05-ARCHITECTURE.md, Determinism).
// The check in src/core/nowallclock.test.ts allows the wall clock in this file and nowhere else under src/.
export function realNowMs(): number {
  return performance.now();
}
