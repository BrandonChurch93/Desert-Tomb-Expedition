// One source for the line of the dig camp's cliff face (Ruling 538qd item 3d, lead, Dec 22, 2026): "one source for
// the face line. `colliders.ts` reads it from your `campSandEdge.ts` in place of its private copy ... with a test
// that fails if the two ever differ".
//
// world/layout.json turns the camp 35 degrees, so its cliff face, with the canyon gap in it, does not run along one
// z. Three things go by that line: the keeping of the walker on the camp's sand (src/world/camp/campSandEdge.ts),
// the area a place is in (`areaIdAtPosition`, src/scenes/colliders.ts) and "back in the camp" in the walk's states
// (src/walk/live-states.ts). colliders.ts worked the line out a second time for itself from the same slab of the
// layout; the two gave the same answer, and nothing held them to it.
//
// Everything here is the layout's numbers and the three files' own text. No picture is opened. Not a headset.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { areaIdAtPosition } from '../../scenes/colliders';
import * as edge from './campSandEdge';
import { CAMP_SAND_HALF_ALONG_M, CAMP_SAND_HALF_OUT_M, campSandLocal, campSandWorld } from './campSandEdge';

const say = (line: string): void => console.log(`FACELINE ${line}`);
/** A source file as it is run: its comments taken out. */
const code = (fromHere: string): string =>
  readFileSync(resolve(__dirname, fromHere), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
const COLLIDERS = '../../scenes/colliders.ts';
const LIVE_STATES = '../../walk/live-states.ts';
const SAND_EDGE = 'campSandEdge.ts';

/** The line as this file's own arithmetic has it: at or in front of the near side of the camp's sand. */
const inFrontOfFace = (x: number, z: number): boolean => campSandLocal(x, z)[1] >= -CAMP_SAND_HALF_OUT_M;
/** The z of the canyon gap in the layout: above it every place is the camp's, whatever the line says. */
const GAP_Z = 28.553;
/** The area of a place between the gap's z and the tomb's door, as the line alone gives it. */
const areaByLine = (x: number, z: number): string => (z > GAP_Z || inFrontOfFace(x, z) ? '1' : '2');
const oneSource = (edge as unknown as Record<string, unknown>).onCampSideOfCliffFace as
  | ((x: number, z: number) => boolean)
  | undefined;

describe('the line of the dig camp\'s cliff face has one source', () => {
  it('src/world/camp/campSandEdge.ts gives the line as one function, the side its own keeping of the walker goes by', () => {
    expect(typeof oneSource).toBe('function');
    let asked = 0, differ = 0;
    for (let z = -5; z <= 90; z += 0.25) for (let x = -40; x <= 80; x += 0.25) {
      asked++;
      if (oneSource!(x, z) !== inFrontOfFace(x, z)) differ++;
    }
    // on the line itself, and a hair to either side of it, along the whole of the slab
    for (let along = -CAMP_SAND_HALF_ALONG_M; along <= CAMP_SAND_HALF_ALONG_M; along += 0.05) {
      for (const offM of [-1e-6, 0, 1e-6]) {
        const [x, z] = campSandWorld(along, -CAMP_SAND_HALF_OUT_M + offM);
        asked++;
        if (oneSource!(x, z) !== inFrontOfFace(x, z)) differ++;
      }
    }
    expect(differ).toBe(0);
    say(`campSandEdge.ts onCampSideOfCliffFace: ${asked} places asked, ${differ} differ from the slab's own frame`);
  });

  it('src/scenes/colliders.ts reads the line from campSandEdge.ts and keeps no copy of its own', () => {
    const source = code(COLLIDERS);
    expect(source).toMatch(/import \{[^}]*\bonCampSideOfCliffFace\b[^}]*\} from '\.\.\/world\/camp\/campSandEdge'/);
    expect(source).toMatch(/onCampSideOfCliffFace\(x, z\) \? '1' : '2'/);
    // no second working-out of the line: no function of that name made here, and the camp's sand slab not looked up
    expect(source).not.toMatch(/function onCampSideOfCliffFace\b/);
    expect(source).not.toMatch(/Open sand/);
    expect(source).not.toMatch(/CAMP_FACE_|CAMP_SAND_SLAB/);
  });

  it('src/world/camp/campSandEdge.ts does not read colliders.ts back: the two files make no ring', () => {
    const source = code(SAND_EDGE);
    expect(source).not.toMatch(/scenes\/colliders/);
    expect(source).toMatch(/from '\.\.\/\.\.\/\.\.\/world\/layout\.json'/);
  });

  it('src/walk/live-states.ts reads the same file for "back in the camp" and looks up no slab of its own', () => {
    const source = code(LIVE_STATES);
    expect(source).toMatch(/import \{[^}]*\} from '\.\.\/world\/camp\/campSandEdge'/);
    expect(source).not.toMatch(/Open sand|turn_y_deg|layout\.json/);
  });

  it('the area of a place and the line agree at every place between the gap\'s z and the tomb\'s door, and on the line itself', () => {
    let asked = 0, differ = 0, camp = 0, canyon = 0;
    const first: string[] = [];
    const ask = (x: number, z: number): void => {
      asked++;
      const area = areaIdAtPosition(x, z), byLine = areaByLine(x, z);
      if (area === '1') camp++; else canyon++;
      if (area !== byLine) {
        differ++;
        if (first.length < 5) first.push(`[${x.toFixed(3)}, ${z.toFixed(3)}] area ${area}, by the line ${byLine}`);
      }
    };
    // z from just over the tomb's door (0) to over the gap's z, on a 0.05 m grid, far wider than the camp
    for (let iz = 1; iz <= 700; iz++) for (let ix = -1200; ix <= 2000; ix++) ask(ix * 0.05, iz * 0.05);
    const grid = asked;
    // on the line itself and a hair to either side of it, where the two would part first
    let onLine = 0;
    for (let along = -CAMP_SAND_HALF_ALONG_M; along <= CAMP_SAND_HALF_ALONG_M; along += 0.01) {
      for (const offM of [-1e-3, -1e-6, -1e-9, 0, 1e-9, 1e-6, 1e-3]) {
        const [x, z] = campSandWorld(along, -CAMP_SAND_HALF_OUT_M + offM);
        if (z <= 0) continue;
        onLine++;
        ask(x, z);
      }
    }
    expect(first).toEqual([]);
    expect(differ).toBe(0);
    expect(camp).toBeGreaterThan(0);
    expect(canyon).toBeGreaterThan(0);
    say(`area id against the line: ${grid} places on a 0.05 m grid (x -60..100, z 0.05..35) and ${onLine} on the line or within 1 mm of it; ${camp} read the camp, ${canyon} the canyon; ${differ} differ`);
  });
});
