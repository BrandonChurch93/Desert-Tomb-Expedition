import { afterEach, describe, expect, it } from 'vitest';
import {
  askMadeFilesAgain,
  askNotWaitedOn,
  forgetRefusedMadeFiles,
  noMadeFileRefused,
  noteMadeFileAnswered,
  noteMadeFileRefused,
  notWaitedOnNow,
  openMadeFileAsking,
  refusedMadeFiles,
  setSectionLoadRetry,
  whenNoMadeFileRefused,
} from './sectionLoadRetry';

const turns = async (n = 20): Promise<void> => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

/** A `fetch` that refuses every asking until `serve()` is called. */
function refusingFetch() {
  let served = false;
  const asked: string[] = [];
  const fetchFn = async (input: RequestInfo | URL): Promise<Response> => {
    asked.push(String(input));
    if (!served) throw new TypeError('Failed to fetch');
    return new Response('made', { status: 200 });
  };
  return { fetchFn, asked, serve: () => (served = true) };
}

/** The live rule with a sleep the test lets go by hand. */
function liveRule() {
  const sleepers: Array<() => void> = [];
  setSectionLoadRetry({
    sleep: () =>
      new Promise<void>((r) => {
        sleepers.push(r);
      }),
    keepGoing: () => true,
  });
  return {
    wake: () => {
      for (const r of sleepers.splice(0)) r();
    },
  };
}

describe('Ruling 538pg — a read no section waits on is asked again without end, but holds nothing', () => {
  afterEach(() => {
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
  });

  it('marks only the downloads started inside askNotWaitedOn, in the same turn', () => {
    expect(notWaitedOnNow()).toBeNull();
    const how = {};
    const seen = askNotWaitedOn(() => notWaitedOnNow(), how);
    expect(seen).toBe(how);
    expect(notWaitedOnNow()).toBeNull();
    expect(() =>
      askNotWaitedOn(() => {
        throw new Error('asker failed');
      }),
    ).toThrow('asker failed');
    expect(notWaitedOnNow()).toBeNull();
  });

  it('in live play: the refused side read is asked again, tells its asker, and no section is held for it', async () => {
    const rule = liveRule();
    const net = refusingFetch();
    const fetchFn = askMadeFilesAgain(net.fetchFn);
    const told: Array<[string, number]> = [];
    let heard: Response | null = null;
    void askNotWaitedOn(() => fetchFn('/assets/gallery/air/shaped_haze_veil.glb'), {
      onRefused: (url, failedTries) => told.push([url, failedTries]),
    }).then((r) => (heard = r));

    await turns();
    expect(told).toEqual([['/assets/gallery/air/shaped_haze_veil.glb', 1]]);
    expect(heard).toBeNull();
    // refused, and listed as refused, but it holds no section
    expect(refusedMadeFiles()).toEqual([{ url: '/assets/gallery/air/shaped_haze_veil.glb', failedTries: 1 }]);
    expect(noMadeFileRefused()).toBe(true);
    let woke = false;
    void whenNoMadeFileRefused().then(() => (woke = true));
    await turns();
    expect(woke).toBe(true);

    rule.wake();
    await turns();
    expect(net.asked.length).toBe(2);
    expect(told.length).toBe(2);
    expect(heard).toBeNull();

    net.serve();
    rule.wake();
    await turns();
    expect(net.asked.length).toBe(3);
    expect(heard).not.toBeNull();
    expect(refusedMadeFiles()).toEqual([]);
  });

  it('an ordinary read refused at the same time still holds, and wakes the waiters when it alone is answered', async () => {
    const side = askNotWaitedOn(() => openMadeFileAsking());
    const must = openMadeFileAsking();
    noteMadeFileRefused(side, '/assets/gallery/kings/king6/king6.glb', 1);
    expect(noMadeFileRefused()).toBe(true);
    noteMadeFileRefused(must, '/assets/gallery/architecture/hall.glb', 1);
    expect(noMadeFileRefused()).toBe(false);
    let woke = false;
    void whenNoMadeFileRefused().then(() => (woke = true));
    await turns();
    expect(woke).toBe(false);
    noteMadeFileAnswered(must);
    await turns();
    expect(woke).toBe(true);
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles()).toEqual([{ url: '/assets/gallery/kings/king6/king6.glb', failedTries: 1 }]);
    noteMadeFileAnswered(side);
    expect(refusedMadeFiles()).toEqual([]);
  });

  it('where no rule is set (capture, the film, tests) the side read is one try and the refusal is handed on', async () => {
    const net = refusingFetch();
    const fetchFn = askMadeFilesAgain(net.fetchFn);
    const told: number[] = [];
    await expect(
      askNotWaitedOn(() => fetchFn('/assets/gallery/air/rolling_floor_dust.glb'), {
        onRefused: (_u, n) => told.push(n),
      }),
    ).rejects.toThrow('Failed to fetch');
    expect(net.asked.length).toBe(1);
    expect(told).toEqual([]);
    expect(noMadeFileRefused()).toBe(true);
  });
});
