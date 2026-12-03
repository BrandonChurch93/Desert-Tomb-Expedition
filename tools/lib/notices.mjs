// Build-time notices generator for shipped packages, fonts, and vendored decoders (addendum 004, rule 17).
// Written into dist/THIRD-PARTY-NOTICES.txt when the site is built, never into the repo.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, sep } from 'node:path';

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

const APACHE_2_0_TEXT = [
  '                                 Apache License',
  '                           Version 2.0, January 2004',
  '                        http://www.apache.org/licenses/',
  '',
  '   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION',
  '',
  '   1. Definitions.',
  '',
  '      "License" shall mean the terms and conditions for use, reproduction,',
  '      and distribution as defined by Sections 1 through 9 of this document.',
  '',
  '      "Licensor" shall mean the copyright owner or entity authorized by',
  '      the copyright owner that is granting the License.',
  '',
  '      "Legal Entity" shall mean the union of the acting entity and all',
  '      other entities that control, are controlled by, or are under common',
  '      control with that entity. For the purposes of this definition,',
  '      "control" means (i) the power, direct or indirect, to cause the',
  '      direction or management of such entity, whether by contract or',
  '      otherwise, or (ii) ownership of fifty percent (50%) or more of the',
  '      outstanding shares, or (iii) beneficial ownership of such entity.',
  '',
  '      "You" (or "Your") shall mean an individual or Legal Entity',
  '      exercising permissions granted by this License.',
  '',
  '      "Source" form shall mean the preferred form for making modifications,',
  '      including but not limited to software source code, documentation',
  '      source, and configuration files.',
  '',
  '      "Object" form shall mean any form resulting from mechanical',
  '      transformation or translation of a Source form, including but',
  '      not limited to compiled object code, generated documentation,',
  '      and conversions to other media types.',
  '',
  '      "Work" shall mean the work of authorship, whether in Source or',
  '      Object form, made available under the License, as indicated by a',
  '      copyright notice that is included in or attached to the work',
  '      (an example is provided in the Appendix below).',
  '',
  '      "Derivative Works" shall mean any work, whether in Source or Object',
  '      form, that is based on (or derived from) the Work and for which the',
  '      editorial revisions, annotations, elaborations, or other modifications',
  '      represent, as a whole, an original work of authorship. For the purposes',
  '      of this License, Derivative Works shall not include works that remain',
  '      separable from, or merely link (or bind by name) to the interfaces of,',
  '      the Work and Derivative Works thereof.',
  '',
  '      "Contribution" shall mean any work of authorship, including',
  '      the original version of the Work and any modifications or additions',
  '      to that Work or Derivative Works thereof, that is intentionally',
  '      submitted to Licensor for inclusion in the Work by the copyright owner',
  '      or by an individual or Legal Entity authorized to submit on behalf of',
  '      the copyright owner. For the purposes of this definition, "submitted"',
  '      means any form of electronic, verbal, or written communication sent',
  '      to the Licensor or its representatives, including but not limited to',
  '      communication on electronic mailing lists, source code control systems,',
  '      and issue tracking systems that are managed by, or on behalf of, the',
  '      Licensor for the purpose of discussing and improving the Work, but',
  '      excluding communication that is conspicuously marked or otherwise',
  '      designated in writing by the copyright owner as "Not a Contribution."',
  '',
  '      "Contributor" shall mean Licensor and any individual or Legal Entity',
  '      on behalf of whom a Contribution has been received by Licensor and',
  '      subsequently incorporated within the Work.',
  '',
  '   2. Grant of Copyright License. Subject to the terms and conditions of',
  '      this License, each Contributor hereby grants to You a perpetual,',
  '      worldwide, non-exclusive, no-charge, royalty-free, irrevocable',
  '      copyright license to reproduce, prepare Derivative Works of,',
  '      publicly display, publicly perform, sublicense, and distribute the',
  '      Work and such Derivative Works in Source or Object form.',
  '',
  '   3. Grant of Patent License. Subject to the terms and conditions of',
  '      this License, each Contributor hereby grants to You a perpetual,',
  '      worldwide, non-exclusive, no-charge, royalty-free, irrevocable',
  '      (except as stated in this section) patent license to make, have made,',
  '      use, offer to sell, sell, import, and otherwise transfer the Work,',
  '      where such license applies only to those patent claims licensable',
  '      by such Contributor that are necessarily infringed by their',
  '      Contribution(s) alone or by combination of their Contribution(s)',
  '      with the Work to which such Contribution(s) was submitted. If You',
  '      institute patent litigation against any entity (including a',
  '      cross-claim or counterclaim in a lawsuit) alleging that the Work',
  '      or a Contribution incorporated within the Work constitutes direct',
  '      or contributory patent infringement, then any patent licenses',
  '      granted to You under this License for that Work shall terminate',
  '      as of the date such litigation is filed.',
  '',
  '   4. Redistribution. You may reproduce and distribute copies of the',
  '      Work or Derivative Works thereof in any medium, with or without',
  '      modifications, and in Source or Object form, provided that You',
  '      meet the following conditions:',
  '',
  '      (a) You must give any other recipients of the Work or',
  '          Derivative Works a copy of this License; and',
  '',
  '      (b) You must cause any modified files to carry prominent notices',
  '          stating that You changed the files; and',
  '',
  '      (c) You must retain, in the Source form of any Derivative Works',
  '          that You distribute, all copyright, patent, trademark, and',
  '          attribution notices from the Source form of the Work,',
  '          excluding those notices that do not pertain to any part of',
  '          the Derivative Works; and',
  '',
  '      (d) If the Work includes a "NOTICE" text file as part of its',
  '          distribution, then any Derivative Works that You distribute must',
  '          include a readable copy of the attribution notices contained',
  '          within such NOTICE file, excluding those notices that do not',
  '          pertain to any part of the Derivative Works, in at least one',
  '          of the following places: within a NOTICE text file distributed',
  '          as part of the Derivative Works; within the Source form or',
  '          documentation, if provided along with the Derivative Works; or,',
  '          within a display generated by the Derivative Works, if and',
  '          wherever such third-party notices normally appear. The contents',
  '          of the NOTICE file are for informational purposes only and',
  '          do not modify the License. You may add Your own attribution',
  '          notices within Derivative Works that You distribute, alongside',
  '          or as an addendum to the NOTICE text from the Work, provided',
  '          that such additional attribution notices cannot be construed',
  '          as modifying the License.',
  '',
  '      You may add Your own copyright statement to Your modifications and',
  '      may provide additional or different license terms and conditions',
  '      for use, reproduction, or distribution of Your modifications, or',
  '      for any such Derivative Works as a whole, provided Your use,',
  '      reproduction, and distribution of the Work otherwise complies with',
  '      the conditions stated in this License.',
  '',
  '   5. Submission of Contributions. Unless You explicitly state otherwise,',
  '      any Contribution intentionally submitted for inclusion in the Work',
  '      by You to the Licensor shall be under the terms and conditions of',
  '      this License, without any additional terms or conditions.',
  '      Notwithstanding the above, nothing herein shall supersede or modify',
  '      the terms of any separate license agreement you may have executed',
  '      with Licensor regarding such Contributions.',
  '',
  '   6. Trademarks. This License does not grant permission to use the trade',
  '      names, trademarks, service marks, or product names of the Licensor,',
  '      except as required for reasonable and customary use in describing the',
  '      origin of the Work and reproducing the content of the NOTICE file.',
  '',
  '   7. Disclaimer of Warranty. Unless required by applicable law or',
  '      agreed to in writing, Licensor provides the Work (and each',
  '      Contributor provides its Contributions) on an "AS IS" BASIS,',
  '      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or',
  '      implied, including, without limitation, any warranties or conditions',
  '      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A',
  '      PARTICULAR PURPOSE. You are solely responsible for determining the',
  '      appropriateness of using or redistributing the Work and assume any',
  '      risks associated with Your exercise of permissions under this License.',
  '',
  '   8. Limitation of Liability. In no event and under no legal theory,',
  '      whether in tort (including negligence), contract, or otherwise,',
  '      unless required by applicable law (such as deliberate and grossly',
  '      negligent acts) or agreed to in writing, shall any Contributor be',
  '      liable to You for damages, including any direct, indirect, special,',
  '      incidental, or consequential damages of any character arising as a',
  '      result of this License or out of the use or inability to use the',
  '      Work (including but not limited to damages for loss of goodwill,',
  '      work stoppage, computer failure or malfunction, or any and all',
  '      other commercial damages or losses), even if such Contributor',
  '      has been advised of the possibility of such damages.',
  '',
  '   9. Accepting Warranty or Additional Liability. While redistributing',
  '      the Work or Derivative Works thereof, You may choose to offer,',
  '      and charge a fee for, acceptance of support, warranty, indemnity,',
  '      or other liability obligations and/or rights consistent with this',
  '      License. However, in accepting such obligations, You may act only',
  '      on Your own behalf and on Your sole responsibility, not on behalf',
  '      of any other Contributor, and only if You agree to indemnify,',
  '      defend, and hold each Contributor harmless for any liability',
  '      incurred by, or claims asserted against, such Contributor by reason',
  '      of your accepting any such warranty or additional liability.',
  '',
  '   END OF TERMS AND CONDITIONS',
].join('\n');

