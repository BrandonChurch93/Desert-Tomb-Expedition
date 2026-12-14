import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
const judgedDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/judged-views.json'), 'utf8'));

describe('Phase 2 step 8 — parts/PARTS.json and parts/judged-views.json', () => {
  const unitKeys = Object.keys(config.units);

  it('registers all 12 units from config/showcase.json in parts/PARTS.json', () => {
    expect(Object.keys(partsDoc.units)).toEqual(unitKeys);
    for (const unit of unitKeys) {
      const bucket = partsDoc.units[unit];
      expect(Array.isArray(bucket?.parts)).toBe(true);
      expect(bucket.parts.length).toBeGreaterThan(0);
    }
  });

  it('audits all registered parts with valid states, stand-in hashes, notes, and unique ids', () => {
    const seenIds = new Set<string>();
    const validStates = new Set(partsDoc.states);
    expect(validStates.has('built')).toBe(true);
    expect(validStates.has('stand-in')).toBe(true);
    expect(validStates.has('fallback')).toBe(true);

    let builtCount = 0;
    let standInCount = 0;
    let fallbackCount = 0;

    for (const unit of unitKeys) {
      for (const p of partsDoc.units[unit].parts) {
        expect(p.unit).toBe(unit);
        expect(typeof p.id).toBe('string');
        expect(p.id.length).toBeGreaterThan(0);
        expect(seenIds.has(p.id)).toBe(false);
        seenIds.add(p.id);

        expect(typeof p.name).toBe('string');
        expect(p.name.length).toBeGreaterThan(0);
        expect(validStates.has(p.state)).toBe(true);
        expect(typeof p.method).toBe('string');
        expect(p.method.length).toBeGreaterThan(0);
        expect(typeof p.notes).toBe('string');
        expect(p.notes.length).toBeGreaterThan(0);
        expect(typeof p.note).toBe('string');
        expect(p.note.length).toBeGreaterThan(0);
        expect(Array.isArray(p.files)).toBe(true);
        expect(p.files.length).toBeGreaterThan(0);
        expect(typeof p.standInSha256).toBe('object');

        if (p.state === 'built') {
          expect(typeof p.sourceBranch).toBe('string');
          expect(p.sourceBranch.length).toBeGreaterThan(0);
          expect(typeof p.sourceCommit).toBe('string');
          expect(p.sourceCommit).toMatch(/^[0-9a-f]{7,40}$/);
          for (const f of p.files) {
            expect(typeof f.path).toBe('string');
            expect(typeof f.sha256).toBe('string');
            expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
          }
          expect(Object.keys(p.standInSha256).length).toBeGreaterThan(0);
          builtCount += 1;
        } else if (p.state === 'stand-in') {
          expect(p.sourceBranch).toBeUndefined();
          expect(p.sourceCommit).toBeUndefined();
          // Every stand-in row keeps its files and records their sha256 in standInSha256
          for (const f of p.files) {
            expect(typeof f.path).toBe('string');
            expect(typeof f.sha256).toBe('string');
            expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
            expect(p.standInSha256[f.path]).toBe(f.sha256);
          }
          standInCount += 1;
        } else if (p.state === 'fallback') {
          fallbackCount += 1;
        }

        if (p.usedBy !== undefined) {
          expect(Array.isArray(p.usedBy)).toBe(true);
          for (const other of p.usedBy) {
            expect(unitKeys).toContain(other);
            expect(other).not.toBe(unit);
          }
        }
      }
    }

    const allParts = unitKeys.flatMap((u) => partsDoc.units[u].parts);
    const expectedBuilt = allParts.filter((p: any) => p.state === 'built').length;
    const expectedStandIn = allParts.filter((p: any) => p.state === 'stand-in').length;
    const expectedFallback = allParts.filter((p: any) => p.state === 'fallback').length;

    expect(allParts.length).toBeGreaterThan(0);
    expect(seenIds.size).toBe(allParts.length);
    expect(builtCount + standInCount + fallbackCount).toBe(allParts.length);
    expect(builtCount).toBe(expectedBuilt);
    expect(standInCount).toBe(expectedStandIn);
    expect(fallbackCount).toBe(expectedFallback);
  });

  it('lists every judged view from config/showcase.json in parts/judged-views.json', () => {
    const configViewIds = Object.keys(config.views);
    const listedIds = judgedDoc.views.map((v: any) => v.id);
    expect(listedIds).toEqual(configViewIds);

    for (const view of judgedDoc.views) {
      const cfgView = config.views[view.id];
      expect(view.unit).toBe(cfgView.unit);
      expect(view.camera).toBe(cfgView.camera);
      expect(typeof view.beside).toBe('string');
      expect(typeof view.lowView).toBe('boolean');
      if (view.beside === 'none' && view.id !== 'whole.film') {
        expect(Array.isArray(view.lookTargets)).toBe(true);
        expect(view.lookTargets.length).toBeGreaterThan(0);
      }
    }
  });

  it('covers every unit from config/showcase.json in parts/judged-views.json', () => {
    const coveredUnits = new Set(judgedDoc.views.map((v: any) => v.unit));
    for (const unit of unitKeys) {
      expect(coveredUnits.has(unit)).toBe(true);
      expect(judgedDoc.views.some((v: any) => v.id === `${unit}.test`)).toBe(true);
    }
  });
});
