import * as THREE from 'three';
import {
  noteMadeFileAnswered,
  noteMadeFileRefused,
  notWaitedOnNow,
  openMadeFileAsking,
  madeFileRetryWaitMs,
  sectionLoadRetry,
  setMadeFileNotice,
} from './sectionLoadRetry';

/**
 * Maximum number of attempts (1 initial fetch + up to 2 retries) for image and
 * texture loads before surfacing a visible failure state.
 */
export const IMAGE_FETCH_MAX_ATTEMPTS = 3;

/**
 * Deterministic backoff delays (ms) before retry #1 (attempt 2) and retry #2 (attempt 3).
 * No Math.random / Date.now / performance.now is used.
 */
export const IMAGE_FETCH_BACKOFF_MS: readonly number[] = [150, 300];

export const IMAGE_FAILURE_BANNER_ID = 'dte-image-load-error';

/** The notice hangs this far below the top of the window. */
export const IMAGE_FAILURE_BANNER_TOP_PX = 14;

/**
 * Ruling 538pa item 3: the notice never reaches this far down the window, whatever it says and however narrow
 * the window is. The headset button (`#xr-enter`, `src/main.ts`) sits 14 px above the bottom edge and is 34 px
 * tall, so its top edge is 48 px above the bottom; the notice ends 72 px above the bottom at the lowest, which
 * leaves 24 px between them. A notice too long for that scrolls inside its own box.
 */
export const IMAGE_FAILURE_BANNER_KEEP_CLEAR_BELOW_PX = 72;

export interface ImageFetchFailureRecord {
  readonly url: string;
  readonly attempts: number;
  /**
   * Ruling 538pk item 1, live play only: the picture has not been given up; it is asked again without end. The
   * notice then says it is still being fetched and offers no Reload. Absent where the tries have ended.
   */
  readonly stillAsking?: true;
}

export interface ImageFetchRetryState {
  readonly installed: boolean;
  readonly maxAttempts: number;
  readonly backoffMs: readonly number[];
  readonly totalRetries: number;
  readonly recoveredUrls: readonly string[];
  readonly failedUrls: readonly ImageFetchFailureRecord[];
  readonly bannerVisible: boolean;
}

export interface ImageFetchRetryOptions {
  readonly maxAttempts?: number;
  readonly backoffMs?: readonly number[];
  readonly schedule?: (fn: () => void, delayMs: number) => unknown;
  readonly renderFailureBanner?: (failures: readonly ImageFetchFailureRecord[]) => void;
}

interface InternalRetryTracker {
  installed: boolean;
  maxAttempts: number;
  backoffMs: readonly number[];
  totalRetries: number;
  recoveredUrls: Set<string>;
  failedUrls: Map<string, ImageFetchFailureRecord>;
  bannerVisible: boolean;
  renderFailureBanner: (failures: readonly ImageFetchFailureRecord[]) => void;
  origImageLoad: typeof THREE.ImageLoader.prototype.load | null;
  origImageBitmapLoad: typeof THREE.ImageBitmapLoader.prototype.load | null;
}

const tracker: InternalRetryTracker = {
  installed: false,
  maxAttempts: IMAGE_FETCH_MAX_ATTEMPTS,
  backoffMs: IMAGE_FETCH_BACKOFF_MS,
  totalRetries: 0,
  recoveredUrls: new Set<string>(),
  failedUrls: new Map<string, ImageFetchFailureRecord>(),
  bannerVisible: false,
  renderFailureBanner: defaultRenderFailureBanner,
  origImageLoad: null,
  origImageBitmapLoad: null,
};

function isNonNetworkUri(url: string): boolean {
  return url.startsWith('data:') || url.startsWith('blob:');
}

function shortAssetLabel(url: string): string {
  const clean = url.split('?')[0].split('#')[0];
  const parts = clean.split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : clean;
}

/** Ruling 538qk item 2: the notice counts "pictures" only where every file it lists is one. */
function isPictureUrl(url: string): boolean {
  return /\.(png|webp|jpe?g|avif|gif|ktx2)$/i.test(url.split('?')[0].split('#')[0]);
}

