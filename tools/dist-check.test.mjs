// npm run dist-check: what it finds in a made-up dist/ (the real one is read by the command itself, after a build).
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FORBIDDEN, ALLOWED_HOSTS, hostOf, addressesIn, checkText, checkDist } from './dist-check.mjs';

function madeUp(files) {
  const dir = mkdtempSync(join(tmpdir(), 'dte-dist-check-'));
  mkdirSync(join(dir, 'assets'));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body);
  return dir;
}

describe('dist-check', () => {
  it('names the six strings it must not find', () => {
    expect(FORBIDDEN).toEqual(['perplexity.ai', 'liftedWords', 'capWords', 'approvedWords', 'e3024a60', 'api.elevenlabs.io']);
  });
  it('every allowed host has its kind, where it comes from and why', () => {
    for (const [host, a] of Object.entries(ALLOWED_HOSTS)) {
      expect(['name', 'named, never fetched']).toContain(a.kind);
      expect(a.from.length, host).toBeGreaterThan(2); expect(a.why.length, host).toBeGreaterThan(20);
    }
    expect(Object.keys(ALLOWED_HOSTS).length).toBeLessThan(12);
    for (const h of ['perplexity.ai', 'www.perplexity.ai', 'api.elevenlabs.io', 'elevenlabs.io', 'github.com']) expect(h in ALLOWED_HOSTS).toBe(false);
  });
  it('reads the host of an address', () => {
    expect(hostOf('https://Unpkg.com/three@0.185.0')).toBe('unpkg.com');
    expect(hostOf('http://www.w3.org/2000/svg')).toBe('www.w3.org');
    expect(hostOf('https://user:pw@example.com:8443/a?b#c')).toBe('example.com');
    expect(hostOf('http://[${s}]')).toBe('[${}]');
    expect(addressesIn('a "https://one.example/x" b (http://two.example) c').map((a) => a.host)).toEqual(['one.example', 'two.example']);
  });
  it('passes a clean dist', () => {
    const dir = madeUp({ 'index.html': '<html></html>', 'assets/a.js': 'const ns="http://www.w3.org/2000/svg";const d=`https://unpkg.com/three@0.1.0`;' });
    try {
      const r = checkDist(dir);
      expect(r.ok).toBe(true); expect(r.files).toBe(2); expect(r.forbidden).toEqual([]); expect(r.notAllowed).toEqual([]);
      expect(Object.keys(r.allowed).sort()).toEqual(['unpkg.com', 'www.w3.org']);
    } finally { rmSync(dir, { recursive: true }); }
  });
  it('fails on each forbidden string, naming the file', () => {
    for (const s of FORBIDDEN) {
      const dir = madeUp({ 'index.html': '<html></html>', 'assets/a.js': `const x={k:"before ${s} after"};` });
      try {
        const r = checkDist(dir);
        expect(r.ok, s).toBe(false);
        expect(r.forbidden.some((f) => f.file === 'assets/a.js' && f.string === s && f.count === 1 && f.around.includes(s)), s).toBe(true);
      } finally { rmSync(dir, { recursive: true }); }
    }
  });
  it('finds a forbidden string in a binary file too', () => {
    const dir = madeUp({ 'index.html': '<html></html>', 'assets/a.wasm': Buffer.concat([Buffer.from([0, 97, 115, 109, 0]), Buffer.from('capWords'), Buffer.from([0, 0])]) });
    try { const r = checkDist(dir); expect(r.binaryFiles).toBe(1); expect(r.ok).toBe(false); expect(r.forbidden[0].file).toBe('assets/a.wasm'); } finally { rmSync(dir, { recursive: true }); }
  });
  it('fails on an address whose host is not allowed, with the file, the host and the text around it', () => {
    const dir = madeUp({ 'index.html': '<html></html>', 'assets/a.js': 'const repo={url:"https://github.com/someone/something"};fetch("http://tracker.example:8080/p")' });
    try {
      const r = checkDist(dir);
      expect(r.ok).toBe(false);
      expect(r.notAllowed.map((n) => `${n.file} ${n.host}`)).toEqual(['assets/a.js github.com', 'assets/a.js tracker.example']);
      expect(r.notAllowed[0].around).toContain('url:"https://github.com/someone/something"');
      expect(r.notAllowed[0].around.length).toBeLessThan(110);
    } finally { rmSync(dir, { recursive: true }); }
  });
  it('a sub-domain of an allowed host is not allowed', () => {
    expect(checkText('x="https://evil.unpkg.com/a"').addresses[0].host).toBe('evil.unpkg.com');
    expect('evil.unpkg.com' in ALLOWED_HOSTS).toBe(false);
  });
});
