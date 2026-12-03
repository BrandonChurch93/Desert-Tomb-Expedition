import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkAudioFile } from './sound-checks.mjs';

export function validateOutboundText(text) {
  if (typeof text !== 'string') {
    throw new Error(`Outbound text must be a string, got ${typeof text}`);
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new Error('Outbound text is empty');
  }
  if (/\bundefined\b/i.test(trimmed) || /\bnull\b/i.test(trimmed)) {
    throw new Error(`Outbound text contains forbidden literal (undefined/null): "${trimmed.slice(0, 80)}"`);
  }
  return trimmed;
}

export function resolveChargedCredits(headerCost, accountDelta, plannedCredits) {
  if (headerCost !== undefined && headerCost !== null && headerCost !== '' && Number.isFinite(Number(headerCost))) {
    return { charged: Number(headerCost), source: 'header' };
  }
  if (accountDelta !== undefined && accountDelta !== null && Number.isFinite(Number(accountDelta)) && Number(accountDelta) >= 0) {
    return { charged: Number(accountDelta), source: 'account' };
  }
  return { charged: Number(plannedCredits), source: 'plan' };
}

export function applyFreeFixToWav(srcWav, dstWav, spec, checksConfig, truePeakMaxDb = -1.0) {
  const thresholds = { ...checksConfig, truePeakMaxDb };
  const turnDownTarget = checksConfig.targetPeakTurnDownDb ?? -1.5;
  const turnUpTarget = checksConfig.targetPeakTurnUpDb ?? -6.0;
  const maxTurnUpDb = checksConfig.maxTurnUpDb ?? 20.0;

  let working = srcWav;
  let res = checkAudioFile(working, spec, thresholds);
  const actions = [];

  // 1. Free gain adjustment (turn down if clipping / > truePeakMaxDb, turn up if quiet < peakMinDb)
  let targetDb = null;
  if (res.peakDb > truePeakMaxDb || res.maxClipRunSamples >= (checksConfig.clipRunSamples ?? 3)) {
    targetDb = turnDownTarget;
  } else if (res.peakDb < (checksConfig.peakMinDb ?? -30)) {
    targetDb = turnUpTarget;
  }

  if (targetDb !== null && Number.isFinite(res.peakDb) && res.peakDb > -110) {
    const gainDb = Number((targetDb - res.peakDb).toFixed(2));
    if (gainDb > maxTurnUpDb) {
      // Manager Part B3d: a turn-up mends a quiet take, not an empty one; > maxTurnUpDb fails without the tool.
      if (resolve(srcWav) !== resolve(dstWav)) {
        copyFileSync(srcWav, dstWav);
      }
      const failMsg = `needs +${gainDb} dB turn-up, exceeding maxTurnUpDb (${maxTurnUpDb} dB)`;
      return {
        ok: false,
        actions: [`rejected turn-up (${failMsg})`],
        check: { ...res, ok: false, failures: [...(res.failures || []), failMsg] },
      };
    }
    execFileSync(
      'ffmpeg',
      ['-y', '-v', 'error', '-i', working, '-af', `volume=${gainDb}dB`, '-c:a', 'pcm_s16le', '-ar', '48000', dstWav],
      { stdio: 'pipe' }
    );
    actions.push(`gain ${gainDb >= 0 ? '+' : ''}${gainDb} dB (to ${targetDb} dBFS)`);
    working = dstWav;
    res = checkAudioFile(working, spec, thresholds);
  } else if (resolve(srcWav) !== resolve(dstWav)) {
    copyFileSync(srcWav, dstWav);
    working = dstWav;
  }

  // 2. Free 0.25 s overlap-add loop splice if loop join fails
  if (
    spec.type === 'loop' &&
    !res.ok &&
    res.failures.some((f) => /loop join|ends loudness/i.test(f))
  ) {
    const tmpSplice = `${dstWav}.splice.wav`;
    const py = [
      'import math, struct, sys, wave',
      'src, dst = sys.argv[1], sys.argv[2]',
      'with wave.open(src, "rb") as w:',
      '    p = w.getparams()',
      '    raw = w.readframes(p.nframes)',
      'nch, sr, nf = p.nchannels, p.framerate, p.nframes',
      'samples = list(struct.unpack(f"<{nf*nch}h", raw))',
      'ov = min(int(0.25 * sr), nf // 4)',
      'out_nf = nf - ov',
      'out = [0] * (out_nf * nch)',
      'for i in range(out_nf):',
      '    for c in range(nch):',
      '        if i < ov:',
      '            t = i / float(ov)',
      '            a = math.sin(0.5 * math.pi * t)',
      '            b = math.cos(0.5 * math.pi * t)',
      '            v = samples[i*nch+c]*a + samples[(out_nf+i)*nch+c]*b',
      '        else:',
      '            v = samples[i*nch+c]',
      '        out[i*nch+c] = max(-32767, min(32767, int(round(v))))',
      'with wave.open(dst, "wb") as w:',
      '    w.setparams((nch, 2, sr, out_nf, "NONE", "not compressed"))',
      '    w.writeframes(struct.pack(f"<{len(out)}h", *out))',
    ].join('\n');
    execFileSync('python3', ['-c', py, working, tmpSplice], { stdio: 'pipe' });
    copyFileSync(tmpSplice, dstWav);
    actions.push('0.25 s equal-power overlap-add loop splice');
    res = checkAudioFile(dstWav, spec, thresholds);
  }

  return { ok: res.ok, actions, check: res };
}

