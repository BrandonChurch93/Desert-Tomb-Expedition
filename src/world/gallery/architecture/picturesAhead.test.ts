import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  addDecodedCopy,
  createPicturesAhead,
  decodedCopyOf,
  type DecodedCopyMeans,
  type PictureQueue,
  type PicturesAheadRenderer,
} from './picturesAhead';
import { ARCH_AIR_PICTURES_AHEAD, ARCH_SMALL_AIR_PICTURES_AHEAD } from './loader';

// A stand-in for three's renderer (it remembers which picture was uploaded at which version) and for the Gallery's
// one queue of uploads: one upload in a drawn frame, lower priority number first, then first come.
interface Stage {
  readonly renderer: PicturesAheadRenderer;
  readonly queue: PictureQueue<PicturesAheadRenderer>;
  readonly uploads: THREE.Texture[];
  readonly queued: () => number;
  readonly drawnByUse: (t: THREE.Texture) => void;
  readonly nextFrame: () => Promise<void>;
}

function stage(): Stage {
  const props = new Map<THREE.Texture, { __version?: number }>();
  const get = (t: THREE.Texture): { __version?: number } => {
    let p = props.get(t);
    if (!p) {
      p = {};
      props.set(t, p);
    }
    return p;
  };
  const uploads: THREE.Texture[] = [];
  const waiting: Array<{ picture: THREE.Texture; priority: number; seq: number }> = [];
  let budget = 1;
  let seq = 0;
  return {
    renderer: { properties: { get } },
    uploads,
    queued: () => waiting.length,
    queue: {
      enqueue: (picture, priority) => {
        waiting.push({ picture, priority, seq: seq++ });
        waiting.sort((a, b) => a.priority - b.priority || a.seq - b.seq);
      },
      pump: () => {
        if (budget <= 0 || waiting.length === 0) return false;
        const { picture } = waiting.shift()!;
        budget = 0;
        uploads.push(picture);
        get(picture).__version = picture.version;
        return true;
      },
    },
    drawnByUse: (t) => {
      get(t).__version = t.version;
    },
    nextFrame: async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      budget = 1;
    },
  };
}

function picture(name: string, arrived = true): THREE.Texture {
  const t = new THREE.Texture(arrived ? ({ width: 4, height: 4 } as unknown as HTMLImageElement) : null);
  t.name = name;
  if (arrived) t.needsUpdate = true;
  return t;
}

