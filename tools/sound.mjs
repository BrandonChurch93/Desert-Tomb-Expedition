#!/usr/bin/env node
// Desert Tomb Expedition — ElevenLabs sound preparation, machine checks, and guarded buyer CLI.
// Implements kit/12-SOUND.md (sections 4, 5, 6, 10), addendum 001 Part B, and addendum 002 Parts B & C.
//
// Usage:
//   node tools/sound.mjs --dry-run [--json]
//   node tools/sound.mjs --plan row1 [--json]
//   node tools/sound.mjs --check <wav/mp3> [--type shot|loop] [--seconds <n>] [--sample-rate <hz>] [--json]
//   node tools/sound.mjs --execute --row 1 [--max-calls <n>] [--cred-handle <handle>] [--no-push]

import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './lib/config.mjs';
import {
  checkAudioFile,
  runAllGuards,
  buildRow1CallPlan,
  readLedger,
  appendLedgerRow,
  checkCallBudget,
  checkLedgerIntegrity,
  checkPrivateSoundRepo,
} from './lib/sound-checks.mjs';
import {
  validateOutboundText,
  applyFreeFixToWav,
  buildRemakePlan,
  buildBracketTestPlan,
  buildCauseTestPlan,
  resolveChargedCredits,
} from './lib/sound-ops.mjs';

export function parseArgs(argv) {
  const args = {
    mode: null,
    planTarget: null,
    checkFile: null,
    type: null,
    seconds: null,
    sampleRate: null,
    row: 1,
    maxCalls: Infinity,
    credHandle: process.env.ELEVENLABS_CRED_HANDLE || '',
    noPush: false,
    json: false,
    help: false,
    remake: false,
    bracketTest: false,
    causeTest: false,
    cues: null,
    ledgerPath: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') {
      args.mode = 'dry-run';
    } else if (a === '--plan') {
      args.mode = 'plan';
      args.planTarget = argv[++i] || 'row1';
    } else if (a === '--check') {
      args.mode = 'check';
      args.checkFile = argv[++i];
    } else if (a === '--fix') {
      args.mode = 'fix';
    } else if (a === '--execute') {
      args.mode = 'execute';
    } else if (a === '--remake') {
      args.remake = true;
    } else if (a === '--bracket-test') {
      args.bracketTest = true;
    } else if (a === '--cause-test') {
      args.causeTest = true;
    } else if (a === '--cues') {
      args.cues = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
    } else if (a === '--ledger') {
      args.ledgerPath = argv[++i] || null;
    } else if (a === '--type') {
      args.type = argv[++i];
    } else if (a === '--seconds') {
      args.seconds = Number(argv[++i]);
    } else if (a === '--sample-rate') {
      args.sampleRate = Number(argv[++i]);
    } else if (a === '--row') {
      args.row = Number(argv[++i]);
    } else if (a === '--max-calls') {
      args.maxCalls = Number(argv[++i]);
    } else if (a === '--cred-handle') {
      args.credHandle = argv[++i];
    } else if (a === '--no-push') {
      args.noPush = true;
    } else if (a === '--json') {
      args.json = true;
    } else if (a === '-h' || a === '--help') {
      args.help = true;
    }
  }
  return args;
}

function loadProjectSoundInputs(root = ROOT) {
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const cuesData = JSON.parse(readFileSync(join(root, 'sound/cues.json'), 'utf8'));
  const promptsDoc = JSON.parse(readFileSync(join(root, 'audio/prompts/row1-prompts.json'), 'utf8'));
  return { config, cuesData, promptsDoc };
}

export function resolveLedgerPath(root = ROOT, ledgerPath = null) {
  if (!ledgerPath) return join(root, 'audio/LEDGER.csv');
  return ledgerPath.startsWith('/') ? ledgerPath : join(root, ledgerPath);
}

/**
 * Ruling 538ob spend guard: counts a chosen ledger (e.g. out/work/ruling_538nx/ledger_dec21.csv)
 * against cap (default 3,000 credits) without altering audio/LEDGER.csv or the six elevenlabs keys.
 * Refuses any call where spent + plannedCredits > cap or the ledger fails integrity checks.
 */
export function checkLedgerSpendGuard({
  root = ROOT,
  ledgerPath = 'out/work/ruling_538nx/ledger_dec21.csv',
  plannedCredits = 0,
  cap = 3000,
} = {}) {
  const resolved = resolveLedgerPath(root, ledgerPath);
  const ledger = readLedger(resolved);
  const integrity = checkLedgerIntegrity(ledger, { cap });
  const projected = ledger.spent + plannedCredits;
  if (!integrity.ok) {
    return {
      ok: false,
      ledgerPath: resolved,
      spent: ledger.spent,
      plannedCredits,
      cap,
      remaining: Math.max(0, cap - ledger.spent),
      error: integrity.errors.join('; '),
    };
  }
  if (projected > cap) {
    return {
      ok: false,
      ledgerPath: resolved,
      spent: ledger.spent,
      plannedCredits,
      cap,
      remaining: Math.max(0, cap - ledger.spent),
      error: `Refusing call: spent (${ledger.spent}) + planned (${plannedCredits}) = ${projected} exceeds cap (${cap})`,
    };
  }
  return {
    ok: true,
    ledgerPath: resolved,
    spent: ledger.spent,
    plannedCredits,
    cap,
    remaining: cap - projected,
    error: null,
  };
}

