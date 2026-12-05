// Task 92: verify that the still tool refuses to write a black frame of a lit view
// and surfaces WebGL context-loss / console diagnostics loudly.
import { describe, it, expect } from 'vitest';
import { assertNotBlackFrame } from './lib/session.mjs';

function makeRgba(width, height, r, g, b, a) {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  return { width, height, data };
}

describe('still tool black-frame guard (Task 92)', () => {
  it('throws loudly on an all-zero RGBA buffer (e.g. WebGL context loss / failed readRenderTargetPixels) for a lit view', () => {
    const px = makeRgba(16, 9, 0, 0, 0, 0);
    expect(() =>
      assertNotBlackFrame(px, {
        view: 'gallery.test',
        glStatus: { lost: true, error: 37442, events: ['webglcontextlost:'] },
        consoleLines: ['[warning] WebGL context lost'],
      }),
    ).toThrow(/Refusing to write black frame for lit view "gallery\.test" \(16x9\): WebGL context lost/);
  });

  it('throws loudly on an opaque black frame (RGB=0, A=255) for a lit view even without glStatus', () => {
    const px = makeRgba(16, 9, 0, 0, 0, 255);
    expect(() =>
      assertNotBlackFrame(px, {
        view: 'camp.fit',
      }),
    ).toThrow(/Refusing to write black frame for lit view "camp\.fit" \(16x9\): all RGB channels are 0/);
  });

  it('passes on a lit frame containing non-zero RGB pixels', () => {
    const px = makeRgba(16, 9, 0, 0, 0, 255);
    px.data[0] = 42;
    const stats = assertNotBlackFrame(px, {
      view: 'gallery.look',
      glStatus: { lost: false, error: 0, events: [] },
    });
    expect(stats.maxRgb).toBe(42);
    expect(stats.maxAlpha).toBe(255);
    expect(stats.nonZeroRgbPixels).toBe(1);
  });

  it('allows an all-black frame for the standins diagnostic when WebGL context is healthy', () => {
    const px = makeRgba(16, 9, 0, 0, 0, 255);
    const stats = assertNotBlackFrame(px, {
      view: 'gallery.look',
      diagnostic: 'standins',
      glStatus: { lost: false, error: 0, events: [] },
    });
    expect(stats.maxRgb).toBe(0);
  });

  it('still throws on standins diagnostic if WebGL context was lost', () => {
    const px = makeRgba(16, 9, 0, 0, 0, 0);
    expect(() =>
      assertNotBlackFrame(px, {
        view: 'gallery.look',
        diagnostic: 'standins',
        glStatus: { lost: true, error: 0, events: ['webglcontextlost:'] },
      }),
    ).toThrow(/WebGL context lost/);
  });
});
