// Carried torch light from config/look.json (Task 62, 16 cd, 11.5 m, decay 2.0)
// and floor-referenced stand-in flame height, with minimal single-source mutual exclusion
// (from Tasks 57-58) so the hands flame light and engine stand-in light never burn together.

import * as THREE from 'three';
import lookConfig from '../../config/look.json';
import showcaseConfig from '../../config/showcase.json';
import { floorHeightAt } from '../scenes/colliders';

/**
 * Single named conversion from `config/look.json` `lightGroups.torch.strength` to Three.js
 * `PointLight.intensity`. Both use the same physically-based candela scale (1:1).
 */
export const LOOK_TORCH_TO_ENGINE_INTENSITY_SCALE = 1.0;

/** Fallback carried-torch defaults kept if a field is missing from `config/look.json` `lightGroups.torch`. */
const FALLBACK_LOOK_TORCH = {
  strength: 6.5,
  rangeM: 6.5,
  decay: 2.0,
  color: '#ff9838',
} as const;

const WARNED_MISSING_LOOK_TORCH_KEYS = new Set<string>();

export interface RawLookTorchConfig {
  strength?: unknown;
  rangeM?: unknown;
  decay?: unknown;
  color?: unknown;
}

export interface ResolvedLookTorchConfig {
  strength: number;
  rangeM: number;
  decay: number;
  color: string;
}

function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#?[0-9a-fA-F]{6}$/.test(value.trim());
}

/**
 * Resolve `strength`, `rangeM`, `decay`, and `color` from `config/look.json` `lightGroups.torch`.
 * Any missing or invalid field keeps its fallback default and logs a warning once.
 */
export function resolveLookTorchConfig(
  raw: RawLookTorchConfig | null | undefined,
  warnedKeys: Set<string> = WARNED_MISSING_LOOK_TORCH_KEYS,
): ResolvedLookTorchConfig {
  const warnOnce = (field: keyof ResolvedLookTorchConfig) => {
    if (warnedKeys.has(field)) return;
    warnedKeys.add(field);
    console.warn(
      `[carriedTorch] config/look.json lightGroups.torch.${field} is missing or invalid; keeping fallback ${FALLBACK_LOOK_TORCH[field]}`,
    );
  };

  const strength =
    typeof raw?.strength === 'number' && Number.isFinite(raw.strength)
      ? raw.strength
      : (warnOnce('strength'), FALLBACK_LOOK_TORCH.strength);
  const rangeM =
    typeof raw?.rangeM === 'number' && Number.isFinite(raw.rangeM)
      ? raw.rangeM
      : (warnOnce('rangeM'), FALLBACK_LOOK_TORCH.rangeM);
  const decay =
    typeof raw?.decay === 'number' && Number.isFinite(raw.decay)
      ? raw.decay
      : (warnOnce('decay'), FALLBACK_LOOK_TORCH.decay);
  const color = isValidHexColor(raw?.color)
    ? raw.color.trim()
    : (warnOnce('color'), FALLBACK_LOOK_TORCH.color);

  return { strength, rangeM, decay, color };
}

const RAW_LOOK_TORCH = (
  lookConfig as {
    lightGroups?: { torch?: RawLookTorchConfig & { flicker: typeof lookConfig.lightGroups.torch.flicker } };
  }
).lightGroups?.torch;
const LOOK_TORCH = resolveLookTorchConfig(RAW_LOOK_TORCH);
const LOOK_TORCH_FLICKER = RAW_LOOK_TORCH?.flicker ?? lookConfig.lightGroups.torch.flicker;

function parseHexColor(hex: string): number {
  return Number.parseInt(hex.replace(/^#/, ''), 16);
}

function hashSeedStream(stream: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < stream.length; i++) {
    h ^= stream.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Carried-torch light parameters read directly from `config/look.json` (`lightGroups.torch`). */
export const CARRIED_TORCH_COLOR = parseHexColor(LOOK_TORCH.color);
export const CARRIED_TORCH_BASE_INTENSITY =
  LOOK_TORCH.strength * LOOK_TORCH_TO_ENGINE_INTENSITY_SCALE;
export const CARRIED_TORCH_DISTANCE = LOOK_TORCH.rangeM;
export const CARRIED_TORCH_DECAY = LOOK_TORCH.decay;
export const CARRIED_TORCH_FLICKER = {
  seedStream: LOOK_TORCH_FLICKER.seedStream,
  amplitude: LOOK_TORCH_FLICKER.amplitude,
  primaryHz: LOOK_TORCH_FLICKER.primaryHz,
  secondaryHz: LOOK_TORCH_FLICKER.secondaryHz,
} as const;

/** Walker eye height read directly from `config/showcase.json` (`walk.eyeHeightM`). */
export const WALKER_EYE_HEIGHT_M = showcaseConfig.walk.eyeHeightM;

const FLICKER_PHASE_RAD = ((hashSeedStream(CARRIED_TORCH_FLICKER.seedStream) % 10000) / 10000) * Math.PI * 2;
const TWO_PI = Math.PI * 2;

/**
 * Camera-space `(right, up, forward)` offset (m) matching the mounted left-hand torch flame core
 * relative to the walker's eye (`[-0.26, +0.20, +0.63]` along camera right/up/forward).
 */
export const CARRIED_TORCH_CAMERA_OFFSET: readonly [number, number, number] = [-0.26, 0.20, 0.63];

/**
 * Deterministic flame flicker evaluated from `config/look.json` `lightGroups.torch.flicker`
 * (`seedStream`, `amplitude`, `primaryHz`, `secondaryHz`) at simulation time `simTimeS`.
 */
export function evaluateCarriedTorchIntensity(simTimeS: number): number {
  const wave =
    0.65 * Math.sin(TWO_PI * CARRIED_TORCH_FLICKER.primaryHz * simTimeS + FLICKER_PHASE_RAD) +
    0.35 * Math.sin(TWO_PI * CARRIED_TORCH_FLICKER.secondaryHz * simTimeS + FLICKER_PHASE_RAD * 1.7);
  return CARRIED_TORCH_BASE_INTENSITY * (1 + CARRIED_TORCH_FLICKER.amplitude * wave);
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

/**
 * Compute the world-space flame position for an engine stand-in point:
 * - `x` and `z` from the camera pose + horizontal hand offset (as in the live walk);
 * - `y` from the floor under `(x, z)` plus the walker's eye height (`config/showcase.json`
 *   `walk.eyeHeightM`) and the hand's lifted flame offset (`CARRIED_TORCH_CAMERA_OFFSET[1]`),
 *   so two cameras at the same place in plan carry the torch at the same height.
 */
export function computeStandInTorchPosition(
  camera: THREE.Camera,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  camera.updateMatrixWorld(true);
  _fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
  _right.set(1, 0, 0).applyQuaternion(camera.quaternion);
  out
    .copy(camera.position)
    .addScaledVector(_right, CARRIED_TORCH_CAMERA_OFFSET[0])
    .addScaledVector(_fwd, CARRIED_TORCH_CAMERA_OFFSET[2]);
  out.y = floorHeightAt(out.x, out.z) + WALKER_EYE_HEIGHT_M + CARRIED_TORCH_CAMERA_OFFSET[1];
  return out;
}
