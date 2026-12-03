// The page reads its copy of the config strictly (src/core/config.ts): the listed keys, nothing else, and no silent undefined.
import { describe, expect, it } from 'vitest';
import { loadConfigInPage, strictPageConfig } from './config';
import { PAGE_CONFIG_KEYS } from './config-pick.mjs';

describe('the page reads its copy of the config strictly', () => {
  it('reads every listed key of the built copy as one plain value', () => {
    const config = loadConfigInPage();
    for (const key of PAGE_CONFIG_KEYS) {
      const value = key.split('.').reduce((from: any, part: string) => from[part], config);
      expect(['number', 'string', 'boolean']).toContain(typeof value);
    }
  });
  it('throws, naming the key, on a read of a key the copy does not carry', () => {
    const config = loadConfigInPage();
    expect(() => config.manager).toThrow(/config key manager is not in the page's copy/);
    expect(() => config.walk.jumpHeightM).toThrow(/config key walk\.jumpHeightM is not in the page's copy/);
  });
  it('fails on a copy that lacks a listed key or carries one that is not listed', () => {
    expect(() => strictPageConfig({ a: 1 }, ['a', 'b.c'])).toThrow(/b\.c: missing/);
    expect(() => strictPageConfig({ a: 1, b: { c: 2, d: 3 } }, ['a', 'b.c'])).toThrow(/b\.d: not on the list/);
  });
  it('is frozen, and can be spread and written out', () => {
    const config = strictPageConfig({ a: 1, b: { c: 2 } }, ['a', 'b.c']);
    expect({ ...config.b }).toEqual({ c: 2 });
    expect(JSON.parse(JSON.stringify(config))).toEqual({ a: 1, b: { c: 2 } });
    expect(() => { config.a = 5; }).toThrow();
    expect(() => { config.b.c = 5; }).toThrow();
  });
});
