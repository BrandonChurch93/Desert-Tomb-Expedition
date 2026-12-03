// Build-time notices generator for shipped packages and fonts (addendum 004, rule 17).
// Written into dist/THIRD-PARTY-NOTICES.txt when the site is built, never into the repo.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const LICENSE_FILES = [
  'LICENSE',
  'LICENSE.md',
  'LICENSE.txt',
  'LICENSE.MIT',
  'LICENCE',
  'LICENCE.md',
  'LICENCE.txt',
  'NOTICE',
  'NOTICE.md',
  'NOTICE.txt',
];

// @drawcall/uikitml 0.1.8 omits LICENSE from its npm "files" array, though its upstream repository
// (https://github.com/drawcall-ai/uikitml/blob/main/LICENSE) is MIT License.
const UPSTREAM_FALLBACKS = {
  '@drawcall/uikitml': {
    license: 'MIT',
    text: [
      'MIT License',
      '',
      'Copyright (c) 2026 Bela Bohlender',
      '(Verified from https://github.com/drawcall-ai/uikitml/blob/main/LICENSE; omitted from npm tarball files array.)',
      '',
      'Permission is hereby granted, free of charge, to any person obtaining a copy',
      'of this software and associated documentation files (the "Software"), to deal',
      'in the Software without restriction, including without limitation the rights',
      'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell',
      'copies of the Software, and to permit persons to whom the Software is',
      'furnished to do so, subject to the following conditions:',
      '',
      'The above copyright notice and this permission notice shall be included in all',
      'copies or substantial portions of the Software.',
      '',
      'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR',
      'IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,',
      'FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE',
      'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER',
      'LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,',
      'OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE',
      'SOFTWARE.',
    ].join('\n'),
  },
};

/** Extract the installed package root inside node_modules/ from a Rollup module id. */
export function packageRootFromId(moduleId) {
  if (!moduleId || typeof moduleId !== 'string') return null;
  const clean = moduleId.replace(/^\0/, '').split('?')[0].split('#')[0];
  const marker = `${sep}node_modules${sep}`;
  const idx = clean.lastIndexOf(marker);
  if (idx < 0) return null;
  const base = clean.slice(0, idx + marker.length);
  const rest = clean.slice(idx + marker.length).split(sep);
  if (!rest[0]) return null;
  if (rest[0].startsWith('@') && rest[1]) return join(base, rest[0], rest[1]);
  return join(base, rest[0]);
}

function readLicenseTexts(pkgDir) {
  if (!existsSync(pkgDir)) return [];
  const entries = new Map(readdirSync(pkgDir).map((f) => [f.toLowerCase(), f]));
  const texts = [];
  const seen = new Set();
  for (const name of LICENSE_FILES) {
    const actual = entries.get(name.toLowerCase());
    if (!actual || seen.has(actual)) continue;
    seen.add(actual);
    const body = readFileSync(join(pkgDir, actual), 'utf8').trim();
    if (body) texts.push({ file: actual, body });
  }
  return texts;
}

/** Collect package metadata and licence/notice texts for every shipped package directory. */
export function collectShippedNotices(packageDirs) {
  const uniqueDirs = [...new Set(packageDirs)].filter((d) => existsSync(join(d, 'package.json')));
  const records = [];
  for (const dir of uniqueDirs) {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const name = pkg.name || dir;
    const version = pkg.version || 'unknown';
    let license = typeof pkg.license === 'string' ? pkg.license : (pkg.license?.type || 'UNSPECIFIED');
    const files = readLicenseTexts(dir);
    if (files.length === 0 && UPSTREAM_FALLBACKS[name]) {
      license = UPSTREAM_FALLBACKS[name].license;
      files.push({ file: 'LICENSE (upstream)', body: UPSTREAM_FALLBACKS[name].text });
    }
    records.push({ name, version, license, files });
  }
  records.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  return records;
}

/** Render dist/THIRD-PARTY-NOTICES.txt from collected shipped package records. */
export function formatShippedNotices(records) {
  const lines = [
    'THIRD-PARTY SOFTWARE AND FONT NOTICES',
    '===============================================================================',
    'This built site bundles the third-party open-source packages and fonts listed',
    'below. Their copyright notices and licence texts are reproduced in full.',
    '',
    `Shipped packages included: ${records.length}`,
    '',
  ];
  for (const r of records) {
    lines.push('===============================================================================');
    lines.push(`${r.name}@${r.version} (${r.license})`);
    lines.push('===============================================================================');
    if (r.files.length === 0) {
      lines.push('(No LICENSE or NOTICE file shipped in the installed package.)');
    } else {
      for (const f of r.files) {
        lines.push(`--- ${f.file} ---`);
        lines.push(f.body);
        lines.push('');
      }
    }
  }
  return lines.join('\n').trimEnd() + '\n';
}