export function validatePromptRules(prompt, promptEnding, options = {}) {
  const clean = validateOutboundText(prompt);
  const allowedEndings = [promptEnding, ...(options.extraAllowedEndings || [])].filter(Boolean);
  if (allowedEndings.length > 0 && !allowedEndings.some((e) => clean.endsWith(e))) {
    throw new Error(`Prompt must end with one of: ${allowedEndings.map((e) => `"${e}"`).join(', ')}`);
  }
  const matchedEnding = allowedEndings.find((e) => clean.endsWith(e)) || '';
  const body = matchedEnding ? clean.slice(0, clean.length - matchedEnding.length) : clean;
  const forbiddenSpaceOrFilm = /\b(chamber|corridor|cavern|tomb|outdoor|outdoors|open air|canyon|indiana jones|movie|film foley)\b/i;
  const hit = body.match(forbiddenSpaceOrFilm);
  if (hit) {
    throw new Error(`Prompt body names a forbidden space/film word ("${hit[0]}"): "${body.slice(0, 80)}"`);
  }
  return clean;
}

export function buildCauseTestPlan(root) {
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const planFile = join(root, 'audio/prompts/b4-cause-test.json');
  const raw = JSON.parse(readFileSync(planFile, 'utf8'));
  const rate = config.elevenlabs.statedPrices.soundCreditsPerSecond;
  const limit = config.elevenlabs.cap - config.elevenlabs.heldForNotes;
  const promptEnding = config.elevenlabs.promptEnding;
  const shortEnding = raw.shortEnding || 'close and dry';
  const validModels = new Set([config.elevenlabs.soundModel, ...(config.elevenlabs.modelTest?.models || [])]);

  const calls = (raw.calls || []).map((c) => {
    if (!c.cell) throw new Error(`Cause-test call for ${c.id} must name its cell`);
    if (!validModels.has(c.model)) throw new Error(`Model "${c.model}" is not named in config/showcase.json`);
    const extraAllowedEndings = c.endingKind === 'short' ? [shortEnding] : [];
    const text = validatePromptRules(c.prompt, promptEnding, { extraAllowedEndings });
    const plannedCredits = Math.round(c.seconds * rate);
    const promptInfluence = typeof c.promptInfluence === 'number' ? c.promptInfluence : config.elevenlabs.promptInfluence;
    return {
      cueId: c.id,
      cell: c.cell,
      endingKind: c.endingKind,
      model: c.model,
      promptInfluence,
      seconds: c.seconds,
      loop: Boolean(c.loop),
      text,
      plannedCredits,
      step: c.cell,
    };
  });

  const totalPlanned = calls.reduce((s, c) => s + c.plannedCredits, 0);
  return { calls, totalPlanned, limit };
}

export function buildRemakePlan(root, cueIds = null) {
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const remakesFile = join(root, 'audio/prompts/row1-remakes.json');
  const raw = JSON.parse(readFileSync(remakesFile, 'utf8'));
  const rate = config.elevenlabs.statedPrices.soundCreditsPerSecond;
  const model = config.elevenlabs.soundModel;
  const limit = config.elevenlabs.cap - config.elevenlabs.heldForNotes;
  const promptEnding = config.elevenlabs.promptEnding;

  let items = raw.remakes || [];
  if (Array.isArray(cueIds) && cueIds.length > 0) {
    const wanted = new Set(cueIds);
    items = items.filter((r) => wanted.has(r.id));
  }

  const calls = items.map((r) => {
    const text = validatePromptRules(r.prompt, promptEnding);
    const plannedCredits = Math.ceil(r.seconds * rate);
    return {
      cueId: r.id,
      file: 2,
      model,
      seconds: r.seconds,
      loop: Boolean(r.loop),
      text,
      plannedCredits,
      step: 'row1_blind_eval_remake',
    };
  });

  const totalPlanned = calls.reduce((s, c) => s + c.plannedCredits, 0);
  return { calls, totalPlanned, limit, model };
}

export function buildBracketTestPlan(root) {
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const model = config.elevenlabs.bracketTest.model;
  const defaults = [
    { cueId: 'A07', text: '[ancient desert wind whistling softly through dry stone canyons] ...' },
    { cueId: 'P09', text: '[heavy ancient stone slab grinding open with deep resonant rumble] ...' },
    { cueId: 'C07', text: '[giant desert scorpion hissing aggressively with rattling chitin] ...' },
  ];
  return defaults.map((d) => ({
    cueId: d.cueId,
    model,
    text: validateOutboundText(d.text),
    step: 'bracket_test_amended',
  }));
}
