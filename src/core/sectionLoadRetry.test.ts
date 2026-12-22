import { afterEach, describe, expect, it } from 'vitest';
import {
  loadSection,
  loadWithoutEnd,
  sectionLoadRetry,
  sectionRetryWaitMs,
  setSectionLoadRetry,
} from './sectionLoadRetry';

afterEach(() => setSectionLoadRetry(null));

describe('Ruling 538ml item 2 — a failed section download is tried again with waits that lengthen, without end', () => {
  it('waits 1, 2, 4, 8 s and then 10 s each time (Ruling 538pz: never more than 10 s)', () => {
    const waits = [1, 2, 3, 4, 5, 6, 7, 8, 50, 5000].map(sectionRetryWaitMs);
    expect(waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000, 10000, 10000]);
    // They lengthen up to the ceiling, reached at the fifth, and stay there.
    for (let i = 1; i < 5; i++) expect(waits[i]).toBeGreaterThan(waits[i - 1]);
    for (let i = 5; i < waits.length; i++) expect(waits[i]).toBe(waits[4]);
  });

  it('does not give up: 200 refused tries, then the first one that passes is returned', async () => {
    const waits: number[] = [];
    const failed: number[] = [];
    let loadedAfter = -1;
    let calls = 0;
    const value = await loadWithoutEnd(
      'bridge_keyroom',
      async () => {
        calls += 1;
        if (calls <= 200) throw new Error(`refused #${calls}`);
        return 'models';
      },
      {
        sleep: async (ms) => {
          waits.push(ms);
        },
        keepGoing: () => true,
        onFailed: (_section, n) => failed.push(n),
        onLoaded: (_section, n) => {
          loadedAfter = n;
        },
      },
    );
    expect(value).toBe('models');
    expect(calls).toBe(201);
    expect(waits.length).toBe(200);
    expect(waits.slice(0, 7)).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000]);
    expect(waits[199]).toBe(10000);
    expect(failed[0]).toBe(1);
    expect(failed[199]).toBe(200);
    expect(loadedAfter).toBe(200);
  });

  it('stops only when the scene is gone, and then hands back the error', async () => {
    let alive = true;
    let calls = 0;
    const p = loadWithoutEnd(
      'bridge_keyroom',
      async () => {
        calls += 1;
        if (calls === 3) alive = false;
        throw new Error(`refused #${calls}`);
      },
      { sleep: async () => {}, keepGoing: () => alive },
    );
    await expect(p).rejects.toThrow('refused #3');
    expect(calls).toBe(3);
  });

  it('is one try where no rule is set (capture, tests, the film) and without end where the scene has set one', async () => {
    expect(sectionLoadRetry()).toBeNull();
    let calls = 0;
    const refuseTwice = async (): Promise<string> => {
      calls += 1;
      if (calls <= 2) throw new Error(`refused #${calls}`);
      return 'models';
    };
    await expect(loadSection('bridge_keyroom', refuseTwice)).rejects.toThrow('refused #1');
    expect(calls).toBe(1);

    calls = 0;
    setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
    await expect(loadSection('bridge_keyroom', refuseTwice)).resolves.toBe('models');
    expect(calls).toBe(3);
  });
});