describe("the Hall's pictures uploaded ahead (Rulings 538ht and 538hy, Candidate A)", () => {
  it('hands its arrived pictures to the one queue, which uploads one in a drawn frame however often the Hall is drawn', async () => {
    const s = stage();
    const ahead = createPicturesAhead(s.queue);
    const packs = ['pack_0', 'pack_1', 'pack_2', 'pack_3'].map((n) => picture(n));
    packs.forEach((p) => ahead.add(() => p, 0));
    for (let frame = 0; frame < 4; frame++) {
      expect(ahead.step(s.renderer)).toBe(true);
      expect(ahead.step(s.renderer)).toBe(false);
      expect(ahead.step(s.renderer)).toBe(false);
      expect(s.uploads.length).toBe(frame + 1);
      await s.nextFrame();
    }
    expect(s.uploads).toEqual(packs);
    expect(ahead.waiting()).toBe(0);
    expect(ahead.step(s.renderer)).toBe(false);
    expect(s.uploads.length).toBe(4);
  });

  it('puts the sheets of light (priority 0) before the air pictures (priority 1), whichever was added first', async () => {
    const s = stage();
    const ahead = createPicturesAhead(s.queue);
    const mist = picture('floor_mist_density');
    const pack = picture('pack_0');
    ahead.add(() => mist, 1);
    ahead.add(() => pack, 0);
    expect(ahead.step(s.renderer)).toBe(true);
    await s.nextFrame();
    expect(ahead.step(s.renderer)).toBe(true);
    expect(s.uploads).toEqual([pack, mist]);
  });

  it('hands over only a picture whose file has arrived, and hands it over when it has', async () => {
    const s = stage();
    const ahead = createPicturesAhead(s.queue);
    let soot: THREE.Texture | null = null;
    const late = picture('sand_mound_dust', false);
    ahead.add(() => soot, 1);
    ahead.add(() => late, 1);
    expect(ahead.step(s.renderer)).toBe(false);
    expect(s.queued()).toBe(0);
    expect(ahead.waiting()).toBe(2);
    await s.nextFrame();
    soot = picture('soot_arc');
    expect(ahead.step(s.renderer)).toBe(true);
    expect(s.uploads).toEqual([soot]);
    expect(ahead.waiting()).toBe(1);
    await s.nextFrame();
    (late as { image: unknown }).image = { width: 240, height: 104 };
    late.needsUpdate = true;
    expect(ahead.step(s.renderer)).toBe(true);
    expect(s.uploads).toEqual([soot, late]);
    expect(ahead.waiting()).toBe(0);
  });

  it('asks for no upload in the frame after the lit set changed, and goes on in the frame after that', async () => {
    const s = stage();
    const ahead = createPicturesAhead(s.queue);
    const a = picture('pack_0');
    const b = picture('pack_1');
    ahead.add(() => a, 0);
    ahead.add(() => b, 0);
    ahead.holdNextFrame();
    expect(ahead.step(s.renderer)).toBe(false);
    expect(ahead.step(s.renderer)).toBe(false);
    expect(s.uploads.length).toBe(0);
    // handed over all the same: only the upload waits
    expect(s.queued()).toBe(2);
    await s.nextFrame();
    expect(ahead.step(s.renderer)).toBe(true);
    await s.nextFrame();
    ahead.holdNextFrame();
    expect(ahead.step(s.renderer)).toBe(false);
    await s.nextFrame();
    expect(ahead.step(s.renderer)).toBe(true);
    expect(s.uploads).toEqual([a, b]);
  });

  it('does not hand over a picture that was already uploaded by being drawn', () => {
    const s = stage();
    const ahead = createPicturesAhead(s.queue);
    const a = picture('pack_0');
    const b = picture('pack_1');
    ahead.add(() => a, 0);
    ahead.add(() => b, 0);
    s.drawnByUse(a);
    expect(ahead.step(s.renderer)).toBe(true);
    expect(s.uploads).toEqual([b]);
    expect(s.queued()).toBe(0);
    expect(ahead.waiting()).toBe(0);
  });

  it('forgets what it was asked for when the Hall is taken down', () => {
    const s = stage();
    const ahead = createPicturesAhead(s.queue);
    ahead.add(() => null, 1);
    ahead.clear();
    expect(ahead.waiting()).toBe(0);
    expect(ahead.step(s.renderer)).toBe(false);
  });

  it('names the four air maps that are decoded and uploaded ahead, and nothing shared', () => {
    expect([...ARCH_AIR_PICTURES_AHEAD].sort()).toEqual(
      ['cobweb_drapes_albedo', 'cobweb_drapes_film', 'floor_mist_density', 'floor_mist_shape'].sort(),
    );
    for (const name of ARCH_AIR_PICTURES_AHEAD) expect(name).not.toMatch(/flame|smoke|scorpion/);
  });

  it('names the two small air maps that are uploaded ahead as they are, and nothing shared', () => {
    expect([...ARCH_SMALL_AIR_PICTURES_AHEAD].sort()).toEqual(['torch_fan_body', 'void_curtain_albedo']);
    for (const name of ARCH_SMALL_AIR_PICTURES_AHEAD) {
      expect(name).not.toMatch(/flame|smoke|scorpion/);
      expect(ARCH_AIR_PICTURES_AHEAD).not.toContain(name);
    }
  });

  it('makes no copy where the browser cannot decode ahead: the picture stays as it was loaded', async () => {
    // Node has no createImageBitmap.
    expect(typeof createImageBitmap).toBe('undefined');
    const image = { src: 'http://host/pack_0.webp', width: 8, height: 8, complete: true };
    const tex = new THREE.Texture(image as unknown as HTMLImageElement);
    tex.needsUpdate = true;
    expect(await addDecodedCopy(tex)).toBe(false);
    expect(tex.image).toBe(image);
    expect(tex.version).toBe(1);
  });
});

