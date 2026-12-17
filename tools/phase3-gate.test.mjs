// Unit tests for Phase 3 look config (config/look.json) and gate (tools/gates/phase-3.mjs).
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, Lines, readConfig } from './lib/checks.mjs';
import phase3, {
  REQUIRED_LOOK_KEYS,
  REQUIRED_RECIPE_KEYS,
  RULE_55_CODE_KINDS,
  countStandInPixels,
  validateBuiltParts,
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
    expect(L.lines.some((l) => (l.kind === 'PASS' || l.kind === 'LOOK') && l.text.includes('FAULTS.md'))).toBe(true);
    expect(L.lines.some((l) => l.kind === 'PASS' && l.text.includes('FAULTS.md has a Phase 3 / gallery entry'))).toBe(true);
    const partsDoc = JSON.parse(readFileSync(join(ROOT, 'parts/PARTS.json'), 'utf8'));
    const galleryParts = partsDoc.units?.gallery?.parts ?? [];
    const galleryStandIns = galleryParts.filter(
      (p) => p.state === 'stand-in' && p.class !== 'light blocker',
    ).length;
    const totalBuilt = Object.values(partsDoc.units ?? {})
      .flatMap((u) => u.parts ?? [])
      .filter((p) => p.state === 'built').length;

    if (galleryStandIns > 0) {
      expect(
        L.lines.some(
          (l) =>
            l.kind === 'LOOK' &&
            l.text.includes(`gallery unit still has ${galleryStandIns}/${galleryParts.length} stand-in part(s)`),
        ),
      ).toBe(true);
    } else {
      expect(L.lines.some((l) => l.kind === 'PASS' && l.text.includes('gallery unit'))).toBe(true);
    }
    expect(
      L.lines.some(
        (l) => l.kind === 'PASS' && l.text.includes(`built parts verified across all units (${totalBuilt} built row(s)`),
      ),
    ).toBe(true);
  });
});

