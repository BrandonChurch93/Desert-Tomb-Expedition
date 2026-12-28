// Unit tests for tools/lib/sound-checks.mjs, tools/sound.mjs, and audio/prompts/row1-prompts.json.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib/config.mjs';
import {
  DEFAULT_CHECKS,
  parseWavBuffer,
  encodeWav16Buffer,
  analyzePcmSamples,
  checkAudioFile,
  checkBudgetConfig,
  checkOpenerHold,
  checkPrivateSoundRepo,
  checkRowApproval,
  readLedger,
  appendLedgerRow,
  checkLedgerIntegrity,
  checkCallBudget,
  verifyWholeListTotals,
  validateRow1Prompts,
  buildRow1CallPlan,
} from './lib/sound-checks.mjs';
import { runDryRun, runPlan, runCheck } from './sound.mjs';

const realConfig = JSON.parse(readFileSync(join(ROOT, 'config/showcase.json'), 'utf8'));
const realCues = JSON.parse(readFileSync(join(ROOT, 'sound/cues.json'), 'utf8'));
const realPrompts = JSON.parse(readFileSync(join(ROOT, 'audio/prompts/row1-prompts.json'), 'utf8'));

function makeSine(seconds, sampleRate = 48000, freq = 440, amp = 0.5) {
  const frames = Math.round(seconds * sampleRate);
  const ch = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    ch[i] = amp * Math.sin((2 * Math.PI * freq * i) / sampleRate);
  }
  return ch;
}