describe('a decoded copy for a picture of the Hall that has arrived (Ruling 538hy, Candidate A)', () => {
  const URL_0 = 'http://host/assets/gallery/architecture/lightmaps/pack_0.webp';

  interface Means {
    readonly means: DecodedCopyMeans;
    readonly read: string[];
    readonly options: ImageBitmapOptions[];
    readonly bitmap: { width: number; height: number; closed: number; close: () => void };
    readonly decode: { resolve: () => void; reject: () => void };
  }

  function fakeMeans(opts: { ok?: boolean; bitmapSize?: number } = {}): Means {
    const read: string[] = [];
    const options: ImageBitmapOptions[] = [];
    const size = opts.bitmapSize ?? 8;
    const bitmap = {
      width: size,
      height: size,
      closed: 0,
      close(): void {
        this.closed += 1;
      },
    };
    let resolve: () => void = () => undefined;
    let reject: () => void = () => undefined;
    const decoded = new Promise<ImageBitmap>((res, rej) => {
      resolve = () => res(bitmap as unknown as ImageBitmap);
      reject = () => rej(new Error('no decode'));
    });
    return {
      read,
      options,
      bitmap,
      decode: { resolve: () => resolve(), reject: () => reject() },
      means: {
        read: async (url) => {
          read.push(url);
          return { ok: opts.ok !== false, blob: async () => ({ size: 1 }) as unknown as Blob };
        },
        createImageBitmap: (_blob, o) => {
          options.push(o);
          return decoded;
        },
      },
    };
  }

  // A picture as three's own loader hands it on: an <img> that has loaded, marked for upload once.
  function arrived(): { tex: THREE.Texture; image: HTMLImageElement } {
    const image = { src: URL_0, width: 8, height: 8, complete: true } as unknown as HTMLImageElement;
    const tex = new THREE.Texture(image);
    tex.needsUpdate = true;
    return { tex, image };
  }

  it('leaves the picture as it was loaded until the copy is ready, and reads the very file the <img> was loaded from', async () => {
    const m = fakeMeans();
    const { tex, image } = arrived();
    const made = addDecodedCopy(tex, m.means);
    expect(decodedCopyOf(tex)).toBe(made);
    await Promise.resolve();
    expect(m.read).toEqual([URL_0]);
    expect(tex.image).toBe(image);
    expect(tex.version).toBe(1);
    m.decode.resolve();
    await made;
  });

  it('asks for the copy with no turning, no multiplying by alpha and no colour conversion', async () => {
    const m = fakeMeans();
    const made = addDecodedCopy(arrived().tex, m.means);
    m.decode.resolve();
    await made;
    expect(m.options).toEqual([{ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }]);
  });

  it("puts the copy in the <img>'s place when it is ready, marks the picture for upload, and closes it with the picture", async () => {
    const m = fakeMeans();
    const { tex } = arrived();
    const made = addDecodedCopy(tex, m.means);
    m.decode.resolve();
    expect(await made).toBe(true);
    expect(tex.image).toBe(m.bitmap);
    expect(tex.version).toBe(2);
    expect(m.bitmap.closed).toBe(0);
    tex.dispose();
    expect(m.bitmap.closed).toBe(1);
  });

  it('is asked for once however often it is asked', async () => {
    const m = fakeMeans();
    const { tex } = arrived();
    const made = addDecodedCopy(tex, m.means);
    expect(addDecodedCopy(tex, m.means)).toBe(made);
    m.decode.resolve();
    await made;
    expect(m.read).toEqual([URL_0]);
  });

  it('keeps the <img> when the file cannot be read, the copy cannot be made, or the copy is not the size of the <img>', async () => {
    const unread = fakeMeans({ ok: false });
    const a = arrived();
    expect(await addDecodedCopy(a.tex, unread.means)).toBe(false);
    expect(unread.options).toEqual([]);
    expect(a.tex.image).toBe(a.image);

    const failed = fakeMeans();
    const b = arrived();
    const madeB = addDecodedCopy(b.tex, failed.means);
    failed.decode.reject();
    expect(await madeB).toBe(false);
    expect(b.tex.image).toBe(b.image);
    expect(b.tex.version).toBe(1);

    const wrong = fakeMeans({ bitmapSize: 4 });
    const c = arrived();
    const madeC = addDecodedCopy(c.tex, wrong.means);
    wrong.decode.resolve();
    expect(await madeC).toBe(false);
    expect(c.tex.image).toBe(c.image);
    expect(wrong.bitmap.closed).toBe(1);
  });

  it('closes a copy that arrives after the picture was taken down, and leaves the picture alone', async () => {
    const m = fakeMeans();
    const { tex, image } = arrived();
    const made = addDecodedCopy(tex, m.means);
    tex.dispose();
    m.decode.resolve();
    expect(await made).toBe(false);
    expect(tex.image).toBe(image);
    expect(m.bitmap.closed).toBe(1);
  });

  it('makes no copy of a picture whose file has not arrived', async () => {
    const m = fakeMeans();
    expect(await addDecodedCopy(new THREE.Texture(), m.means)).toBe(false);
    expect(m.read).toEqual([]);
  });

  it('knows no copy of a picture nobody asked one of', () => {
    expect(decodedCopyOf(new THREE.Texture())).toBeUndefined();
  });
});