function defaultRenderFailureBanner(failures: readonly ImageFetchFailureRecord[]): void {
  tracker.bannerVisible = failures.length > 0;
  if (typeof document === 'undefined' || !document.body) return;

  let banner = document.getElementById(IMAGE_FAILURE_BANNER_ID);
  if (failures.length === 0) {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    return;
  }

  if (!banner) {
    banner = document.createElement('div');
    banner.id = IMAGE_FAILURE_BANNER_ID;
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'assertive');
    banner.setAttribute('data-testid', 'image-load-failure');
    Object.assign(banner.style, {
      position: 'fixed',
      top: `${IMAGE_FAILURE_BANNER_TOP_PX}px`,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '9999',
      maxWidth: 'min(92vw, 620px)',
      maxHeight: `calc(100vh - ${IMAGE_FAILURE_BANNER_TOP_PX + IMAGE_FAILURE_BANNER_KEEP_CLEAR_BELOW_PX}px)`,
      boxSizing: 'border-box',
      overflowY: 'auto',
      padding: '10px 16px',
      background: 'rgba(26, 14, 10, 0.94)',
      color: '#FCEFD6',
      border: '2px solid #E06A4B',
      borderRadius: '4px',
      boxShadow: '0 4px 18px rgba(0, 0, 0, 0.55)',
      font: '600 14px/1.4 Georgia, "Times New Roman", serif',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    });
    document.body.appendChild(banner);
  }

  const latest = failures[failures.length - 1];
  banner.textContent = '';
  if (failures.every((f) => f.stillAsking === true)) {
    // Ruling 538pk item 1: live play asks again without end, so this is no dead end and nothing is asked of the
    // player. The notice goes by itself once the pictures have come. Ruling 538qk item 2: the same for a made
    // file asked for by `fetch` (a model, a manifest).
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.style.borderColor = '#D4A85C';
    const still = document.createElement('span');
    still.textContent = failures.length === 1
      ? `Still fetching "${shortAssetLabel(latest.url)}". Asking again; the world carries on by itself once it arrives.`
      : `Still fetching ${failures.length} ${failures.every((f) => isPictureUrl(f.url)) ? 'pictures' : 'files'} (latest: "${shortAssetLabel(latest.url)}"). Asking again; the world carries on by itself once they arrive.`;
    banner.appendChild(still);
    return;
  }
  banner.setAttribute('role', 'alert');
  banner.setAttribute('aria-live', 'assertive');
  banner.style.borderColor = '#E06A4B';
  const countLabel = failures.length === 1
    ? `Asset "${shortAssetLabel(latest.url)}" failed to load after ${latest.attempts} attempts.`
    : `${failures.length} texture assets failed to load after ${latest.attempts} attempts (latest: "${shortAssetLabel(latest.url)}").`;

  const msg = document.createElement('span');
  msg.textContent = `${countLabel} Check your connection or reload.`;
  banner.appendChild(msg);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Reload';
  Object.assign(btn.style, {
    padding: '4px 10px',
    background: '#E06A4B',
    color: '#1A0E0A',
    border: 'none',
    borderRadius: '3px',
    font: '700 13px Georgia, "Times New Roman", serif',
    cursor: 'pointer',
    flexShrink: '0',
  });
  btn.addEventListener('click', () => {
    if (typeof location !== 'undefined' && typeof location.reload === 'function') {
      location.reload();
    }
  });
  banner.appendChild(btn);
}

function resolveLoaderUrl(loader: { path?: string; manager?: THREE.LoadingManager }, url: string): string {
  const combined = loader.path !== undefined ? loader.path + url : url;
  return loader.manager ? loader.manager.resolveURL(combined) : combined;
}

function updateBanner(): void {
  tracker.renderFailureBanner(Array.from(tracker.failedUrls.values()));
}