describe('sound guards', () => {
  it('verifies elevenlabs.cap and elevenlabs.heldForNotes are valid numbers', () => {
    expect(checkBudgetConfig(realConfig.elevenlabs).ok).toBe(true);
    expect(checkBudgetConfig(realConfig.elevenlabs).limit).toBe(14400);

    expect(checkBudgetConfig({ cap: null, heldForNotes: 600 }).ok).toBe(false);
    expect(checkBudgetConfig({ cap: '3000', heldForNotes: 600 }).ok).toBe(false);
    expect(checkBudgetConfig({ cap: 3000, heldForNotes: null }).ok).toBe(false);
    expect(checkBudgetConfig({ cap: 3000, heldForNotes: 3000 }).ok).toBe(false);
    expect(checkBudgetConfig({ cap: 0, heldForNotes: 0 }).ok).toBe(false);
  });

  it('verifies kit/PROGRESS.md Opener hold reads "none"', () => {
    const progressText = readFileSync(join(ROOT, 'kit/PROGRESS.md'), 'utf8');
    expect(checkOpenerHold(progressText)).toEqual({ ok: true, value: 'none', error: null });

    expect(checkOpenerHold('- Opener hold: not checked\n').ok).toBe(false);
    expect(checkOpenerHold('- Opener hold: cap mismatch with opener\n').ok).toBe(false);
    expect(checkOpenerHold('# Progress\n- Build: in progress\n').ok).toBe(false);
  });

  it('verifies private sound repo exists and has no unpushed commits (addendum 001 Part B)', () => {
    const base = mkdtempSync(join(tmpdir(), 'dte-sound-repo-'));
    try {
      const missingDir = join(base, 'does-not-exist');
      expect(checkPrivateSoundRepo(missingDir).ok).toBe(false);

      const nonGitDir = join(base, 'not-git');
      mkdirSync(nonGitDir);
      expect(checkPrivateSoundRepo(nonGitDir).ok).toBe(false);

      // Create bare remote + local clone
      const bare = join(base, 'remote.git');
      const local = join(base, 'private');
      execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' });
      execFileSync('git', ['clone', bare, local], { stdio: 'ignore' });
      execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: local, stdio: 'ignore' });
      execFileSync('git', ['config', 'user.name', 'Test'], { cwd: local, stdio: 'ignore' });

      writeFileSync(join(local, 'README.md'), 'init\n');
      execFileSync('git', ['add', 'README.md'], { cwd: local, stdio: 'ignore' });
      execFileSync('git', ['commit', '-m', 'init'], { cwd: local, stdio: 'ignore' });

      // Before push: unpushed commit -> MUST FAIL
      const beforePush = checkPrivateSoundRepo(local);
      expect(beforePush.ok).toBe(false);
      expect(beforePush.unpushedCount).toBe(1);

      // Push to origin -> MUST PASS
      execFileSync('git', ['push', '-u', 'origin', 'HEAD'], { cwd: local, stdio: 'ignore' });
      const afterPush = checkPrivateSoundRepo(local);
      expect(afterPush.ok).toBe(true);
      expect(afterPush.unpushedCount).toBe(0);

      // Second local commit without push -> MUST FAIL again
      writeFileSync(join(local, 'take.txt'), 'new\n');
      execFileSync('git', ['add', 'take.txt'], { cwd: local, stdio: 'ignore' });
      execFileSync('git', ['commit', '-m', 'unpushed take'], { cwd: local, stdio: 'ignore' });
      const secondUnpushed = checkPrivateSoundRepo(local);
      expect(secondUnpushed.ok).toBe(false);
      expect(secondUnpushed.unpushedCount).toBe(1);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });

  it('blocks rows 2 to 5 until elevenlabs.soundTest.approvedWords holds Brandon words', () => {
    expect(checkRowApproval(1, realConfig.elevenlabs).ok).toBe(true);
    for (const r of [2, 3, 4, 5]) {
      expect(checkRowApproval(r, realConfig.elevenlabs).ok, `row ${r} should be blocked`).toBe(false);
    }
    expect(checkRowApproval(7, realConfig.elevenlabs).ok).toBe(true);

    const approvedCfg = {
      ...realConfig.elevenlabs,
      soundTest: {
        ...realConfig.elevenlabs.soundTest,
        approvedWords: 'Brandon, Dec 3, 2026, 9:00 AM MT: "Sound test approved, go ahead with the full 15,000."',
      },
    };
    for (const r of [2, 3, 4, 5]) {
      expect(checkRowApproval(r, approvedCfg).ok, `row ${r} should pass when approved`).toBe(true);
    }
  });

  it('tracks audio/LEDGER.csv and refuses any call exceeding cap - heldForNotes (or cap for row 7)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-ledger-'));
    try {
      const ledgerPath = join(dir, 'LEDGER.csv');
      expect(readLedger(ledgerPath).spent).toBe(0);

      appendLedgerRow(ledgerPath, {
        time_mt: '12/02/2026, 21:00:00',
        cue_id: 'P09',
        file_num: 1,
        model: 'eleven_text_to_sound_v3',
        seconds: 1.5,
        loop: 'false',
        planned_credits: 17,
        charged_credits: 17,
        running_total: 17,
        note: 'price_test+model_test',
      });
      const l1 = readLedger(ledgerPath);
      expect(l1.spent).toBe(17);
      expect(checkLedgerIntegrity(l1, realConfig.elevenlabs).ok).toBe(true);

      // Under row 1 limit (2400): 17 + 2383 = 2400 -> PASS; 17 + 2384 = 2401 -> REFUSE
      expect(checkCallBudget({ spent: 17, plannedCredits: 2383, elevenlabs: realConfig.elevenlabs, row: 1 }).ok).toBe(true);
      expect(checkCallBudget({ spent: 17, plannedCredits: 14384, elevenlabs: realConfig.elevenlabs, row: 1 }).ok).toBe(false);

      // Row 7 (notes remakes) may use up to full cap (3000), refused above 3000
      expect(checkCallBudget({ spent: 2400, plannedCredits: 600, elevenlabs: realConfig.elevenlabs, row: 7 }).ok).toBe(true);
      expect(checkCallBudget({ spent: 14400, plannedCredits: 601, elevenlabs: realConfig.elevenlabs, row: 7 }).ok).toBe(false);

      // Unclosed row (planned without charged) must fail integrity check
      appendLedgerRow(ledgerPath, {
        time_mt: '12/02/2026, 21:01:00',
        cue_id: 'A07',
        file_num: 1,
        model: 'eleven_text_to_sound_v3',
        seconds: 10,
        loop: 'true',
        planned_credits: 110,
        charged_credits: '',
        running_total: '',
        note: 'in-flight',
      });
      const l2 = readLedger(ledgerPath);
      expect(l2.unclosedRow).not.toBeNull();
      expect(checkLedgerIntegrity(l2, realConfig.elevenlabs).ok).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('prompts and totals', () => {
  it('verifies whole-list totals match sound/cues.json totals', () => {
    const res = verifyWholeListTotals(realCues);
    expect(res.ok).toBe(true);
    expect(res.measured).toEqual({
      cues: 176,
      files: 373,
      seconds: 869.8,
      firstPassCredits: 9648,
    });
  });

  it('validates audio/prompts/row1-prompts.json against sound/cues.json and config/showcase.json', () => {
    const res = validateRow1Prompts(realPrompts, realCues, realConfig.elevenlabs);
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);
    expect(res.counts).toEqual({
      modelTestCalls: 6,
      bracketTestCalls: 3,
      soundTestCalls: 67,
      totalCalls: 76,
    });
    expect(res.credits).toEqual({
      modelTest: 288,
      bracketTest: 81,
      soundTestList: 1610,
      totalPlanned: 1979,
    });
  });

  it('builds exact row 1 call plan starting with price test P09 on eleven_text_to_sound_v3', () => {
    const plan = buildRow1CallPlan(realPrompts, realConfig.elevenlabs);
    expect(plan.totalCalls).toBe(76);
    expect(plan.totalPlannedCredits).toBe(1979);
    expect(plan.limit).toBe(14400);
    expect(plan.remakeHeadroom).toBe(12421);
    expect(plan.calls[0].cueId).toBe('P09');
    expect(plan.calls[0].model).toBe('eleven_text_to_sound_v3');
    expect(plan.calls[0].priceCheck).toBe(true);
    expect(plan.calls[3].cueId).toBe('P09');
    expect(plan.calls[3].model).toBe('eleven_text_to_sound_v2');
    expect(plan.calls[3].priceCheck).toBe(true);
  });
});

