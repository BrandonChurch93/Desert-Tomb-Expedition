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
