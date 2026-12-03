#!/usr/bin/env node
// Desert Tomb Expedition — ElevenLabs sound preparation, machine checks, and guarded buyer CLI.
// Implements kit/12-SOUND.md (sections 4, 5, 6, 10), addendum 001 Part B, and addendum 002 Parts B & C.
//
// Usage:
//   node tools/sound.mjs --dry-run [--json]
//   node tools/sound.mjs --plan row1 [--json]
//   node tools/sound.mjs --check <wav/mp3> [--type shot|loop] [--seconds <n>] [--sample-rate <hz>] [--json]
//   node tools/sound.mjs --execute --row 1 [--max-calls <n>]   (lead only; makes paid API calls)

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
  checkPrivateSoundRepo,
} from './lib/sound-checks.mjs';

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
    json: false,
    help: false,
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
    } else if (a === '--execute') {
      args.mode = 'execute';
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

export function runDryRun({ root = ROOT, row = 1 } = {}) {
  const { config, cuesData, promptsDoc } = loadProjectSoundInputs(root);
  const plan = buildRow1CallPlan(promptsDoc, config.elevenlabs);
  const guards = runAllGuards({
    root,
    row,
    nextCallCredits: row === 1 ? plan.totalPlannedCredits : 0,
    requirePrivateRepo: false, // dry-run validates everything free and reports live-execution repo status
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

async function fetchSubscriptionRemaining(apiKey) {
  const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!res.ok) throw new Error(`Subscription read failed: HTTP ${res.status}`);
  const data = await res.json();
  return data.character_limit - data.character_count;
}

async function fetchFirstVoiceId(apiKey) {
  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!res.ok) throw new Error(`Voices read failed: HTTP ${res.status}`);
  const data = await res.json();
  const first = (data.voices || [])[0];
  if (!first?.voice_id) throw new Error('Account returned no voices for bracket test');
  return first.voice_id;
}

async function executeRow1({ root = ROOT, maxCalls = Infinity } = {}) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY is not set in environment (refusing --execute)');
  }

  const { config, cuesData, promptsDoc } = loadProjectSoundInputs(root);
  const elevenlabs = config.elevenlabs;
  const ledgerPath = join(root, 'audio/LEDGER.csv');
  const privateRepoDir = join(root, elevenlabs.sourceRepo.path);
  const sourceDir = join(privateRepoDir, elevenlabs.sourceRepo.folders.source);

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
  mkdirSync(sourceDir, { recursive: true });

  let voiceId = null;
  let executed = 0;

  for (const call of plan.calls) {
    if (executed >= maxCalls) break;

    // Re-verify private repo push state and ledger before EVERY paid call (addendum 001 Part B & kit/12-SOUND.md)
    const repoCheck = checkPrivateSoundRepo(privateRepoDir, { publicRoot: root });
    if (!repoCheck.ok) {
      throw new Error(`Stopping before ${call.cueId}: ${repoCheck.errors.join('; ')}`);
    }

    const ledger = readLedger(ledgerPath);
    if (ledger.unclosedRow) {
      throw new Error(`Stopping before ${call.cueId}: unclosed ledger row at line ${ledger.unclosedRow.lineNumber}`);
    }

    const budgetCheck = checkCallBudget({
      spent: ledger.spent,
      plannedCredits: call.plannedCredits,
      elevenlabs,
      row: 1,
    });
    if (!budgetCheck.ok) {
      throw new Error(`Stopping before ${call.cueId}: ${budgetCheck.error}`);
    }

    const beforeRemaining = await fetchSubscriptionRemaining(apiKey);
    const timeMt = nowMountainTime();

    let url;
    let body;
    let outputFormat = elevenlabs.soundFormats[0];
    if (call.kind === 'sfx') {
      url = `https://api.elevenlabs.io/v1/sound-generation?output_format=${encodeURIComponent(outputFormat)}`;
      body = {
        text: call.prompt,
        duration_seconds: call.seconds,
        prompt_influence: elevenlabs.promptInfluence,
        model_id: call.model,
        ...(call.loop ? { loop: true } : {}),
      };
    } else {
      if (!voiceId) voiceId = await fetchFirstVoiceId(apiKey);
      url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${encodeURIComponent(outputFormat)}`;
      body = {
        text: call.text,
        model_id: call.model,
      };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const afterRemaining = await fetchSubscriptionRemaining(apiKey);
    const headerCost = res.headers.get('character-cost');
    const charged = headerCost !== null && Number.isFinite(Number(headerCost))
      ? Number(headerCost)
      : Math.max(0, beforeRemaining - afterRemaining);
    const newTotal = ledger.spent + charged;

    appendLedgerRow(ledgerPath, {
      time_mt: timeMt,
      cue_id: call.cueId,
      file_num: call.file,
      model: call.model,
      seconds: call.seconds ?? '',
      loop: call.loop ? 'true' : 'false',
      planned_credits: call.plannedCredits,
      charged_credits: charged,
      running_total: newTotal,
      note: res.ok ? call.step : `FAILED HTTP ${res.status} (${call.step})`,
    });

    if (!res.ok) {
      throw new Error(`ElevenLabs call failed for ${call.cueId} (${call.model}): HTTP ${res.status}`);
    }

    const audioBytes = Buffer.from(await res.arrayBuffer());
    const ext = outputFormat.startsWith('pcm_') ? 'pcm' : 'mp3';
    const outPath = join(sourceDir, `${call.cueId}.${call.file}.${call.model}.${ext}`);
    writeFileSync(outPath, audioBytes);

    // Price test stop rule (kit/12-SOUND.md section 5)
    if (call.priceCheck) {
      const expected = elevenlabs.statedPrices.soundCreditsPerSecond * call.seconds;
      if (Math.abs(charged - expected) >= 1) {
        throw new Error(
          `PRICE TEST STOP on ${call.cueId} (${call.model}): charged ${charged} credits vs expected ${expected} (diff >= 1). Report to manager before buying more.`
        );
      }
    }

    // Bracket test stop rule
    if (typeof call.stopIfOverCredits === 'number' && charged > call.stopIfOverCredits) {
      throw new Error(
        `BRACKET TEST STOP on ${call.cueId}: charged ${charged} credits > limit ${call.stopIfOverCredits}. Report to manager.`
      );
    }

    executed += 1;
  }

  return { ok: true, executed };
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.mode) {
    console.log(
      [
        'Usage:',
        '  node tools/sound.mjs --dry-run [--row <1..7>] [--json]',
        '  node tools/sound.mjs --plan row1 [--json]',
        '  node tools/sound.mjs --check <wav/mp3> [--type shot|loop] [--seconds <n>] [--sample-rate <hz>] [--json]',
        '  node tools/sound.mjs --execute --row 1 [--max-calls <n>]   (lead only; requires ELEVENLABS_API_KEY)',
      ].join('\n')
    );
    process.exit(args.help ? 0 : 1);
  }

  if (args.mode === 'dry-run') {
    const report = runDryRun({ root: ROOT, row: args.row });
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

  if (args.mode === 'execute') {
    if (args.row !== 1) {
      console.error(`Row ${args.row} execution requires Review stop 2 approval and row 2-5 prompt files.`);
      process.exit(1);
    }
    const res = await executeRow1({ root: ROOT, maxCalls: args.maxCalls });
    console.log(JSON.stringify(res, null, 2));
    process.exit(0);
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(`sound.mjs error: ${err.message}`);
    process.exit(1);
  });
}
