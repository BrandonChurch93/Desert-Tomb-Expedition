// Task 87: fitted walk-path cameras for every walk-place key picture in config/showcase.json
// that had no fitted view in src/core/fitViews.test.ts (S06/S07/S09 already had bridge.fit,
// keyroom.fit, and scorpion.fit).
// Every camera position lies strictly on a segment of the walker's path in world/layout.json
// at the walker's eye height (floorY + 1.65 m).

export interface WalkFitCameraSpec {
  readonly key: string;
  readonly view: WalkFitViewName;
  readonly areaId: string;
  readonly p: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
  readonly vfovDeg: number;
}

export type WalkFitViewName =
  | 'camp.fit'
  | 'front.fit'
  | 'ramp.fit'
  | 'pillars.fit'
  | 'treasury.fit'
  | 'gallery.s08.fit'
  | 'gallery.look.fit'
  | 'burial.fit'
  | 'mask.fit'
  | 'escape.s12.fit'
  | 'escape.s13a.fit'
  | 'escape.s13b.fit';

export const WALK_FIT_CAMERAS: Readonly<Record<WalkFitViewName, WalkFitCameraSpec>> = {
  'camp.fit': {
    key: 'S01',
    view: 'camp.fit',
    areaId: '1',
    p: [25.556, 0.45, 55.011],
    lookAt: [18.864, -1.329, 47.99],
    vfovDeg: 50.56,
  },
  'front.fit': {
    key: 'S02',
    view: 'front.fit',
    areaId: '2',
    p: [0.0, 0.45, 16.882],
    lookAt: [-0.136, 0.585, 6.885],
    vfovDeg: 32.71,
  },
  'ramp.fit': {
    key: 'S03',
    view: 'ramp.fit',
    areaId: '3',
    p: [0.332, 1.444, -1.645],
    lookAt: [0.681, -0.39, -11.395],
    vfovDeg: 45.83,
  },
  'pillars.fit': {
    key: 'S04',
    view: 'pillars.fit',
    areaId: '4',
    p: [0.0, -1.85, -28.0],
    lookAt: [0.016, -1.109, -37.017],
    vfovDeg: 56.65,
  },
  'treasury.fit': {
    key: 'S05',
    view: 'treasury.fit',
    areaId: '4a',
    p: [5.85, -1.85, -39.798],
    lookAt: [9.8, -2.55, -40.5],
    vfovDeg: 54.0,
  },
  'gallery.s08.fit': {
    key: 'S08',
    view: 'gallery.s08.fit',
    areaId: '7',
    p: [0.0, -1.85, -71.0],
    lookAt: [0.0, -1.542, -80.307],
    vfovDeg: 61.12,
  },
  'gallery.look.fit': {
    key: 'LOOK',
    view: 'gallery.look.fit',
    areaId: '7',
    p: [0.0, -1.85, -71.277],
    lookAt: [0.0, -0.918, -81.217],
    vfovDeg: 61.84,
  },
  'burial.fit': {
    key: 'S10',
    view: 'burial.fit',
    areaId: '8',
    p: [0.0, -1.85, -104.5],
    lookAt: [0.0, -2.2, -112.5],
    vfovDeg: 51.95,
  },
  'mask.fit': {
    key: 'S11',
    view: 'mask.fit',
    areaId: '8',
    p: [-1.312, -1.35, -111.125],
    lookAt: [0.0, -2.475, -111.188],
    vfovDeg: 32.0,
  },
  'escape.s12.fit': {
    key: 'S12',
    view: 'escape.s12.fit',
    areaId: '9',
    p: [0.0, -1.85, -104.5],
    lookAt: [0.0, -1.542, -95.393],
    vfovDeg: 62.22,
  },
  'escape.s13a.fit': {
    key: 'S13',
    view: 'escape.s13a.fit',
    areaId: '9',
    p: [0.043, 0.45, 16.882],
    lookAt: [-0.108, 0.571, 6.986],
    vfovDeg: 32.45,
  },
  'escape.s13b.fit': {
    key: 'S13b',
    view: 'escape.s13b.fit',
    areaId: '9',
    p: [1.147, 0.45, 23.638],
    lookAt: [7.055, 0.545, 31.706],
    vfovDeg: 23.21,
  },
};

export function isWalkFitView(view: string): view is WalkFitViewName {
  return view in WALK_FIT_CAMERAS;
}