/**
 * Wraps a Three.js loader `load(url, onLoad, onProgress, onError)` method with
 * bounded retry (at most `maxAttempts` attempts, default 3) using deterministic
 * backoff, plus a visible failure state after the final attempt fails.
 *
 * Ruling 538pa, live play only (the scene has set its rule in `sectionLoadRetry.ts`): the picture is not
 * given up after the last bounded try. It is asked again after 1 s, 2 s, then every 4 s,
 * without end, and `onError` is not called, so the reader never reaches the picture it would make in code.
 * The picture counts as a refused made file from its first failed try until it has come.
 * Capture, the film and tests set no rule and keep the bounded tries and `onError`.
 */
export function wrapLoaderMethodWithRetry<TResult, TLoader extends { path?: string; manager?: THREE.LoadingManager }>(
  origLoad: (
    this: TLoader,
    url: string,
    onLoad?: (data: TResult) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (err: unknown) => void,
  ) => unknown,
  cachePrefix: string,
  opts: {
    maxAttempts: number;
    backoffMs: readonly number[];
    schedule: (fn: () => void, delayMs: number) => unknown;
  },
) {
  return function retriedLoad(
    this: TLoader,
    url: string,
    onLoad?: (data: TResult) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (err: unknown) => void,
  ): unknown {
    const resolved = resolveLoaderUrl(this, url);
    if (isNonNetworkUri(resolved) || opts.maxAttempts <= 1) {
      return origLoad.call(this, url, onLoad, onProgress, onError);
    }

    const loaderThis = this;
    let attempt = 1;
    let asking = 0;
    // Ruling 538pg: whether a section waits on this picture is read now, as the download starts.
    const notWaitedOn = notWaitedOnNow();

    const runAttempt = (): unknown => {
      const currentAttempt = attempt;
      return origLoad.call(
        loaderThis,
        url,
        (data: TResult) => {
          if (currentAttempt > 1) {
            tracker.recoveredUrls.add(resolved);
          }
          if (tracker.failedUrls.delete(resolved)) {
            updateBanner();
          }
          if (asking) noteMadeFileAnswered(asking);
          onLoad?.(data);
        },
        onProgress,
        (err: unknown) => {
          const rule = sectionLoadRetry();
          const live = rule !== null && rule.keepGoing();
          if (live) {
            asking ||= openMadeFileAsking(notWaitedOn);
            noteMadeFileRefused(asking, resolved, currentAttempt);
          }
          if (currentAttempt < opts.maxAttempts) {
            const delayIdx = Math.min(currentAttempt - 1, opts.backoffMs.length - 1);
            const delayMs = opts.backoffMs.length > 0 ? opts.backoffMs[delayIdx] : 150;
            attempt = currentAttempt + 1;
            tracker.totalRetries += 1;
            THREE.Cache.remove(`${cachePrefix}${resolved}`);
            opts.schedule(() => {
              THREE.Cache.remove(`${cachePrefix}${resolved}`);
              runAttempt();
            }, delayMs);
            return;
          }

          tracker.failedUrls.set(
            resolved,
            live ? { url: resolved, attempts: currentAttempt, stillAsking: true } : { url: resolved, attempts: currentAttempt },
          );
          updateBanner();
          if (live) {
            const failedSinceBounded = currentAttempt - opts.maxAttempts + 1;
            const waitMs = madeFileRetryWaitMs(failedSinceBounded);
            attempt = currentAttempt + 1;
            tracker.totalRetries += 1;
            THREE.Cache.remove(`${cachePrefix}${resolved}`);
            rule.onFileRefused?.(resolved, currentAttempt, waitMs, err, notWaitedOn === null);
            void rule.sleep(waitMs).then(() => {
              if (!rule.keepGoing()) {
                noteMadeFileAnswered(asking);
                // The scene is gone: the asking has ended, and the notice says so.
                tracker.failedUrls.set(resolved, { url: resolved, attempts: currentAttempt });
                updateBanner();
                onError?.(err);
                return;
              }
              THREE.Cache.remove(`${cachePrefix}${resolved}`);
              runAttempt();
            });
            return;
          }
          if (asking) noteMadeFileAnswered(asking);
          onError?.(err);
        },
      );
    };

    return runAttempt();
  };
}

