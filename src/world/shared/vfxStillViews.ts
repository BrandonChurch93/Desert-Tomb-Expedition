// Still views for looking at the rooms' fire, dust and webs: each one is the layout's own camera for that room
// (world/layout.json, pictures P03 to P07), with the room's fires lit. No light value is changed here.

export interface VfxStillView {
  readonly areaId: string;
  readonly picture: string;
  readonly p: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
  readonly vfovDeg: number;
}

export const VFX_STILL_VIEWS = {
  'vfx.ramp': { areaId: '3', picture: 'P03', p: [-0.095, 1.691, -1.645], lookAt: [0.681, -0.39, -11.395], vfovDeg: 45.83 },
  'vfx.pillars': { areaId: '4', picture: 'P04', p: [-0.003, -2.114, -27.067], lookAt: [0.016, -1.109, -37.017], vfovDeg: 53.27 },
  'vfx.treasury': { areaId: '4a', picture: 'P05', p: [6.0, -2.124, -38.004], lookAt: [13.868, -2.733, -44.146], vfovDeg: 50.0 },
  'vfx.bridge': { areaId: '5', picture: 'P06', p: [0.023, -1.817, -50.4], lookAt: [0.006, -2.762, -60.355], vfovDeg: 29.42 },
  'vfx.keyroom': { areaId: '6', picture: 'P07', p: [-0.081, -1.973, -65.749], lookAt: [-2.651, -2.565, -75.395], vfovDeg: 48.59 },
} as const satisfies Record<string, VfxStillView>;

export type VfxStillViewName = keyof typeof VFX_STILL_VIEWS;

export function isVfxStillView(view: string): view is VfxStillViewName {
  return Object.prototype.hasOwnProperty.call(VFX_STILL_VIEWS, view);
}
