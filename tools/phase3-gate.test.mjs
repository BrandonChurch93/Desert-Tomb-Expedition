// Unit tests for Phase 3 look config (config/look.json) and gate (tools/gates/phase-3.mjs).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, Lines, readConfig } from './lib/checks.mjs';
import phase3, {
  REQUIRED_LOOK_KEYS,
  REQUIRED_RECIPE_KEYS,
  validateLookConfig,
} from './gates/phase-3.mjs';

const showcase = readConfig(ROOT);
const lookPath = join(ROOT, showcase.look.file);
const look = JSON.parse(readFileSync(lookPath, 'utf8'));

describe('config/look.json schema against config/showcase.json', () => {
  it('passes validateLookConfig with every key named in look.note and look.lightGroups', () => {
    const res = validateLookConfig(look, showcase);
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);

    for (const key of REQUIRED_LOOK_KEYS) {
      expect(look).toHaveProperty(key);
    }
    expect(look.target).toBe(showcase.look.target);
    expect(Object.keys(look.lightGroups).sort()).toEqual([...showcase.look.lightGroups].sort());
    expect('fill' in look.lightGroups).toBe(false);
  });

  it('includes all indoor Gallery of Kings look-lock recipes with non-glowing creature shell', () => {
    for (const key of REQUIRED_RECIPE_KEYS) {
      expect(look.recipes).toHaveProperty(key);
    }
    expect(look.recipes.creatureShell.neverGlows).toBe(true);
    expect(look.recipes.creatureShell.emissiveIntensity).toBe(0);
    expect(look.grade.singleGradeAcrossProject).toBe(true);
    expect(look.grade.bloom.onlyBrightSources).toBe(true);
  });

  it('rejects a fill light group, missing required keys, or glowing scorpion shell', () => {
    const withFill = structuredClone(look);
    withFill.lightGroups.fill = { strength: 0.5, color: '#ffffff' };
    expect(validateLookConfig(withFill, showcase).ok).toBe(false);

    const missingDust = structuredClone(look);
    delete missingDust.dust;
    expect(validateLookConfig(missingDust, showcase).ok).toBe(false);

    const glowingShell = structuredClone(look);
    glowingShell.recipes.creatureShell.emissiveIntensity = 0.5;
    expect(validateLookConfig(glowingShell, showcase).ok).toBe(false);
  });
});

describe('tools/gates/phase-3.mjs', () => {
  it('exports default function phase3 and runs cleanly without throwing', async () => {
    expect(typeof phase3).toBe('function');
    const L = new Lines();
    await phase3({ root: ROOT, config: showcase, L, runCommands: false });
    expect(L.lines.length).toBeGreaterThan(0);
    expect(L.lines.some((l) => l.kind === 'PASS' && l.text.includes('config/look.json valid'))).toBe(true);
    expect(L.lines.some((l) => l.kind === 'LOOK' && l.text.includes('Look lock'))).toBe(true);
    expect(L.lines.some((l) => l.kind === 'LOOK' && l.text.includes('FAULTS.md'))).toBe(true);
  });
});
