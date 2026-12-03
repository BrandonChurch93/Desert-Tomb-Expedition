// The browser's entry to the config. The page never imports config/showcase.json itself: it carries only the keys
// its code reads, picked from the explicit list in src/core/config-pick.mjs when the page is built (vite.config.ts,
// pageConfig). The whole file is checked in node, by the one validator (src/core/config-rules.mjs), before it is
// picked: at the start of every helper and of the build with the disk checks (tools/lib/config.mjs), and again
// where the picked copy is made. A config that fails stops the build, naming the key; no page is made from it.
import picked from 'virtual:dte-page-config';

export function loadConfigInPage(): any {
  return picked;
}
