// Guard: the hall asks for every sheet of baked torch light as it loads, not for a sheet when one of its torches is
// first lit. Asked for late, a sheet came in after the frame that showed the flame, and that frame was drawn
// without the torch's light (the dark first frame at the far end of the hall in live play).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { archLightLayersWantedAtLoad, type ArchLightFile } from './loader';
import { GALLERY_TORCHES, LOOK_SAMPLE_TORCHES_LIT } from '../spec';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');
const light = JSON.parse(
  readFileSync(resolve(REPO_ROOT, 'public/assets/gallery/architecture/lightmaps/lightmaps.json'), 'utf8'),
) as ArchLightFile;
const loaderSource = readFileSync(resolve(HERE, 'loader.ts'), 'utf8');

const sheetsOf = (layerIndices: readonly number[]): string[] =>
  [...new Set(layerIndices.map((i) => light.layers[i]!.file))].sort();

describe('the hall asks for all of its light sheets as it loads', () => {
  it('wants every layer, so every sheet the light file names', () => {
    const wanted = archLightLayersWantedAtLoad(light.layers);
    expect(wanted).toEqual(light.layers.map((_, i) => i));
    const everySheet = [...new Set(light.layers.map((layer) => layer.file))].sort();
    expect(everySheet.length).toBeGreaterThan(0);
    expect(sheetsOf(wanted)).toEqual(everySheet);
  });

  it('wants the sheets of the torches that do not burn at the start as well', () => {
    // what the old rule asked for: only the layers of the torches lit as the hall loads
    const litAtStart = light.layers.map((_, i) => i).filter((i) => LOOK_SAMPLE_TORCHES_LIT[light.layers[i]!.torchIndex]);
    const lateSheets = sheetsOf(light.layers.map((_, i) => i)).filter((file) => !sheetsOf(litAtStart).includes(file));
    // the guard only means something while some sheet belongs to unlit torches alone
    expect(lateSheets.length).toBeGreaterThan(0);
    const wantedSheets = sheetsOf(archLightLayersWantedAtLoad(light.layers));
    for (const file of lateSheets) expect(wantedSheets).toContain(file);
  });

  it('names a torch that exists on every layer', () => {
    for (const layer of light.layers) {
      expect(layer.torchIndex).toBeGreaterThanOrEqual(0);
      expect(layer.torchIndex).toBeLessThan(GALLERY_TORCHES.length);
    }
  });

  it('the load waits for those layers and for no smaller choice', () => {
    expect(loaderSource).toContain('await Promise.all(archLightLayersWantedAtLoad(layers).map((i) => fetchLayer(i)));');
    expect(loaderSource).not.toMatch(/startLit\[[^\]]*\]\s*\?\s*fetchLayer/);
  });
});
