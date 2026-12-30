import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const nodeRequire = createRequire(import.meta.url);

const ROOT = resolve(__dirname, '../..');
const PUBLIC_DIR = join(ROOT, 'public');

// Matches three/examples/jsm/loaders/KTX2Loader.js TranscoderFormat
const TRANSCODER_FORMAT = {
  ETC1: 0,
  ETC2: 1,
  ASTC_4x4: 10,
} as const;

interface Ktx2Entry {
  label: string;
  bytes: Uint8Array;
}

function walkKtx2(dir: string, out: string[] = []): string[] {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) walkKtx2(p, out);
    else if (ent.name.endsWith('.ktx2')) out.push(p);
  }
  return out;
}

function extractGlbKtx2(glbPath: string): Ktx2Entry[] {
  const buf = readFileSync(glbPath);
  if (buf.byteLength < 20 || buf.subarray(0, 4).toString('ascii') !== 'glTF') return [];
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
    images?: Array<{ mimeType?: string; bufferView?: number; name?: string }>;
    bufferViews?: Array<{ byteOffset?: number; byteLength: number }>;
  };
  const binOff = 20 + jsonLen + 8;
  const out: Ktx2Entry[] = [];
  for (let i = 0; i < (json.images?.length ?? 0); i++) {
    const img = json.images![i];
    if (img.mimeType === 'image/ktx2' && img.bufferView !== undefined) {
      const bv = json.bufferViews![img.bufferView];
      const start = binOff + (bv.byteOffset ?? 0);
      out.push({
        label: `${relative(ROOT, glbPath)}#image[${i}](${img.name ?? 'unnamed'})`,
        bytes: new Uint8Array(buf.buffer, buf.byteOffset + start, bv.byteLength),
      });
    }
  }
  return out;
}

function collectAllShippedKtx2(): Ktx2Entry[] {
  const standalone = walkKtx2(PUBLIC_DIR)
    .sort()
    .map((p) => ({
      label: relative(ROOT, p),
      bytes: new Uint8Array(readFileSync(p)),
    }));
  const embedded = extractGlbKtx2(join(PUBLIC_DIR, 'assets-playable/corridors/corridors_hero.glb'));
  return [...standalone, ...embedded];
}

