// The browser's entry to the config. The page never imports config/showcase.json itself: it carries only the keys
// its code reads, picked from the explicit list in src/core/config-pick.mjs when the page is built (vite.config.ts,
// pageConfig). The whole file is checked in node, by the one validator (src/core/config-rules.mjs), before it is
// picked: at the start of every helper and of the build with the disk checks (tools/lib/config.mjs), and again
// where the picked copy is made. A config that fails stops the build, naming the key; no page is made from it.
// The page does not check the whole file. It reads its own copy strictly: every key of the list must be there as one
// plain value and nothing else may be there, and a read of a key the copy does not carry throws, naming the key,
// where it would otherwise give undefined.
import picked from 'virtual:dte-page-config';
import { PAGE_CONFIG_KEYS, leafPaths } from './config-pick.mjs';

const PASSED_ON = new Set(['toJSON', 'then', 'constructor']); // asked for by the language itself, never config keys

function strict(node: Record<string, any>, path: string): any {
  const copy: Record<string, any> = {};
  for (const [k, v] of Object.entries(node)) copy[k] = v !== null && typeof v === 'object' ? strict(v, `${path}${k}.`) : v;
  return new Proxy(Object.freeze(copy), {
    get(target, key, receiver) {
      if (typeof key === 'symbol' || PASSED_ON.has(key)) return Reflect.get(target, key, receiver);
      if (!Object.prototype.hasOwnProperty.call(target, key)) {
        throw new Error(`config key ${path}${key} is not in the page's copy of the config; a page that reads it lists it in src/core/config-pick.mjs`);
      }
      return target[key];
    },
  });
}

/** The page's copy as it is read: checked against the list, frozen, and strict about keys it does not carry. */
export function strictPageConfig(copy: Record<string, any>, keys: string[] = PAGE_CONFIG_KEYS): any {
  const have = new Set(leafPaths(copy));
  const missing = keys.filter((k) => !have.has(k));
  const extra = [...have].filter((k) => !keys.includes(k));
  if (missing.length || extra.length) {
    throw new Error(`the page's copy of the config is not the listed keys (src/core/config-pick.mjs):`
      + missing.map((k) => `\n  - ${k}: missing`).join('') + extra.map((k) => `\n  - ${k}: not on the list`).join(''));
  }
  return strict(copy, '');
}

export function loadConfigInPage(): any {
  return strictPageConfig(picked);
}
