// The feet of the dig camp's dunes, as a table (Ruling 538ov, Dec 22, 2026: "The walker stops at the dune feet and
// stays on level sand").
//
// The drawn sand is public/assets/camp/camp_sand_dunes.glb, mended by the camp loader
// (`healCampCanyonApproachSandCrease`) to 69 x 61 points on the grid of the layout's sand slab: 68 cells along the
// cliff and 60 out from it. A cell is level when its four corners stand no more than `CAMP_DUNE_FEET_LEVEL_M` over
// the floor; the model is flat between its points, so nowhere in a level cell does the sand stand higher. The table
// holds the level cells that are joined to the walk's start, row by row out from the cliff face.
//
// The browser cannot read the model before the first step, so the table is written out here.
// src/world/camp/campSandEdge.test.ts works it out again from the model and fails, printing the model's rows, if
// the two differ: a changed model needs the rows it prints.

/** How far the drawn sand may stand over the floor where he walks, in metres (the ruling's number). */
export const CAMP_DUNE_FEET_LEVEL_M = 0.05;
/** The cells of the mended model along the cliff and out from it. */
export const CAMP_DUNE_GRID_CELLS_ALONG = 68;
export const CAMP_DUNE_GRID_CELLS_OUT = 60;

/**
 * Row by row out from the cliff face (row 0 lies against it): [the first level cell along the cliff, one past the
 * last]. Each row is one run. The rows past the last hold no level cell joined to the start.
 */
export const CAMP_DUNE_FEET_ROWS: readonly (readonly [number, number])[] = [
  [31, 38], [31, 38], [31, 38], [31, 37], [31, 37], [31, 37], [31, 37], [31, 37],
  [31, 37], [31, 37], [31, 37], [31, 37], [31, 37], [31, 37], [31, 37], [31, 37],
  [31, 37], [31, 37], [31, 37], [31, 37], [31, 37], [31, 38], [31, 38], [31, 38],
  [30, 38], [30, 38], [28, 39], [28, 39], [26, 40], [24, 40], [23, 40], [22, 40],
  [22, 40], [20, 40], [20, 40], [20, 40], [18, 40], [18, 39], [18, 38], [17, 38],
  [16, 37], [15, 36], [14, 35], [14, 34], [14, 33], [14, 32], [20, 28], [24, 27],
];
