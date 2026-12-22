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

/**
 * Rulings 538pf and 538pz: in live play the scheduled wait between two askings never exceeds this, for a file or a
 * section. Ruling 538qx: it caps the wait that is scheduled, not the time on the wall clock. Where the page itself
 * stands still (one long frame), two askings can lie further apart on the wall clock than this.
 */
export const ASK_AGAIN_MAX_GAP_MS = 10_000;

/** Wait before the next try after `failedTries` failed tries: 1 s, 2 s, 4 s, 8 s, then 10 s each time. */
export function sectionRetryWaitMs(failedTries: number): number {
  const n = Math.max(1, Math.floor(failedTries));
  return Math.min(ASK_AGAIN_MAX_GAP_MS, 1000 * 2 ** Math.min(n - 1, 5));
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
  /**
   * Told after each refused try of one made file (Ruling 538pa), before the wait. `waitedOn` is false for a read
   * no section waits on (Ruling 538pg, `askNotWaitedOn`): it is asked again, but no section is failed for it.
   */
  readonly onFileRefused?: (url: string, failedTries: number, waitMs: number, err: unknown, waitedOn: boolean) => void;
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

// ---------------------------------------------------------------------------------------------------------------
// Ruling 538pa: one made file refused, in live play.
//
// The rule: while a made file is refused, nothing made in code is drawn in its place, the section stays hidden,
// the door before it stays shut (on first load the loading screen stays up), and the game asks again without
// end (after 1 s, 2 s, then every 4 s). So the asking again is done here, at the download itself: the loader of a room never hears of the
// refusal, never reaches its fallback, and its promise stays open until the file has come. The scene reads
// `noMadeFileRefused()` before it shows a section or counts it ready.
//
// Where no rule is set (capture, the film, tests) every download is one try, as before.
// ---------------------------------------------------------------------------------------------------------------

/**
 * Wait before a refused made file is asked again, after `failedTries` refused tries: 1 s, 2 s, then 4 s each
 * time (Ruling 538pb item 3: the waits grow to a ceiling of a few seconds; Ruling 538pf: never above 10 s).
 */
export const MADE_FILE_RETRY_CEILING_MS = 4000;
export function madeFileRetryWaitMs(failedTries: number): number {
  const n = Math.max(1, Math.floor(failedTries));
  return Math.min(MADE_FILE_RETRY_CEILING_MS, ASK_AGAIN_MAX_GAP_MS, 1000 * 2 ** Math.min(n - 1, 5));
}

/** A made file is anything under an `assets/` or `assets-playable/` folder that is not program text. */
export function isMadeFileUrl(url: string): boolean {
  if (typeof url !== 'string' || url.length === 0) return false;
  if (url.startsWith('data:') || url.startsWith('blob:')) return false;
  const path = url.split('#')[0]!.split('?')[0]!;
  if (!/(^|\/)assets(-playable)?\//.test(path)) return false;
  return !/\.(m?js|css|map)$/i.test(path);
}

interface RefusedAsking {
  readonly url: string;
  failedTries: number;
  /** false for a read no section waits on (Ruling 538pg): asked again like any other, but it holds nothing. */
  readonly waitedOn: boolean;
}

/**
 * Ruling 538pg, items 1 and 3: a read no section waits on (a far model's step up to its full file, a sheet of
 * light or a card of dust asked for once the player is inside). It is asked again without end like every made
 * file, but while it is refused no section is held and no door stays shut for it. `onRefused` tells the asker of
 * each refused try, so that it can stop waiting and let the file come in later.
 */
export interface NotWaitedOn {
  readonly onRefused?: (url: string, failedTries: number) => void;
}

const refusedAskings = new Map<number, RefusedAsking>();
const notWaitedAskings = new Map<number, NotWaitedOn>();
let nextAsking = 1;
let noneRefusedWaiters: Array<() => void> = [];
let notWaitedNow: NotWaitedOn | null = null;

/**
 * Every made file asked for while `ask` runs (in the same turn: `loader.load(...)`, `loader.loadAsync(...)` and
 * `fetch(...)` all start their download at the call) is a read no section waits on. A download begun later, after
 * an `await` inside `ask`, is an ordinary one again.
 */
export function askNotWaitedOn<T>(ask: () => T, how: NotWaitedOn = {}): T {
  const before = notWaitedNow;
  notWaitedNow = how;
  try {
    return ask();
  } finally {
    notWaitedNow = before;
  }
}

/** The mark of the read being started at this moment: `null` for an ordinary read, one a section waits on. */
export function notWaitedOnNow(): NotWaitedOn | null {
  return notWaitedNow;
}

function waitedOnRefusedCount(): number {
  let n = 0;
  for (const a of refusedAskings.values()) if (a.waitedOn) n += 1;
  return n;
}

/**
 * A new asking that may be refused; the number is handed back to the two calls below. `notWaitedOn` is the mark
 * read when the download was started (`notWaitedOnNow()`); by default the mark of this moment.
 */
export function openMadeFileAsking(notWaitedOn: NotWaitedOn | null = notWaitedNow): number {
  const asking = nextAsking++;
  if (notWaitedOn) notWaitedAskings.set(asking, notWaitedOn);
  return asking;
}

/** The asking `asking` of `url` has now been refused `failedTries` times and will be made again. */
export function noteMadeFileRefused(asking: number, url: string, failedTries: number): void {
  const mark = notWaitedAskings.get(asking);
  const held = refusedAskings.get(asking);
  if (held) held.failedTries = failedTries;
  else refusedAskings.set(asking, { url, failedTries, waitedOn: mark === undefined });
  mark?.onRefused?.(url, failedTries);
}

/** The asking `asking` has been answered, or given up because the scene is gone. */
export function noteMadeFileAnswered(asking: number): void {
  notWaitedAskings.delete(asking);
  if (!refusedAskings.delete(asking)) return;
  if (waitedOnRefusedCount() > 0) return;
  const waiters = noneRefusedWaiters;
  noneRefusedWaiters = [];
  for (const wake of waiters) wake();
}

/** The made files refused at this moment, each with the number of refused tries so far. */
export function refusedMadeFiles(): Array<{ url: string; failedTries: number }> {
  const byUrl = new Map<string, number>();
  for (const a of refusedAskings.values()) byUrl.set(a.url, Math.max(byUrl.get(a.url) ?? 0, a.failedTries));
  return Array.from(byUrl, ([url, failedTries]) => ({ url, failedTries }));
}

/** True while no made file that a section waits on is refused (a read marked by `askNotWaitedOn` holds nothing). */
export function noMadeFileRefused(): boolean {
  return waitedOnRefusedCount() === 0;
}

/** Resolves once no made file that a section waits on is refused; at once when none is. */
export function whenNoMadeFileRefused(): Promise<void> {
  if (waitedOnRefusedCount() === 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    noneRefusedWaiters.push(resolve);
  });
}

/** For tests: forgets every refused asking and wakes whoever waits. */
export function forgetRefusedMadeFiles(): void {
  refusedAskings.clear();
  notWaitedAskings.clear();
  const waiters = noneRefusedWaiters;
  noneRefusedWaiters = [];
  for (const wake of waiters) wake();
}

type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function askedUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (typeof URL !== 'undefined' && input instanceof URL) return input.href;
  return (input as Request).url ?? '';
}

