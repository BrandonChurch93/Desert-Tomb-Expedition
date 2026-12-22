// The quiet re-ask on the Blade Bridge for the fire bowls' flame picture and the made dust mote (Ruling 538mt).
// The re-ask itself (its waits, its end) is checked in ../pillars/quietReAsk.test.ts; the bridge's loaders read
// their files only in a browser, so the hook is checked here from the source and the live page is read by
// tools/bridge-quiet-reask.mjs. No picture is opened.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const index = readFileSync(resolve(__dirname, 'index.ts'), 'utf8');
const count = (text: string): number => index.split(text).length - 1;

describe('Blade Bridge: quiet re-ask for the flame picture and the made dust mote', () => {
  it('each loader is called in one place, the ask that can be made again', () => {
    expect(count('loadBridgeBraziersFlamesAsset(')).toBe(1);
    expect(count('loadBridgeDustMotesAsset(')).toBe(1);
    expect(index).toMatch(/const braziersFlamesOnce = async \(\): Promise<boolean> => \{\s+const made = await loadBridgeBraziersFlamesAsset\(/);
    expect(index).toMatch(/const dustMotesOnce = async \(\): Promise<boolean> => \{\s+const made = await loadBridgeDustMotesAsset\(/);
  });

  it('the first ask is part of the room\'s loading, and only a failed one is asked again', () => {
    expect(count('braziersFlamesOnce(),')).toBe(1);
    expect(count('dustMotesOnce(),')).toBe(1);
    expect(count('if (!braziersFlames) quietReAsk(braziersFlamesOnce, () => disposed);')).toBe(1);
    expect(count('if (!dustMotesMade) quietReAsk(dustMotesOnce, () => disposed);')).toBe(1);
    expect(count('quietReAsk(')).toBe(2);
  });

  it('what a loaded part made is handed to the room to dispose of, on the first ask and on a later one', () => {
    for (const name of ['braziersFlamesOnce', 'dustMotesOnce']) {
      const from = index.indexOf(`const ${name} = async`);
      const body = index.slice(from, index.indexOf('};', from));
      expect(body).toContain('if (made) for (const d of made.disposables) extraDisposables.push(d);');
      expect(body).toContain('return made !== null;');
    }
  });
});
