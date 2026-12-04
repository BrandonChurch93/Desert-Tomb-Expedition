// Single entry point for Area 7 (Gallery of Kings) procedural flames and lit air.
// Keeps src/world/gallery/index.ts to one minimal hook with zero edits to lighting.ts or config/look.json.

import * as THREE from 'three';
import { GALLERY_TORCHES } from '../spec';
import { TORCH_CATCH_TICKS, type TorchFireState } from './flicker';
import { createGalleryLitAir, type GalleryLitAirRig } from './litAir';
import { createGalleryTorchFires, type GalleryTorchFiresRig } from './torchFire';

export { evaluateGalleryTorchFire, hash01, TORCH_CATCH_TICKS, type TorchFireState } from './flicker';
export { createGalleryLitAir, type GalleryLitAirRig } from './litAir';
export { createGalleryTorchFires, type GalleryTorchFiresRig } from './torchFire';
export { createGalleryScatter, GALLERY_SCATTER, type GalleryScatterRig } from './scatter';

export interface GalleryFireAndAirRig {
  readonly group: THREE.Group;
  readonly fires: GalleryTorchFiresRig;
  readonly air: GalleryLitAirRig;
  /** Updates all flames, sparks, smoke, heat haze, soot, lit-air fans, dust motes, rolling dust, and synced torch lights. */
  readonly update: (litFlags: readonly boolean[], timeS: number) => readonly TorchFireState[];
  /** Passes the tier to the lit air ('rough' is the live tier). */
  readonly setTier: (tier: string) => void;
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
  const air = createGalleryLitAir(seed);
  group.add(fires.group);
  group.add(air.group);

  // Per-torch ignition tracking: torches initially lit at tick <= 0 start steady-lit (-TORCH_CATCH_TICKS).
  // Any torch transitioning false -> true at tick > 0 records litSinceTicks[i] = tick and catches over 0.70 s.
  const prevLit: boolean[] = GALLERY_TORCHES.map((_, i) => Boolean(initialLitFlags?.[i]));
  const litSinceTicks: number[] = GALLERY_TORCHES.map((_, i) =>
    initialLitFlags?.[i] ? -TORCH_CATCH_TICKS : 0,
  );

  // Round 20: the catch is played only while frames follow one another (a run draws every frame, a tick or two
  // apart). A frame drawn by itself, or after a jump, cannot tell when a torch was lit: there every lit torch burns
  // steadily. Before this the catch began at the first DRAWN frame that saw a torch lit, so the same frame came out
  // dark when drawn alone and burning when drawn after an earlier frame (the escape walk's frame 720).
  let lastTick = -1;
  const FOLLOWS_WITHIN_TICKS = 4;

  const update = (litFlags: readonly boolean[], timeS: number): readonly TorchFireState[] => {
    const tick = Math.round(timeS * 60);
    const follows = tick >= lastTick && tick - lastTick <= FOLLOWS_WITHIN_TICKS;
    lastTick = tick;

    if (tick <= 0) {
      for (let i = 0; i < GALLERY_TORCHES.length; i++) {
        const lit = Boolean(litFlags[i]);
        prevLit[i] = lit;
        litSinceTicks[i] = lit ? -TORCH_CATCH_TICKS : 0;
      }
    } else {
      for (let i = 0; i < GALLERY_TORCHES.length; i++) {
        const lit = Boolean(litFlags[i]);
        if (!follows) {
          litSinceTicks[i] = lit ? tick - TORCH_CATCH_TICKS : tick;
        } else if (lit && !prevLit[i]) {
          litSinceTicks[i] = tick;
        } else if (!lit && prevLit[i]) {
          litSinceTicks[i] = tick;
        }
        prevLit[i] = lit;
      }
    }

    const states = fires.update(litFlags, tick, litSinceTicks);
    air.update(states, tick);
    return states;
  };

  return {
    group,
    fires,
    air,
    update,
    setTier: air.setTier,
    dispose: () => {
      fires.dispose();
      air.dispose();
    },
  };
}