function askedMethod(input: RequestInfo | URL, init?: RequestInit): string {
  const fromInput = typeof input === 'object' && input !== null && 'method' in input ? (input as Request).method : undefined;
  return (init?.method ?? fromInput ?? 'GET').toUpperCase();
}

function askingStopped(input: RequestInfo | URL, init?: RequestInit): boolean {
  const fromInput = typeof input === 'object' && input !== null && 'signal' in input ? (input as Request).signal : undefined;
  return init?.signal?.aborted === true || fromInput?.aborted === true;
}

/**
 * Ruling 538qk item 2: who shows the page notice ("Still fetching …", `imageFetchRetry.ts`) hears of a made file
 * that is asked for by `fetch` (a model, a manifest) as it hears of a picture: at each refused try, when the file
 * has come, and when the asking has ended because the scene is gone. Nobody listens where no notice is installed.
 */
export interface MadeFileNotice {
  stillAsked(url: string, failedTries: number): void;
  came(url: string): void;
  ended(url: string, failedTries: number): void;
}

let madeFileNotice: MadeFileNotice | null = null;

export function setMadeFileNotice(next: MadeFileNotice | null): void {
  madeFileNotice = next;
}

/**
 * `orig` with the rule above: a read of a made file that is refused (the network fails, or the answer is not
 * a good one) is made again after 1 s, 2 s, then every 4 s, and the caller hears nothing until the file has
 * come. The refused answer is let go of before the next asking. Every other request, and every request where
 * no rule is set, goes straight through.
 */