describe('WAV machine checks (kit/12-SOUND.md section 6)', () => {
  it('passes a clean shot WAV buffer', () => {
    const wav = encodeWav16Buffer([makeSine(1.5, 48000, 440, 0.4)], 48000);
    const decoded = parseWavBuffer(wav);
    const res = analyzePcmSamples(decoded, { type: 'shot', seconds: 1.5 }, DEFAULT_CHECKS);
    expect(res.ok).toBe(true);
    expect(res.needsTurnDown).toBe(false);
    expect(res.maxClipRunSamples).toBe(0);
    expect(res.peakDb).toBeGreaterThan(-10);
  });

  it('fails a silent WAV buffer', () => {
    const silent = new Float32Array(48000);
    const wav = encodeWav16Buffer([silent], 48000);
    const res = analyzePcmSamples(parseWavBuffer(wav), { type: 'shot', seconds: 1.0 }, DEFAULT_CHECKS);
    expect(res.ok).toBe(false);
    expect(res.checks.notSilent.ok).toBe(false);
  });

  it('fails a clipped WAV buffer (>= 3 consecutive full-scale samples)', () => {
    const ch = makeSine(1.0, 48000, 440, 0.5);
    ch[1000] = 1.0;
    ch[1001] = 1.0;
    ch[1002] = 1.0;
    const wav = encodeWav16Buffer([ch], 48000);
    const res = analyzePcmSamples(parseWavBuffer(wav), { type: 'shot', seconds: 1.0 }, DEFAULT_CHECKS);
    expect(res.ok).toBe(false);
    expect(res.checks.noClipping.ok).toBe(false);
    expect(res.maxClipRunSamples).toBeGreaterThanOrEqual(3);
  });

  it('flags needsTurnDown without failing when unclipped peak exceeds truePeakMaxDb (-1.0 dBFS)', () => {
    // 0.95 amplitude is ~ -0.45 dBFS (above -1.0 dBFS, below clipping)
    const ch = makeSine(1.0, 48000, 440, 0.95);
    const wav = encodeWav16Buffer([ch], 48000);
    const res = analyzePcmSamples(parseWavBuffer(wav), { type: 'shot', seconds: 1.0 }, DEFAULT_CHECKS);
    expect(res.ok).toBe(true);
    expect(res.needsTurnDown).toBe(true);
  });

  it('fails a shot with internal silence longer than 0.75s between two sounding parts', () => {
    const sr = 48000;
    const ch = new Float32Array(sr * 2);
    // Sound in [0..0.3s] and [1.5..1.8s] -> 1.2s silent gap between them
    for (let i = 0; i < sr * 0.3; i++) ch[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr);
    for (let i = Math.round(sr * 1.5); i < Math.round(sr * 1.8); i++) {
      ch[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr);
    }
    const wav = encodeWav16Buffer([ch], sr);
    const res = analyzePcmSamples(parseWavBuffer(wav), { type: 'shot', seconds: 2.0 }, DEFAULT_CHECKS);
    expect(res.ok).toBe(false);
    expect(res.checks.shotInternalSilence.ok).toBe(false);
    expect(res.maxInternalSilenceSeconds).toBeGreaterThan(0.75);
  });

  it('fails when duration differs from spec by more than lengthToleranceFraction (10%)', () => {
    const wav = encodeWav16Buffer([makeSine(1.0, 48000, 440, 0.4)], 48000);
    const res = analyzePcmSamples(parseWavBuffer(wav), { type: 'shot', seconds: 1.5 }, DEFAULT_CHECKS);
    expect(res.ok).toBe(false);
    expect(res.checks.duration.ok).toBe(false);
  });

  it('passes a seamless loop and fails loops with boundary click or uneven ends loudness', () => {
    const sr = 48000;
    // Exact integer number of cycles over 4.0s at 200 Hz -> seamless wrap
    const cleanLoop = makeSine(4.0, sr, 200, 0.4);
    const cleanRes = analyzePcmSamples(parseWavBuffer(encodeWav16Buffer([cleanLoop], sr)), { type: 'loop', seconds: 4.0 }, DEFAULT_CHECKS);
    expect(cleanRes.ok).toBe(true);
    expect(cleanRes.checks.loopJoinStep.ok).toBe(true);
    expect(cleanRes.checks.loopEndsLoudness.ok).toBe(true);

    // Clicky boundary: huge jump from last sample to first sample
    const clickLoop = new Float32Array(cleanLoop);
    clickLoop[clickLoop.length - 1] = -0.8;
    clickLoop[0] = 0.8;
    const clickRes = analyzePcmSamples(parseWavBuffer(encodeWav16Buffer([clickLoop], sr)), { type: 'loop', seconds: 4.0 }, DEFAULT_CHECKS);
    expect(clickRes.ok).toBe(false);
    expect(clickRes.checks.loopJoinStep.ok).toBe(false);

    // Uneven ends loudness: first second much quieter than last second
    const unevenLoop = new Float32Array(cleanLoop);
    for (let i = 0; i < sr; i++) unevenLoop[i] *= 0.25;
    const unevenRes = analyzePcmSamples(parseWavBuffer(encodeWav16Buffer([unevenLoop], sr)), { type: 'loop', seconds: 4.0 }, DEFAULT_CHECKS);
    expect(unevenRes.ok).toBe(false);
    expect(unevenRes.checks.loopEndsLoudness.ok).toBe(false);
  });

  it('checks a WAV file on disk via checkAudioFile and sound.mjs runCheck', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-wav-check-'));
    try {
      const wavPath = join(dir, 'clean.wav');
      writeFileSync(wavPath, encodeWav16Buffer([makeSine(1.5, 48000, 440, 0.4)], 48000));
      const r1 = checkAudioFile(wavPath, { type: 'shot', seconds: 1.5 });
      expect(r1.ok).toBe(true);
      const r2 = runCheck(wavPath, { type: 'shot', seconds: 1.5 });
      expect(r2.ok).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('sound.mjs CLI helpers', () => {
  it('runs --dry-run and --plan row1 with zero network calls', () => {
    const dry = runDryRun({ root: ROOT, row: 1 });
    expect(dry.ok).toBe(true);
    expect(dry.row1Plan.totalCalls).toBe(76);
    expect(dry.row1Plan.totalPlannedCredits).toBe(1979);

    const plan = runPlan({ root: ROOT, target: 'row1' });
    expect(plan.totalCalls).toBe(76);
    expect(plan.totalPlannedCredits).toBe(1979);
  });

  it('validates outbound text and prompt rules (kit/12-SOUND.md line 70 & manager item 3)', async () => {
    const { validateOutboundText, validatePromptRules, buildRemakePlan, buildBracketTestPlan } = await import('./lib/sound-ops.mjs');
    const ending = realConfig.elevenlabs.promptEnding;
    expect(validateOutboundText('dry desert sand blowing')).toBe('dry desert sand blowing');
    expect(() => validateOutboundText('')).toThrow();
    expect(() => validateOutboundText('   ')).toThrow();
    expect(() => validateOutboundText('undefined ...')).toThrow();
    expect(() => validateOutboundText('null sound')).toThrow();
    expect(() => validatePromptRules('footstep without ending', ending)).toThrow();
    expect(() => validatePromptRules(`footstep in a stone chamber, ${ending}`, ending)).toThrow();
    expect(() => validatePromptRules(`Indiana Jones whip crack, ${ending}`, ending)).toThrow();
    expect(validatePromptRules(`dry boot sole on dusty limestone, ${ending}`, ending)).toContain(ending);

    const bt = buildBracketTestPlan(ROOT);
    expect(bt).toHaveLength(3);
    for (const c of bt) expect(c.text).toMatch(/^\[.+\]\s+\.\.\.$/);

    const rm = buildRemakePlan(ROOT);
    expect(rm.calls.length).toBe(13);
    expect(rm.totalPlanned).toBeLessThanOrEqual(417);
  });

  it('tracks cost source (header/account/plan) and enforces maxTurnUpDb (manager Parts A3 & B3d)', async () => {
    const { resolveChargedCredits, buildCauseTestPlan } = await import('./lib/sound-ops.mjs');
    expect(resolveChargedCredits('17', 20, 22)).toEqual({ charged: 17, source: 'header' });
    expect(resolveChargedCredits(undefined, 19, 22)).toEqual({ charged: 19, source: 'account' });
    expect(resolveChargedCredits(undefined, null, 22)).toEqual({ charged: 22, source: 'plan' });
    expect(realConfig.elevenlabs.checks.maxTurnUpDb).toBe(20);

    const b4 = buildCauseTestPlan(ROOT);
    expect(b4.calls).toHaveLength(6);
    expect(b4.totalPlanned).toBe(89);
    expect(b4.calls.every((c) => c.model === 'eleven_text_to_sound_v3')).toBe(true);
    expect(b4.calls.every((c) => c.promptInfluence === 0.7)).toBe(true);
    expect(b4.calls.every((c) => c.cell === 'cause-test stage 1: v3, short prompt, influence 0.7')).toBe(true);
  });

  it('fails checkAudioFile when a written WAV length differs from asked length beyond lengthToleranceFraction (half-speed header bug)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sound-len-test-'));
    try {
      const askedSeconds = 1.0;
      const halfSpeedPath = join(dir, 'half-speed.wav');
      // 2.0s audio for a 1.0s asked cue exceeds lengthToleranceFraction (0.10)
      writeFileSync(halfSpeedPath, encodeWav16Buffer([makeSine(2.0, 440, 0.4)], 48000));
      const res = checkAudioFile(halfSpeedPath, {
        type: 'shot',
        seconds: askedSeconds,
        checksConfig: realConfig.elevenlabs.checks,
        truePeakMaxDb: realConfig.mix.truePeakMaxDb,
      });
      expect(res.ok).toBe(false);
      expect(res.failures.some((r) => r.toLowerCase().includes('length') || r.toLowerCase().includes('duration'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('Ruling 538ob: counts a Dec 21 ledger from 0 of 3,000 and refuses any call that would pass 3,000 without touching audio/LEDGER.csv', async () => {
    const { checkLedgerSpendGuard, parseArgs } = await import('./sound.mjs');
    const dir = mkdtempSync(join(tmpdir(), 'sound-dec21-ledger-'));
    try {
      const dec21Ledger = join(dir, 'ledger_dec21.csv');

      // CLI flag --ledger parses cleanly
      const parsed = parseArgs(['--dry-run', '--ledger', 'out/work/ruling_538nx/ledger_dec21.csv']);
      expect(parsed.ledgerPath).toBe('out/work/ruling_538nx/ledger_dec21.csv');

      // Fresh Dec 21 ledger reads 0 of 3,000 at start (independent of Dec 2-3 audio/LEDGER.csv)
      const atStart = checkLedgerSpendGuard({ ledgerPath: dec21Ledger, plannedCredits: 0, cap: 3000 });
      expect(atStart.ok).toBe(true);
      expect(atStart.spent).toBe(0);
      expect(atStart.remaining).toBe(3000);

      // Refuses a call that would pass 3,000 from 0
      const overFromZero = checkLedgerSpendGuard({ ledgerPath: dec21Ledger, plannedCredits: 3001, cap: 3000 });
      expect(overFromZero.ok).toBe(false);
      expect(overFromZero.error).toContain('Refusing call');

      // After 2,950 spent in the Dec 21 ledger, 50 is allowed and 51 is refused
      appendLedgerRow(dec21Ledger, {
        time_mt: '2026-12-21T22:00:00Z',
        cue_id: 'TEST',
        file_num: '1',
        model: 'eleven_text_to_sound_v2',
        seconds: 1,
        loop: 'false',
        planned_credits: 2950,
        charged_credits: 2950,
        running_total: 2950,
        note: 'ruling_538ob_guard_test',
      });
      const atCap = checkLedgerSpendGuard({ ledgerPath: dec21Ledger, plannedCredits: 50, cap: 3000 });
      expect(atCap.ok).toBe(true);
      expect(atCap.spent).toBe(2950);
      expect(atCap.remaining).toBe(0);

      const overCap = checkLedgerSpendGuard({ ledgerPath: dec21Ledger, plannedCredits: 51, cap: 3000 });
      expect(overCap.ok).toBe(false);
      expect(overCap.error).toContain('Refusing call');
      expect(overCap.spent).toBe(2950);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