function git(dir, args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

async function makeGitFixture(cb) {
  const dir = mkdtempSync(join(tmpdir(), 'phase3-gate-rule56-'));
  try {
    git(dir, ['init', '-b', 'main']);
    git(dir, ['config', 'user.email', 'test@example.com']);
    git(dir, ['config', 'user.name', 'Test']);
    mkdirSync(join(dir, 'public/assets/gallery'), { recursive: true });
    mkdirSync(join(dir, 'public/assets/burial'), { recursive: true });
    mkdirSync(join(dir, 'src/world/gallery'), { recursive: true });
    mkdirSync(join(dir, 'src/world/burial'), { recursive: true });
    mkdirSync(join(dir, 'src/hands'), { recursive: true });
    writeFileSync(join(dir, 'ASSETS.md'), '# Assets\n\n## Terms of the tools\n\nnone\n\n## Built assets\n\n');
    git(dir, ['add', 'ASSETS.md']);
    git(dir, ['commit', '-m', 'init']);
    return await cb(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function addAssetRow(dir, relPath) {
  const p = join(dir, 'ASSETS.md');
  const cur = readFileSync(p, 'utf8');
  writeFileSync(p, `${cur}| ${relPath} | Blender script | built asset |\n`);
}

describe('validateBuiltParts (addendum 005, rule 56 — all 6 requirements)', () => {
  it('1. checks every unit in parts/PARTS.json (fails on bad non-gallery built row, passes when valid)', async () => {
    await makeGitFixture((dir) => {
      // Create a work branch with a real commit for burial assets
      git(dir, ['checkout', '-b', 'feat/burial-mask']);
      writeFileSync(join(dir, 'public/assets/burial/mask.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/burial/mask_albedo.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/burial/manifest.json'),
        JSON.stringify({ mask: 'assets/burial/mask.glb', albedo: 'assets/burial/mask_albedo.png' }),
      );
      addAssetRow(dir, 'public/assets/burial/mask.glb');
      addAssetRow(dir, 'public/assets/burial/mask_albedo.png');
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'burial mask']);
      const commitSha = git(dir, ['rev-parse', 'HEAD']);

      // Failing row in non-gallery unit `burial`: no .glb, no map, no branch/commit
      const failingDoc = {
        units: {
          gallery: { parts: [{ id: 'gallery.a', unit: 'gallery', state: 'stand-in', method: 'mesh', files: [] }] },
          burial: {
            parts: [
              {
                id: 'burial.gold-burial-mask',
                unit: 'burial',
                state: 'built',
                method: 'mesh',
                files: [{ path: 'src/world/burial/manifest.json' }],
              },
            ],
          },
        },
      };
      const failRes = validateBuiltParts(dir, failingDoc, { config: showcase });
      expect(failRes.ok).toBe(false);
      expect(failRes.errors.some((e) => e.includes('burial.gold-burial-mask') && e.includes('.glb'))).toBe(true);

      // Passing row in non-gallery unit `burial`
      const passingDoc = {
        units: {
          gallery: { parts: [{ id: 'gallery.a', unit: 'gallery', state: 'stand-in', method: 'mesh', files: [] }] },
          burial: {
            parts: [
              {
                id: 'burial.gold-burial-mask',
                unit: 'burial',
                state: 'built',
                method: 'mesh',
                sourceBranch: 'feat/burial-mask',
                sourceCommit: commitSha,
                files: [
                  { path: 'public/assets/burial/mask.glb' },
                  { path: 'public/assets/burial/mask_albedo.png' },
                ],
              },
            ],
          },
        },
      };
      const passRes = validateBuiltParts(dir, passingDoc, { config: showcase });
      expect(passRes.errors).toEqual([]);
      expect(passRes.ok).toBe(true);
      expect(passRes.checked).toBe(1);
    });
  });

  it('2. reads every built row regardless of method; fails non-rule-55 particle-fx/sky-dome/world-text without assets and passes valid rule-55 code row while surfacing its id', async () => {
    await makeGitFixture((dir) => {
      expect(RULE_55_CODE_KINDS).toEqual([
        'carried-light',
        'creature-gait',
        'broken-piece-fall',
        'performer',
        'words-in-the-world',
      ]);
      writeFileSync(join(dir, 'src/hands/tools.ts'), 'export const words = true;\n');
      git(dir, ['add', 'src/hands/tools.ts']);
      git(dir, ['commit', '-m', 'words code']);

      // Failing row: particle-fx marked built with only code (not one of rule 55's five)
      const failRes = validateBuiltParts(
        dir,
        [
          {
            id: 'escape.sand-streams',
            unit: 'escape',
            state: 'built',
            method: 'particle-fx',
            files: [{ path: 'src/hands/tools.ts' }],
          },
        ],
        { config: showcase },
      );
      expect(failRes.ok).toBe(false);
      expect(failRes.errors.some((e) => e.includes('escape.sand-streams') && e.includes('.glb'))).toBe(true);

      // Passing row: rule-55 code-planned row declaring codeMethodKind + methodSection
      const passRes = validateBuiltParts(
        dir,
        [
          {
            id: 'hands.pickup-messages',
            unit: 'hands',
            state: 'built',
            method: 'world-text',
            codeMethodKind: 'words-in-the-world',
            methodSection: 'Words in the world',
            files: [{ path: 'src/hands/tools.ts' }],
          },
        ],
        { config: showcase },
      );
      expect(passRes.errors).toEqual([]);
      expect(passRes.ok).toBe(true);
      expect(passRes.codeBuiltRows).toEqual([
        {
          id: 'hands.pickup-messages',
          unit: 'hands',
          codeMethodKind: 'words-in-the-world',
          methodSection: 'Words in the world',
        },
      ]);
    });
  });

  it('3. requires files to be tracked by git, not git-ignored, non-empty, and within repo.maxFileMb', async () => {
    await makeGitFixture((dir) => {
      writeFileSync(join(dir, '.gitignore'), 'public/assets/gallery/ignored_map.png\n');
      writeFileSync(join(dir, 'public/assets/gallery/untracked.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/ignored_map.png'), 'PNG-stub');
      writeFileSync(join(dir, 'public/assets/gallery/king.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/king_map.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        `export const ASSETS = ['assets/gallery/untracked.glb', 'assets/gallery/ignored_map.png', 'assets/gallery/king.glb', 'assets/gallery/king_map.png'];\n`,
      );
      addAssetRow(dir, 'public/assets/gallery/untracked.glb');
      addAssetRow(dir, 'public/assets/gallery/ignored_map.png');
      addAssetRow(dir, 'public/assets/gallery/king.glb');
      addAssetRow(dir, 'public/assets/gallery/king_map.png');
      git(dir, ['add', '.gitignore', 'ASSETS.md', 'src/world/gallery/loader.ts', 'public/assets/gallery/king.glb', 'public/assets/gallery/king_map.png']);
      git(dir, ['commit', '-m', 'tracked assets']);
      const sha = git(dir, ['rev-parse', 'HEAD']);

      // Failing row: untracked + ignored files
      const failRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.untracked-test',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: sha,
            files: [
              { path: 'public/assets/gallery/untracked.glb' },
              { path: 'public/assets/gallery/ignored_map.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(failRes.ok).toBe(false);
      expect(failRes.errors.some((e) => e.includes('not tracked by git') && e.includes('untracked.glb'))).toBe(true);
      expect(failRes.errors.some((e) => e.includes('git-ignored') && e.includes('ignored_map.png'))).toBe(true);

      // Failing row: exceeds repo.maxFileMb
      const tooBigRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.size-test',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: sha,
            files: [
              { path: 'public/assets/gallery/king.glb' },
              { path: 'public/assets/gallery/king_map.png' },
            ],
          },
        ],
        { config: { repo: { maxFileMb: 0.000001 } } },
      );
      expect(tooBigRes.ok).toBe(false);
      expect(tooBigRes.errors.some((e) => e.includes('exceeds repo.maxFileMb'))).toBe(true);

      // Passing row: tracked, non-ignored, non-empty, within maxFileMb
      const passRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.tracked-test',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: sha,
            files: [
              { path: 'public/assets/gallery/king.glb' },
              { path: 'public/assets/gallery/king_map.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(passRes.errors).toEqual([]);
      expect(passRes.ok).toBe(true);
    });
  });

  it('4. requires asset names in the unit loader/manifest (fails when only in a comment, passes when in active string literal)', async () => {
    await makeGitFixture((dir) => {
      writeFileSync(join(dir, 'public/assets/gallery/comment_only.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/comment_only.png'), 'PNG-stub');
      writeFileSync(join(dir, 'public/assets/gallery/loaded.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/loaded.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        [
          '// public/assets/gallery/comment_only.glb',
          '/* assets/gallery/comment_only.png */',
          "export const GALLERY_MANIFEST = ['assets/gallery/loaded.glb', '/assets/gallery/loaded.png'];",
        ].join('\n'),
      );
      addAssetRow(dir, 'public/assets/gallery/comment_only.glb');
      addAssetRow(dir, 'public/assets/gallery/comment_only.png');
      addAssetRow(dir, 'public/assets/gallery/loaded.glb');
      addAssetRow(dir, 'public/assets/gallery/loaded.png');
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'loader test']);
      const sha = git(dir, ['rev-parse', 'HEAD']);

      // Failing row: only appears in comments
      const failRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.comment-only',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: sha,
            files: [
              { path: 'public/assets/gallery/comment_only.glb' },
              { path: 'public/assets/gallery/comment_only.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(failRes.ok).toBe(false);
      expect(failRes.errors.some((e) => e.includes('not in src/world/gallery/ loader/manifest') && e.includes('comment_only.glb'))).toBe(true);
      expect(failRes.errors.some((e) => e.includes('not in src/world/gallery/ loader/manifest') && e.includes('comment_only.png'))).toBe(true);

      // Passing row: in active string literal in unit loader
      const passRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.loaded-real',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: sha,
            files: [
              { path: 'public/assets/gallery/loaded.glb' },
              { path: 'public/assets/gallery/loaded.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(passRes.errors).toEqual([]);
      expect(passRes.ok).toBe(true);
    });
  });

  it('5. checks sourceCommit lies on sourceBranch in git (fails on wrong branch, warns when branch unfetched, passes when ancestor)', async () => {
    await makeGitFixture((dir) => {
      writeFileSync(join(dir, 'public/assets/gallery/wall.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/wall.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        "export const WALL = ['assets/gallery/wall.glb', 'assets/gallery/wall.png'];\n",
      );
      addAssetRow(dir, 'public/assets/gallery/wall.glb');
      addAssetRow(dir, 'public/assets/gallery/wall.png');
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'main assets']);

      // Make a commit on a separate branch `feat/other` that is NOT on `main`
      git(dir, ['checkout', '-b', 'feat/other']);
      writeFileSync(join(dir, 'other.txt'), 'branch-only\n');
      git(dir, ['add', 'other.txt']);
      git(dir, ['commit', '-m', 'branch-only commit']);
      const otherSha = git(dir, ['rev-parse', 'HEAD']);
      git(dir, ['checkout', 'main']);

      // Failing row: commit does not lie on `main`
      const failRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.wrong-branch',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: otherSha,
            files: [
              { path: 'public/assets/gallery/wall.glb' },
              { path: 'public/assets/gallery/wall.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(failRes.ok).toBe(false);
      expect(failRes.errors.some((e) => e.includes('does not lie on branch "main"'))).toBe(true);

      // Unfetched branch: warns explicitly (never passes in silence)
      const warnRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.unfetched-branch',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'feat/not-fetched-here',
            sourceCommit: otherSha,
            files: [
              { path: 'public/assets/gallery/wall.glb' },
              { path: 'public/assets/gallery/wall.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(warnRes.ok).toBe(true);
      expect(warnRes.warnings.some((w) => w.includes('not fetched in this clone'))).toBe(true);

      // Passing row: commit lies on `feat/other`
      const passRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.right-branch',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'feat/other',
            sourceCommit: otherSha,
            files: [
              { path: 'public/assets/gallery/wall.glb' },
              { path: 'public/assets/gallery/wall.png' },
            ],
          },
        ],
        { config: showcase },
      );
      expect(passRes.errors).toEqual([]);
      expect(passRes.warnings).toEqual([]);
      expect(passRes.ok).toBe(true);
    });
  });

  it('6. requires every non-code file of a built row to be named in ASSETS.md (fails when omitted, passes when listed)', async () => {
    await makeGitFixture((dir) => {
      writeFileSync(join(dir, 'public/assets/gallery/plinth.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/plinth_albedo.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        "export const PLINTH = ['assets/gallery/plinth.glb', 'assets/gallery/plinth_albedo.png'];\n",
      );
      // Only add the .glb to ASSETS.md; omit plinth_albedo.png
      addAssetRow(dir, 'public/assets/gallery/plinth.glb');
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'plinth']);
      const sha = git(dir, ['rev-parse', 'HEAD']);

      const row = {
        id: 'gallery.plinths-under-the-kings',
        unit: 'gallery',
        state: 'built',
        method: 'mesh',
        sourceBranch: 'main',
        sourceCommit: sha,
        files: [
          { path: 'public/assets/gallery/plinth.glb' },
          { path: 'public/assets/gallery/plinth_albedo.png' },
        ],
      };

      const failRes = validateBuiltParts(dir, [row], { config: showcase });
      expect(failRes.ok).toBe(false);
      expect(failRes.errors.some((e) => e.includes('ASSETS.md') && e.includes('plinth_albedo.png'))).toBe(true);

      // Now add plinth_albedo.png to ASSETS.md and verify it passes
      addAssetRow(dir, 'public/assets/gallery/plinth_albedo.png');
      const passRes = validateBuiltParts(dir, [row], { config: showcase });
      expect(passRes.errors).toEqual([]);
      expect(passRes.ok).toBe(true);
    });
  });

  it('causes phase3() gate to emit FAIL when any unit has a built part without real assets', async () => {
    await makeGitFixture(async (dir) => {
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
                  unit: 'gallery',
                  state: 'built',
                  method: 'mesh',
                  files: [{ path: 'src/world/gallery/index.ts' }],
                },
              ],
            },
          },
        }),
      );
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'fixture']);

      const L = new Lines();
      await phase3({ root: dir, config: showcase, L, pictures: { ok: true }, runCommands: false });
      expect(L.lines.some((l) => l.kind === 'FAIL' && l.text.includes('built part check (rule 56) failed'))).toBe(true);
    });
  });

  it('countStandInPixels counts magenta stand-in diagnostic pixels accurately', () => {
    // 4 pixels: 2 magenta (tone-mapped [234, 0, 175] and raw [255, 0, 140]), 2 charcoal [13, 13, 13]
    const rgba = new Uint8Array([
      234, 0, 175, 255,
      13, 13, 13, 255,
      255, 0, 140, 255,
      13, 13, 13, 255,
    ]);
    const res = countStandInPixels(rgba, 2, 2);
    expect(res.flaggedPixels).toBe(2);
    expect(res.totalPixels).toBe(4);
    expect(res.pct).toBe(50);
  });

  it('emits LOOK when rendered standins in frame > 0 and PASS only when 0', async () => {
    await makeGitFixture(async (dir) => {
      mkdirSync(join(dir, 'parts'), { recursive: true });
      mkdirSync(join(dir, 'config'), { recursive: true });
      mkdirSync(join(dir, 'kit/sheets'), { recursive: true });
      writeFileSync(join(dir, 'config/look.json'), JSON.stringify(look));
      writeFileSync(join(dir, 'kit/sheets/gallery.md'), '# Gallery\n');
      writeFileSync(join(dir, 'kit/PROGRESS.md'), '# Progress\n## Look lock\nnone\n## Decisions made by the Builder\nnone\n');
      writeFileSync(join(dir, 'kit/FAULTS.md'), '### The gallery of kings (`gallery`)\nNo fault yet.\n');
      writeFileSync(join(dir, 'public/assets/gallery/king.glb'), 'glTF-stub');
      writeFileSync(join(dir, 'public/assets/gallery/king.png'), 'PNG-stub');
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        "export const KING = ['assets/gallery/king.glb', 'assets/gallery/king.png'];\n",
      );
      addAssetRow(dir, 'public/assets/gallery/king.glb');
      addAssetRow(dir, 'public/assets/gallery/king.png');
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'fixture assets']);
      const sha = git(dir, ['rev-parse', 'HEAD']);
      writeFileSync(
        join(dir, 'parts/PARTS.json'),
        JSON.stringify({
          units: {
            gallery: {
              parts: [
                {
                  id: 'gallery.gold-kings-eight-designs',
                  unit: 'gallery',
                  state: 'built',
                  method: 'mesh',
                  sourceBranch: 'main',
                  sourceCommit: sha,
                  files: [
                    { path: 'public/assets/gallery/king.glb' },
                    { path: 'public/assets/gallery/king.png' },
                  ],
                },
              ],
            },
          },
        }),
      );
      git(dir, ['add', 'parts/PARTS.json']);
      git(dir, ['commit', '-m', 'fixture parts']);

      const L1 = new Lines();
      await phase3({
        root: dir,
        config: showcase,
        L: L1,
        pictures: { ok: true },
        runCommands: false,
        standinsProbe: {
          views: [
            {
              view: 'gallery.look',
              flaggedPixels: 8277,
              totalPixels: 230400,
              pct: 3.59,
              totalVisibleMeshes: 4,
              parts: [{ unit: 'gallery', part: 'king2', meshes: 4 }],
            },
            {
              view: 'gallery.test',
              flaggedPixels: 9384,
              totalPixels: 230400,
              pct: 4.07,
              totalVisibleMeshes: 5,
              parts: [{ unit: 'gallery', part: 'king3', meshes: 5 }],
            },
          ],
        },
      });
      expect(
        L1.lines.some(
          (l) =>
            l.kind === 'LOOK' &&
            l.text.includes('rendered standins in frame (gallery.look, gallery.test)') &&
            l.text.includes('gallery:king2(4)'),
        ),
      ).toBe(true);

      const L2 = new Lines();
      await phase3({
        root: dir,
        config: showcase,
        L: L2,
        pictures: { ok: true },
        runCommands: false,
        standinsProbe: {
          views: [
            { view: 'gallery.look', flaggedPixels: 0, totalPixels: 230400, pct: 0, totalVisibleMeshes: 0, parts: [] },
            { view: 'gallery.test', flaggedPixels: 0, totalPixels: 230400, pct: 0, totalVisibleMeshes: 0, parts: [] },
          ],
        },
      });
      expect(
        L2.lines.some(
          (l) =>
            l.kind === 'PASS' &&
            l.text.includes('rendered standins in frame (gallery.look, gallery.test): 0 flagged pixels'),
        ),
      ).toBe(true);
    });
  });

  it('7. rejects a built .glb row with 0 external maps and 0 embedded images (Ruling 538ig Item 1 negative)', async () => {
    await makeGitFixture((dir) => {
      const jsonStr = JSON.stringify({ asset: { version: '2.0' }, images: [] });
      const jsonPadLen = (4 - (jsonStr.length % 4)) % 4;
      const jsonBuf = Buffer.from(jsonStr + ' '.repeat(jsonPadLen), 'utf8');
      const totalLen = 12 + 8 + jsonBuf.length;
      const glb = Buffer.alloc(totalLen);
      glb.writeUInt32LE(0x46546c67, 0); // 'glTF'
      glb.writeUInt32LE(2, 4);
      glb.writeUInt32LE(totalLen, 8);
      glb.writeUInt32LE(jsonBuf.length, 12);
      glb.writeUInt32LE(0x4e4f534a, 16); // 'JSON'
      jsonBuf.copy(glb, 20);

      writeFileSync(join(dir, 'public/assets/gallery/unmapped.glb'), glb);
      writeFileSync(
        join(dir, 'src/world/gallery/loader.ts'),
        "export const UNMAPPED = ['assets/gallery/unmapped.glb'];\n",
      );
      addAssetRow(dir, 'public/assets/gallery/unmapped.glb');
      git(dir, ['add', '.']);
      git(dir, ['commit', '-m', 'unmapped glb']);
      const sha = git(dir, ['rev-parse', 'HEAD']);

      const failRes = validateBuiltParts(
        dir,
        [
          {
            id: 'gallery.unmapped-glb-test',
            unit: 'gallery',
            state: 'built',
            method: 'mesh',
            sourceBranch: 'main',
            sourceCommit: sha,
            files: [{ path: 'public/assets/gallery/unmapped.glb' }],
          },
        ],
        { config: showcase },
      );
      expect(failRes.ok).toBe(false);
      expect(failRes.errors).toEqual([
        'gallery.unmapped-glb-test: built mesh part lists no baked/surface map or light sheet file in files[]',
      ]);
    });
  });

  it('8. accepts real built row hands.in-the-hand-key whose .glb embeds its surface maps (Ruling 538ig Item 1 positive)', () => {
    const partsDoc = JSON.parse(readFileSync(join(ROOT, 'parts/PARTS.json'), 'utf8'));
    const keyRow = (partsDoc.units?.hands?.parts ?? []).find((p) => p.id === 'hands.in-the-hand-key');
    expect(keyRow).toBeTruthy();
    expect(keyRow.state).toBe('built');
    const paths = (keyRow.files ?? []).map((f) => (typeof f === 'string' ? f : f.path));
    expect(paths.some((p) => /\.glb$/i.test(p))).toBe(true);
    expect(paths.some((p) => /\.(png|webp|jpg|jpeg|ktx2)$/i.test(p))).toBe(false);

    const passRes = validateBuiltParts(ROOT, [keyRow], { config: showcase });
    expect(passRes.errors).toEqual([]);
    expect(passRes.ok).toBe(true);
    expect(passRes.checked).toBe(1);
  });
});
