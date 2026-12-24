import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkDeliveryDocs,
  checkDeliveryExports,
  checkPhase7ProgressLines,
  checkSoundPrivacyAndPacks,
  expectedDeliveryFiles,
  resolveFinalResolutions,
} from './gates/phase-7.mjs';

const SAMPLE_CONFIG = {
  film: { finalResolution: '4K only', promptText: 'asked at the rough cut' },
  export: {
    files: {
      withPrompt: 'Desert Tomb Expedition - With Prompt - <Res>.mp4',
      withoutPrompt: 'Desert Tomb Expedition - Without Prompt - <Res>.mp4',
      portfolioLoop: 'Desert Tomb Expedition - Portfolio Looping Video - <Res>.mp4',
      portfolioScreenshot: 'Desert Tomb Expedition - Portfolio Screenshot - <Res>.png',
      portfolioVideo: 'Desert Tomb Expedition - Portfolio Video - 1920x1080.mp4',
      readme: 'README.md',
      questNotes: 'QUEST.md',
    },
  },
  repo: { hostedFileMaxMb: 10 },
  elevenlabs: { sourceRepo: { packIndex: 'audio/packs.json' } },
};

describe('tools/gates/phase-7.mjs delivery package checks (Order 495bb)', () => {
  it('resolves exact expected delivery filenames for 4K only vs Both resolutions', () => {
    expect(resolveFinalResolutions(SAMPLE_CONFIG)).toEqual(['3840x2160']);
    const fourK = expectedDeliveryFiles(SAMPLE_CONFIG);
    expect(fourK.media.map((m) => m.name)).toEqual([
      'Desert Tomb Expedition - With Prompt - 3840x2160.mp4',
      'Desert Tomb Expedition - Without Prompt - 3840x2160.mp4',
      'Desert Tomb Expedition - Portfolio Looping Video - 3840x2160.mp4',
      'Desert Tomb Expedition - Portfolio Screenshot - 3840x2160.png',
    ]);

    const both = expectedDeliveryFiles({
      ...SAMPLE_CONFIG,
      film: { finalResolution: 'Both (1080p for portfolio)', promptText: 'Walk into the tomb' },
    });
    expect(both.media.map((m) => m.name)).toContain('Desert Tomb Expedition - Portfolio Video - 1920x1080.mp4');
  });

  it('verifies delivery docs, review/ directory, and final media exports in a temp workspace', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-p7-'));
    try {
      expect(checkDeliveryDocs(dir, SAMPLE_CONFIG).ok).toBe(false);
      expect(checkDeliveryExports(dir, SAMPLE_CONFIG).ok).toBe(false);

      writeFileSync(join(dir, 'README.md'), '# Desert Tomb Expedition\n');
      writeFileSync(join(dir, 'QUEST.md'), '# Quest Handover\n');
      writeFileSync(join(dir, 'ASSETS.md'), '# Assets\n');
      writeFileSync(join(dir, 'CREDITS.md'), '# Credits\n');
      mkdirSync(join(dir, 'audio'), { recursive: true });
      writeFileSync(join(dir, 'audio', 'LEDGER.csv'), 'cue,credits\n');
      writeFileSync(join(dir, 'audio', 'packs.json'), JSON.stringify({ packs: { p1: { cueCount: 2, bytes: 1000 } }, cues: { A01: {}, A02: {} } }));
      mkdirSync(join(dir, 'review'), { recursive: true });
      writeFileSync(join(dir, 'review', 'index.html'), '<html></html>');
      expect(checkDeliveryDocs(dir, SAMPLE_CONFIG).ok).toBe(true);

      mkdirSync(join(dir, 'out', 'exports'), { recursive: true });
      for (const m of expectedDeliveryFiles(SAMPLE_CONFIG).media) {
        writeFileSync(join(dir, 'out', 'exports', m.name), Buffer.alloc(64, 1));
      }
      const exp = checkDeliveryExports(dir, SAMPLE_CONFIG);
      expect(exp.ok).toBe(true);
      expect(exp.found).toHaveLength(4);
      expect(exp.promptPending).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('checks kit/PROGRESS.md Phase 7 closing records accurately', () => {
    const incomplete = '- Build: in progress\n- Review stop 3: not reached\n';
    const resBad = checkPhase7ProgressLines(incomplete);
    expect(resBad.ok).toBe(false);
    expect(resBad.missing).toContain('Build: complete');
    expect(resBad.missing).toContain('BUILD COMPLETE block');

    const complete = [
      '- Build: complete',
      '- Review stop 3 (Phase 6): approved by Brandon',
      '- Freeze: frozen on commit 4a924ffa9f1d',
      '## QA results',
      '- Defect check at delivery resolution: MEASURED pass',
      '## BUILD COMPLETE',
    ].join('\n');
    expect(checkPhase7ProgressLines(complete).ok).toBe(true);
  });

  it('enforces .gitignore sound privacy guards and multi-sound pack caps', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-p7-snd-'));
    try {
      mkdirSync(join(dir, 'audio'), { recursive: true });
      writeFileSync(join(dir, '.gitignore'), 'audio/private/\npublic/audio/\n');
      writeFileSync(
        join(dir, 'audio', 'packs.json'),
        JSON.stringify({ packs: { p1: { cueCount: 1, bytes: 12_000_000 } }, cues: { A01: {} } }),
      );
      const bad = checkSoundPrivacyAndPacks(dir, SAMPLE_CONFIG);
      expect(bad.ok).toBe(false);
      expect(bad.errors.length).toBe(2);

      writeFileSync(
        join(dir, 'audio', 'packs.json'),
        JSON.stringify({ packs: { p1: { cueCount: 4, bytes: 2_000_000 } }, cues: { A01: {}, A02: {}, A03: {}, A04: {} } }),
      );
      expect(checkSoundPrivacyAndPacks(dir, SAMPLE_CONFIG).ok).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
