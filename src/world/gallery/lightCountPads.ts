import * as THREE from 'three';

// The Gallery's point-light count, held in steps.
//
// Every material the page draws is compiled for the NUMBER of point lights that are on. When that number changes,
// each material is compiled again the next time it is drawn; and the hall redraws its room capture (six faces, about
// 870 draws) on the very frame a torch is lit, so one frame compiled about a hundred shader programs (walk frame
// f0435: 33 s on the software renderer, when wall torches 6 and 15 took the count from 23 to 25).
//
// The Gallery has 20 point lights of its own: 16 wall-torch lights and 4 fill lights. Their own `.visible` is left
// exactly as the torch and fill code sets it. Beside them stand pads: point lights of no colour and no strength that
// light nothing. As many pads are on as it takes to bring the Gallery's count up to the next step:
//
//   none of the Gallery's lights on  ->  0   (the unlit hall, and every room before it, pays nothing)
//   1 to 12 on                       -> 12   (the 4 fills and up to 8 torches: all the walk ever lights)
//   13 to 20 on                      -> 20
//
// So the count changes when the first torch is lit and once more at the ninth, and at no other time. A pad's
// `.visible` is not set by anyone: it is read from the lights each time the renderer asks, so pads and lights can
// never be out of step, not even for one draw.

/** The steps the Gallery's point-light count is held at (0 when none is on). */
export const GALLERY_LIGHT_COUNT_STEPS: readonly number[] = [12, 20];

/** The most pads that are ever on at once: one light on, held at the first step. */
export const GALLERY_LIGHT_PAD_COUNT = GALLERY_LIGHT_COUNT_STEPS[0]! - 1;

/** The count the Gallery's point lights are held at when `on` of them are on. */
export function galleryLightCountStep(on: number): number {
  if (on <= 0) return 0;
  for (const step of GALLERY_LIGHT_COUNT_STEPS) if (on <= step) return step;
  return on;
}

export interface GalleryLightCountPads {
  /** The pads: add them to the Gallery's group. */
  readonly pads: readonly THREE.PointLight[];
  /** Names more lights to count (the hall's fill lights, when the hall is in). */
  track(lights: readonly THREE.PointLight[]): void;
  /** How many of the tracked lights are on, as the renderer would count them below `root`. */
  lightsOn(): number;
}

/**
 * Pads for the Gallery's point lights. `root` is the Gallery's group: a light counts as on when it and every object
 * between it and `root` is visible (whether `root` itself is shown is the same for lights and pads alike).
 */
export function createGalleryLightCountPads(root: THREE.Object3D, lights: readonly THREE.PointLight[]): GalleryLightCountPads {
  const tracked: THREE.PointLight[] = [...lights];
  const isOn = (light: THREE.Object3D): boolean => {
    for (let o: THREE.Object3D | null = light; o && o !== root; o = o.parent) if (!o.visible) return false;
    return true;
  };
  const lightsOn = (): number => {
    let on = 0;
    for (const light of tracked) if (isOn(light)) on += 1;
    return on;
  };
  const pads: THREE.PointLight[] = [];
  for (let i = 0; i < GALLERY_LIGHT_PAD_COUNT; i++) {
    const pad = new THREE.PointLight(0x000000, 0, 1, 2);
    pad.name = `gallery_point_light_pad_${i + 1}`;
    pad.castShadow = false;
    pad.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'light_count_pad' };
    Object.defineProperty(pad, 'visible', {
      configurable: true,
      enumerable: true,
      get: (): boolean => {
        const on = lightsOn();
        return i < galleryLightCountStep(on) - on;
      },
      // Three sets `.visible` when an object is made or copied; a pad's is read from the lights, so nothing is kept.
      set: (): void => {},
    });
    pads.push(pad);
  }
  return {
    pads,
    track: (more) => {
      for (const light of more) if (!tracked.includes(light)) tracked.push(light);
    },
    lightsOn,
  };
}