export function askMadeFilesAgain(orig: FetchFn): FetchFn {
  return function madeFileFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const rule = active;
    const url = askedUrl(input);
    if (!rule || !isMadeFileUrl(url) || askedMethod(input, init) !== 'GET') return orig(input, init);
    const again = typeof Request !== 'undefined' && input instanceof Request;
    // Whether a section waits on this file is read now, as the download starts (Ruling 538pg).
    const notWaitedOn = notWaitedOnNow();
    const asking = openMadeFileAsking(notWaitedOn);
    return (async () => {
      let failedTries = 0;
      for (;;) {
        let answer: Response | null = null;
        let err: unknown = null;
        try {
          answer = await orig(again ? (input as Request).clone() : input, init);
          if (answer.ok || answer.status === 0) {
            noteMadeFileAnswered(asking);
            if (failedTries > 0) madeFileNotice?.came(url);
            return answer;
          }
          err = new Error(`answer ${answer.status} for ${url}`);
        } catch (e) {
          if (askingStopped(input, init)) {
            noteMadeFileAnswered(asking);
            if (failedTries > 0) madeFileNotice?.came(url);
            throw e;
          }
          err = e;
        }
        failedTries += 1;
        const giveUp = (): Response => {
          noteMadeFileAnswered(asking);
          // The scene is gone: the asking has ended, and the notice says so (as for a picture).
          madeFileNotice?.ended(url, failedTries);
          if (answer) return answer;
          throw err;
        };
        if (!rule.keepGoing()) return giveUp();
        const waitMs = madeFileRetryWaitMs(failedTries);
        noteMadeFileRefused(asking, url, failedTries);
        madeFileNotice?.stillAsked(url, failedTries);
        rule.onFileRefused?.(url, failedTries, waitMs, err, notWaitedOn === null);
        await rule.sleep(waitMs);
        if (!rule.keepGoing()) return giveUp();
        // The refused answer is released before the file is asked for again (Ruling 538pb item 3).
        if (answer?.body) void answer.body.cancel().catch(() => {});
      }
    })();
  };
}

let fetchBeforeUs: FetchFn | null = null;
let fetchOfOurs: FetchFn | null = null;

/** Puts `askMadeFilesAgain` around the page's `fetch`. Done once by the scene for live play; safe to call twice. */
export function installMadeFileAskAgain(): void {
  if (fetchOfOurs || typeof globalThis.fetch !== 'function') return;
  fetchBeforeUs = globalThis.fetch as FetchFn;
  const before = fetchBeforeUs;
  fetchOfOurs = askMadeFilesAgain((input, init) => before.call(globalThis, input, init));
  const mine = fetchOfOurs;
  (globalThis as { fetch: FetchFn }).fetch = mine;
}

/** Takes it off again, if nothing else has been put around `fetch` since. */
export function uninstallMadeFileAskAgain(): void {
  if (!fetchOfOurs) return;
  if ((globalThis as { fetch: FetchFn }).fetch === fetchOfOurs && fetchBeforeUs) {
    (globalThis as { fetch: FetchFn }).fetch = fetchBeforeUs;
  }
  fetchOfOurs = null;
  fetchBeforeUs = null;
}
