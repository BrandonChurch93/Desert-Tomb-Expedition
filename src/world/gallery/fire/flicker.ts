// Unified deterministic fire-flicker and ignition-catch law for all 16 wall torches in Area 7 (Gallery of Kings).
// Drives BOTH the torch's light intensity AND its flame shape, sparks, smoke, and lit-air fans from one
// pure function of (tick, seed, torchIndex) — zero Math.random, zero wall clock, never a looping film.
// (kit/03-METHOD.md, Fire gold and dust; kit/04-LOOK.md, 2, line 6)

export interface TorchFireState {
  /** Overall illumination scalar (0 when unlit; ramps 0 -> 1 over ignition catch, then flickers ~0.82..1.18). */
  readonly flicker: number;
  /** Ignition catch progress in [0, 1] (1 when steady-state lit). */
  readonly catchFactor: number;
  /** Horizontal flame-tip sway along X (metres). */
  readonly swayX: number;
  /** Horizontal flame-tip sway along Z (metres). */
  readonly swayZ: number;
  /** Vertical flame stretch multiplier (~0.84..1.22). */
  readonly stretchY: number;
  /** Non-looping phase parameter passed to flame / smoke / heat-haze shaders. */
  readonly phase: number;
  /** Thermal brightness bias in [0, 1] (hotter white-gold bursts vs deeper amber dips). */
  readonly heat: number;
  /** Per-torch deterministic seed hash (finite float). */
  readonly torchSeed: number;
}

/** Number of ticks (at 60 Hz) over which a newly lit torch catches and flares up to steady burn. */
export const TORCH_CATCH_TICKS = 42; // 0.70 s

/** Pure deterministic hash in [0, 1) for integer inputs (Mulberry-style bit mix, zero Math.random). */
export function hash01(a: number, b: number, c: number): number {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/**
 * Evaluates the single unified flame & light state for one gallery torch at a given tick and seed.
 * Uses irrational frequency ratios (sqrt(2), sqrt(3), sqrt(5), golden ratio, pi) so the flame
 * never repeats on a short loop.
 *
 * @param tick Simulation tick (60 Hz; e.g. Math.round(timeS * 60)).
 * @param seed World seed.
 * @param torchIndex Gallery torch index 0..15.
 * @param lit Whether the torch is currently lit.
 * @param litTicksElapsed Ticks elapsed since this torch caught fire (defaults to steady-state >= TORCH_CATCH_TICKS).
 */
export function evaluateGalleryTorchFire(
  tick: number,
  seed: number,
  torchIndex: number,
  lit: boolean,
  litTicksElapsed: number = TORCH_CATCH_TICKS,
): TorchFireState {
  const torchSeed = (seed % 1000) * 0.7319 + torchIndex * 2.399963 + 1.17;
  if (!lit || litTicksElapsed < 0) {
    return {
      flicker: 0,
      catchFactor: 0,
      swayX: 0,
      swayZ: 0,
      stretchY: 0,
      phase: 0,
      heat: 0,
      torchSeed,
    };
  }

  // Smooth ignition catch over TORCH_CATCH_TICKS (0.70 s): quick spark -> initial bright flare -> settle
  const uCatch = Math.max(0, Math.min(1, litTicksElapsed / TORCH_CATCH_TICKS));
  const smoothCatch = uCatch * uCatch * (3 - 2 * uCatch);
  // Subtle ignition flare overshoot around uCatch ~ 0.65 (natural pitch/oil catch)
  const catchFlare = 1.0 + 0.22 * Math.sin(uCatch * Math.PI) * smoothCatch;
  const catchFactor = smoothCatch;

  // Time in seconds at 60 Hz
  const t = tick / 60;
  const s = torchSeed;

  // Irrational frequency ratios (rad/s) — never loops on a short period
  const w1 = Math.sin(t * 5.14159 + s * 1.31);
  const w2 = Math.sin(t * 9.89949 + s * 2.71);
  const w3 = Math.cos(t * 15.65248 + s * 4.19);
  const w4 = Math.sin(t * 23.09401 + s * 6.07);
  const gust = Math.sin(t * 1.61803 + s * 0.83) * Math.cos(t * 2.73205 + s * 1.91);

  const rawFlicker = 0.94 + 0.085 * w1 + 0.055 * w2 + 0.035 * w3 + 0.02 * w4 + 0.045 * gust;
  const flicker = Math.max(0.0, rawFlicker * smoothCatch * catchFlare);

  const swayX = (0.024 * Math.sin(t * 4.47214 + s * 1.73) + 0.012 * w3 + 0.014 * gust) * smoothCatch;
  const swayZ = (0.021 * Math.cos(t * 3.87298 + s * 3.11) + 0.011 * w4) * smoothCatch;
  const stretchY = (0.86 + 0.16 * (0.5 + 0.5 * w2) + 0.08 * w3 + 0.07 * Math.max(0, gust)) * (0.25 + 0.75 * smoothCatch) * catchFlare;
  const heat = Math.max(0, Math.min(1, 0.5 + 0.30 * w1 + 0.20 * w2));

  return {
    flicker,
    catchFactor,
    swayX,
    swayZ,
    stretchY,
    phase: t * 3.2 + s,
    heat,
    torchSeed,
  };
}
