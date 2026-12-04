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

      // Deep dark stone chamber base so bronze & gold have genuine dark metallic reflections (not flat orange wash)
      const horizon = Math.exp(-dy * dy * 4.0);
      const upperFade = Math.max(0, 1.0 - Math.max(0, dy) * 0.90);
      const lowerChasm = dy < -0.15 ? Math.exp(-Math.pow((dy + 0.15) * 4.2, 2)) : 1.0;

      let r = 0.08 * horizon * lowerChasm + 0.03 * upperFade * lowerChasm;
      let g = 0.055 * horizon * lowerChasm + 0.02 * upperFade * lowerChasm;
      let b = 0.025 * horizon * lowerChasm + 0.01 * upperFade * lowerChasm;

      // Two far-ledge fire bowls (-Z, +/-X, slightly below horizon) — sharp warm golden-white specular lobes
      const dotLeftBowl = Math.max(0, dx * -0.45 + dy * -0.18 + dz * -0.87);
      const dotRightBowl = Math.max(0, dx * 0.45 + dy * -0.18 + dz * -0.87);
      const bowlGlow =
        Math.pow(dotLeftBowl, 9.0) * 1.15 +
        Math.pow(dotRightBowl, 9.0) * 1.15 +
        Math.pow(dotLeftBowl, 26.0) * 2.6 +
        Math.pow(dotRightBowl, 26.0) * 2.6;

      // Pale warm dusty shaft glow above the far gilded doorway (-Z, upper-mid)
      const dotFarGlow = Math.max(0, dy * 0.36 + dz * -0.93);
      const farGlow = Math.pow(dotFarGlow, 5.5) * 0.85;

      // Carried torch & near-side fire specular peaks (+Z) so front faces of dark bronze blades catch crisp highlights
      const dotNearFire = Math.max(0, dx * -0.35 + dy * -0.08 + dz * 0.93);
      const dotNearBounce = Math.max(0, dx * 0.35 + dy * -0.10 + dz * 0.93);
      const nearGlow = Math.pow(dotNearFire, 10.0) * 1.10 + Math.pow(dotNearBounce, 12.0) * 0.85;

      // Subtle warm sandstone side wall bounce (+/-X)
      const sideWalls = Math.pow(Math.abs(dx), 2.5) * horizon * lowerChasm * 0.18;

      // Warm golden-ivory specular color (lets gold gleam bright yellow-gold & bronze stay dark metal with crisp warm glints)
      const fireEnergy = bowlGlow + farGlow + nearGlow + sideWalls;
      r += fireEnergy * 1.0;
      g += fireEnergy * 0.82;
      b += fireEnergy * 0.52;

      // Crisp hot-ivory specular peaks from the fire bowls & carried torch
      const hotPeak = Math.pow(dotLeftBowl, 34.0) + Math.pow(dotRightBowl, 34.0) + Math.pow(dotNearFire, 28.0) * 0.7;
      r += hotPeak * 1.2;
      g += hotPeak * 1.04;
      b += hotPeak * 0.76;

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