export function runDryRun({ root = ROOT, row = 1, ledgerPath = null } = {}) {
  const { config, cuesData, promptsDoc } = loadProjectSoundInputs(root);
  const plan = buildRow1CallPlan(promptsDoc, config.elevenlabs);
  const resolvedLedger = resolveLedgerPath(root, ledgerPath);
  const ledgerNow = readLedger(resolvedLedger);
  const bracketFailed = ledgerNow.rows.some((r) => r.note && r.note.includes('bracket_test') && r.note.startsWith('FAILED'));
  const remainingCredits = plan.calls.reduce((sum, call) => {
    if (call.kind === 'tts_bracket' && bracketFailed) return sum;
    const done = ledgerNow.rows.some(
      (r) => r.cue_id === call.cueId && String(r.file_num) === String(call.file) && r.model === call.model && r.note === call.step
    );
    return done ? sum : sum + call.plannedCredits;
  }, 0);
  const guards = runAllGuards({
    root,
    row,
    nextCallCredits: row === 1 ? remainingCredits : 0,
    ledgerPath: resolvedLedger,
    requirePrivateRepo: false,
    config,
    cuesData,
    promptsDoc,
  });

  return {
    ok: guards.ok,
    liveExecutionReady: guards.liveExecutionReady,
    row,
    cap: config.elevenlabs.cap,
    heldForNotes: config.elevenlabs.heldForNotes,
    row1Limit: config.elevenlabs.cap - config.elevenlabs.heldForNotes,
    wholeListTotals: guards.checks.wholeListTotals.measured,
    row1Plan: {
      totalCalls: plan.totalCalls,
      totalPlannedCredits: plan.totalPlannedCredits,
      limit: plan.limit,
      remakeHeadroom: plan.remakeHeadroom,
    },
    guards: {
      budget: guards.checks.budget.ok,
      openerHold: guards.checks.opener.value,
      privateRepo: guards.checks.privateRepo.ok ? 'ready' : 'not-ready (required for --execute)',
      rowApproval: guards.checks.rowApproval.ok,
      ledgerIntegrity: guards.checks.ledgerIntegrity.ok,
      ledgerSpent: guards.checks.ledgerIntegrity.spent,
      wholeListTotals: guards.checks.wholeListTotals.ok,
      row1Prompts: guards.checks.row1Prompts.ok,
    },
    errors: guards.errors,
    warnings: guards.warnings,
  };
}

export function runPlan({ root = ROOT, target = 'row1' } = {}) {
  if (target !== 'row1') {
    throw new Error(`Unsupported plan target "${target}" (currently supported: row1)`);
  }
  const { config, promptsDoc } = loadProjectSoundInputs(root);
  return buildRow1CallPlan(promptsDoc, config.elevenlabs);
}

export function runCheck(filePath, { root = ROOT, type = null, seconds = null, expectedSampleRate = null } = {}) {
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const thresholds = {
    ...config.elevenlabs.checks,
    truePeakMaxDb: config.mix.truePeakMaxDb,
  };
  const spec = {};
  if (type) spec.type = type;
  if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) spec.seconds = seconds;
  if (typeof expectedSampleRate === 'number' && Number.isFinite(expectedSampleRate) && expectedSampleRate > 0) {
    spec.expectedSampleRate = expectedSampleRate;
  }
  return checkAudioFile(resolve(filePath), spec, thresholds);
}

function nowMountainTime() {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
}

function credCurlJson(credHandle, url) {
  const out = execFileSync(
    'pplx',
    ['credentials', 'run', credHandle, '--', 'curl', '-sS', '--fail', url],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 }
  );
  return JSON.parse(out);
}

function fetchSubscriptionRemaining(credHandle) {
  const data = credCurlJson(credHandle, 'https://api.elevenlabs.io/v1/user/subscription');
  return data.character_limit - data.character_count;
}

function fetchFirstVoiceId(credHandle) {
  const data = credCurlJson(credHandle, 'https://api.elevenlabs.io/v1/voices');
  const first = (data.voices || [])[0];
  if (!first?.voice_id) throw new Error('Account returned no voices for bracket test');
  return first.voice_id;
}

function credCurlPostBinary(credHandle, url, bodyObj, outPath, headerPath) {
  const tmpBody = `${outPath}.req.json`;
  writeFileSync(tmpBody, JSON.stringify(bodyObj), 'utf8');
  try {
    const httpCode = execFileSync(
      'pplx',
      [
        'credentials', 'run', credHandle, '--',
        'curl', '-sS', '-X', 'POST',
        '-H', 'Content-Type: application/json',
        '--data-binary', `@${tmpBody}`,
        '-D', headerPath,
        '-o', outPath,
        '-w', '%{http_code}',
        url,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    ).trim();
    const headersRaw = existsSync(headerPath) ? readFileSync(headerPath, 'utf8') : '';
    const headers = {};
    for (const line of headersRaw.split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      }
    }
    return { status: Number(httpCode), headers };
  } finally {
    if (existsSync(tmpBody)) unlinkSync(tmpBody);
  }
}