describe('Order 363: Quest KTX2 ASTC/ETC2 transcode audit', () => {
  it('KTX2Loader selects ASTC_4x4 (priority 1) for UASTC and ETC1/ETC2 (priority 1) for ETC1S on Quest', () => {
    const loaderSrc = readFileSync(
      join(ROOT, 'node_modules/three/examples/jsm/loaders/KTX2Loader.js'),
      'utf8',
    );
    expect(loaderSrc).toMatch(/if:\s*'astcSupported'[\s\S]*?priorityUASTC:\s*1/);
    expect(loaderSrc).toMatch(/if:\s*'etc2Supported'[\s\S]*?priorityETC1S:\s*1/);
  });

  it('transcodes every shipped KTX2 texture (standalone + GLB-embedded) at every mip level to Quest ASTC/ETC2 with exact byte sizes', async () => {
    const wasmBinary = readFileSync(join(PUBLIC_DIR, 'basis/basis_transcoder.wasm'));
    const jsSource = readFileSync(join(PUBLIC_DIR, 'basis/basis_transcoder.js'), 'utf8');
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const BASIS = new Function('require', '__dirname', '__filename', `${jsSource}\nreturn BASIS;`)(
      nodeRequire,
      join(PUBLIC_DIR, 'basis'),
      join(PUBLIC_DIR, 'basis/basis_transcoder.js'),
    ) as (opts: {
      wasmBinary: Buffer;
    }) => Promise<{
      initializeBasis(): void;
      KTX2File: new (data: Uint8Array) => {
        isValid(): boolean;
        isUASTC(): boolean;
        getHasAlpha(): boolean;
        getWidth(): number;
        getHeight(): number;
        getLevels(): number;
        getFaces(): number;
        getLayers(): number;
        startTranscoding(): boolean;
        getImageLevelInfo(mip: number, layer: number, face: number): {
          origWidth: number;
          origHeight: number;
          width: number;
          height: number;
        };
        getImageTranscodedSizeInBytes(mip: number, layer: number, face: number, fmt: number): number;
        transcodeImage(
          dst: Uint8Array,
          mip: number,
          layer: number,
          face: number,
          fmt: number,
          decodeFlags: number,
          channel0: number,
          channel1: number,
        ): boolean;
        close(): void;
        delete(): void;
      };
    }>;

    const BasisModule = await BASIS({ wasmBinary });
    BasisModule.initializeBasis();
    const { KTX2File } = BasisModule;

    const textures = collectAllShippedKtx2();
    expect(textures.length).toBeGreaterThanOrEqual(216);

    const failures: string[] = [];
    let totalMips = 0;

    for (const item of textures) {
      const ktx2 = new KTX2File(item.bytes);
      try {
        if (!ktx2.isValid()) {
          failures.push(`${item.label}: isValid() returned false`);
          continue;
        }
        const isUASTC = ktx2.isUASTC();
        const hasAlpha = ktx2.getHasAlpha();
        const width = ktx2.getWidth();
        const height = ktx2.getHeight();
        const levelCount = ktx2.getLevels();
        const faceCount = ktx2.getFaces();
        const layerCount = ktx2.getLayers() || 1;

        if (width % 4 !== 0 || height % 4 !== 0) {
          failures.push(`${item.label}: base dims ${width}x${height} not multiple of 4`);
        }
        const fullMipCount = 1 + Math.floor(Math.log2(Math.max(width, height)));
        if (levelCount !== fullMipCount) {
          failures.push(`${item.label}: levelCount=${levelCount} != fullMipCount=${fullMipCount}`);
        }

        const tf = isUASTC
          ? TRANSCODER_FORMAT.ASTC_4x4
          : hasAlpha
            ? TRANSCODER_FORMAT.ETC2
            : TRANSCODER_FORMAT.ETC1;
        const blockBytes = tf === TRANSCODER_FORMAT.ETC1 ? 8 : 16;

        if (!ktx2.startTranscoding()) {
          failures.push(`${item.label}: startTranscoding() failed`);
          continue;
        }

        for (let face = 0; face < faceCount; face++) {
          for (let mip = 0; mip < levelCount; mip++) {
            for (let layer = 0; layer < layerCount; layer++) {
              totalMips++;
              const info = ktx2.getImageLevelInfo(mip, layer, face);
              const mipW = levelCount > 1 ? info.origWidth : info.width;
              const mipH = levelCount > 1 ? info.origHeight : info.height;
              const expW = Math.max(1, width >> mip);
              const expH = Math.max(1, height >> mip);
              if (mipW !== expW || mipH !== expH) {
                failures.push(`${item.label} mip ${mip}: dims ${mipW}x${mipH} != ${expW}x${expH}`);
              }
              const size = ktx2.getImageTranscodedSizeInBytes(mip, layer, face, tf);
              const expectedBytes = Math.ceil(mipW / 4) * Math.ceil(mipH / 4) * blockBytes;
              if (size !== expectedBytes) {
                failures.push(
                  `${item.label} mip ${mip} (${mipW}x${mipH}): size ${size} != expected ${expectedBytes}`,
                );
              }
              const dst = new Uint8Array(size);
              if (!ktx2.transcodeImage(dst, mip, layer, face, tf, 0, -1, -1)) {
                failures.push(`${item.label} mip ${mip} (${mipW}x${mipH}): transcodeImage() failed`);
              }
            }
          }
        }
      } finally {
        ktx2.close();
        ktx2.delete();
      }
    }

    expect(totalMips).toBeGreaterThanOrEqual(2272);
    expect(failures).toEqual([]);
  }, 60_000);
});
