import { sectionLoadRetry, sectionRetryWaitMs } from '../../core/sectionLoadRetry';

/**
 * A quiet re-ask for the files of a made part of the hall that failed to load (Ruling 538mt).
 *
 * When a made part's files are refused, the hall is shown with the part drawn by code, still counted as a
 * stand-in (the flame, the mirror beam). In live play this asks for the files again in the background, with the
 * waits of the section rule (1 s, 2 s, 4 s, 8 s, 16 s, then 30 s each time, src/core/sectionLoadRetry.ts), until
 * they load or the hall is gone. It holds no door and shows no cue: the part drawn by code stands meanwhile.
 *
 * Where the scene has set no rule (capture, tests, the film) nothing is asked again: one try, as before.
 */
export function quietReAsk(tryOnce: () => Promise<boolean>, gone: () => boolean): void {
  const rule = sectionLoadRetry();
  if (!rule || gone()) return;
  void (async () => {
    for (let failedTries = 1; ; failedTries += 1) {
      await rule.sleep(sectionRetryWaitMs(failedTries));
      if (gone() || !rule.keepGoing()) return;
      if (await tryOnce()) return;
    }
  })().catch(() => undefined);
}
