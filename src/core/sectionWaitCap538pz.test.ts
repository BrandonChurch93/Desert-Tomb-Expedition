import { afterEach, describe, expect, it } from 'vitest';
import {
  ASK_AGAIN_MAX_GAP_MS,
  loadSection,
  madeFileRetryWaitMs,
  sectionRetryWaitMs,
  setSectionLoadRetry,
} from './sectionLoadRetry';

/**
 * Ruling 538pz item 1 (with Ruling 538pf): in live play nothing that is asked again waits more than 10 s for
 * its next asking. Ruling 538pa put the ceiling on a refused made file's own asking (1 s, 2 s, then 4 s); this
 * puts it on the section's loop as well, which paces a section whose load fails for any other reason:
 * 1, 2, 4, 8, then 10 s each time.
 */
describe('Ruling 538pz — the section loop never waits more than 10 s between two askings', () => {
  afterEach(() => setSectionLoadRetry(null));

  it('the waits are 1, 2, 4, 8 s and then 10 s each time', () => {
    expect(ASK_AGAIN_MAX_GAP_MS).toBe(10_000);
    const waits = [1, 2, 3, 4, 5, 6, 7, 8, 50, 5000].map(sectionRetryWaitMs);
    expect(waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000, 10000, 10000]);
    for (let n = 1; n <= 5000; n++) {
      expect(sectionRetryWaitMs(n)).toBeLessThanOrEqual(ASK_AGAIN_MAX_GAP_MS);
      expect(madeFileRetryWaitMs(n)).toBeLessThanOrEqual(ASK_AGAIN_MAX_GAP_MS);
    }
    // Odd counts are read as the first try, as before.
    expect(sectionRetryWaitMs(0)).toBe(1000);
    expect(sectionRetryWaitMs(-3)).toBe(1000);
    expect(sectionRetryWaitMs(2.9)).toBe(2000);
  });

  it('a section refused 60 times in live play is asked again 60 times and no wait is above 10 s', async () => {
    const waits: number[] = [];
    setSectionLoadRetry({ sleep: async (ms) => { waits.push(ms); }, keepGoing: () => true });
    let calls = 0;
    const value = await loadSection('bridge_keyroom', async () => {
      calls += 1;
      if (calls <= 60) throw new Error(`refused #${calls}`);
      return 'models';
    });
    expect(value).toBe('models');
    expect(calls).toBe(61);
    expect(waits.length).toBe(60);
    expect(waits.slice(0, 6)).toEqual([1000, 2000, 4000, 8000, 10000, 10000]);
    expect(Math.max(...waits)).toBe(10_000);
  });
});
