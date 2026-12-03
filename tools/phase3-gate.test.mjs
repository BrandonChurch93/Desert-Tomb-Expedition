// Unit tests for Phase 3 look config (config/look.json) and gate (tools/gates/phase-3.mjs).
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, Lines, readConfig } from './lib/checks.mjs';
import phase3, {
  BUILT_VISUAL_METHODS,
  REQUIRED_LOOK_KEYS,
  REQUIRED_RECIPE_KEYS,
  validateGalleryBuiltVisualParts,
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
    expect(L.lines.some((l) => l.kind === 'LOOK' && l.text.includes('7/7 stand-in'))).toBe(true);
  });
});

async function makeGalleryFixture(cb) {
  const dir = mkdtempSync(join(tmpdir(), 'phase3-gate-gallery-'));
  try {
    mkdirSync(join(dir, 'public/assets/gallery'), { recursive: true });
    mkdirSync(join(dir, 'src/world/gallery'), { recursive: true });
    return await cb(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('validateGalleryBuiltVisualParts (Point 9 gate checks)', () => {
  it('covers mesh, mesh-with-fire, and rigged-mesh and ignores stand-in or non-visual rows', () => {
    expect(BUILT_VISUAL_METHODS).toEqual(['mesh', 'mesh-with-fire', 'rigged-mesh']);
    const res = validateGalleryBuiltVisualParts(ROOT, [
      { id: 'gallery.standin-king', state: 'stand-in', method: 'mesh', files: [] },
      { id: 'gallery.sand-fx', state: 'built', method: 'particle-fx', files: [] },
    ]);
    expect(res).toEqual({ ok: true, checked: 0, errors: [] });
  });

  it('passes when built visual gallery parts have .glb + surface maps on disk, sourceBranch/sourceCommit, and src/world/gallery/ references', async () => {
    await makeGalleryFixture((dir) => {
      writeFileSync(join(dir, 'public/assets/gallery/king_01.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/king_01_albedo.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        `export const KING_GLB = 'assets/gallery/king_01.glb';\nexport const KING_MAP = 'assets/gallery/king_01_albedo.png';\n`,
      );

      const res = validateGalleryBuiltVisualParts(dir, [
        {
          id: 'gallery.gold-kings-eight-designs',
          state: 'built',
          method: 'mesh',
          sourceBranch: 'feat/gallery-kings',
          sourceCommit: '1234567abcdef',
          files: [
            { path: 'public/assets/gallery/king_01.glb' },
            { path: 'public/assets/gallery/king_01_albedo.png' },
          ],
        },
      ]);
      expect(res.errors).toEqual([]);
      expect(res.ok).toBe(true);
      expect(res.checked).toBe(1);
    });
  });

  it('fails when .glb, baked/surface map, sourceBranch, sourceCommit, or src/world/gallery/ reference is missing', async () => {
    await makeGalleryFixture((dir) => {
      // Only a .ts file (code staging relabeled as built) — no .glb, no map, no branch/commit
      writeFileSync(join(dir, 'src/world/gallery/kings.ts'), 'export const kings = [];\n');

      const relabeled = validateGalleryBuiltVisualParts(dir, [
        {
          id: 'gallery.gold-kings-eight-designs',
          state: 'built',
          method: 'mesh',
          files: [{ path: 'src/world/gallery/kings.ts' }],
        },
      ]);
      expect(relabeled.ok).toBe(false);
      expect(relabeled.errors.some((e) => e.includes('.glb'))).toBe(true);
      expect(relabeled.errors.some((e) => e.includes('baked/surface map'))).toBe(true);
      expect(relabeled.errors.some((e) => e.includes('sourceBranch'))).toBe(true);
      expect(relabeled.errors.some((e) => e.includes('sourceCommit'))).toBe(true);

      // Files exist on disk and branch/commit present, but src/world/gallery/ never loads/references them
      writeFileSync(join(dir, 'public/assets/gallery/wall.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/wall_bake.ktx2'), 'KTX2-stub');

      const unreferenced = validateGalleryBuiltVisualParts(dir, [
        {
          id: 'gallery.painted-side-walls-of-the-gallery',
          state: 'built',
          method: 'mesh-with-fire',
          sourceBranch: 'feat/gallery-walls',
          sourceCommit: 'abcdef0',
          files: [
            { path: 'public/assets/gallery/wall.glb' },
            { path: 'public/assets/gallery/wall_bake.ktx2' },
          ],
        },
      ]);
      expect(unreferenced.ok).toBe(false);
      expect(unreferenced.errors.some((e) => e.includes('not loaded/referenced') && e.includes('wall.glb'))).toBe(true);
      expect(unreferenced.errors.some((e) => e.includes('not loaded/referenced') && e.includes('wall_bake.ktx2'))).toBe(true);

      // Listed files missing on disk + invalid sourceCommit
      const missingDisk = validateGalleryBuiltVisualParts(dir, [
        {
          id: 'gallery.plinths-under-the-kings',
          state: 'built',
          method: 'rigged-mesh',
          sourceBranch: 'feat/gallery-plinths',
          sourceCommit: 'not-a-sha',
          files: [
            { path: 'public/assets/gallery/missing.glb' },
            { path: 'public/assets/gallery/missing_normal.png' },
          ],
        },
      ]);
      expect(missingDisk.ok).toBe(false);
      expect(missingDisk.errors.some((e) => e.includes('missing or empty on disk') && e.includes('missing.glb'))).toBe(true);
      expect(missingDisk.errors.some((e) => e.includes('missing or empty on disk') && e.includes('missing_normal.png'))).toBe(true);
      expect(missingDisk.errors.some((e) => e.includes('sourceCommit'))).toBe(true);
    });
  });

  it('causes phase3() gate to emit FAIL when a gallery visual part is marked built without real assets', async () => {
    await makeGalleryFixture(async (dir) => {
      mkdirSync(join(dir, 'parts'), { recursive: true });
      mkdirSync(join(dir, 'config'), { recursive: true });
      mkdirSync(join(dir, 'kit/sheets'), { recursive: true });
      writeFileSync(join(dir, 'config/look.json'), JSON.stringify(look));
      writeFileSync(join(dir, 'kit/sheets/gallery.md'), '# Gallery\n');
      writeFileSync(join(dir, 'kit/PROGRESS.md'), '# Progress\n## Look lock\nnone\n## Decisions made by the Builder\nnone\n');
      writeFileSync(join(dir, 'kit/FAULTS.md'), '### The gallery of kings (`gallery`)\nNo fault yet.\n');
      writeFileSync(join(dir, 'src/world/gallery/index.ts'), 'export const x = 1;\n');
      writeFileSync(
        join(dir, 'parts/PARTS.json'),
        JSON.stringify({
          units: {
            gallery: {
              parts: [
                {
                  id: 'gallery.gold-kings-eight-designs',
                  state: 'built',
                  method: 'mesh',
                  files: [{ path: 'src/world/gallery/index.ts' }],
                },
              ],
            },
          },
        }),
      );

      const L = new Lines();
      await phase3({ root: dir, config: showcase, L, pictures: { ok: true }, runCommands: false });
      expect(L.lines.some((l) => l.kind === 'FAIL' && l.text.includes('gallery built visual part check failed'))).toBe(true);
    });
  });
});
