import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BlockoutScene } from './blockout';

describe('Ruling 498c/498o loading-order guard: prefetch chain starts only after loading clears', () => {
  it('does not call startPrefetchChain() when firstCampReady resolves (before clearLoading)', async () => {
    const spy = vi.spyOn(BlockoutScene.prototype, 'startPrefetchChain');
    const scene = new BlockoutScene(1, 'rough', true);
    try {
      await scene.firstCampReady;
      expect(
        spy,
        'firstCampReady must not call startPrefetchChain() before clearLoading()',
      ).not.toHaveBeenCalled();
    } finally {
      scene.dispose();
      spy.mockRestore();
    }
  });

  it('wires startPrefetchChain() after clearLoading() in src/main.ts, not inside firstCampReady in blockout.ts', () => {
    const blockoutSrc = readFileSync(new URL('./blockoutCore.ts', import.meta.url), 'utf8');
    const mainSrc = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');

    const campReadyMatch = blockoutSrc.match(/this\.firstCampReady\s*=\s*Promise\.all\([\s\S]*?\);/);
    expect(campReadyMatch, 'firstCampReady Promise.all block must exist').not.toBeNull();
    expect(
      campReadyMatch![0],
      'blockout.ts must not call startPrefetchChain() inside firstCampReady',
    ).not.toContain('startPrefetchChain');

    const mainThenMatch = mainSrc.match(/firstCampReady\.then\(\(\)\s*=>\s*\{[\s\S]*?\n\s*\}\);/);
    expect(mainThenMatch, 'src/main.ts must attach firstCampReady.then(...)').not.toBeNull();
    const clearIdx = mainThenMatch![0].indexOf('clearLoading()');
    const prefetchIdx = mainThenMatch![0].indexOf('startPrefetchChain()');
    expect(clearIdx, 'clearLoading() must be called in firstCampReady.then').toBeGreaterThan(-1);
    expect(
      prefetchIdx,
      'startPrefetchChain() must be scheduled after clearLoading() in src/main.ts',
    ).toBeGreaterThan(clearIdx);
  });
});