// Packages whose npm tarballs omit LICENSE from their "files" array; exact text verified upstream.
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
  'yoga-layout': {
    license: 'MIT',
    text: [
      'MIT License',
      '',
      'Copyright (c) Facebook, Inc. and its affiliates.',
      '(Verified from https://github.com/facebook/yoga/blob/v3.2.1/LICENSE; omitted from npm tarball files array.)',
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

export const MISSING_LICENSE_MARKER = '(No LICENSE or NOTICE file shipped in the installed package.)';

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

/**
 * Collect notice records for vendored Draco and Basis Universal decoder assets
 * shipped in dist/assets (from @iwsdk/core/dist/vendor/draco and /basis).
 * @param {string[]} [assetNames]
 */
export function collectVendorDecoderNotices(assetNames = []) {
  const normalized = [...new Set(assetNames.map((n) => String(n).replace(/\\/g, '/')))].sort();
  const dracoFiles = normalized.filter((n) => /^draco_(decoder|wasm_wrapper)/i.test(basename(n)));
  const basisFiles = normalized.filter((n) => /^basis_transcoder/i.test(basename(n)));
  const records = [];

  if (dracoFiles.length > 0) {
    records.push({
      name: 'draco-decoders (vendored via @iwsdk/core/dist/vendor/draco)',
      version: 'Apache-2.0',
      license: 'Apache-2.0',
      files: [
        {
          file: 'LICENSE (from @iwsdk/core/dist/vendor/draco/README.md -> https://github.com/google/draco/blob/master/LICENSE)',
          body: [
            `Shipped decoder files (${dracoFiles.length}):`,
            ...dracoFiles.map((f) => `  - ${f}`),
            '',
            'Copyright Google LLC (Draco 3D Data Compression, https://github.com/google/draco)',
            '',
            APACHE_2_0_TEXT,
          ].join('\n'),
        },
      ],
    });
  }

  if (basisFiles.length > 0) {
    records.push({
      name: 'basis-universal-transcoder (vendored via @iwsdk/core/dist/vendor/basis)',
      version: 'Apache-2.0',
      license: 'Apache-2.0',
      files: [
        {
          file: 'LICENSE (from @iwsdk/core/dist/vendor/basis/README.md -> https://github.com/BinomialLLC/basis_universal/blob/master/LICENSE)',
          body: [
            `Shipped transcoder files (${basisFiles.length}):`,
            ...basisFiles.map((f) => `  - ${f}`),
            '',
            'Copyright 2019-2026 Binomial LLC (Basis Universal, https://github.com/BinomialLLC/basis_universal)',
            '',
            APACHE_2_0_TEXT,
          ].join('\n'),
        },
      ],
    });
  }

  return records;
}

/**
 * Collect package metadata and licence/notice texts for every shipped package directory and vendored decoder asset.
 * @param {string[]} packageDirs
 * @param {{ assetNames?: string[] }} [options]
 */
export function collectShippedNotices(packageDirs, { assetNames = [] } = {}) {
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
  records.push(...collectVendorDecoderNotices(assetNames));
  records.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  return records;
}

/** Verify every collected notice record includes non-empty licence text; throws if any is missing. */
export function assertAllNoticesHaveLicenseText(records) {
  const missing = records.filter(
    (r) => !Array.isArray(r.files) || r.files.length === 0 || r.files.every((f) => !f.body || !f.body.trim()),
  );
  if (missing.length > 0) {
    const names = missing.map((r) => `${r.name}@${r.version}`).join(', ');
    throw new Error(`Shipped package(s) have no licence text: ${names}`);
  }
}

/** Render dist/THIRD-PARTY-NOTICES.txt from collected shipped package records. Fails if any record lacks licence text. */
export function formatShippedNotices(records) {
  assertAllNoticesHaveLicenseText(records);
  const lines = [
    'THIRD-PARTY SOFTWARE AND FONT NOTICES',
    '===============================================================================',
    'This built site bundles the third-party open-source packages, fonts, and',
    'vendored decoders listed below. Their copyright notices and licence texts are',
    'reproduced in full.',
    '',
    `Shipped entries included: ${records.length}`,
    '',
  ];
  for (const r of records) {
    lines.push('===============================================================================');
    lines.push(`${r.name}@${r.version} (${r.license})`);
    lines.push('===============================================================================');
    for (const f of r.files) {
      lines.push(`--- ${f.file} ---`);
      lines.push(f.body);
      lines.push('');
    }
  }
  return lines.join('\n').trimEnd() + '\n';
}

/**
 * Validate a built dist/THIRD-PARTY-NOTICES.txt against the files shipped in dist/.
 * Returns { ok, errors } so dist-check fails if any shipped package lacks licence text
 * or if any shipped Draco/Basis decoder asset is not covered.
 */
export function validateNoticesFile(noticesText, distRelativeFiles = []) {
  const errors = [];
  if (typeof noticesText !== 'string' || noticesText.trim().length <= 200) {
    errors.push('THIRD-PARTY-NOTICES.txt is missing or unexpectedly short.');
    return { ok: false, errors };
  }
  if (noticesText.includes(MISSING_LICENSE_MARKER)) {
    errors.push('THIRD-PARTY-NOTICES.txt contains a shipped package with no licence text.');
  }

  // Verify every entry block has a "--- <file> ---" licence section
  const sepLine = '===============================================================================';
  const headerRe = new RegExp(`^${sepLine}\\n([^\\n]+)\\n${sepLine}\\n`, 'gm');
  const matches = [...noticesText.matchAll(headerRe)];
  let entryCount = 0;
  for (let i = 0; i < matches.length; i += 1) {
    const m = matches[i];
    const title = m[1].trim();
    if (!title.includes('@')) continue;
    entryCount += 1;
    const bodyStart = m.index + m[0].length;
    const bodyEnd = i + 1 < matches.length ? matches[i + 1].index : noticesText.length;
    const body = noticesText.slice(bodyStart, bodyEnd).trim();
    if (!/^---\s+.+\s+---/m.test(body) || body.length < 40) {
      errors.push(`THIRD-PARTY-NOTICES.txt entry "${title}" has no licence text.`);
    }
  }
  if (entryCount === 0) {
    errors.push('THIRD-PARTY-NOTICES.txt contains no package notice entries.');
  }

  // Verify every shipped Draco and Basis Universal decoder file in dist/assets is covered
  const decoderFiles = distRelativeFiles
    .map((f) => String(f).replace(/\\/g, '/'))
    .filter((f) => /^(draco_(decoder|wasm_wrapper)|basis_transcoder)/i.test(basename(f)))
    .sort();
  for (const f of decoderFiles) {
    if (!noticesText.includes(f) && !noticesText.includes(basename(f))) {
      errors.push(`Shipped decoder asset "${f}" is not listed in THIRD-PARTY-NOTICES.txt.`);
    }
  }

  return { ok: errors.length === 0, errors };
}
