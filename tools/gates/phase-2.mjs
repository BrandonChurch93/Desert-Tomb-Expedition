// The gate of Phase 2, Engine and blockout (kit/08-BUILD-ORDER.md, Phase 2, "Done when").
// Run by tools/gate.mjs, after the start check and the picture check.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { exists } from '../lib/checks.mjs';
import { checkSealDoorwayWalk } from '../lib/seal-doorway-check.mjs';

function run(root, cmd, args, timeoutMs = 180000) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}

export default async function phase2({ root, config, L }) {
  // 1. Typecheck and full Vitest suite
  const tc = run(root, 'npm', ['run', 'typecheck']);
  if (tc.code === 0) L.pass('npm run typecheck green');
  else L.fail(`npm run typecheck failed (exit ${tc.code})`);

  const t = run(root, 'npm', ['test']);
  if (t.code === 0) L.pass('npm test green (all unit, simulation, performer, scorpion, parts, animatic, notices, and dist-check tests)');
  else L.fail(`npm test failed (exit ${t.code})`);

  // 2. Walk state table + headless simulation (full route, all set-backs, door-seal gate)
  const walkFiles = [
    'src/walk/state-table.json',
    'src/walk/state-table.ts',
    'src/walk/simulation.ts',
    'tools/walk.mjs',
  ];
  const missingWalk = walkFiles.filter((f) => !exists(root, f));
  if (missingWalk.length > 0) {
    L.fail(`missing walk state table / simulation file(s): ${missingWalk.join(', ')}`);
  } else {
    const w = run(root, 'npm', ['run', 'walk']);
    const walkReportPath = join(root, 'out/work/walk/report.json');
    if (w.code === 0 && existsSync(walkReportPath)) {
      const wr = JSON.parse(readFileSync(walkReportPath, 'utf8'));
      const fullOk = Boolean(wr?.fullRoute?.finished);
      const expectedSetBacks = config?.danger?.causes?.length ?? 0;
      const setBacksCount = Array.isArray(wr?.setBacks) ? wr.setBacks.length : 0;
      const gateOk = Boolean(wr?.doorSealGate?.openedWithTorchInHolder);
      if (fullOk && setBacksCount === expectedSetBacks && gateOk) {
        L.pass(
          `npm run walk green: full route reached ${wr.fullRoute.endStateId} (${wr.fullRoute.durationSeconds.toFixed(1)} s), ${setBacksCount}/${expectedSetBacks} set-backs proven, door-seal gate verified`,
        );
      } else {
        L.fail(
          `npm run walk report check failed (finished=${fullOk}, setBacks=${setBacksCount}/${expectedSetBacks}, doorSealGate=${gateOk})`,
        );
      }
    } else {
      L.fail(`npm run walk failed (exit ${w.code})`);
    }
  }

  // 2b. Seal doorway walk by the live page's solids (BlockoutScene.syncFromMechanisms + stepLiveTicks)
  const sealWalk = await checkSealDoorwayWalk(root, config);
  if (sealWalk.ok) L.pass(sealWalk.line);
  else L.fail(sealWalk.line);

  // 3. Performer motion clip + whole-take fallback >= walk.minPlayMinutes (600 s)
  const performFiles = ['src/perform/performer.ts', 'tools/perform.mjs'];
  const missingPerform = performFiles.filter((f) => !exists(root, f));
  if (missingPerform.length > 0) {
    L.fail(`missing performer file(s): ${missingPerform.join(', ')}`);
  } else {
    const p = run(root, 'npm', ['run', 'perform']);
    const perfReportPath = join(root, 'out/work/perform/report.json');
    const minPlaySeconds = (config?.walk?.minPlayMinutes ?? 10) * 60;
    if (p.code === 0 && existsSync(perfReportPath)) {
      const pr = JSON.parse(readFileSync(perfReportPath, 'utf8'));
      const clipOk = Boolean(pr?.campMotionClip?.checks?.passed) && Boolean(pr?.campMotionClip?.deterministic);
      const finalSec = Number(pr?.wholeTake?.finalDurationSeconds ?? 0);
      const meetsMin = finalSec >= minPlaySeconds;
      if (clipOk && meetsMin) {
        L.pass(
          `npm run perform green: camp_motion_clip deterministic (${pr.campMotionClip.durationSeconds.toFixed(1)} s), whole take (${pr.wholeTake.activePass}) ${finalSec.toFixed(1)} s (${pr.wholeTake.finalFormatted}) >= ${minPlaySeconds} s`,
        );
      } else {
        L.fail(
          `npm run perform check failed (clipOk=${clipOk}, finalDurationSeconds=${finalSec}, required>=${minPlaySeconds})`,
        );
      }
    } else {
      L.fail(`npm run perform failed (exit ${p.code})`);
    }
  }

  // 4. Scorpion rig determinism, reach, and foot-slide checks
  const scorpionFiles = ['src/creatures/scorpion.ts', 'src/creatures/scorpion.test.ts'];
  const missingScorpion = scorpionFiles.filter((f) => !exists(root, f));
  if (missingScorpion.length > 0) {
    L.fail(`missing scorpion rig file(s): ${missingScorpion.join(', ')}`);
  } else {
    const sc = run(root, 'npx', ['vitest', 'run', 'src/creatures/scorpion.test.ts']);
    if (sc.code === 0) L.pass('scorpion rig checks green (all actions, no foot slide, leg reach, and tick determinism)');
    else L.fail(`scorpion rig checks failed (exit ${sc.code})`);
  }

  // 5. parts/PARTS.json and parts/judged-views.json registered against config/showcase.json
  const partFiles = ['parts/PARTS.json', 'parts/judged-views.json'];
  const missingParts = partFiles.filter((f) => !exists(root, f));
  if (missingParts.length > 0) {
    L.fail(`missing parts registry file(s): ${missingParts.join(', ')}`);
  } else {
    const partsDoc = JSON.parse(readFileSync(join(root, 'parts/PARTS.json'), 'utf8'));
    const judgedDoc = JSON.parse(readFileSync(join(root, 'parts/judged-views.json'), 'utf8'));
    const unitKeys = Object.keys(config.units ?? {});
    const viewKeys = Object.keys(config.views ?? {});
    const registeredUnits = Object.keys(partsDoc.units ?? {});
    const allUnitsPresent = unitKeys.every(
      (u) => Array.isArray(partsDoc.units?.[u]?.parts) && partsDoc.units[u].parts.length > 0,
    );
    const totalParts = registeredUnits.reduce((n, u) => n + (partsDoc.units?.[u]?.parts?.length ?? 0), 0);
    const listedViews = Array.isArray(judgedDoc.views) ? judgedDoc.views.map((v) => v.id) : [];
    const allViewsPresent = viewKeys.every((v) => listedViews.includes(v));
    if (allUnitsPresent && allViewsPresent) {
      L.pass(
        `parts/PARTS.json (${registeredUnits.length} units, ${totalParts} parts) and parts/judged-views.json (${listedViews.length} views) match config/showcase.json`,
      );
    } else {
      L.fail(`parts registry mismatch (allUnitsPresent=${allUnitsPresent}, allViewsPresent=${allViewsPresent})`);
    }
  }

  // 6. Production build and dist-check (including shipped THIRD-PARTY-NOTICES.txt)
  const b = run(root, 'npm', ['run', 'build']);
  if (b.code === 0 && existsSync(join(root, 'dist/index.html'))) {
    L.pass('npm run build green (dist/ built cleanly)');
  } else {
    L.fail(`npm run build failed (exit ${b.code})`);
  }

  const dc = run(root, 'npm', ['run', 'dist-check']);
  if (dc.code === 0) {
    L.pass('npm run dist-check green (no forbidden strings, allowed hosts only, valid THIRD-PARTY-NOTICES.txt)');
  } else {
    L.fail(`npm run dist-check failed (exit ${dc.code})`);
  }

  // 7. Row 1 sound test ledger and records present
  const ledgerPath = join(root, 'audio/LEDGER.csv');
  const recordsDir = join(root, 'audio/records');
  if (!existsSync(ledgerPath) || !existsSync(recordsDir)) {
    L.fail('Row 1 sound test ledger (audio/LEDGER.csv) or records directory (audio/records/) is missing');
  } else {
    const ledgerLines = readFileSync(ledgerPath, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);
    const ledgerRows = Math.max(0, ledgerLines.length - 1);
    const recordFiles = readdirSync(recordsDir).filter((f) => f.endsWith('.md'));
    const requiredCues = Array.isArray(config?.elevenlabs?.soundTest?.cues)
      ? config.elevenlabs.soundTest.cues
      : [];
    const missingCueRecords = requiredCues.filter((cue) => !existsSync(join(recordsDir, `${cue}.md`)));
    if (ledgerRows > 0 && statSync(ledgerPath).size > 100 && missingCueRecords.length === 0) {
      L.pass(
        `Row 1 sound test ledger (${ledgerRows} rows in audio/LEDGER.csv) and records (${recordFiles.length} files in audio/records/, all ${requiredCues.length} soundTest cues present)`,
      );
    } else {
      L.fail(
        `Row 1 sound test check failed (ledgerRows=${ledgerRows}, missingCueRecords=${missingCueRecords.join(', ') || 'none'})`,
      );
    }
  }

  // 8. Lead confirmation items at delivery
  L.look(
    'blockout plays from the deployed live address with screenshots, blockout walk preview, first motion clip, pick-up message reading stills (desktop + emulator) with recorded letter size, and Review stop 2 (Row 1 sound test) delivered',
  );
}
