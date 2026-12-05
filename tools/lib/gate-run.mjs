import { spawnSync } from 'node:child_process';

/** 15 minutes for full test suites and production builds inside phase gates. */
export const GATE_LONG_TIMEOUT_MS = 15 * 60 * 1000;

/** Default timeout for shorter gate commands (typecheck, dist-check, etc.). */
export const GATE_DEFAULT_TIMEOUT_MS = 180_000;

export function runGateCommand(root, cmd, args, timeoutMs = GATE_DEFAULT_TIMEOUT_MS) {
  const startedAt = Date.now();
  const r = spawnSync(cmd, args, {
    cwd: root,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
  });
  const elapsedMs = Math.max(0, Date.now() - startedAt);
  const timedOut =
    r.error?.code === 'ETIMEDOUT' ||
    (r.status === null && r.signal === 'SIGTERM' && typeof timeoutMs === 'number' && elapsedMs >= timeoutMs * 0.9);
  return {
    code: r.status,
    signal: r.signal ?? null,
    timedOut,
    elapsedMs,
    timeoutMs: typeof timeoutMs === 'number' ? timeoutMs : null,
    error: r.error && r.error.code !== 'ETIMEDOUT' ? r.error.message : null,
    out: (r.stdout ?? '') + (r.stderr ?? ''),
  };
}

export function formatElapsedSeconds(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  if (safeMs >= 10_000) return String(Math.round(safeMs / 1000));
  return (safeMs / 1000).toFixed(1);
}

/**
 * Formats a non-zero gate command result so a timeout is clearly distinguished
 * from a failing test or non-zero exit code.
 */
export function formatRunFailure(label, result) {
  if (result.timedOut) {
    const secs = formatElapsedSeconds(result.elapsedMs);
    return `${label} was cut at its time limit after ${secs} seconds`;
  }
  if (result.code === null) {
    const detail = result.error ? result.error : `signal ${result.signal ?? 'unknown'}`;
    return `${label} did not finish (${detail})`;
  }
  return `${label} failed (exit ${result.code})`;
}
