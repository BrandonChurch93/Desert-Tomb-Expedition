// A refused download of one of the dig camp's made files, in live play (Ruling 538pa).
//
// The rule (src/core/sectionLoadRetry.ts): in live play, while a made file is refused, nothing made in code is
// drawn in its place, the section stays hidden (on first load the loading screen stays up) and the file is asked
// again with waits that lengthen, without end. The camp unit's `assetsReady` is what the scene's first load waits
// for, so each of the camp's made-file reads goes through here: in live play a refused one keeps `assetsReady`
// open. Where no rule is set (capture, the film, tests) it is one try, as before, and the caller's own `.catch`
// keeps what is made in code (the fallback).
import { loadSection } from '../../core/sectionLoadRetry';

/** The name the camp's refused reads are reported under. */
export const CAMP_SECTION = 'camp';

/**
 * Reads one made part of the camp (a model with its maps, or one picture) under the section rule.
 * Live play: asked again without end while refused; the promise stays open. Elsewhere: one try.
 * Once `wanted()` is false (the camp has been taken down) the asking stops and the answer is `null`.
 */
export function readCampMadeFile<T>(read: () => Promise<T>, wanted: () => boolean): Promise<T | null> {
  return loadSection<T | null>(CAMP_SECTION, async () => {
    if (!wanted()) return null;
    try {
      return await read();
    } catch (err) {
      if (!wanted()) return null;
      throw err;
    }
  });
}
