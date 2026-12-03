// The page's copy of the config: only the listed keys are in it (src/core/config-pick.mjs), and the page's code
// reads no key that is not listed.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGE_CONFIG_KEYS, pickConfig, leafPaths } from './config-pick.mjs';
import { loadConfigInPage } from './config';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const real = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const copy = () => JSON.parse(JSON.stringify(real));

describe('the picked copy of the config', () => {
  it('holds every listed key, with the value of the whole file', () => {
    const picked = pickConfig(real);
    for (const key of PAGE_CONFIG_KEYS) {
      const at = (o: any) => key.split('.').reduce((v, k) => v[k], o);
      expect(at(picked)).toBe(at(real));
    }
  });
  it('holds nothing but the listed keys', () => {
    expect(leafPaths(pickConfig(real)).sort()).toEqual([...PAGE_CONFIG_KEYS].sort());
  });
  it('a key outside the list is not in the picked copy', () => {
    const c = copy();
    c.somethingNew = 'a new top-level key that nobody listed';
    c.walk.somethingNew = 'a new sub-key beside listed ones';
    c.clock.tickHzWords = 'a new sub-key whose name starts like a listed one';
    const picked = pickConfig(c);
    expect('somethingNew' in picked).toBe(false);
    expect('somethingNew' in picked.walk).toBe(false);
    expect('tickHzWords' in picked.clock).toBe(false);
    expect(JSON.stringify(picked)).not.toContain('nobody listed');
    expect(JSON.stringify(picked)).not.toContain('sub-key');
    expect(leafPaths(picked).sort()).toEqual([...PAGE_CONFIG_KEYS].sort());
  });
  it('the keys that hold words, the manager, the repo and the services are not in it', () => {
    const picked = pickConfig(real);
    for (const k of ['hold', 'manager', 'repo', 'host', 'elevenlabs', 'music', 'review', 'settled', 'keys', 'keysPending', 'units', 'views']) {
      expect(k in real).toBe(true); // the whole file has it
      expect(k in picked).toBe(false);
    }
    const text = JSON.stringify(picked);
    for (const s of ['liftedWords', 'capWords', 'approvedWords', 'http://', 'https://', 'note', 'Brandon']) expect(text).not.toContain(s);
    expect(text.length).toBeLessThan(1000);
  });
  it('is a new object: changing it does not change the whole config', () => {
    const c = copy(); const picked = pickConfig(c);
    picked.clock.tickHz = 1; picked.walk.turn.smoothDegreesPerSecond = 1;
    expect(c.clock.tickHz).toBe(real.clock.tickHz); expect(c.walk.turn.smoothDegreesPerSecond).toBe(real.walk.turn.smoothDegreesPerSecond);
  });
  it('fails, naming the key, when a listed key is missing', () => {
    const c = copy(); delete c.clock.tickHz; delete c.film;
    expect(() => pickConfig(c)).toThrow(/clock\.tickHz: missing key[\s\S]*film\.fps: missing key/);
  });
  it('fails when a listed key is a whole object or a list, which could bring unlisted sub-keys along', () => {
    expect(() => pickConfig(real, ['clock'])).toThrow(/clock: is not one plain value/);
    expect(() => pickConfig(real, ['film.moments'])).toThrow(/film\.moments: is not one plain value/);
  });
  it('is what the page is handed by the build (virtual:dte-page-config, vite.config.ts)', () => {
    expect(loadConfigInPage()).toEqual(pickConfig(real));
  });
});

describe('the page reads no config key outside the list', () => {
  const files = (dir: string, out: string[] = []): string[] => {
    for (const n of readdirSync(dir).sort()) { const p = join(dir, n); if (statSync(p).isDirectory()) files(p, out); else if (/\.(ts|mts|mjs|js|tsx)$/.test(n)) out.push(p); }
    return out;
  };
  const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  /** config.a.b.c in code, as 'a.b.c'. */
  const reads = (text: string) => [...stripComments(text).matchAll(/\bconfig((?:\.[A-Za-z_$][\w$]*)+)/g)].map((m) => m[1].slice(1));
  /** Listed itself, or an object all of whose shipped sub-keys are listed, or something read off a listed value. */
  const covered = (path: string) => PAGE_CONFIG_KEYS.some((k) => k === path || k.startsWith(path + '.') || path.startsWith(k + '.'));
  // Not code of the page: the tests, the node validator (it reads the whole file) and the picker itself.
  const notThePage = (rel: string) => /\.test\.ts$/.test(rel) || /^core\/config-(rules|pick)\./.test(rel);

  it('finds the reads, and every one is covered by the list', () => {
    const found: string[] = []; let count = 0;
    for (const f of files(SRC)) {
      const rel = relative(SRC, f).split('\\').join('/');
      if (notThePage(rel)) continue;
      for (const path of reads(readFileSync(f, 'utf8'))) { count++; if (!covered(path)) found.push(`src/${rel}: config.${path}`); }
    }
    expect(count).toBeGreaterThan(20);
    expect(found).toEqual([]);
  });
  it('every listed key is read somewhere in the page', () => {
    const all = new Set<string>();
    for (const f of files(SRC)) { const rel = relative(SRC, f).split('\\').join('/'); if (!notThePage(rel)) for (const p of reads(readFileSync(f, 'utf8'))) all.add(p); }
    const unread = PAGE_CONFIG_KEYS.filter((k) => ![...all].some((p) => p === k || k.startsWith(p + '.')));
    expect(unread).toEqual([]);
  });
  it('the check itself sees a read of an unlisted key', () => {
    expect(reads('const a = this.config.hold.liftedWords; // config.seed in a comment')).toEqual(['hold.liftedWords']);
    expect(covered('hold.liftedWords')).toBe(false); expect(covered('walk.stepLengthM')).toBe(false); expect(covered('manager')).toBe(false);
    expect(covered('clock')).toBe(true); expect(covered('formats.preview')).toBe(true); expect(covered('film.fps')).toBe(true);
  });
});
