import { afterEach, describe, expect, it } from 'vitest';
import {
  askMadeFilesAgain,
  forgetRefusedMadeFiles,
  installMadeFileAskAgain,
  isMadeFileUrl,
  noMadeFileRefused,
  refusedMadeFiles,
  setSectionLoadRetry,
  uninstallMadeFileAskAgain,
  whenNoMadeFileRefused,
} from './sectionLoadRetry';

type Step = 'network' | number;

/** A `fetch` that answers the steps in turn (a network failure, or an answer with that status), then 200. */
function fakeFetch(steps: Step[]) {
  const asked: string[] = [];
  const fetchFn = async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    asked.push(url);
    const step = steps.length > 0 ? steps.shift()! : 200;
    if (step === 'network') throw new TypeError('Failed to fetch');
    return new Response(step === 200 ? 'made' : 'no', { status: step });
  };
  return { fetchFn, asked };
}

const turns = async (n = 20): Promise<void> => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

describe('Ruling 538pa — a refused made file is asked again without end at the download itself, in live play', () => {
  afterEach(() => {
    uninstallMadeFileAskAgain();
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
  });

  it('knows a made file from program text and from everything else', () => {
    expect(isMadeFileUrl('/assets/ramp/manifest.json')).toBe(true);
    expect(isMadeFileUrl('/assets/corridors/kit.glb?v=3')).toBe(true);
    expect(isMadeFileUrl('https://host.example/p/assets/camp/tent.glb')).toBe(true);
    expect(isMadeFileUrl('assets-playable/ramp/wall_albedo.webp')).toBe(true);
    expect(isMadeFileUrl('/assets/ramp-CkT1.js')).toBe(false);
    expect(isMadeFileUrl('/assets/index-Aa11.css')).toBe(false);
    expect(isMadeFileUrl('/sound/packs/camp.ogg')).toBe(false);
    expect(isMadeFileUrl('/build-record.json')).toBe(false);
    expect(isMadeFileUrl('data:image/png;base64,AAAA')).toBe(false);
    expect(isMadeFileUrl('blob:http://localhost/assets/x')).toBe(false);
  });

  it('where no rule is set (capture, the film, tests) every download is one try and the refusal is handed on', async () => {
    const net = fakeFetch(['network', 503]);
    const fetchFn = askMadeFilesAgain(net.fetchFn);
    await expect(fetchFn('/assets/ramp/manifest.json')).rejects.toThrow('Failed to fetch');
    const answer = await fetchFn('/assets/ramp/manifest.json');
    expect(answer.status).toBe(503);
    expect(net.asked.length).toBe(2);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('in live play: a network failure, a 503 and a 404 are each asked again; the reader hears only the good answer', async () => {
    const waits: number[] = [];
    let release: (() => void) | null = null;
    const told: Array<[string, number, number]> = [];
    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          release = r;
        });
      },
      keepGoing: () => true,
      onFileRefused: (url, failedTries, waitMs) => told.push([url, failedTries, waitMs]),
    });
    const net = fakeFetch(['network', 503, 404]);
    const fetchFn = askMadeFilesAgain(net.fetchFn);

    let heard: Response | null = null;
    let failed: unknown = null;
    void fetchFn('/assets/corridors/kit.glb').then(
      (r) => {
        heard = r;
      },
      (e) => {
        failed = e;
      },
    );
    let noneRefused = false;

    for (let n = 1; n <= 3; n++) {
      await turns();
      expect(waits.length).toBe(n);
      expect(heard).toBeNull();
      expect(failed).toBeNull();
      expect(noMadeFileRefused()).toBe(false);
      expect(refusedMadeFiles()).toEqual([{ url: '/assets/corridors/kit.glb', failedTries: n }]);
      if (n === 1) void whenNoMadeFileRefused().then(() => (noneRefused = true));
      await turns();
      expect(noneRefused).toBe(false);
      release!();
    }
    await turns();

    expect(waits).toEqual([1000, 2000, 4000]);
    expect(told).toEqual([
      ['/assets/corridors/kit.glb', 1, 1000],
      ['/assets/corridors/kit.glb', 2, 2000],
      ['/assets/corridors/kit.glb', 3, 4000],
    ]);
    expect(net.asked.length).toBe(4);
    expect(failed).toBeNull();
    expect(heard!.status).toBe(200);
    expect(await heard!.text()).toBe('made');
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles()).toEqual([]);
    expect(noneRefused).toBe(true);
  });

  it('does not give up: 200 refused tries, then the first good answer is returned', async () => {
    const waits: number[] = [];
    setSectionLoadRetry({
      sleep: async (ms) => {
        waits.push(ms);
      },
      keepGoing: () => true,
    });
    const net = fakeFetch(Array.from({ length: 200 }, (_, i): Step => (i % 2 === 0 ? 'network' : 404)));
    const answer = await askMadeFilesAgain(net.fetchFn)('/assets/burial/chamber/manifest.json');
    expect(answer.status).toBe(200);
    expect(net.asked.length).toBe(201);
    expect(waits.length).toBe(200);
    // 538pb item 3: the waits grow to a ceiling of a few seconds (4 s).
    expect(waits.slice(0, 7)).toEqual([1000, 2000, 4000, 4000, 4000, 4000, 4000]);
    expect(Math.max(...waits)).toBe(4000);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('lets go of each refused answer before it asks again (538pb item 3)', async () => {
    setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
    const answers: Response[] = [];
    const released = new Set<Response>();
    let mostHeld = 0;
    const fetchFn = askMadeFilesAgain(async () => {
      // Refused answers not yet let go of at the moment the file is asked for again.
      mostHeld = Math.max(mostHeld, answers.filter((r) => !released.has(r)).length);
      const r = new Response(answers.length < 3 ? 'no' : 'made', { status: answers.length < 3 ? 503 : 200 });
      if (r.body) {
        const cancel = r.body.cancel.bind(r.body);
        r.body.cancel = (reason?: unknown) => {
          released.add(r);
          return cancel(reason);
        };
      }
      answers.push(r);
      return r;
    });
    const answer = await fetchFn('/assets/gallery/hall.glb');
    expect(answer.status).toBe(200);
    expect(answers.length).toBe(4);
    expect(released.size).toBe(3);
    expect(released.has(answer)).toBe(false);
    expect(mostHeld).toBe(0);
    expect(await answer.text()).toBe('made');
  });

  it('asks a `Request` again too (the model loader of three.js hands one to fetch)', async () => {
    setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
    const net = fakeFetch(['network', 500]);
    const answer = await askMadeFilesAgain(net.fetchFn)(new Request('http://localhost/assets/camp/tent.glb'));
    expect(answer.status).toBe(200);
    expect(net.asked).toEqual(Array(3).fill('http://localhost/assets/camp/tent.glb'));
  });

  it('leaves program text, sound and every other request at one try in live play', async () => {
    setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
    const net = fakeFetch(['network', 503, 404]);
    const fetchFn = askMadeFilesAgain(net.fetchFn);
    await expect(fetchFn('/assets/ramp-CkT1.js')).rejects.toThrow('Failed to fetch');
    expect((await fetchFn('/sound/packs/camp.ogg')).status).toBe(503);
    expect((await fetchFn('/assets/ramp/manifest.json', { method: 'POST' })).status).toBe(404);
    expect(net.asked.length).toBe(3);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('does not ask again a read that its reader has called off', async () => {
    setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
    const off = new AbortController();
    let asked = 0;
    const fetchFn = askMadeFilesAgain(async () => {
      asked += 1;
      off.abort();
      throw new DOMException('called off', 'AbortError');
    });
    await expect(fetchFn('/assets/gallery/hall.glb', { signal: off.signal })).rejects.toThrow('called off');
    expect(asked).toBe(1);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('stops only when the scene is gone, and then hands back the refusal', async () => {
    let alive = true;
    let asked = 0;
    setSectionLoadRetry({
      sleep: async () => {
        if (asked === 3) alive = false;
      },
      keepGoing: () => alive,
    });
    const fetchFn = askMadeFilesAgain(async () => {
      asked += 1;
      throw new TypeError(`refused #${asked}`);
    });
    await expect(fetchFn('/assets/treasury/hoard.glb')).rejects.toThrow('refused #3');
    expect(asked).toBe(3);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('is put around the page fetch once and taken off again', async () => {
    const before = globalThis.fetch;
    const net = fakeFetch(['network', 404]);
    (globalThis as { fetch: unknown }).fetch = net.fetchFn;
    try {
      setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
      installMadeFileAskAgain();
      const ours = globalThis.fetch;
      installMadeFileAskAgain();
      expect(globalThis.fetch).toBe(ours);
      expect(ours).not.toBe(net.fetchFn);
      expect((await fetch('/assets/keyroom/keyroom.glb')).status).toBe(200);
      expect(net.asked.length).toBe(3);
      uninstallMadeFileAskAgain();
      expect((await fetch('/assets/keyroom/keyroom.glb')).status).toBe(200);
      expect(net.asked.length).toBe(4);
    } finally {
      uninstallMadeFileAskAgain();
      (globalThis as { fetch: unknown }).fetch = before;
    }
  });
});
