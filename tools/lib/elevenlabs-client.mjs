/**
 * Single ElevenLabs HTTP client wrapper (T837/T838 Judge Lock).
 *
 * Every ElevenLabs API call in tools/ MUST go through this module.
 * Before any HTTP call can execute, assertElevenLabsCallAllowed() enforces:
 *   1. A git-tracked file under kit/addenda/ carries an explicit
 *      `addendum-008-lift` marker (untracked files are rejected).
 *   2. Ledger spent + plannedCredits <= config/showcase.json elevenlabs.cap
 *      (read directly from config/showcase.json; no CLI or env cap override).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLedger } from './sound-checks.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(__dirname, '..', '..');
export const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io';
export const ADDENDUM_008_LIFT_MARKER = 'addendum-008-lift';

/**
 * Checks whether a git-tracked file in kit/addenda/ carries the explicit
 * `addendum-008-lift` marker. Untracked files in kit/addenda/ are ignored.
 */
export function findCommittedAddendum008Lift(root = REPO_ROOT) {
  let tracked = [];
  try {
    const out = execFileSync('git', ['ls-files', '--', 'kit/addenda/'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    tracked = out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return { lifted: false, file: null };
  }

  for (const rel of tracked) {
    if (rel.endsWith('/README.md') || rel === 'kit/addenda/README.md') continue;
    const abs = join(root, rel);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, 'utf8');
    if (text.includes(ADDENDUM_008_LIFT_MARKER)) {
      return { lifted: true, file: rel };
    }
  }
  return { lifted: false, file: null };
}

/**
 * Reads elevenlabs.cap directly from config/showcase.json.
 * Never accepts CLI flags or environment variable overrides.
 */
export function readConfigElevenLabsCap(root = REPO_ROOT) {
  const cfgPath = join(root, 'config/showcase.json');
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const cap = Number(cfg?.elevenlabs?.cap);
  if (!Number.isFinite(cap) || cap < 0) {
    throw new Error(`Invalid elevenlabs.cap in ${cfgPath}`);
  }
  return cap;
}

/**
 * Hard pre-flight gate executed before every ElevenLabs HTTP call.
 * Throws before any network/curl call if Addendum 008 is not lifted by a
 * git-tracked file in kit/addenda/ OR if spent + planned exceeds config cap.
 */
export function assertElevenLabsCallAllowed({
  root = REPO_ROOT,
  ledgerPath = null,
  plannedCredits = 0,
} = {}) {
  const lift = findCommittedAddendum008Lift(root);
  if (!lift.lifted) {
    throw new Error(
      `BLOCKED (Addendum 008): no git-tracked file in kit/addenda/ carries explicit "${ADDENDUM_008_LIFT_MARKER}" marker.`
    );
  }

  const planned = Number(plannedCredits);
  if (!Number.isFinite(planned) || planned < 0) {
    throw new Error(`BLOCKED: invalid plannedCredits (${plannedCredits}).`);
  }

  const cap = readConfigElevenLabsCap(root);
  const resolvedLedger = ledgerPath
    ? (ledgerPath.startsWith('/') ? ledgerPath : join(root, ledgerPath))
    : join(root, 'audio/LEDGER.csv');
  const { spent } = readLedger(resolvedLedger);
  const projected = spent + planned;

  if (projected > cap) {
    throw new Error(
      `BLOCKED (cap): ledger spent (${spent}) + planned (${planned}) = ${projected} exceeds config/showcase.json elevenlabs.cap (${cap}); no CLI or env cap override is permitted.`
    );
  }

  return {
    allowed: true,
    liftFile: lift.file,
    cap,
    spent,
    planned,
    projected,
  };
}

function normalizeApiPath(apiPath) {
  if (typeof apiPath !== 'string' || !apiPath.startsWith('/')) {
    throw new Error(`ElevenLabs API path must start with "/": got ${String(apiPath)}`);
  }
  return `${ELEVENLABS_API_BASE}${apiPath}`;
}

function defaultGetJsonTransport(credHandle, url) {
  const out = execFileSync(
    'pplx',
    ['credentials', 'run', credHandle, '--', 'curl', '-sS', '--fail', url],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 }
  );
  return JSON.parse(out);
}

function defaultPostBinaryTransport(credHandle, url, bodyObj, outPath, headerPath) {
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
    try {
      unlinkSync(tmpBody);
    } catch {
      /* ignore */
    }
  }
}

/**
 * Guarded ElevenLabs GET JSON request.
 */
export function elevenLabsGetJson({
  credHandle,
  apiPath,
  root = REPO_ROOT,
  ledgerPath = null,
  plannedCredits = 0,
  transport = defaultGetJsonTransport,
}) {
  assertElevenLabsCallAllowed({ root, ledgerPath, plannedCredits });
  const url = normalizeApiPath(apiPath);
  return transport(credHandle, url);
}

/**
 * Guarded ElevenLabs POST binary request.
 */
export function elevenLabsPostBinary({
  credHandle,
  apiPath,
  bodyObj,
  outPath,
  headerPath,
  root = REPO_ROOT,
  ledgerPath = null,
  plannedCredits,
  transport = defaultPostBinaryTransport,
}) {
  assertElevenLabsCallAllowed({ root, ledgerPath, plannedCredits });
  const url = normalizeApiPath(apiPath);
  return transport(credHandle, url, bodyObj, outPath, headerPath);
}
