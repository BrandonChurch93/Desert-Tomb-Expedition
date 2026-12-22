import {
  askNotWaitedOn,
  madeFileRetryWaitMs,
  noteMadeFileAnswered,
  noteMadeFileRefused,
  notWaitedOnNow,
  openMadeFileAsking,
  sectionLoadRetry,
} from '../../core/sectionLoadRetry';
import { loudInOneTry, readMadeFile } from './oneTry';

/**
 * Ruling 538pg: a read no section waits on.
 *
 * Some of the Gallery's made files are not what a section stands or falls by: a far king's step up from his
 * lighter made model to his full one, a sheet of light asked for when a torch is lit, the cards of dust and embers
 * in the air. In live play such a file is asked again without end like every made file (the central asking again,
 * src/core/sectionLoadRetry.ts), but while it is refused nothing made in code is drawn in its place, the effect is
 * simply absent, the section counts as ready and no door is held for it. When the file comes it is put in.
 *
 * Capture, the film and tests keep one try: there the refusal is handed to the reader as before.
 *
 * Ruling 538qg: a file that came but cannot be read (the download was cut short, or the host answered with
 * something that is not the made file) is treated as a refused one. `askUntilReadable` below asks for it again on
 * the same central schedule, and `readOnTheSide` does so for the file it is given the address of.
 */

/**
 * Reads the made file at `file` with `read` (which starts its download in the same turn) until it can be read.
 *
 * Live play (the scene's rule is set): when `read` fails although the network answered, the file is asked again
 * after the central waits (1 s, 2 s, then every 4 s; `madeFileRetryWaitMs`) without end, and is listed meanwhile
 * among the made files still being fetched. A read started under `askNotWaitedOn` holds no section while it is
 * asked again, and its asker is told as for a refusal; any other read holds its section as a refused file does.
 * No wall clock is read here: the waits are the rule's own.
 *
 * Capture, the film and tests (no rule): one try, the failure is handed on as before.
 */
export function askUntilReadable<T>(file: string, read: () => Promise<T>): Promise<T> {
  const rule = sectionLoadRetry();
  // the mark of this moment; a later try starts its download under the same mark
  const mark = notWaitedOnNow();
  const first = read();
  // Ruling 538ql: one try, and the file cannot be read: the failure names the file
  if (!rule) return readMadeFile(file, first);
  return first.catch(async (firstErr: unknown): Promise<T> => {
    let err = firstErr;
    let failedTries = 0;
    const asking = openMadeFileAsking(mark);
    try {
      for (;;) {
        failedTries += 1;
        if (!rule.keepGoing()) throw err;
        const waitMs = madeFileRetryWaitMs(failedTries);
        noteMadeFileRefused(asking, file, failedTries);
        rule.onFileRefused?.(file, failedTries, waitMs, err, mark === null);
        await rule.sleep(waitMs);
        if (!rule.keepGoing()) throw err;
        try {
          return await (mark ? askNotWaitedOn(read, mark) : read());
        } catch (again) {
          err = again;
        }
      }
    } finally {
      noteMadeFileAnswered(asking);
    }
  });
}

export interface SideRead<T> {
  /** The file itself. In live play it comes whenever the download is answered, however late. */
  readonly arrived: Promise<T>;
  /**
   * What a section may wait on: over once the file has come, has failed, or (in live play) has been refused once.
   * It never rejects, but for a made file that cannot be read in one try (Ruling 538ql).
   */
  readonly noLongerWaitedOn: Promise<void>;
  /** True once a try was refused in live play: the file comes late, perhaps with the player inside. */
  readonly cameLate: () => boolean;
  /**
   * What a section may wait on where the file is put to use by `used` (a promise that follows `arrived`): over
   * once `used` is over, or (in live play) the file has been refused once. It never rejects, but
   * for a made file that cannot be read in one try (Ruling 538ql).
   */
  readonly waitedOnUntilRefused: (used: Promise<unknown>) => Promise<void>;
}

/**
 * Starts `ask` (its downloads begin in the same turn) as a read no section waits on. Where `file` (the address of
 * the one made file `ask` reads) is given, a file that came but cannot be read is asked again in live play
 * (`askUntilReadable`, Ruling 538qg).
 */
export function readOnTheSide<T>(ask: () => Promise<T>, file?: string): SideRead<T> {
  let late = false;
  let refusedOnce: () => void = () => undefined;
  const firstRefusal = new Promise<void>((resolve) => {
    refusedOnce = resolve;
  });
  const arrived = askNotWaitedOn(file === undefined ? ask : () => askUntilReadable(file, ask), {
    onRefused: () => {
      late = true;
      refusedOnce();
    },
  });
  const waitedOnUntilRefused = (used: Promise<unknown>): Promise<void> =>
    Promise.race([
      used.then(
        () => undefined,
        // Ruling 538ql: in one try an unreadable made file is not passed over; whoever waits here is told
        (err: unknown) => loudInOneTry(err),
      ),
      firstRefusal,
    ]);
  const noLongerWaitedOn = waitedOnUntilRefused(arrived);
  // (kept for whoever waits on it; a reader that does not is not failed by it)
  noLongerWaitedOn.catch(() => undefined);
  return {
    arrived,
    noLongerWaitedOn,
    cameLate: () => late,
    waitedOnUntilRefused,
  };
}

/** Ruling 538pg item 3: a file that comes late comes in over this long, by the scene's own time, not at once. */
export const LATE_ARRIVAL_FADE_S = 0.5;

/**
 * The share (0 to 1) of an effect whose made file has come. A file that came in time is at 1 from the start, as
 * before. A file that came late starts at 0 and rises to 1 over LATE_ARRIVAL_FADE_S of the scene's time, counted
 * from the first time the scene asks after the file has come. No wall clock is read.
 */
export interface ArrivalFade {
  /** The file has come; `late` when it was refused before (SideRead.cameLate()). */
  readonly arrive: (late: boolean) => void;
  /** True while the share may still be below 1: the caller scales its effect only then. */
  readonly fading: () => boolean;
  /** The share at the scene's time `timeS`. */
  readonly at: (timeS: number) => number;
}

export function arrivalFade(): ArrivalFade {
  let late = false;
  let startS: number | null = null;
  let done = true;
  return {
    arrive: (wasLate) => {
      late = wasLate;
      done = !wasLate;
      startS = null;
    },
    fading: () => !done,
    at: (timeS) => {
      if (!late || done) return 1;
      if (startS === null || timeS < startS) startS = timeS;
      const share = (timeS - startS) / LATE_ARRIVAL_FADE_S;
      if (share >= 1) {
        done = true;
        return 1;
      }
      return share < 0 ? 0 : share;
    },
  };
}
