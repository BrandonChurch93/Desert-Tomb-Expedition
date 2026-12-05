// Deterministic procedural firelit-chamber reflection map for Area 5 (The blade bridge).
// Follows the gallery's gold & glazed-stone local reflection recipe (src/world/gallery/lighting.ts):
// gives metallic gold, bronze blades, and iron chains a warm firelit tomb environment to reflect
// instead of pitch black, while scaling strictly to 0 when the chamber's fires are unlit.

import * as THREE from 'three';

/**
 * Generates a deterministic equirectangular reflection texture encoding the firelit Blade Bridge:
 * - Warm golden-amber fire-bowl hotspots at low-to-mid elevation toward the far wall (-Z)
 * - Soft luminous dusty amber-gold air glow above the far gilded doorway (-Z, upper-mid)
 * - Warm sandstone wall bounce on left (-X) and right (+X)
 * - Deep dark chasm void straight down (-Y) and dark vaulted stone straight up (+Y)
 */
export function createBridgeEnvMap(): THREE.DataTexture {
  const width = 128;
  const height = 64;
  const data = new Uint8Array(width * height * 4);

  const clampByte = (v: number): number => {
    const c = v <= 0 ? 0 : v >= 1 ? 1 : v;
    return Math.round(Math.pow(c, 1 / 2.2) * 255);
  };

  for (let y = 0; y < height; y++) {
    // v = 0 at top (+Y), v = 1 at bottom (-Y)
    const v = (y + 0.5) / height;
    const phi = v * Math.PI; // 0 = +Y (up), PI = -Y (down)
    const sinPhi = Math.sin(phi);
    const dy = Math.cos(phi);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const theta = (u - 0.5) * Math.PI * 2; // 0 = +Z, +/-PI = -Z
      const dx = sinPhi * Math.sin(theta);
      const dz = sinPhi * Math.cos(theta);

      // Warm firelit sandstone chamber base so aged bronze & gold leaf never collapse to black
      const horizon = Math.exp(-dy * dy * 2.4);
      const upperFade = Math.max(0, 1.0 - Math.max(0, dy) * 0.72);
      const lowerChasm = dy < -0.25 ? Math.exp(-Math.pow((dy + 0.25) * 3.0, 2)) : 1.0;

      let r = 0.22 * horizon * lowerChasm + 0.09 * upperFade * lowerChasm;
      let g = 0.15 * horizon * lowerChasm + 0.06 * upperFade * lowerChasm;
      let b = 0.07 * horizon * lowerChasm + 0.03 * upperFade * lowerChasm;

      // Two far-ledge fire bowls (-Z, +/-X, slightly below horizon) — broad warm amber fire glow (no harsh white mirror spots)
      const dotLeftBowl = Math.max(0, dx * -0.46 + dy * -0.18 + dz * -0.87);
      const dotRightBowl = Math.max(0, dx * 0.46 + dy * -0.18 + dz * -0.87);
      const bowlGlow =
        Math.pow(dotLeftBowl, 4.5) * 0.85 +
        Math.pow(dotRightBowl, 4.5) * 0.85 +
        Math.pow(dotLeftBowl, 12.0) * 0.65 +
        Math.pow(dotRightBowl, 12.0) * 0.65;

      // Pale warm dusty shaft glow above the far gilded doorway (-Z, upper-mid)
      const dotFarGlow = Math.max(0, dy * 0.36 + dz * -0.93);
      const farGlow = Math.pow(dotFarGlow, 3.5) * 0.55;

      // Broad warm chamber bounce from +Z so front faces of bronze blades & pillars show rich aged bronze-gold (no white ball)
      const dotNearWarm = Math.max(0, dz * 0.92 + dy * -0.10);
      const dotNearLeft = Math.max(0, dx * -0.42 + dy * -0.05 + dz * 0.90);
      const dotNearRight = Math.max(0, dx * 0.42 + dy * -0.05 + dz * 0.90);
      const nearGlow =
        Math.pow(dotNearWarm, 3.0) * 0.48 +
        Math.pow(dotNearLeft, 5.5) * 0.42 +
        Math.pow(dotNearRight, 5.5) * 0.42;

      // Warm firelit sandstone side wall bounce (+/-X)
      const sideWalls = Math.pow(Math.abs(dx), 1.8) * horizon * lowerChasm * 0.36;

      // Warm-neutral sandstone & candle-gold bounce (so bronze, gold, and stone stay rich without orange oversaturation)
      const fireEnergy = bowlGlow + farGlow + nearGlow + sideWalls;
      r += fireEnergy * 0.90;
      g += fireEnergy * 0.78;
      b += fireEnergy * 0.56;

      const idx = (y * width + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
