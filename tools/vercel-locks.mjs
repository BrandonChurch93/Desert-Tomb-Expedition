// Checks the two Vercel locks of vercel.json by hand (kit/addenda/001, Part A, rules 23 and 24).
// Lock 1: which branches deploy (git.deploymentEnabled). Lock 2: the skip step (ignoreCommand).
// The skip step must end with 0 in every case but one: the branch is repo.branch and the
// commit message holds the mark as a whole line of its own. Vercel builds on any other ending.
// Run: node tools/vercel-locks.mjs            (prints the endings; exit 0 when every case is as expected)
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const branch = config.repo.branch;
const cmd = vercel.ignoreCommand;
const lines = [];
let ok = true;
const say = (pass, text) => { lines.push(`${pass ? 'PASS' : 'FAIL'}  ${text}`); if (!pass) ok = false; };

// Lock 1.
const enabled = vercel.git ? vercel.git.deploymentEnabled : undefined;
let lock1;
if (enabled === false) lock1 = 'shut for every branch';
else if (enabled && typeof enabled === 'object') {
  const on = Object.entries(enabled).filter(([, v]) => v === true).map(([k]) => k);
  const catchAll = enabled['**'] === false && enabled['*'] === false;
  lock1 = on.length === 0 && catchAll ? 'shut for every branch'
    : (on.length === 1 && on[0] === branch && catchAll ? `open for ${branch} only` : 'NOT SAFE: a branch other than repo.branch can deploy');
} else lock1 = 'NOT SAFE: git.deploymentEnabled is missing, so every branch deploys';
say(!lock1.startsWith('NOT SAFE'), `lock 1, which branches deploy: ${lock1}`);

// Lock 2.
say(typeof cmd === 'string' && cmd.length > 0 && cmd.length <= 256, `lock 2, the skip step: present, ${cmd ? cmd.length : 0} characters (Vercel allows 256)`);
const m = /grep -qxF '([^']+)'/.exec(cmd || '');
const mark = m ? m[1] : null;
say(!!mark, `the mark the skip step looks for: ${mark ? JSON.stringify(mark) : 'not found in the command'}`);
say((cmd || '').includes(`= "${branch}"`), `the skip step names repo.branch (${branch})`);

const cases = mark ? [
  ['repo.branch, the mark as a whole line in the body', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `Deploy the world\n\n${mark}\nCo-authored-by: Someone <s@example.com>` }, 1],
  ['repo.branch, the mark as the first line', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `${mark}\n\nMore words.` }, 1],
  ['repo.branch, an ordinary message, no mark', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: 'Phase 0: scaffold\n\nNothing to deploy.' }, 0],
  ['repo.branch, the mark inside a longer line', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `Notes: the line "${mark}" is the mark.` }, 0],
  ['repo.branch, the mark with a space after it', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `x\n\n${mark} ` }, 0],
  ['repo.branch, the mark with a carriage return after it', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `x\r\n\r\n${mark}\r\n` }, 0],
  ['repo.branch, the mark in other letter case', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `x\n\n${mark.toUpperCase()}` }, 0],
  ['an agent branch, the mark as a whole line', { VERCEL_GIT_COMMIT_REF: 'agent/src-scenes-gallery', VERCEL_GIT_COMMIT_MESSAGE: `x\n\n${mark}` }, 0],
  ['a branch whose name only starts like repo.branch', { VERCEL_GIT_COMMIT_REF: `${branch}-2`, VERCEL_GIT_COMMIT_MESSAGE: `x\n\n${mark}` }, 0],
  ['no branch and no message handed over', {}, 0],
  ['repo.branch, an empty message', { VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: '' }, 0],
] : [];
for (const shell of ['bash', 'sh']) {
  for (const [name, vars, want] of cases) {
    const env = { PATH: process.env.PATH, ...vars };
    const r = spawnSync(shell, ['-c', cmd], { env, encoding: 'utf8' });
    say(r.status === want, `${shell}: ${name}: ended with ${r.status} (wanted ${want}: ${want === 1 ? 'build' : 'skip'})`);
  }
}
// A machine with no grep must skip as well.
if (mark) {
  const r = spawnSync('/bin/sh', ['-c', cmd], { env: { PATH: '/nonexistent', VERCEL_GIT_COMMIT_REF: branch, VERCEL_GIT_COMMIT_MESSAGE: `x\n\n${mark}` }, encoding: 'utf8' });
  say(r.status === 0, `sh with no grep on the path, repo.branch and the mark: ended with ${r.status} (wanted 0: skip)`);
}
console.log(lines.join('\n'));
console.log(ok ? 'Both locks are as expected.' : 'A lock is NOT as expected.');
process.exit(ok ? 0 : 1);
