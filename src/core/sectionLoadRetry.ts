/**
 * A failed download of a section of the tomb, in live play (Ruling 538ml item 2).
 *
 * The rule: a failed section download counts as not ready. The door to that section stays shut, its hold cue
 * shows, and the download is tried again with waits that lengthen, without end. The room's code-built shell is
 * never shown in its place.
 *
 * This file holds the one rule for the waits and the loop. It draws nothing and imports nothing, so the scene can
 * set the rule without pulling a room's loader into the first download.
 */

/** Wait before the next try after `failedTries` failed tries: 1 s, 2 s, 4 s, 8 s, 16 s, then 30 s each time. */
export function sectionRetryWaitMs(failedTries: number): number {
  const n = Math.max(1, Math.floor(failedTries));
  return Math.min(30_000, 1000 * 2 ** Math.min(n - 1, 5));
}

export interface SectionLoadRetry {
  /** Waits `ms`; a test passes its own so no real time runs. */
  readonly sleep: (ms: number) => Promise<void>;
  /** False once the scene is gone: the loop stops and the last error is thrown. */
  readonly keepGoing: () => boolean;
  /** Told after each failed try, before the wait. */
  readonly onFailed?: (section: string, failedTries: number, waitMs: number, err: unknown) => void;
  /** Told once the section has loaded, with the number of tries that failed before it. */
  readonly onLoaded?: (section: string, failedTries: number) => void;
}

let active: SectionLoadRetry | null = null;

/** Set by the scene for live play; `null` (the start value) means one try, as before. */
export function setSectionLoadRetry(next: SectionLoadRetry | null): void {
  active = next;
}

export function sectionLoadRetry(): SectionLoadRetry | null {
  return active;
}

/** Tries `load` until it passes, waiting longer after each failure. Never gives up while `keepGoing()` holds. */
export async function loadWithoutEnd<T>(section: string, load: () => Promise<T>, rule: SectionLoadRetry): Promise<T> {
  let failedTries = 0;
  for (;;) {
    try {
      const value = await load();
      rule.onLoaded?.(section, failedTries);
      return value;
    } catch (err) {
      failedTries += 1;
      if (!rule.keepGoing()) throw err;
      const waitMs = sectionRetryWaitMs(failedTries);
      rule.onFailed?.(section, failedTries, waitMs, err);
      await rule.sleep(waitMs);
      if (!rule.keepGoing()) throw err;
    }
  }
}

/** One try where no rule is set (capture, tests, the film); tries without end where the scene has set one. */
export function loadSection<T>(section: string, load: () => Promise<T>): Promise<T> {
  const rule = active;
  return rule ? loadWithoutEnd(section, load, rule) : load();
}
