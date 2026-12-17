import * as THREE from 'three';

/**
 * Rulings 538ht and 538hy, Candidate A: the Hall's own pictures go to the graphics card ahead of their first use.
 *
 * Before this the four sheets of baked torch light (lightmaps/pack_0..3.webp) were uploaded inside the light sum of
 * the frame that first lit one of their torches, and the cobwebs', floor mist's, soot arc's and sand dust's maps
 * inside the room capture of that same frame: measured 61 + 55 ms on the desktop page and 91 + 11 ms in the headset
 * session, on software drawing, on top of everything else a lit-set change does.
 *
 * The Gallery has ONE queue of uploads, at most one upload in a drawn frame: the kings' (kings/fireUpload.ts,
 * Ruling 538hs). The Hall hands its pictures to that queue and adds nothing of its own to a frame:
 *  - a picture is handed over only when its file has arrived;
 *  - a picture that has already been uploaded by being drawn is not handed over at all;
 *  - the Hall asks the queue for its one upload from its own draw as well, so the queue moves when no king is drawn,
 *    but never in the frame that follows a change of the lit set.
 * The upload is three's own (`initTexture`) of the picture exactly as the first draw would have uploaded it.
 */

/** A picture of the Hall: null (or undefined) until its file has arrived. */
export type PictureSource = () => THREE.Texture | null | undefined;

/** The Gallery's one queue of uploads (kings/fireUpload.ts). */
export interface PictureQueue<R> {
  readonly enqueue: (picture: THREE.Texture, priority: number) => void;
  /** Uploads one waiting picture if this drawn frame has not had its upload yet; true when it did. */
  readonly pump: (renderer: R) => boolean;
}

export interface PicturesAheadRenderer {
  readonly properties?: { get: (texture: THREE.Texture) => unknown };
}

export interface PicturesAhead<R> {
  /** A picture to upload ahead; lower `priority` first (0: needed by the first torch that can be lit). */
  readonly add: (source: PictureSource, priority?: number) => void;
  /** The lit set has changed: the Hall asks for no upload in the next drawn frame. */
  readonly holdNextFrame: () => void;
  /** Called from every draw of the Hall. True when the Gallery's queue uploaded a picture on this call. */
  readonly step: (renderer: R) => boolean;
  /** Pictures of the Hall whose files have not arrived yet. */
  readonly waiting: () => number;
  readonly clear: () => void;
}

function hasArrived(picture: THREE.Texture): boolean {
  const image = picture.image as { complete?: boolean; width?: number } | null | undefined;
  if (!image || picture.version === 0) return false;
  return image.complete !== false && (image.width ?? 0) > 0;
}

function isUploaded(renderer: PicturesAheadRenderer, picture: THREE.Texture): boolean {
  const props = renderer.properties?.get(picture) as { __version?: number } | undefined;
  return props !== undefined && props.__version === picture.version;
}

export function createPicturesAhead<R extends PicturesAheadRenderer>(queue: PictureQueue<R>): PicturesAhead<R> {
  let sources: Array<{ source: PictureSource; priority: number }> = [];
  let held = false;
  let heldThisFrame = false;
  return {
    add: (source, priority = 0) => {
      sources.push({ source, priority });
    },
    holdNextFrame: () => {
      held = true;
    },
    step: (renderer) => {
      if (sources.length > 0) {
        sources = sources.filter((entry) => {
          const picture = entry.source();
          if (!picture || !hasArrived(picture)) return true;
          if (!isUploaded(renderer, picture)) queue.enqueue(picture, entry.priority);
          return false;
        });
      }
      if (held) {
        held = false;
        heldThisFrame = true;
        queueMicrotask(() => {
          heldThisFrame = false;
        });
      }
      if (heldThisFrame) return false;
      return queue.pump(renderer);
    },
    waiting: () => sources.length,
    clear: () => {
      sources = [];
    },
  };
}

