// A refused download of one of the Key Room's made files, in live play (Ruling 538ml item 2, Ruling 538ou item 2).
//
// The rule (src/core/sectionLoadRetry.ts): a failed section download counts as not ready. The door to the section
// stays shut, its hold cue shows, and the download is asked again with waits that lengthen, without end. The parts
// made in code are never drawn in the made files' place.
//
// The Key Room's own made files (public/assets/keyroom/, the shared falling-sand maps, the small scorpion model)
// are read after the shared model of Blade Bridge and Key Room. Each of those reads goes through `readMadeFile`,
// so in live play a refused one keeps the unit's `blenderReady` open: the scene does not show the room and the Hall
// of Pillars far door holds. Where no rule is set (capture, the film, tests) it is one try, as before, and the
// caller's own `.catch` keeps the part made in code (the fallback).
import { loadSection } from '../../core/sectionLoadRetry';

/** The section the Key Room is downloaded with: the same name as `BK_SECTION` in ../bridge_keyroom/loader.ts. */
export const KEYROOM_SECTION = 'bridge_keyroom';

/** True where there is a page to read files into (a browser); false in a node test run. */
export function hasPage(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export interface MadeFileRead {
  /** False once the unit (or the part) that asked is gone: the asking stops and the answer is `null`. */
  readonly wanted: () => boolean;
  /**
   * For a read that answers `null` instead of failing when its file is refused: in a page, `null` then counts as
   * a refused read. (With no page every made-file read answers `null`, and that is not a failure.)
   */
  readonly nullIsRefused?: boolean;
  /** For tests: whether there is a page. */
  readonly inPage?: () => boolean;
}

/**
 * Reads one made file (or one part's set of files) of the Key Room under the section rule.
 * Live play: asked again without end while refused; the promise stays open. Elsewhere: one try.
 */
export function readMadeFile<T>(read: () => Promise<T | null>, opts: MadeFileRead): Promise<T | null> {
  const inPage = opts.inPage ?? hasPage;
  return loadSection<T | null>(KEYROOM_SECTION, async () => {
    if (!opts.wanted()) return null;
    let value: T | null;
    try {
      value = await read();
    } catch (err) {
      if (!opts.wanted()) return null;
      throw err;
    }
    if (value === null && opts.nullIsRefused === true && inPage() && opts.wanted()) {
      throw new Error('a made file of the Key Room was not read');
    }
    return value;
  });
}
