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

      // Base warm sandstone chamber bounce (strongest at horizon, dark in chasm below)
      const horizon = Math.exp(-dy * dy * 3.2);
      const upperFade = Math.max(0, 1.0 - Math.max(0, dy) * 0.85);
      const lowerChasm = dy < -0.15 ? Math.exp(-Math.pow((dy + 0.15) * 3.8, 2)) : 1.0;

      let r = 0.24 * horizon * lowerChasm + 0.08 * upperFade * lowerChasm;
      let g = 0.14 * horizon * lowerChasm + 0.045 * upperFade * lowerChasm;
      let b = 0.055 * horizon * lowerChasm + 0.018 * upperFade * lowerChasm;

      // Two far-ledge fire bowls (-Z, +/-X, slightly below horizon) — strong golden specular lobes
      const dotLeftBowl = Math.max(0, dx * -0.45 + dy * -0.18 + dz * -0.87);
      const dotRightBowl = Math.max(0, dx * 0.45 + dy * -0.18 + dz * -0.87);
      const bowlGlow =
        Math.pow(dotLeftBowl, 4.5) * 1.65 +
        Math.pow(dotRightBowl, 4.5) * 1.65 +
        Math.pow(dotLeftBowl, 20.0) * 2.6 +
        Math.pow(dotRightBowl, 20.0) * 2.6;

      // Broad warm dusty glow above the far gilded doorway (-Z, upper-mid)
      const dotFarGlow = Math.max(0, dy * 0.30 + dz * -0.95);
      const farGlow = Math.pow(dotFarGlow, 2.8) * 1.25;

      // Near oil basin + warm golden chamber bounce (+Z) so camera-facing faces of all 4 curved bronze blades catch warm brushed gilded-bronze highlights (Merge 173 polish)
      const dotNearFire = Math.max(0, dx * -0.42 + dy * -0.12 + dz * 0.90);
      const dotNearBounce = Math.max(0, dx * 0.38 + dy * 0.04 + dz * 0.92);
      const dotFrontBroad = Math.max(0, dy * 0.12 + dz * 0.99);
      const nearGlow =
        Math.pow(dotNearFire, 2.6) * 1.35 +
        Math.pow(dotNearBounce, 2.4) * 1.25 +
        Math.pow(dotFrontBroad, 2.0) * 0.68;

      // Warm sandstone side walls (+/-X) catching firelight
      const sideWalls = Math.pow(Math.abs(dx), 2.0) * horizon * lowerChasm * 0.56;

      // Combine with warm brushed gilded-bronze firelight proportions
      const fireEnergy = bowlGlow + farGlow + nearGlow + sideWalls;
      r += fireEnergy * 1.06;
      g += fireEnergy * 0.76;
      b += fireEnergy * 0.38;

      // Crisp warm-gold specular peaks from the two far-ledge fire bowls & front bounce
      const hotPeak =
        Math.pow(dotLeftBowl, 26.0) +
        Math.pow(dotRightBowl, 26.0) +
        Math.pow(dotNearFire, 18.0) * 0.65 +
        Math.pow(dotNearBounce, 18.0) * 0.55;
      r += hotPeak * 1.15;
      g += hotPeak * 0.92;
      b += hotPeak * 0.54;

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
