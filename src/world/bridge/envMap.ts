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
        Math.pow(dotLeftBowl, 5.0) * 1.35 +
        Math.pow(dotRightBowl, 5.0) * 1.35 +
        Math.pow(dotLeftBowl, 22.0) * 2.2 +
        Math.pow(dotRightBowl, 22.0) * 2.2;

      // Broad warm dusty glow above the far gilded doorway (-Z, upper-mid)
      const dotFarGlow = Math.max(0, dy * 0.34 + dz * -0.94);
      const farGlow = Math.pow(dotFarGlow, 3.2) * 0.95;

      // Near oil basin + symmetric warm chamber wall bounce (+Z) so near faces of all 4 bronze blades catch firelight
      const dotNearFire = Math.max(0, dx * -0.45 + dy * -0.18 + dz * 0.87);
      const dotNearBounce = Math.max(0, dx * 0.35 + dy * -0.10 + dz * 0.93);
      const nearGlow = Math.pow(dotNearFire, 3.2) * 0.82 + Math.pow(dotNearBounce, 3.0) * 0.72;

      // Warm sandstone side walls (+/-X) catching firelight
      const sideWalls = Math.pow(Math.abs(dx), 2.0) * horizon * lowerChasm * 0.42;

      // Combine with pale warm-ivory firelight proportions so aged bronze & hammered gold gleam without orange wash
      const fireEnergy = bowlGlow + farGlow + nearGlow + sideWalls;
      r += fireEnergy * 1.0;
      g += fireEnergy * 0.78;
      b += fireEnergy * 0.50;

      // Crisp hot-white specular peaks from the two far-ledge fire bowls
      const hotPeak = Math.pow(dotLeftBowl, 28.0) + Math.pow(dotRightBowl, 28.0);
      r += hotPeak * 1.1;
      g += hotPeak * 0.96;
      b += hotPeak * 0.72;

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
