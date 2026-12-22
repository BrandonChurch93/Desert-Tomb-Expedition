import { afterEach, describe, expect, it } from 'vitest';
import { askMadeFilesAgain, askNotWaitedOn, forgetRefusedMadeFiles, setSectionLoadRetry } from './sectionLoadRetry';

const turns = async (n = 20): Promise<void> => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

describe('Ruling 538pg — the scene is told whether a section waits on the refused file', () => {
  afterEach(() => {
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
  });

  it('says "not waited on" for a read marked by askNotWaitedOn and "waited on" for an ordinary read', async () => {
    const told: Array<[string, boolean]> = [];
    setSectionLoadRetry({
      sleep: () => new Promise<void>(() => {}),
      keepGoing: () => true,
      onFileRefused: (url, _tries, _waitMs, _err, waitedOn) => told.push([url, waitedOn]),
    });
    const fetchFn = askMadeFilesAgain(async () => {
      throw new TypeError('Failed to fetch');
    });
    void askNotWaitedOn(() => fetchFn('/assets/gallery/air/shaped_haze_veil.glb'));
    void fetchFn('/assets/gallery/architecture/hall.glb');
    await turns();
    expect(told).toEqual([
      ['/assets/gallery/air/shaped_haze_veil.glb', false],
      ['/assets/gallery/architecture/hall.glb', true],
    ]);
  });
});
