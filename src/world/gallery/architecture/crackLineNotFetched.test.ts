// Guard: the hall does not fetch the made crack line (ceiling_crack.glb and its three maps) while the opening with
// depth is drawn at the crack's place. It used to be fetched, built and then hidden on every load: a download and
// memory for a model that was never on screen.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { archPartsFetched } from './loader';
import { GALLERY_BUILT_ASSETS } from '../assetManifest';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');
const placement = JSON.parse(
  readFileSync(resolve(REPO_ROOT, 'public/assets/gallery/architecture/placement.json'), 'utf8'),
) as { parts: Record<string, { glb: string }>; placements: { part: string; position: number[] }[] };
const loaderSource = readFileSync(resolve(HERE, 'loader.ts'), 'utf8');
const partNames = [...new Set(placement.placements.map((p) => p.part))];

describe('the made crack line is not fetched while the opening is drawn in its place', () => {
  it('leaves the crack line out of the parts fetched, and nothing else, in the placement file order', () => {
    expect(partNames).toContain('ceiling_crack');
    const fetched = archPartsFetched(partNames, true);
    expect(fetched).not.toContain('ceiling_crack');
    expect(fetched).toEqual(partNames.filter((name) => name !== 'ceiling_crack'));
  });

  it('would fetch it again if the opening were not drawn', () => {
    expect(archPartsFetched(partNames, false)).toEqual(partNames);
  });

  it('builds the parts it fetches from that list, and no longer hides a built crack line', () => {
    expect(loaderSource).toMatch(/archPartsFetched\(\[\.\.\.byPart\.keys\(\)\], opening !== null\)/);
    expect(loaderSource).toMatch(/\.filter\(\(\[partName\]\) => partsFetched\.has\(partName\)\)/);
    expect(loaderSource).not.toMatch(/partName === 'ceiling_crack' && opening\) mesh\.visible = false/);
  });

  it('still hangs the opening from the place the placement file gives the crack', () => {
    const crack = placement.placements.filter((p) => p.part === 'ceiling_crack');
    expect(crack).toHaveLength(1);
    expect(crack[0]!.position).toHaveLength(3);
    expect(loaderSource).toMatch(/placement\.placements\.find\(\(p\) => p\.part === 'ceiling_crack'\)/);
  });

  it('does not list the crack line files among the files the page loads', () => {
    const listed = Object.values(GALLERY_BUILT_ASSETS).flat();
    for (const file of listed) expect(file).not.toMatch(/ceiling_crack/);
  });
});