/** What the browser gives for reading a file it already has and decoding it off the page's own thread. */
export interface DecodedCopyMeans {
  /** The file at `url`, from the browser's own store of files it has fetched where it has one. */
  readonly read: (url: string) => Promise<{ ok: boolean; blob: () => Promise<Blob> }>;
  readonly createImageBitmap: (blob: Blob, options: ImageBitmapOptions) => Promise<ImageBitmap>;
}

function browserMeans(): DecodedCopyMeans | null {
  if (typeof createImageBitmap !== 'function' || typeof fetch !== 'function') return null;
  return {
    read: (url) => fetch(url, { cache: 'force-cache' }),
    createImageBitmap: (blob, options) => createImageBitmap(blob, options),
  };
}

const decodedCopies = new WeakMap<THREE.Texture, Promise<boolean>>();

/**
 * Resolves true once `picture` holds its decoded copy (and so uploads as a copy, not as a decode); false where no
 * copy could be made. Undefined for a picture nobody asked a copy of.
 */
export function decodedCopyOf(picture: THREE.Texture): Promise<boolean> | undefined {
  return decodedCopies.get(picture);
}

/**
 * Gives a picture that HAS ARRIVED (three's own loader has loaded its `<img>`) a decoded copy of itself.
 *
 * The picture is loaded exactly as before, by the same request at the same moment: what waits for it goes on when
 * it did before. That matters. The order in which the Gallery's parts are built follows from when their files
 * arrive, three draws opaque things in the order their materials were made, and where two surfaces lie in one
 * plane the later one shows: loading the sheets of light any other way (one fetch, decoded before it is handed on)
 * was measured to change one pixel of the fixed Gallery view.
 *
 * Uploading an `<img>` decodes it inside the upload: measured 20 to 24 ms a sheet of light and 29 to 35 ms for the
 * cobwebs' map, on the page's own thread, and decoding the `<img>` first does not help. So the file is read a
 * second time (`cache: 'force-cache'`: from the browser's store of fetched files, without asking the host, where
 * the host lets the browser keep files; fetched again where it does not) and decoded off the page's thread with no
 * turning, no multiplying by alpha and no colour conversion: what three asks of the browser for an `<img>` with
 * `flipY` off, `premultiplyAlpha` off and three's own colour handling, measured byte for byte the same texels.
 * The copy takes the `<img>`'s place in the picture; its upload was measured at 3 ms a sheet and 8 ms for the
 * cobwebs' map.
 *
 * The promise (also `decodedCopyOf`) resolves false, and the picture is left as it is, where the browser cannot do
 * this, the read fails, or the copy is not the size of the `<img>`.
 */
export function addDecodedCopy(
  picture: THREE.Texture,
  means: DecodedCopyMeans | null = browserMeans(),
): Promise<boolean> {
  const known = decodedCopies.get(picture);
  if (known) return known;
  const image = picture.image as { src?: string; currentSrc?: string; width?: number; height?: number } | null;
  const url = image?.currentSrc || image?.src;
  const made =
    !means || !image || !url
      ? Promise.resolve(false)
      : (async (): Promise<boolean> => {
          let gone = false;
          const onDispose = (): void => {
            gone = true;
          };
          picture.addEventListener('dispose', onDispose);
          try {
            const res = await means.read(url);
            if (!res.ok) return false;
            const bitmap = await means.createImageBitmap(await res.blob(), {
              imageOrientation: 'none',
              premultiplyAlpha: 'none',
              colorSpaceConversion: 'none',
            });
            if (gone || picture.image !== image || bitmap.width !== image.width || bitmap.height !== image.height) {
              bitmap.close();
              return false;
            }
            picture.image = bitmap;
            picture.needsUpdate = true;
            picture.addEventListener('dispose', () => bitmap.close());
            return true;
          } catch {
            return false;
          } finally {
            picture.removeEventListener('dispose', onDispose);
          }
        })();
  decodedCopies.set(picture, made);
  return made;
}
