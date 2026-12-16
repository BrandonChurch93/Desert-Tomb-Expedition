import * as THREE from 'three';
import { PLAYABLE_WEBP_PATHS } from './playableWebpManifest';
import { resolveHostedAssetUrl } from './assetUrl';

declare const __DTE_PLAY_ONLY__: boolean | undefined;

/**
 * `/assets/<rel>` originals kept in `--play-only` builds because live play fetches them
 * directly; never rewrite these to `/assets-playable/` (their unused twins are omitted).
 */
const PLAY_ONLY_BYPASSED_ORIGINALS = new Set<string>([
  'front/seated_colossi_normal.png',
  'gallery/air/maps/cobweb_drapes_albedo.png',
  'gallery/air/maps/cobweb_drapes_film.png',
  'gallery/air/maps/floor_mist_density.png',
]);

/**
 * Film-tier-only assets omitted in `--play-only` builds mapped to their playable-detail
 * equivalents so any film-detail request falls back cleanly with 0 failed requests.
 */
const PLAY_ONLY_FILM_FALLBACKS: Record<string, string> = {
  'hands/hands_albedo.png': 'assets/hands/hands_albedo_playable.webp',
  'hands/hands_normal.png': 'assets/hands/hands_normal_playable.webp',
  'hands/hands_orm.png': 'assets/hands/hands_orm_playable.webp',
  'pillars_treasury/treasury_albedo.png': 'assets-playable/pillars_treasury/treasury_rough_albedo.webp',
  'pillars_treasury/treasury_normal.png': 'assets-playable/pillars_treasury/treasury_rough_normal.webp',
  'pillars_treasury/treasury_orm.png': 'assets/pillars_treasury/treasury_rough_orm.png',
  'pillars_treasury/treasury_fallen_figure.glb': 'assets/pillars_treasury/treasury_fallen_figure_rough.glb',
};

export function isPlayOnlyBuild(): boolean {
  return typeof __DTE_PLAY_ONLY__ !== 'undefined' && __DTE_PLAY_ONLY__ === true;
}

/**
 * Rewrites `/assets/<rel>.png` or `/assets/<rel>.webp` URLs to `/assets-playable/<rel>.webp` in live playable mode
 * whenever a pre-built playable WebP exists in `PLAYABLE_WEBP_PATHS`.
 * Capture/film mode (`mode !== 'live'`) keeps original assets untouched.
 */
export function resolvePlayableAssetUrl(url: string, mode: string): string {
  if (mode !== 'live' || (!url.endsWith('.png') && !url.endsWith('.webp'))) return url;
  const marker = '/assets/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const rel = url.slice(idx + marker.length);
  if (!PLAYABLE_WEBP_PATHS.has(rel)) return url;
  const stem = rel.endsWith('.webp') ? rel.slice(0, -5) : rel.slice(0, -4);
  return `${url.slice(0, idx)}/assets-playable/${stem}.webp`;
}

/**
 * Play-only build URL resolver: maps omitted film-tier assets to their playable-detail
 * equivalents and shadows any omitted PNG/WebP to `/assets-playable/` even if film/capture
 * detail is requested, so no omitted file is ever requested on a `--play-only` dist.
 */
export function resolvePlayOnlyAssetUrl(url: string): string {
  const marker = '/assets/';
  const idx = url.indexOf(marker);
  if (idx !== -1) {
    const prefix = url.slice(0, idx);
    const rel = url.slice(idx + marker.length);
    const filmFallback = PLAY_ONLY_FILM_FALLBACKS[rel];
    if (filmFallback) return `${prefix}/${filmFallback}`;
    if (PLAY_ONLY_BYPASSED_ORIGINALS.has(rel)) return url;
    if ((rel.endsWith('.png') || rel.endsWith('.webp')) && PLAYABLE_WEBP_PATHS.has(rel)) {
      const stem = rel.endsWith('.webp') ? rel.slice(0, -5) : rel.slice(0, -4);
      return `${prefix}/assets-playable/${stem}.webp`;
    }
    return url;
  }
  if (url.startsWith('assets/')) {
    const rel = url.slice('assets/'.length);
    const filmFallback = PLAY_ONLY_FILM_FALLBACKS[rel];
    if (filmFallback) return filmFallback;
    if (PLAY_ONLY_BYPASSED_ORIGINALS.has(rel)) return url;
    if ((rel.endsWith('.png') || rel.endsWith('.webp')) && PLAYABLE_WEBP_PATHS.has(rel)) {
      const stem = rel.endsWith('.webp') ? rel.slice(0, -5) : rel.slice(0, -4);
      return `assets-playable/${stem}.webp`;
    }
  }
  return url;
}

export function installPlayableWebpResolver(mode: string): void {
  if (typeof __DTE_PLAY_ONLY__ !== 'undefined' && __DTE_PLAY_ONLY__ === true) {
    THREE.DefaultLoadingManager.setURLModifier((url) =>
      resolveHostedAssetUrl(resolvePlayOnlyAssetUrl(url)),
    );
    return;
  }
  if (mode === 'live') {
    THREE.DefaultLoadingManager.setURLModifier((url) =>
      resolveHostedAssetUrl(resolvePlayableAssetUrl(url, mode)),
    );
  } else {
    THREE.DefaultLoadingManager.setURLModifier((url) => resolveHostedAssetUrl(url));
  }
}
