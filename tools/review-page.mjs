#!/usr/bin/env node
// npm run review-page
//
// Makes the working review page: one plain HTML page of its own, with no script and no request to any
// other host, written to out/work/review-page/ (a folder git ignores). The lead publishes that folder on
// the build chat's own hosting, privately (AGENTS.md, Showing the work; kit/addenda/001, Part A, rules 1,
// 4, 5 and 40). It is made new at Phase 0 and at every phase gate. It is not the public review page, which
// is made at the end under review/ with the finished film at its top.
//
// What it shows is read from kit/PROGRESS.md (Status, Clock, Phases, Units) and from out/status/ (the
// newest stills, copied byte for byte). It writes nothing else and opens no picture: files are copied.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const OUT = join(ROOT, 'out', 'work', 'review-page');
const progress = readFileSync(join(ROOT, 'kit', 'PROGRESS.md'), 'utf8');
const config = JSON.parse(readFileSync(join(ROOT, 'config', 'showcase.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const section = (name) => {
  const a = progress.indexOf(`\n## ${name}\n`);
  if (a < 0) return '';
  const b = progress.indexOf('\n## ', a + 1);
  return progress.slice(a + name.length + 5, b < 0 ? undefined : b).trim();
};
const table = (text) => text.split('\n').filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l))
  .map((l) => l.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim()));
const statusLine = (start) => {
  const l = section('Status').split('\n').find((x) => x.startsWith(`- ${start}`));
  return l ? l.slice(2) : '';
};
const firstSentence = (s) => { const i = s.indexOf('. '); return i < 0 ? s : s.slice(0, i); };
const git = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return ''; } };
const now = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Boise', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date()) + ' MT';

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'stills'), { recursive: true });

const statusDir = join(ROOT, 'out', 'status');
const stills = (existsSync(statusDir) ? readdirSync(statusDir) : []).filter((f) => /Status Still \d+ .*\.png$/.test(f)).sort();
const pictures = stills.map((f, i) => {
  const name = `still-${String(i + 1).padStart(2, '0')}.png`;
  copyFileSync(join(statusDir, f), join(OUT, 'stills', name));
  const m = /Status Still \d+ (.+?) - (\d+x\d+)\.png$/.exec(f);
  const view = m ? m[1] : f; const size = m ? m[2] : '';
  const test = /^heavy-test\./.test(view);
  const tier = view.split('.').pop();
  const caption = test
    ? `Test picture, not the world. The heavy test scene of Phase 0 at its fixed view, ${tier} tier, ${size}.`
    : `${view}, ${size}.`;
  return { name, caption, bytes: statSync(join(statusDir, f)).size };
});

const phases = table(section('Phases')).slice(1);
const units = table(section('Units')).slice(1);
const clock = section('Clock').split('\n').filter((l) => /^- (Quality hours|Project's score|Lowest unit)/.test(l)).map((l) => l.slice(2));
const commit = git('rev-parse', '--short', 'HEAD');
const title = `${config.name ?? 'Desert Tomb Expedition'}: working review page`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<style>
:root { color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: #14110d; color: #ece3d2; font: 17px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
main { max-width: 980px; margin: 0 auto; padding: 28px 18px 64px; }
h1 { font-size: 1.7rem; line-height: 1.2; margin: 0 0 6px; color: #f6d48a; }
h2 { font-size: 1.2rem; margin: 40px 0 12px; color: #f6d48a; }
p { margin: 0 0 12px; }
.note { color: #c2b59b; }
.tag { display: inline-block; border: 1px solid #6d5a34; color: #f6d48a; border-radius: 4px; padding: 1px 8px; font-size: .85rem; margin-bottom: 14px; }
ul { margin: 0 0 12px; padding-left: 20px; }
li { margin: 0 0 6px; }
code { font: .9em ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #e9c987; }
figure { margin: 0 0 22px; }
figure img { display: block; width: 100%; height: auto; border-radius: 6px; background: #000; }
figcaption { color: #c2b59b; font-size: .95rem; margin-top: 6px; }
.rows { border-top: 1px solid #3a3122; }
.row { border-bottom: 1px solid #3a3122; padding: 12px 0; }
.row b { color: #f6d48a; font-weight: 600; }
.row .state { float: right; margin-left: 12px; color: #c2b59b; font-size: .9rem; }
.row p { margin: 4px 0 0; }
.units { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.unit { border: 1px solid #3a3122; border-radius: 6px; padding: 8px 10px; }
.unit span { display: block; color: #c2b59b; font-size: .9rem; }
a { color: #f6d48a; }
</style>
</head>
<body>
<main>
<h1>${esc(config.name ?? 'Desert Tomb Expedition')}</h1>
<div class="tag">Working review page, private</div>
<p class="note">Made ${esc(now)} from commit <code>${esc(commit)}</code>. This is the build's working page. It is made new at every phase gate and shows what there is, test pictures included, each named as what it is. The public review page is made at the end, with the finished film at its top.</p>

<h2>Where the build stands</h2>
<ul>
${[firstSentence(statusLine('Build:')), statusLine('Phase:'), statusLine('Review stop 1'), statusLine('Review stop 2'), statusLine('Review stop 3'), ...clock].filter(Boolean).map((l) => `<li>${rich(l)}</li>`).join('\n')}
</ul>

<h2>Newest pictures</h2>
${pictures.length ? pictures.map((p) => `<figure><img src="stills/${p.name}" alt="${esc(p.caption)}" loading="lazy"><figcaption>${esc(p.caption)}</figcaption></figure>`).join('\n') : '<p class="note">None yet.</p>'}

<h2>Phases</h2>
<div class="rows">
${phases.map((r) => `<div class="row"><span class="state">${rich(r[3] ?? '')}</span><b>Phase ${rich(r[0])}</b><p>${rich(r[1] ?? '')}</p><p class="note">Brandon receives: ${rich(r[2] ?? '')}</p></div>`).join('\n')}
</div>

<h2>Units</h2>
<div class="units">
${units.map((r) => `<div class="unit">${rich(r[0])}<span>${rich(r[1] || 'not started')}${r[3] ? `, score ${rich(r[3])}` : ''}</span></div>`).join('\n')}
</div>

<h2>Where the plan is</h2>
<p>The repo: <a href="${esc(config.repo?.url ?? '')}">${esc(config.repo?.url ?? '')}</a>, branch <code>${esc(config.repo?.branch ?? 'main')}</code>. The build's log is <code>kit/PROGRESS.md</code>.</p>
</main>
</body>
</html>
`;
writeFileSync(join(OUT, 'index.html'), html);
const total = pictures.reduce((n, p) => n + p.bytes, Buffer.byteLength(html));
console.log(`The working review page: out/work/review-page/index.html (${Buffer.byteLength(html).toLocaleString('en-US')} bytes) with ${pictures.length} still(s); ${(total / 1048576).toFixed(1)} MB together; commit ${commit}; ${now}.`);
if (/perplexity\.ai|unpkg\.com|<script/i.test(html)) { console.error('The page holds an address or a script it must not hold.'); process.exit(1); }
