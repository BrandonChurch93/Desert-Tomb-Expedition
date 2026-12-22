import { askNotWaitedOn } from '../../core/sectionLoadRetry';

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
 */
export interface SideRead<T> {
  /** The file itself. In live play it comes whenever the download is answered, however late. */
  readonly arrived: Promise<T>;
  /**
   * What a section may wait on: over once the file has come, has failed, or (in live play) has been refused once.
   * It never rejects.
   */
  readonly noLongerWaitedOn: Promise<void>;
  /** True once a try was refused in live play: the file comes late, perhaps with the player inside. */
  readonly cameLate: () => boolean;
  /**
   * What a section may wait on where the file is put to use by `used` (a promise that follows `arrived`): over
   * once `used` is over, or (in live play) the file has been refused once. It never rejects.
   */
  readonly waitedOnUntilRefused: (used: Promise<unknown>) => Promise<void>;
}

/** Starts `ask` (its downloads begin in the same turn) as a read no section waits on. */
export function readOnTheSide<T>(ask: () => Promise<T>): SideRead<T> {
  let late = false;
  let refusedOnce: () => void = () => undefined;
  const firstRefusal = new Promise<void>((resolve) => {
    refusedOnce = resolve;
  });
  const arrived = askNotWaitedOn(ask, {
    onRefused: () => {
      late = true;
      refusedOnce();
    },
  });
  const waitedOnUntilRefused = (used: Promise<unknown>): Promise<void> =>
    Promise.race([
      used.then(
        () => undefined,
        () => undefined,
      ),
      firstRefusal,
    ]);
  return {
    arrived,
    noLongerWaitedOn: waitedOnUntilRefused(arrived),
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
