// Self-hosted SIL OFL 1.1 regular-weight serif font for world-space floating words.
// Loaded from the pinned @fontsource/gelasio package bundled by Vite into dist/assets/
// (zero outside hosts; license carried in node_modules/@fontsource/gelasio/LICENSE and
// written into dist/THIRD-PARTY-NOTICES.txt at build time).

import gelasioRegularWoff2Url from '@fontsource/gelasio/files/gelasio-latin-400-normal.woff2?url';
import { resolveHostedAssetUrl } from '../core/assetUrl';

export const MESSAGE_FONT_FAMILY = 'Gelasio';
export const MESSAGE_FONT_WEIGHT = '400';
export const MESSAGE_FONT_STYLE = 'normal';
export const MESSAGE_FONT_PACKAGE = '@fontsource/gelasio@5.3.0';
export const MESSAGE_FONT_LICENSE = 'OFL-1.1';
export const MESSAGE_FONT_URL: string = gelasioRegularWoff2Url;

export interface LoadedFontFaceSummary {
  family: string;
  weight: string;
  style: string;
  status: string;
}

let loadPromise: Promise<LoadedFontFaceSummary[]> | null = null;

function stripQuotes(name: string): string {
  return name.replace(/^['"]+|['"]+$/g, '');
}

/** Read currently loaded FontFace entries live from document.fonts (never assumed). */
export function getLoadedMessageFontFaces(): LoadedFontFaceSummary[] {
  if (typeof document === 'undefined' || !document.fonts) return [];
  const faces: LoadedFontFaceSummary[] = [];
  document.fonts.forEach((f) => {
    if (f.status === 'loaded') {
      faces.push({
        family: stripQuotes(f.family),
        weight: String(f.weight),
        style: String(f.style),
        status: String(f.status),
      });
    }
  });
  return faces;
}

/** True iff the bundled regular-weight Gelasio face is actually loaded in document.fonts. */
export function isMessageFontLoadedInBrowser(): boolean {
  if (typeof document === 'undefined' || !document.fonts) return false;
  const loaded = getLoadedMessageFontFaces().some(
    (f) =>
      f.family === MESSAGE_FONT_FAMILY &&
      (f.weight === MESSAGE_FONT_WEIGHT || f.weight === 'normal') &&
      f.style === MESSAGE_FONT_STYLE &&
      f.status === 'loaded',
  );
  if (!loaded) return false;
  return document.fonts.check(`${MESSAGE_FONT_WEIGHT} 32px "${MESSAGE_FONT_FAMILY}"`);
}

/**
 * Load and register the bundled regular-weight Gelasio face via FontFace.
 * Rejects on failure in browser environments so captures never draw with a machine font.
 * Safe no-op in headless Node environments without document/FontFace.
 */
export function ensureMessageFontLoaded(): Promise<LoadedFontFaceSummary[]> {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined' || !document.fonts) {
    return Promise.resolve([]);
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    if (isMessageFontLoadedInBrowser()) {
      return getLoadedMessageFontFaces();
    }
    const face = new FontFace(
      MESSAGE_FONT_FAMILY,
      `url("${resolveHostedAssetUrl(MESSAGE_FONT_URL)}") format("woff2")`,
      {
        weight: MESSAGE_FONT_WEIGHT,
        style: MESSAGE_FONT_STYLE,
        display: 'block',
      },
    );
    const loadedFace = await face.load();
    document.fonts.add(loadedFace);
    await document.fonts.ready;

    if (!isMessageFontLoadedInBrowser()) {
      throw new Error(
        `Required message font "${MESSAGE_FONT_FAMILY}" (${MESSAGE_FONT_WEIGHT}) did not report loaded in document.fonts; refusing to fall back to a machine font.`,
      );
    }
    return getLoadedMessageFontFaces();
  })();

  return loadPromise;
}

// Module-level await in browsers ensures the bundled font is loaded before any message
// sprite is drawn and before window.__DTE__.ready resolves for any capture.
if (typeof document !== 'undefined' && typeof FontFace !== 'undefined' && document.fonts) {
  await ensureMessageFontLoaded();
}
