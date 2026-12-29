// Enter VR "Lighter picture" switch and ?xrScale=0.5..1.2 override.
// When off (and no valid ?xrScale=), makes no call to renderer.xr.setFramebufferScaleFactor at all.

export const XR_LIGHTER_PICTURE_STORAGE_KEY = 'dte.xrLighterPicture.v1';
export const XR_LIGHTER_PICTURE_SCALE = 0.75;
export const XR_SCALE_MIN = 0.5;
export const XR_SCALE_MAX = 1.2;
export const XR_LIGHTER_PICTURE_LABEL = 'Lighter picture (smoother on a slow headset)';

export interface ResolvedXrScale {
  /** Scale factor to pass to setFramebufferScaleFactor, or null when no call should be made. */
  scale: number | null;
  source: 'default' | 'checkbox' | 'url';
}

/**
 * Parse `?xrScale=` from a query string. Clamps valid finite numbers to [0.5, 1.2]; ignores junk.
 */
export function parseXrScaleParam(search: string): number | null {
  try {
    const raw = new URLSearchParams(search).get('xrScale');
    if (raw === null) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return null;
    const clamped = Math.min(XR_SCALE_MAX, Math.max(XR_SCALE_MIN, num));
    return Math.round(clamped * 1000) / 1000;
  } catch {
    return null;
  }
}

