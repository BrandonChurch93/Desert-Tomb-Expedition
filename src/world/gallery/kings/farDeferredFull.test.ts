import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { IN_WORK_KINGS, orderFarKingSpecsNearestBayFirst } from './loader';

describe('far kings smaller first pass + deferred full models (Lead Ruling 538kx)', () => {
  it('orders the five far-king sources nearest bay first from the Gallery South Door', () => {
    const farSpecs = IN_WORK_KINGS.filter((s) =>
      (['king6', 'king3', 'king8', 'king4', 'king5'] as const).includes(s.id as never),
    );
    const ordered = orderFarKingSpecsNearestBayFirst(farSpecs);
    expect(ordered.map((s) => s.id)).toEqual(['king6', 'king3', 'king8', 'king4', 'king5']);
    for (let i = 1; i < ordered.length; i++) {
      expect(ordered[i - 1]!.captureCenter[2]).toBeGreaterThanOrEqual(ordered[i]!.captureCenter[2]);
    }
  });

  it('keeps full desktop GLBs out of the first pass and loads them serially at low priority with proximity preemption', () => {
    const src = readFileSync(new URL('./loader.ts', import.meta.url), 'utf8');
    const upgradeIdx = src.indexOf('const upgradeWithFullAssets = (): Promise<void> => {');
    const firstPassEndIdx = src.indexOf('firstPassReady = true;', upgradeIdx);
    expect(upgradeIdx).toBeGreaterThan(0);
    expect(firstPassEndIdx).toBeGreaterThan(upgradeIdx);
    const firstPassBody = src.slice(upgradeIdx, firstPassEndIdx);
    // First pass must NOT fetch full spec.glb models (only maps, fire sheets, rubble, AO)
    expect(firstPassBody).not.toContain('${spec.glb}');
    expect(firstPassBody).toContain('king3_rubble.glb');
    expect(src).toContain('startDeferredFullModels();');
    expect(src).toContain("await fetchAndAttachFullModel(nextId, 'low')");
    expect(src).toContain("void fetchAndAttachFullModel(h.sourceId, 'high')");
    // Quest / light tier skips deferred full GLBs unchanged
    expect(src).toContain('if (activeLightTier || pendingFullIds.size === 0)');
  });
});