function wrapPcmToWav(pcmBuffer, sampleRate, channels = 1) {
  const bitsPerSample = 16;
  const blockAlign = (channels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function updateLastLedgerRow(ledgerPath, fields) {
  const raw = readFileSync(ledgerPath, 'utf8');
  const lines = raw.trimEnd().split(/\r?\n/);
  const cols = [
    fields.time_mt,
    fields.cue_id,
    fields.file_num,
    fields.model,
    fields.seconds,
    fields.loop,
    fields.planned_credits,
    fields.charged_credits,
    fields.running_total,
    fields.note,
  ].map((v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  });
  lines[lines.length - 1] = cols.join(',');
  writeFileSync(ledgerPath, lines.join('\n') + '\n', 'utf8');
}

function writeCueRecord(root, call, meta) {
  const recDir = join(root, 'audio/records');
  mkdirSync(recDir, { recursive: true });
  const recPath = join(recDir, `${call.cueId}.md`);
  const block = [
    `## ${call.cueId}.${call.file} (${call.step} — ${call.model})`,
    `- Date (MT): ${meta.timeMt}`,
    `- Tool & model: ElevenLabs \`${call.model}\` (${call.kind})`,
    `- Format: \`${meta.outputFormat}\` -> \`${meta.savedFile}\``,
    `- Prompt/text sent: ${call.kind === 'sfx' ? call.prompt : call.text}`,
    `- Settings: duration_seconds=${call.seconds ?? 'auto'}, loop=${Boolean(call.loop)}, prompt_influence=${meta.promptInfluence ?? 'n/a'}`,
    `- Credits: planned=${call.plannedCredits}, charged=${meta.charged}, running_total=${meta.runningTotal}`,
    `- Measured: ${meta.check ? `duration=${meta.check.durationSeconds}s, sampleRate=${meta.check.sampleRate}Hz, channels=${meta.check.channels}, peak=${meta.check.peakDb}dBFS, rms=${meta.check.rmsDb}dBFS, maxClipRun=${meta.check.maxClipRunSamples}, ok=${meta.check.ok}` : 'not checked'}`,
    ...(meta.check?.failures?.length ? [`- Check failures: ${meta.check.failures.join('; ')}`] : []),
    `- Free fix: none`,
    `- Blind description: not run`,
    `- Listening status: UNKNOWN`,
    '',
  ].join('\n');

  const existing = existsSync(recPath) ? readFileSync(recPath, 'utf8') : `# Sound Record — ${call.cueId}\n\n`;
  writeFileSync(recPath, existing + block, 'utf8');
  return recPath;
}

function commitAndPushCue(root, privateRepoDir, call, savedFile, ledgerPath, recPath, noPush) {
  // 1. Private sound repo first (addendum 001 Part B)
  execFileSync('git', ['-C', privateRepoDir, 'add', savedFile], { stdio: 'ignore' });
  const privStatus = execFileSync('git', ['-C', privateRepoDir, 'status', '--porcelain'], { encoding: 'utf8' }).trim();
  if (privStatus) {
    execFileSync(
      'git',
      [
        '-C', privateRepoDir, 'commit', '-q',
        '-m', `Sound: ${call.cueId}.${call.file} (${call.model}, ${call.step})`,
        '-m', 'Co-authored-by: Perplexity <noreply@perplexity.ai>',
      ],
      { stdio: 'ignore' }
    );
    if (!noPush) {
      execFileSync('git', ['-C', privateRepoDir, 'push', '-q', 'origin', 'HEAD'], { stdio: 'ignore' });
    }
  }
  // 2. Public repo (text only: ledger + record)
  execFileSync('git', ['-C', root, 'add', ledgerPath, recPath], { stdio: 'ignore' });
  const pubStatus = execFileSync('git', ['-C', root, 'status', '--porcelain', ledgerPath, recPath], { encoding: 'utf8' }).trim();
  if (pubStatus) {
    execFileSync(
      'git',
      [
        '-C', root, 'commit', '-q',
        '-m', `Sound record: ${call.cueId}.${call.file} (${call.model}, ${call.step})`,
        '-m', 'Co-authored-by: Perplexity <noreply@perplexity.ai>',
      ],
      { stdio: 'ignore' }
    );
    if (!noPush) {
      execFileSync('git', ['-C', root, 'fetch', '-q', 'origin'], { stdio: 'ignore' });
      execFileSync('git', ['-C', root, 'merge', '-q', 'origin/main'], { stdio: 'ignore' });
      execFileSync('git', ['-C', root, 'push', '-q', 'origin', 'main'], { stdio: 'ignore' });
    }
  }
}

async function executeRow1({ root = ROOT, maxCalls = Infinity, credHandle = '', noPush = false, ledgerPath: customLedgerPath = null } = {}) {
  if (!credHandle) {
    throw new Error('Missing credential handle: pass --cred-handle <handle> or set ELEVENLABS_CRED_HANDLE.');
  }
  const { config, cuesData, promptsDoc } = loadProjectSoundInputs(root);
  const elevenlabs = config.elevenlabs;
  const ledgerPath = resolveLedgerPath(root, customLedgerPath);
  const privateRepoDir = join(root, elevenlabs.sourceRepo.path);
  const sourceDir = join(privateRepoDir, elevenlabs.sourceRepo.folders.source);
  const tmpDir = join(root, 'out/work/sound-tmp');
  mkdirSync(sourceDir, { recursive: true });
  mkdirSync(tmpDir, { recursive: true });

  const initialGuards = runAllGuards({
    root,
    row: 1,
    nextCallCredits: 0,
    requirePrivateRepo: true,
    config,
    cuesData,
    promptsDoc,
    ledgerPath,
  });
  if (!initialGuards.ok) {
    throw new Error(`Guards failed before --execute:\n  - ${initialGuards.errors.join('\n  - ')}`);
  }

  const plan = buildRow1CallPlan(promptsDoc, elevenlabs);
  const startRemaining = fetchSubscriptionRemaining(credHandle);
  let voiceId = null;
  let executed = 0;
  let skipped = 0;
  let bracketSkipped = readLedger(ledgerPath).rows.some((r) => r.note && r.note.includes('bracket_test') && r.note.startsWith('FAILED'));
  const summary = [];

  for (const call of plan.calls) {
    if (executed >= maxCalls) break;
    if (call.kind === 'tts_bracket' && bracketSkipped) {
      skipped += 1;
      continue;
    }

    // Resume check: if already recorded with matching cueId + file + model + step in ledger, skip
    const ledgerBefore = readLedger(ledgerPath);
    if (ledgerBefore.unclosedRow) {
      throw new Error(`Stopping before ${call.cueId}: unclosed ledger row at line ${ledgerBefore.unclosedRow.lineNumber}`);
    }
    const alreadyDone = ledgerBefore.rows.some(
      (r) =>
        r.cue_id === call.cueId &&
        String(r.file_num) === String(call.file) &&
        r.model === call.model &&
        r.note === call.step
    );
    if (alreadyDone) {
      skipped += 1;
      continue;
    }

    // Re-verify private repo push state before EVERY paid call (addendum 001 Part B)
    const repoCheck = checkPrivateSoundRepo(privateRepoDir, { publicRoot: root });
    if (!repoCheck.ok) {
      throw new Error(`Stopping before ${call.cueId}: ${repoCheck.errors.join('; ')}`);
    }

    const budgetCheck = checkCallBudget({
      spent: ledgerBefore.spent,
      plannedCredits: call.plannedCredits,
      elevenlabs,
      row: 1,
    });
    if (!budgetCheck.ok) {
      throw new Error(`Stopping before ${call.cueId}: ${budgetCheck.error}`);
    }

    const beforeRemaining = null; // read once at task start/end (kit/12-SOUND.md L115); header character-cost is primary
    const timeMt = nowMountainTime();

    // Write unclosed row BEFORE paid call (kit/12-SOUND.md section 5)
    appendLedgerRow(ledgerPath, {
      time_mt: timeMt,
      cue_id: call.cueId,
      file_num: call.file,
      model: call.model,
      seconds: call.seconds ?? '',
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: '',
      running_total: '',
      note: call.step,
    });

    // Try soundFormats in order (pcm_48000 first, mp3_44100_192 fallback)
    let chosenFormat = elevenlabs.soundFormats[0];
    let httpRes = null;
    const rawOut = join(tmpDir, `${call.cueId}.${call.file}.${call.model}.raw`);
    const hdrOut = join(tmpDir, `${call.cueId}.${call.file}.${call.model}.hdr`);

    for (const fmt of elevenlabs.soundFormats) {
      chosenFormat = fmt;
      let url;
      let body;
      if (call.kind === 'sfx') {
        validateOutboundText(call.prompt);
        url = `https://api.elevenlabs.io/v1/sound-generation?output_format=${encodeURIComponent(fmt)}`;
        body = {
          text: call.prompt,
          duration_seconds: call.seconds,
          prompt_influence: elevenlabs.promptInfluence,
          model_id: call.model,
          ...(call.loop ? { loop: true } : {}),
        };
      } else {
        validateOutboundText(call.text);
        if (!voiceId) voiceId = fetchFirstVoiceId(credHandle);
        url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${encodeURIComponent(fmt)}`;
        body = {
          text: call.text,
          model_id: call.model,
        };
      }
      httpRes = credCurlPostBinary(credHandle, url, body, rawOut, hdrOut);
      if (httpRes.status >= 200 && httpRes.status < 300) break;
      // Only fall back to next format on 400/403 format errors
      if (httpRes.status !== 400 && httpRes.status !== 403) break;
    }

    const headerCost = httpRes.headers['character-cost'];
    let afterRemaining = null;
    let charged;
    if (headerCost !== undefined && Number.isFinite(Number(headerCost))) {
      charged = Number(headerCost);
    } else {
      afterRemaining = fetchSubscriptionRemaining(credHandle);
      charged = Math.max(0, (startRemaining ?? afterRemaining) - afterRemaining);
    }
    const newTotal = ledgerBefore.spent + charged;

    const okHttp = httpRes.status >= 200 && httpRes.status < 300;
    updateLastLedgerRow(ledgerPath, {
      time_mt: timeMt,
      cue_id: call.cueId,
      file_num: call.file,
      model: call.model,
      seconds: call.seconds ?? '',
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: charged,
      running_total: newTotal,
      note: okHttp ? call.step : `FAILED HTTP ${httpRes.status} (${call.step})`,
    });

    if (!okHttp) {
      const errBody = existsSync(rawOut) ? readFileSync(rawOut, 'utf8').slice(0, 400) : '';
      if (call.kind === 'tts_bracket') {
        // Kit rule: if account refuses bracket model/call, skip bracket test and continue rest of Row 1
        bracketSkipped = true;
        summary.push({ cueId: call.cueId, model: call.model, step: call.step, status: 'BRACKET_SKIPPED', httpStatus: httpRes.status, errBody, charged });
        continue;
      }
      throw new Error(`ElevenLabs call failed for ${call.cueId} (${call.model}): HTTP ${httpRes.status} ${errBody}`);
    }

    const rawBytes = readFileSync(rawOut);
    let savedFile;
    if (chosenFormat.startsWith('pcm_')) {
      const sr = Number(chosenFormat.split('_')[1]) || 48000;
      // Detect mono vs stereo from byte length when seconds is known
      const expectedMono = call.seconds ? sr * 2 * call.seconds : null;
      const expectedStereo = call.seconds ? sr * 4 * call.seconds : null;
      const channels =
        expectedStereo && Math.abs(rawBytes.length - expectedStereo) < Math.abs(rawBytes.length - expectedMono)
          ? 2
          : 1;
      const wavBuf = wrapPcmToWav(rawBytes, sr, channels);
      savedFile = join(sourceDir, `${call.cueId}.${call.file}.${call.model}.wav`);
      writeFileSync(savedFile, wavBuf);
    } else {
      savedFile = join(sourceDir, `${call.cueId}.${call.file}.${call.model}.mp3`);
      writeFileSync(savedFile, rawBytes);
    }

    const thresholds = { ...elevenlabs.checks, truePeakMaxDb: config.mix.truePeakMaxDb };
    const checkSpec =
      call.kind === 'sfx'
        ? { type: call.loop ? 'loop' : 'shot', seconds: call.seconds }
        : {};
    const checkRes = checkAudioFile(savedFile, checkSpec, thresholds);

    const recPath = writeCueRecord(root, call, {
      timeMt,
      outputFormat: chosenFormat,
      savedFile: savedFile.replace(`${privateRepoDir}/`, ''),
      promptInfluence: call.kind === 'sfx' ? elevenlabs.promptInfluence : null,
      charged,
      runningTotal: newTotal,
      check: checkRes,
    });

    commitAndPushCue(root, privateRepoDir, call, savedFile, ledgerPath, recPath, noPush);

    summary.push({
      cueId: call.cueId,
      file: call.file,
      model: call.model,
      step: call.step,
      format: chosenFormat,
      planned: call.plannedCredits,
      charged,
      runningTotal: newTotal,
      beforeRemaining,
      afterRemaining,
      checkOk: checkRes.ok,
      durationSeconds: checkRes.durationSeconds,
      peakDb: checkRes.peakDb,
      failures: checkRes.failures,
    });
    executed += 1;

    // Price test stop rule (kit/12-SOUND.md section 5)
    if (call.priceCheck) {
      const expected = elevenlabs.statedPrices.soundCreditsPerSecond * call.seconds;
      if (Math.abs(charged - expected) >= 1) {
        return {
          ok: false,
          stopReason: 'PRICE_TEST_STOP',
          message: `PRICE TEST STOP on ${call.cueId} (${call.model}): charged ${charged} credits vs expected ${expected} (diff >= 1). Report to manager before buying more.`,
          executed,
          skipped,
          summary,
        };
      }
    }

    // Bracket test stop rule (kit/12-SOUND.md section 5)
    if (typeof call.stopIfOverCredits === 'number' && charged > call.stopIfOverCredits) {
      bracketSkipped = true;
      summary[summary.length - 1].bracketOverLimit = true;
    }
  }

  const endRemaining = fetchSubscriptionRemaining(credHandle);
  return { ok: true, executed, skipped, bracketSkipped, startRemaining, endRemaining, summary };
}

function formatDryRun(report) {
  const lines = [];
  lines.push(`Desert Tomb Expedition — Sound Dry Run (row ${report.row})`);
  lines.push(`  Status: ${report.ok ? 'PASS' : 'FAIL'} (live --execute ready: ${report.liveExecutionReady ? 'YES' : 'NO'})`);
  lines.push(`  Cap: ${report.cap} credits | Held for notes: ${report.heldForNotes} | Row 1 limit: ${report.row1Limit}`);
  lines.push(
    `  Whole list (sound/cues.json): ${report.wholeListTotals.cues} cues, ${report.wholeListTotals.files} files, ${report.wholeListTotals.seconds}s, ${report.wholeListTotals.firstPassCredits} credits (matches totals: ${report.guards.wholeListTotals ? 'YES' : 'NO'})`
  );
  lines.push(
    `  Row 1 plan: ${report.row1Plan.totalCalls} calls, ${report.row1Plan.totalPlannedCredits} planned credits of ${report.row1Plan.limit} limit (${report.row1Plan.remakeHeadroom} headroom for remakes)`
  );
  lines.push(`  Guards:`);
  lines.push(`    - budget config: ${report.guards.budget ? 'PASS' : 'FAIL'}`);
  lines.push(`    - opener hold: ${report.guards.openerHold}`);
  lines.push(`    - private sound repo: ${report.guards.privateRepo}`);
  lines.push(`    - row ${report.row} approval: ${report.guards.rowApproval ? 'PASS' : 'BLOCKED'}`);
  lines.push(`    - ledger integrity: ${report.guards.ledgerIntegrity ? 'PASS' : 'FAIL'} (spent: ${report.guards.ledgerSpent})`);
  lines.push(`    - row 1 prompts: ${report.guards.row1Prompts ? 'PASS' : 'FAIL'}`);
  if (report.warnings.length > 0) {
    lines.push(`  Warnings:`);
    for (const w of report.warnings) lines.push(`    - ${w}`);
  }
  if (report.errors.length > 0) {
    lines.push(`  Errors:`);
    for (const e of report.errors) lines.push(`    - ${e}`);
  }
  return lines.join('\n');
}

function formatPlan(plan) {
  const lines = [];
  lines.push(`Desert Tomb Expedition — Row 1 Call Plan`);
  lines.push(
    `  Total calls: ${plan.totalCalls} | Planned credits: ${plan.totalPlannedCredits} / ${plan.limit} limit (${plan.remakeHeadroom} remake headroom)`
  );
  lines.push('');
  let running = 0;
  plan.calls.forEach((c, idx) => {
    running += c.plannedCredits;
    const dur = c.seconds !== null ? `${c.seconds}s` : 'tts';
    const loop = c.loop ? 'loop' : 'shot';
    const tag = c.priceCheck ? ' [PRICE CHECK]' : '';
    lines.push(
      `  ${String(idx + 1).padStart(2, ' ')}. [${c.step}] ${c.cueId}.${c.file} | ${c.model} | ${loop} ${dur} | ${c.plannedCredits} cr (cum ${running})${tag}`
    );
  });
  return lines.join('\n');
}

function formatCheck(res) {
  const lines = [];
  lines.push(`Audio Check: ${res.file}`);
  lines.push(`  Status: ${res.ok ? 'PASS' : 'FAIL'}${res.needsTurnDown ? ' (ADVISORY: peak > truePeakMaxDb, turn down at no cost)' : ''}`);
  lines.push(
    `  Format: ${res.sampleRate} Hz, ${res.channels} ch, ${res.durationSeconds}s | Peak: ${res.peakDb} dBFS | RMS: ${res.rmsDb} dBFS | Max clip run: ${res.maxClipRunSamples}`
  );
  if (res.maxInternalSilenceSeconds !== null) {
    lines.push(`  Shot max internal silence: ${res.maxInternalSilenceSeconds}s`);
  }
  if (res.loopJoinStepRatio !== null) {
    lines.push(`  Loop join step ratio: ${res.loopJoinStepRatio} | Ends loudness diff: ${res.loopEndsLoudnessDiffDb} dB`);
  }
  if (res.failures.length > 0) {
    lines.push(`  Failures:`);
    for (const f of res.failures) lines.push(`    - ${f}`);
  }
  return lines.join('\n');
}

export async function executeRemakes({ root = ROOT, cueIds = null, credHandle = '', noPush = false } = {}) {
  if (!credHandle) {
    throw new Error('No ElevenLabs credential handle supplied. Pass --cred-handle <handle> or set ELEVENLABS_CRED_HANDLE.');
  }
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const elevenlabs = config.elevenlabs;
  const plan = buildRemakePlan(root, cueIds);
  const ledgerPath = join(root, 'audio/LEDGER.csv');
  const privateRepoDir = join(root, 'audio/private');
  const sourceDir = join(privateRepoDir, 'sfx/source');
  const shipDir = join(privateRepoDir, 'sfx/ship');
  const tmpDir = join(root, 'out/work/sound-tmp');
  mkdirSync(sourceDir, { recursive: true });
  mkdirSync(shipDir, { recursive: true });
  mkdirSync(tmpDir, { recursive: true });

  const results = [];
  for (const call of plan.calls) {
    validateOutboundText(call.text);
    const repoState = checkPrivateSoundRepo(privateRepoDir);
    if (!repoState.ok) throw new Error(`Private sound repo guard failed before ${call.cueId}: ${repoState.reason}`);

    const ledgerBefore = readLedger(ledgerPath);
    if (ledgerBefore.spent + call.plannedCredits > plan.limit) {
      throw new Error(`Budget guard: ${call.cueId} (${call.plannedCredits} cr) would push spent ${ledgerBefore.spent} over Row 1 limit ${plan.limit}`);
    }

    const timeMt = nowMountainTime();
    appendLedgerRow(ledgerPath, {
      time_mt: timeMt,
      cue_id: call.cueId,
      file_num: call.file,
      model: call.model,
      seconds: call.seconds,
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: '',
      running_total: '',
      note: `${call.step} (in_flight)`,
    });

    const rawOut = join(tmpDir, `${call.cueId}.${call.file}.${call.model}.raw`);
    const hdrOut = join(tmpDir, `${call.cueId}.${call.file}.${call.model}.hdr`);
    let chosenFormat = elevenlabs.soundFormats[0];
    let httpRes = null;
    for (const fmt of elevenlabs.soundFormats) {
      chosenFormat = fmt;
      const url = `https://api.elevenlabs.io/v1/sound-generation?output_format=${encodeURIComponent(fmt)}`;
      const body = {
        text: call.text,
        duration_seconds: call.seconds,
        prompt_influence: elevenlabs.promptInfluence,
        model_id: call.model,
        ...(call.loop ? { loop: true } : {}),
      };
      httpRes = credCurlPostBinary(credHandle, url, body, rawOut, hdrOut);
      if (httpRes.status >= 200 && httpRes.status < 300) break;
      if (httpRes.status !== 400 && httpRes.status !== 403) break;
    }

    const { resolveChargedCredits } = await import('./lib/sound-ops.mjs');
    const headerCost = httpRes.headers['character-cost'];
    const { charged, source: costSource } = resolveChargedCredits(headerCost, null, call.plannedCredits);
    const newTotal = ledgerBefore.spent + charged;
    const okHttp = httpRes.status >= 200 && httpRes.status < 300;
    const noteText = okHttp
      ? `${call.step} [cost:${costSource}]`
      : `FAILED HTTP ${httpRes.status} (${call.step}) [cost:${costSource}]`;
    updateLastLedgerRow(ledgerPath, {
      time_mt: timeMt,
      cue_id: call.cueId,
      file_num: call.file,
      model: call.model,
      seconds: call.seconds,
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: charged,
      running_total: newTotal,
      note: noteText,
    });
    if (costSource === 'plan') {
      console.warn(`WARNING (manager Part A3): ${call.cueId} charged figure came from plan (header and account delta unavailable); report to manager in one line.`);
    }
    if (!okHttp) throw new Error(`ElevenLabs remake failed for ${call.cueId}: HTTP ${httpRes.status}`);

    const rawBytes = readFileSync(rawOut);
    const sr = Number(chosenFormat.split('_')[1]) || 48000;
    const expectedMono = sr * 2 * call.seconds;
    const expectedStereo = sr * 4 * call.seconds;
    const channels = Math.abs(rawBytes.length - expectedStereo) < Math.abs(rawBytes.length - expectedMono) ? 2 : 1;
    const wavBuf = wrapPcmToWav(rawBytes, sr, channels);
    const savedSource = join(sourceDir, `${call.cueId}.${call.file}.${call.model}.wav`);
    writeFileSync(savedSource, wavBuf);

    const shipWav = join(shipDir, `${call.cueId}.1.wav`);
    const fixRes = applyFreeFixToWav(
      savedSource,
      shipWav,
      { type: call.loop ? 'loop' : 'shot', seconds: call.seconds },
      elevenlabs.checks,
      config.mix.truePeakMaxDb
    );

    const recPath = join(root, 'audio/records', `${call.cueId}.md`);
    const appendLines = [
      '',
      `## Remake take 2 (${timeMt} MT, blind-eval remake)`,
      `- model: \`${call.model}\``,
      `- prompt: ${call.text}`,
      `- charged_credits: ${charged} (running_total: ${newTotal})`,
      `- source_file: \`sfx/source/${call.cueId}.${call.file}.${call.model}.wav\``,
      `- ship_file: \`sfx/ship/${call.cueId}.1.wav\``,
      `- free_fixes: ${fixRes.actions.length ? fixRes.actions.join('; ') : 'none'}`,
      `- machine_check_ok: ${fixRes.ok} (dur=${fixRes.check.durationSeconds}s, peak=${fixRes.check.peakDb} dBFS, failures=${JSON.stringify(fixRes.check.failures)})`,
      '',
    ].join('\n');
    writeFileSync(recPath, (existsSync(recPath) ? readFileSync(recPath, 'utf8') : '') + appendLines, 'utf8');

    if (!noPush) {
      execFileSync('git', ['add', savedSource, shipWav], { cwd: privateRepoDir, stdio: 'pipe' });
      execFileSync('git', ['commit', '-m', `Row 1 remake: ${call.cueId} take 2`, '-m', 'Co-authored-by: Perplexity <noreply@perplexity.ai>'], { cwd: privateRepoDir, stdio: 'pipe' });
      execFileSync('git', ['push', 'origin', 'HEAD'], { cwd: privateRepoDir, stdio: 'pipe' });
    }
    results.push({ cueId: call.cueId, charged, newTotal, ok: fixRes.ok, actions: fixRes.actions, peakDb: fixRes.check.peakDb });
  }
  return { ok: results.every((r) => r.ok), count: results.length, results };
}

export async function executeCauseTest({ root = ROOT, credHandle = '', noPush = false, maxCalls = Infinity, cueIds = null } = {}) {
  if (!credHandle) {
    throw new Error('No ElevenLabs credential handle supplied. Pass --cred-handle <handle> or set ELEVENLABS_CRED_HANDLE.');
  }
  const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const elevenlabs = config.elevenlabs;
  const plan = buildCauseTestPlan(root);
  const selectedCalls = cueIds && cueIds.length > 0 ? plan.calls.filter((c) => cueIds.includes(c.cueId)) : plan.calls;
  const ledgerPath = join(root, 'audio/LEDGER.csv');
  const privateRepoDir = join(root, 'audio/private');
  const testDir = join(privateRepoDir, 'sfx/b4-cause-test');
  const tmpDir = join(root, 'out/work/sound-tmp/b4');
  mkdirSync(testDir, { recursive: true });
  mkdirSync(tmpDir, { recursive: true });

  const results = [];
  let executed = 0;

  for (const call of selectedCalls) {
    if (executed >= maxCalls) break;
    validateOutboundText(call.text);
    const repoState = checkPrivateSoundRepo(privateRepoDir);
    if (!repoState.ok) throw new Error(`Private sound repo guard failed before ${call.cueId}: ${repoState.reason}`);

    const outPath = join(testDir, `stage1_${call.cueId}.wav`);
    if (existsSync(outPath)) continue;

    const ledgerBefore = readLedger(ledgerPath);
    if (ledgerBefore.spent + call.plannedCredits > plan.limit) {
      throw new Error(`Budget guard: ${call.cueId} (${call.plannedCredits} cr) would push spent ${ledgerBefore.spent} over Row 1 limit ${plan.limit}`);
    }

    const timeMt = nowMountainTime();
    appendLedgerRow(ledgerPath, {
      time_mt: timeMt,
      cue_id: call.cueId,
      file_num: 'stage1',
      model: call.model,
      seconds: call.seconds,
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: '',
      running_total: '',
      note: `${call.cell} (in_flight)`,
      cost_source: '',
    });

    const rawOut = join(tmpDir, `stage1_${call.cueId}.${call.model}.raw`);
    const hdrOut = join(tmpDir, `stage1_${call.cueId}.${call.model}.hdr`);
    let chosenFormat = elevenlabs.soundFormats[0];
    let httpRes = null;
    for (const fmt of elevenlabs.soundFormats) {
      chosenFormat = fmt;
      const url = `https://api.elevenlabs.io/v1/sound-generation?output_format=${encodeURIComponent(fmt)}`;
      const body = {
        text: call.text,
        duration_seconds: call.seconds,
        prompt_influence: call.promptInfluence,
        model_id: call.model,
        ...(call.loop ? { loop: true } : {}),
      };
      httpRes = credCurlPostBinary(credHandle, url, body, rawOut, hdrOut);
      if (httpRes.status >= 200 && httpRes.status < 300) break;
      if (httpRes.status !== 400 && httpRes.status !== 403) break;
    }

    if (!httpRes || httpRes.status < 200 || httpRes.status >= 300) {
      throw new Error(`ElevenLabs HTTP ${httpRes?.status || 'ERR'} on ${call.cueId}`);
    }

    const headerCost = httpRes.headers['character-cost'];
    const { charged, source } = resolveChargedCredits(headerCost, null, call.plannedCredits);
    const newTotal = ledgerBefore.spent + charged;

    updateLastLedgerRow(ledgerPath, {
      time_mt: nowMountainTime(),
      cue_id: call.cueId,
      file_num: 'stage1',
      model: call.model,
      seconds: call.seconds,
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: charged,
      running_total: newTotal,
      note: call.cell,
      cost_source: source,
    });

    if (chosenFormat.startsWith('pcm_')) {
      const rate = Number(chosenFormat.split('_')[1]) || 48000;
      execFileSync('ffmpeg', ['-y', '-f', 's16le', '-ar', String(rate), '-ac', '2', '-i', rawOut, outPath], { stdio: 'pipe' });
    } else {
      execFileSync('ffmpeg', ['-y', '-i', rawOut, '-ar', '48000', '-ac', '2', outPath], { stdio: 'pipe' });
    }

    let checkRes = checkAudioFile(outPath, {
      type: call.loop ? 'loop' : 'shot',
      seconds: call.seconds,
      checksConfig: elevenlabs.checks,
      truePeakMaxDb: config.mix.truePeakMaxDb,
    });

    // Manager 10:40 PM MT: "no free fix beyond the level"
    let levelGainDb = 0;
    if (checkRes.peakDb > config.mix.truePeakMaxDb) {
      levelGainDb = Number((config.mix.truePeakMaxDb - checkRes.peakDb).toFixed(2));
      const leveledTmp = join(tmpDir, `stage1_${call.cueId}.leveled.wav`);
      execFileSync('ffmpeg', ['-y', '-i', outPath, '-af', `volume=${levelGainDb}dB`, leveledTmp], { stdio: 'pipe' });
      execFileSync('mv', [leveledTmp, outPath], { stdio: 'pipe' });
      checkRes = checkAudioFile(outPath, {
        type: call.loop ? 'loop' : 'shot',
        seconds: call.seconds,
        checksConfig: elevenlabs.checks,
        truePeakMaxDb: config.mix.truePeakMaxDb,
      });
    }

    const recPath = join(root, `audio/records/${call.cueId}.md`);
    if (existsSync(recPath)) {
      const prev = readFileSync(recPath, 'utf8');
      const block = [
        '',
        `## Cause-test Stage 1 (${nowMountainTime()})`,
        `- Cell: ${call.cell}`,
        `- Model: ${call.model} (prompt_influence ${call.promptInfluence})`,
        `- Prompt: "${call.text}"`,
        `- Charged: ${charged} credits (source: ${source}, header: ${headerCost ?? 'missing'})`,
        `- File in private repo: sfx/b4-cause-test/stage1_${call.cueId}.wav`,
        `- Machine check: ${checkRes.ok ? 'PASS' : 'FAIL'} | duration ${checkRes.durationSeconds}s | peak ${checkRes.peakDb} dBFS | rms ${checkRes.rmsDb} dBFS | level trim ${levelGainDb} dB`,
        `- Status: pending manager line (not yet called kept)`,
        '',
      ].join('\n');
      writeFileSync(recPath, prev + block, 'utf8');
    }

    if (!noPush) {
      execFileSync('git', ['add', outPath], { cwd: privateRepoDir, stdio: 'pipe' });
      execFileSync('git', ['commit', '-m', `${call.cell}: ${call.cueId}`, '-m', 'Co-authored-by: Perplexity <noreply@perplexity.ai>'], { cwd: privateRepoDir, stdio: 'pipe' });
      execFileSync('git', ['push', 'origin', 'HEAD'], { cwd: privateRepoDir, stdio: 'pipe' });
    }

    results.push({
      cell: call.cell,
      cueId: call.cueId,
      model: call.model,
      promptInfluence: call.promptInfluence,
      charged,
      costSource: source,
      headerCost: headerCost !== undefined ? Number(headerCost) : null,
      newTotal,
      peakDb: checkRes.peakDb,
      rmsDb: checkRes.rmsDb,
      levelGainDb,
      ok: checkRes.ok,
      file: `sfx/b4-cause-test/stage1_${call.cueId}.wav`,
    });
    executed += 1;
  }

  return { ok: true, count: results.length, results };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.mode) {
    console.log(
      [
        'Usage:',
        '  node tools/sound.mjs --dry-run [--row <1..7>] [--remake] [--bracket-test] [--cause-test] [--cues ID1,ID2] [--json]',
        '  node tools/sound.mjs --plan row1 [--json]',
        '  node tools/sound.mjs --check <wav/mp3> [--type shot|loop] [--seconds <n>] [--sample-rate <hz>] [--json]',
        '  node tools/sound.mjs --fix [--cues ID1,ID2]',
        '  node tools/sound.mjs --execute --row 1 [--max-calls <n>] [--cred-handle <handle>] [--no-push]',
        '  node tools/sound.mjs --execute --remake [--cues ID1,ID2] [--cred-handle <handle>] [--no-push]',
        '  node tools/sound.mjs --execute --cause-test [--max-calls <n>] [--cred-handle <handle>] [--no-push]',
      ].join('\n')
    );
    process.exit(args.help ? 0 : 1);
  }

  if (args.mode === 'dry-run' && args.causeTest) {
    const plan = buildCauseTestPlan(ROOT);
    console.log(`Dry-run cause-test Stage 1 (${plan.calls.length} calls, ${plan.totalPlanned} cr, limit ${plan.limit}):`);
    for (const c of plan.calls) {
      console.log(`  - [${c.cell}] ${c.cueId} (${c.model}, influence ${c.promptInfluence}, ${c.seconds}s, ${c.plannedCredits} cr): "${c.text}"`);
    }
    process.exit(0);
  }

  if (args.mode === 'dry-run' && args.remake) {
    const plan = buildRemakePlan(ROOT, args.cues);
    console.log(`Dry-run remake plan (${plan.calls.length} calls, ${plan.totalPlanned} cr, limit ${plan.limit}):`);
    for (const c of plan.calls) {
      console.log(`  - ${c.cueId} (${c.seconds}s, ${c.loop ? 'loop' : 'shot'}, ${c.plannedCredits} cr): "${c.text}"`);
    }
    process.exit(0);
  }

  if (args.mode === 'dry-run' && args.bracketTest) {
    const plan = buildBracketTestPlan(ROOT);
    console.log(`Dry-run amended bracket test (${plan.length} calls):`);
    for (const c of plan) {
      console.log(`  - ${c.cueId} (${c.model}): "${c.text}"`);
    }
    process.exit(0);
  }

  if (args.mode === 'fix') {
    const config = JSON.parse(readFileSync(join(ROOT, 'config/showcase.json'), 'utf8'));
    const cues = JSON.parse(readFileSync(join(ROOT, 'sound/cues.json'), 'utf8')).cues;
    const byId = Object.fromEntries(cues.map((c) => [c.id, c]));
    const ids = args.cues || config.elevenlabs.soundTest.cues;
    const shipDir = join(ROOT, 'audio/private/sfx/ship');
    let allOk = true;
    for (const id of ids) {
      const c = byId[id];
      const wav = join(shipDir, `${id}.1.wav`);
      if (!existsSync(wav)) continue;
      const res = applyFreeFixToWav(
        wav,
        wav,
        { type: c.kind === 'loop' ? 'loop' : 'shot', seconds: c.seconds },
        config.elevenlabs.checks,
        config.mix.truePeakMaxDb
      );
      if (!res.ok) allOk = false;
      console.log(`${id}: ok=${res.ok} peak=${res.check.peakDb}dB actions=${res.actions.join('; ') || 'none'}`);
    }
    process.exit(allOk ? 0 : 1);
  }

  if (args.mode === 'dry-run') {
    const report = runDryRun({ root: ROOT, row: args.row, ledgerPath: args.ledgerPath });
    console.log(args.json ? JSON.stringify(report, null, 2) : formatDryRun(report));
    process.exit(report.ok ? 0 : 1);
  }

  if (args.mode === 'plan') {
    const plan = runPlan({ root: ROOT, target: args.planTarget });
    console.log(args.json ? JSON.stringify(plan, null, 2) : formatPlan(plan));
    process.exit(0);
  }

  if (args.mode === 'check') {
    if (!args.checkFile) {
      console.error('Error: --check requires a file path');
      process.exit(1);
    }
    const res = runCheck(args.checkFile, {
      root: ROOT,
      type: args.type,
      seconds: args.seconds,
      expectedSampleRate: args.sampleRate,
    });
    console.log(args.json ? JSON.stringify(res, null, 2) : formatCheck(res));
    process.exit(res.ok ? 0 : 1);
  }

  if (args.mode === 'execute' && args.causeTest) {
    const res = await executeCauseTest({
      root: ROOT,
      credHandle: args.credHandle,
      noPush: args.noPush,
      maxCalls: args.maxCalls,
      cueIds: args.cues,
    });
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 2);
  }

  if (args.mode === 'execute' && args.remake) {
    const res = await executeRemakes({
      root: ROOT,
      cueIds: args.cues,
      credHandle: args.credHandle,
      noPush: args.noPush,
    });
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 2);
  }

  if (args.mode === 'execute') {
    if (args.row !== 1) {
      console.error(`Row ${args.row} execution requires Review stop 2 approval and row 2-5 prompt files.`);
      process.exit(1);
    }
    const res = await executeRow1({
      root: ROOT,
      maxCalls: args.maxCalls,
      credHandle: args.credHandle,
      noPush: args.noPush,
    });
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 2);
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(`sound.mjs error: ${err.message}`);
    process.exit(1);
  });
}