export function loadLighterPicturePref(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return false;
    return s.getItem(XR_LIGHTER_PICTURE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveLighterPicturePref(enabled: boolean, storage?: Pick<Storage, 'setItem'> | null): boolean {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return false;
    s.setItem(XR_LIGHTER_PICTURE_STORAGE_KEY, enabled ? '1' : '0');
    return true;
  } catch {
    return false;
  }
}

export function resolveXrScale(opts: { search: string; lighterPicture: boolean }): ResolvedXrScale {
  const fromUrl = parseXrScaleParam(opts.search);
  if (fromUrl !== null) return { scale: fromUrl, source: 'url' };
  if (opts.lighterPicture) return { scale: XR_LIGHTER_PICTURE_SCALE, source: 'checkbox' };
  return { scale: null, source: 'default' };
}

/**
 * Apply framebuffer scale factor before requesting a WebXR session.
 * When resolved.scale is null (off path), makes NO call to setFramebufferScaleFactor.
 * Never throws.
 */
export function applyXrScaleBeforeSession(
  xr: { setFramebufferScaleFactor?: (factor: number) => void } | null | undefined,
  resolved: ResolvedXrScale,
): boolean {
  if (resolved.scale === null) return false;
  try {
    if (xr && typeof xr.setFramebufferScaleFactor === 'function') {
      xr.setFramebufferScaleFactor(resolved.scale);
      return true;
    }
  } catch {
    // Never block session start if scale cannot be applied.
  }
  return false;
}

export const XR_AUTOSCALE_STEP_DOWN = XR_LIGHTER_PICTURE_SCALE; // 0.75
export const XR_AUTOSCALE_DEFAULT_HZ = 72;
export const XR_AUTOSCALE_WINDOW_MS = 1000;
export const XR_AUTOSCALE_OVER_RATIO = 1.25;
export const XR_AUTOSCALE_DOWN_HOLD_MS = 2000;
export const XR_AUTOSCALE_UNDER_RATIO = 0.9;
export const XR_AUTOSCALE_UP_HOLD_MS = 10000;

export interface XrAutoScalerOptions {
  enabled: boolean;
  defaultHz?: number;
  windowMs?: number;
  overRatio?: number;
  downHoldMs?: number;
  underRatio?: number;
  upHoldMs?: number;
  stepDownScale?: number;
}

export interface XrAutoScaleTick {
  scale: number;
  changed: boolean;
  avgFrameMs: number | null;
}

/**
 * Rolling-window automatic XR viewport scaler (1.0 <-> 0.75).
 * Steps down after ~2 s of sustained rolling-1 s average > 1.25x frame budget;
 * steps back up only after ~10 s comfortably inside budget (<= 0.90x) to prevent flicker.
 * Disabled completely when the visitor chose a manual scale (Lighter picture or ?xrScale).
 */
export class XrAutoScaler {
  readonly enabled: boolean;
  private readonly defaultHz: number;
  private readonly windowMs: number;
  private readonly overRatio: number;
  private readonly downHoldMs: number;
  private readonly underRatio: number;
  private readonly upHoldMs: number;
  private readonly stepDownScale: number;

  private scale = 1.0;
  private lastTimeMs: number | null = null;
  private firstTimeMs: number | null = null;
  private samples: Array<{ t: number; dt: number }> = [];
  private sumDt = 0;
  private overSinceMs: number | null = null;
  private underSinceMs: number | null = null;

  constructor(opts: XrAutoScalerOptions) {
    this.enabled = opts.enabled;
    this.defaultHz = opts.defaultHz ?? XR_AUTOSCALE_DEFAULT_HZ;
    this.windowMs = opts.windowMs ?? XR_AUTOSCALE_WINDOW_MS;
    this.overRatio = opts.overRatio ?? XR_AUTOSCALE_OVER_RATIO;
    this.downHoldMs = opts.downHoldMs ?? XR_AUTOSCALE_DOWN_HOLD_MS;
    this.underRatio = opts.underRatio ?? XR_AUTOSCALE_UNDER_RATIO;
    this.upHoldMs = opts.upHoldMs ?? XR_AUTOSCALE_UP_HOLD_MS;
    this.stepDownScale = opts.stepDownScale ?? XR_AUTOSCALE_STEP_DOWN;
  }

  get currentScale(): number {
    return this.scale;
  }

  recordFrame(timeMs: number, sessionFrameRate?: number | null): XrAutoScaleTick {
    if (!this.enabled || !Number.isFinite(timeMs)) {
      return { scale: this.scale, changed: false, avgFrameMs: null };
    }
    if (this.lastTimeMs === null) {
      this.lastTimeMs = timeMs;
      this.firstTimeMs = timeMs;
      return { scale: this.scale, changed: false, avgFrameMs: null };
    }
    const dt = timeMs - this.lastTimeMs;
    this.lastTimeMs = timeMs;
    if (!(dt > 0 && Number.isFinite(dt))) {
      return { scale: this.scale, changed: false, avgFrameMs: null };
    }

    this.samples.push({ t: timeMs, dt });
    this.sumDt += dt;
    const cutoff = timeMs - this.windowMs;
    while (this.samples.length > 1 && this.samples[0]!.t < cutoff) {
      this.sumDt -= this.samples.shift()!.dt;
    }

    const avgFrameMs = this.sumDt / this.samples.length;
    if (this.firstTimeMs !== null && timeMs - this.firstTimeMs < this.windowMs * 0.5) {
      return { scale: this.scale, changed: false, avgFrameMs };
    }

    const hz =
      typeof sessionFrameRate === 'number' && Number.isFinite(sessionFrameRate) && sessionFrameRate > 0
        ? sessionFrameRate
        : this.defaultHz;
    const budgetMs = 1000 / hz;
    let changed = false;

    if (this.scale >= 1.0) {
      this.underSinceMs = null;
      if (avgFrameMs > budgetMs * this.overRatio) {
        if (this.overSinceMs === null) this.overSinceMs = timeMs;
        if (timeMs - this.overSinceMs >= this.downHoldMs) {
          this.scale = this.stepDownScale;
          this.overSinceMs = null;
          changed = true;
        }
      } else {
        this.overSinceMs = null;
      }
    } else {
      this.overSinceMs = null;
      if (avgFrameMs <= budgetMs * this.underRatio) {
        if (this.underSinceMs === null) this.underSinceMs = timeMs;
        if (timeMs - this.underSinceMs >= this.upHoldMs) {
          this.scale = 1.0;
          this.underSinceMs = null;
          changed = true;
        }
      } else {
        this.underSinceMs = null;
      }
    }

    return { scale: this.scale, changed, avgFrameMs };
  }
}

/**
 * Request a dynamic WebXR viewport scale on each view of the current XRFrame.
 * Safe no-op when `XRView.requestViewportScale` is missing or throws.
 */
export function applyXrViewportScaleToFrame(
  frame: unknown,
  refSpace: unknown,
  scale: number,
): number {
  if (!frame || !refSpace || !Number.isFinite(scale) || scale <= 0 || scale > 1) return 0;
  try {
    const f = frame as { getViewerPose?: (rs: unknown) => { views?: Array<{ requestViewportScale?: (s: number) => void }> } | null };
    if (typeof f.getViewerPose !== 'function') return 0;
    const pose = f.getViewerPose(refSpace);
    const views = pose?.views;
    if (!views || views.length === 0) return 0;
    let applied = 0;
    for (const view of views) {
      if (view && typeof view.requestViewportScale === 'function') {
        view.requestViewportScale(scale);
        applied++;
      }
    }
    return applied;
  } catch {
    return 0;
  }
}
