import * as THREE from 'three';
import { PLAYABLE_WEBP_PATHS } from './playableWebpManifest';

/**
 * Rewrites `/assets/<rel>.png` URLs to `/assets-playable/<rel>.webp` in live playable mode
 * whenever a pre-built playable WebP exists in `PLAYABLE_WEBP_PATHS`.
 * Capture/film mode (`mode !== 'live'`) keeps original uncompressed PNGs untouched.
 */
export function resolvePlayableAssetUrl(url: string, mode: string): string {
  if (mode !== 'live' || !url.endsWith('.png')) return url;
  const marker = '/assets/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const prefix = url.slice(0, idx);
  const rel = url.slice(idx + marker.length);
  if (!PLAYABLE_WEBP_PATHS.has(rel)) return url;
  return `${prefix}/assets-playable/${rel.slice(0, -4)}.webp`;
}

export function installPlayableWebpResolver(mode: string): void {
  if (mode === 'live') {
    THREE.DefaultLoadingManager.setURLModifier((url) => resolvePlayableAssetUrl(url, mode));
  } else {
    THREE.DefaultLoadingManager.setURLModifier((url) => url);
  }
}