/**
 * Installs bounded 3-attempt exponential-backoff retry + visible failure banner on
 * `THREE.ImageLoader.prototype.load` (used by all `THREE.TextureLoader` instances
 * across boot and deferred areas) and `THREE.ImageBitmapLoader.prototype.load`
 * (used by `GLTFLoader` for external textures).
 *
 * Idempotent. Zero new shaders, zero extra requests on healthy loads.
 */
export function installImageFetchRetry(options: ImageFetchRetryOptions = {}): void {
  if (tracker.installed) return;

  const maxAttempts = Math.max(1, Math.min(IMAGE_FETCH_MAX_ATTEMPTS, Math.floor(options.maxAttempts ?? IMAGE_FETCH_MAX_ATTEMPTS)));
  const backoffMs = options.backoffMs ?? IMAGE_FETCH_BACKOFF_MS;
  const schedule = options.schedule ?? ((fn: () => void, delayMs: number) => setTimeout(fn, delayMs));

  tracker.maxAttempts = maxAttempts;
  tracker.backoffMs = backoffMs;
  tracker.renderFailureBanner = options.renderFailureBanner ?? defaultRenderFailureBanner;
  tracker.origImageLoad = THREE.ImageLoader.prototype.load;
  tracker.origImageBitmapLoad = THREE.ImageBitmapLoader.prototype.load;

  THREE.ImageLoader.prototype.load = wrapLoaderMethodWithRetry(
    tracker.origImageLoad as any,
    'image:',
    { maxAttempts, backoffMs, schedule },
  ) as typeof THREE.ImageLoader.prototype.load;

  THREE.ImageBitmapLoader.prototype.load = wrapLoaderMethodWithRetry(
    tracker.origImageBitmapLoad as any,
    'image-bitmap:',
    { maxAttempts, backoffMs, schedule },
  ) as typeof THREE.ImageBitmapLoader.prototype.load;

  // Ruling 538qk item 2: a made file asked for by `fetch` (a model, a manifest) that is refused in live play shows
  // the same notice as a refused picture, from its first refused try until it has come.
  setMadeFileNotice({
    stillAsked: (url, failedTries) => {
      tracker.failedUrls.set(url, { url, attempts: failedTries, stillAsking: true });
      updateBanner();
    },
    came: (url) => {
      if (tracker.failedUrls.delete(url)) updateBanner();
    },
    ended: (url, failedTries) => {
      tracker.failedUrls.set(url, { url, attempts: failedTries });
      updateBanner();
    },
  });

  tracker.installed = true;

  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__DTE_IMAGE_RETRY__ = {
      getState: getImageFetchRetryState,
    };
  }
}

export function uninstallImageFetchRetry(): void {
  if (!tracker.installed) return;
  if (tracker.origImageLoad) {
    THREE.ImageLoader.prototype.load = tracker.origImageLoad;
    tracker.origImageLoad = null;
  }
  if (tracker.origImageBitmapLoad) {
    THREE.ImageBitmapLoader.prototype.load = tracker.origImageBitmapLoad;
    tracker.origImageBitmapLoad = null;
  }
  setMadeFileNotice(null);
  tracker.installed = false;
  tracker.totalRetries = 0;
  tracker.recoveredUrls.clear();
  tracker.failedUrls.clear();
  tracker.bannerVisible = false;
  tracker.renderFailureBanner([]);
}

export function getImageFetchRetryState(): ImageFetchRetryState {
  return {
    installed: tracker.installed,
    maxAttempts: tracker.maxAttempts,
    backoffMs: tracker.backoffMs,
    totalRetries: tracker.totalRetries,
    recoveredUrls: Array.from(tracker.recoveredUrls),
    failedUrls: Array.from(tracker.failedUrls.values()),
    bannerVisible: tracker.bannerVisible,
  };
}
