import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { resolveHostedAssetUrl } from './assetUrl';
import { isPlayOnlyBuild } from './playableWebp';
import { resolvePlayableKtx2Url } from './ktx2Manifest';

let sharedLoader: KTX2Loader | null = null;
let origTextureLoad: typeof THREE.TextureLoader.prototype.load | null = null;
let onKtx2TextureReady: ((tex: THREE.Texture) => void) | null = null;

/**
 * Registers a callback fired whenever a KTX2 texture finishes worker transcoding and its
 * compressed mipmaps are ready for GPU upload (Order 240: budgeted per-frame VR upload queue).
 */
export function setOnKtx2TextureReady(cb: ((tex: THREE.Texture) => void) | null): void {
  onKtx2TextureReady = cb;
}

/**
 * Returns the initialized shared KTX2Loader in live/play-only mode, or null in capture/test mode.
 */
export function getSharedKtx2Loader(): KTX2Loader | null {
  return sharedLoader;
}

/**
 * Initializes the shared KTX2Loader once per renderer (live mode only) with the in-build `/basis/`
 * transcoder (no external network at play time) and installs a transparent TextureLoader hook
 * for the pilot KTX2 maps with clean fallback to the original WebP on error.
 */
export function initKtx2Runtime(renderer: THREE.WebGLRenderer, mode: string): KTX2Loader | null {
  if (mode !== 'live' && !isPlayOnlyBuild()) return null;
  if (sharedLoader) return sharedLoader;

  const loader = new KTX2Loader();
  const basePath = resolveHostedAssetUrl('/basis/');
  loader.setTranscoderPath(basePath.endsWith('/') ? basePath : `${basePath}/`);
  loader.setWorkerLimit(2);
  loader.detectSupport(renderer);
  sharedLoader = loader;

  if (!origTextureLoad) {
    origTextureLoad = THREE.TextureLoader.prototype.load;
    const savedOrig = origTextureLoad;

    THREE.TextureLoader.prototype.load = function ktx2InterceptLoad(
      this: THREE.TextureLoader,
      url: string,
      onLoad?: (data: THREE.Texture<HTMLImageElement>) => void,
      onProgress?: (event: ProgressEvent) => void,
      onError?: (err: unknown) => void,
    ): THREE.Texture<HTMLImageElement> {
      const activeLoader = sharedLoader;
      if (!activeLoader) {
        return savedOrig.call(this, url, onLoad, onProgress, onError);
      }

      const fullUrl = this.path ? `${this.path}${url}` : url;
      const ktx2Rel = resolvePlayableKtx2Url(fullUrl);
      if (!ktx2Rel) {
        return savedOrig.call(this, url, onLoad, onProgress, onError);
      }

      const ktx2Url = resolveHostedAssetUrl(ktx2Rel);
      // Synchronous CompressedTexture placeholder so callers setting wrapS/wrapT/colorSpace/flipY
      // before onLoad fires mutate the exact texture instance that receives the transcoded mipmaps.
      const placeholder = new THREE.CompressedTexture([], 1, 1);
      // Compressed GPU textures (BC7/ASTC/ETC2) carry pre-baked mipmaps and cannot call
      // gl.generateMipmap (WebGL2 GL_INVALID_OPERATION). Lock generateMipmaps = false so no
      // caller setting tex.generateMipmaps = true after load can trigger a mipmap warning.
      Object.defineProperty(placeholder, 'generateMipmaps', {
        get: () => false,
        set: () => {},
        enumerable: true,
        configurable: true,
      });
      placeholder.flipY = false;

      activeLoader.load(
        ktx2Url,
        (loaded) => {
          placeholder.mipmaps = loaded.mipmaps;
          placeholder.image = loaded.image;
          placeholder.format = loaded.format;
          placeholder.type = loaded.type;
          placeholder.minFilter = loaded.minFilter;
          placeholder.magFilter = loaded.magFilter;
          placeholder.generateMipmaps = false;
          placeholder.premultiplyAlpha = loaded.premultiplyAlpha;
          placeholder.unpackAlignment = loaded.unpackAlignment;
          placeholder.flipY = false;
          if (placeholder.colorSpace === THREE.NoColorSpace && loaded.colorSpace !== THREE.NoColorSpace) {
            placeholder.colorSpace = loaded.colorSpace;
          }
          placeholder.needsUpdate = true;
          onKtx2TextureReady?.(placeholder);
          onLoad?.(placeholder as unknown as THREE.Texture<HTMLImageElement>);
        },
        onProgress,
        () => {
          // Clean fallback to original WebP/PNG if KTX2 fetch or transcode fails.
          savedOrig.call(this, url, onLoad, onProgress, onError);
        },
      );

      return placeholder as unknown as THREE.Texture<HTMLImageElement>;
    };
  }

  return loader;
}

/** Test-only helper to restore TextureLoader and dispose the shared KTX2Loader. */
export function resetKtx2RuntimeForTest(): void {
  onKtx2TextureReady = null;
  if (origTextureLoad) {
    THREE.TextureLoader.prototype.load = origTextureLoad;
    origTextureLoad = null;
  }
  if (sharedLoader) {
    sharedLoader.dispose();
    sharedLoader = null;
  }
}
