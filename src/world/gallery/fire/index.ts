// Single entry point for Area 7 (Gallery of Kings) procedural flames and lit air.
// Keeps src/world/gallery/index.ts to one minimal hook with zero edits to lighting.ts or config/look.json.

import * as THREE from 'three';
import { GALLERY_TORCHES } from '../spec';
import { TORCH_CATCH_TICKS, type TorchFireState } from './flicker';
import { createGalleryTorchFires, type GalleryTorchFiresRig } from './torchFire';

export { evaluateGalleryTorchFire, hash01, TORCH_CATCH_TICKS, type TorchFireState } from './flicker';
export { createGalleryTorchFires, type GalleryTorchFiresRig } from './torchFire';

export interface GalleryFireAndAirRig {
  readonly group: THREE.Group;
  readonly fires: GalleryTorchFiresRig;
  /** Updates all flames, sparks, smoke, heat haze, soot, and synced torch lights for (litFlags, timeS). */
  readonly update: (litFlags: readonly boolean[], timeS: number) => readonly TorchFireState[];
  readonly dispose: () => void;
}

/**
 * Creates the gallery-wide fire & lit-air rig and tracks deterministic per-torch ignition ticks
 * so any torch transitioning from unlit -> lit catches smoothly over TORCH_CATCH_TICKS and stays lit.
 */
export function createGalleryFireAndAir(
  seed: number,
  torchLights: readonly THREE.PointLight[],
  initialLitFlags?: readonly boolean[],
): GalleryFireAndAirRig {
  const group = new THREE.Group();
  group.name = 'gallery_fire_and_air';

  const fires = createGalleryTorchFires(seed, torchLights);
  group.add(fires.group);

  // Per-torch ignition tracking: torches initially lit at tick 0 start steady-lit (-TORCH_CATCH_TICKS).
  // Any torch transitioning false -> true at tick T records litSinceTicks[i] = T and catches over 0.70 s.
  const prevLit: boolean[] = GALLERY_TORCHES.map((_, i) => Boolean(initialLitFlags?.[i]));
  const litSinceTicks: number[] = GALLERY_TORCHES.map((_, i) =>
    initialLitFlags?.[i] ? -TORCH_CATCH_TICKS : 0,
  );
  let lastTick = -1;

  const update = (litFlags: readonly boolean[], timeS: number): readonly TorchFireState[] => {
    const tick = Math.round(timeS * 60);

    // At tick === 0 (static stills or clip start), any lit torch starts steady-state lit;
    // ignition catch-up triggers when a torch transitions unlit -> lit at tick > 0.
    if (tick <= 0) {
      for (let i = 0; i < GALLERY_TORCHES.length; i++) {
        const lit = Boolean(litFlags[i]);
        prevLit[i] = lit;
        litSinceTicks[i] = lit ? -TORCH_CATCH_TICKS : 0;
      }
    } else {
      for (let i = 0; i < GALLERY_TORCHES.length; i++) {
        const lit = Boolean(litFlags[i]);
        if (lit && !prevLit[i]) {
          // Torch just caught fire!
          litSinceTicks[i] = tick;
        } else if (!lit && prevLit[i]) {
          litSinceTicks[i] = tick;
        }
        prevLit[i] = lit;
      }
    }
    lastTick = tick;

    return fires.update(litFlags, tick, litSinceTicks);
  };

  return {
    group,
    fires,
    update,
    dispose: () => {
      fires.dispose();
    },
  };
}
