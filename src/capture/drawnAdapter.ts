// window.drawn adapter (FR-1 / Round 475): exposes { ready, info(), frame(n) } for the 4K Recorder
// while delegating all deterministic state and drawing to Engine's kit-governed film runner.

import type { Engine, FrameResult, RenderFilmFrameOptions } from '../core/engine';

export interface DrawnInfo {
  readonly fps: number;
  readonly frames: number;
  readonly width: number;
  readonly height: number;
  readonly shotId: string;
  readonly startTick: number;
  readonly endTick: number;
  readonly tickHz: number;
  readonly wiredShots: number;
}

export interface DrawnAdapter {
  readonly ready: Promise<void>;
  info: (shotId?: string) => DrawnInfo;
  frame: (
    n: number,
    shotId?: string,
    options?: RenderFilmFrameOptions,
  ) => FrameResult & { shotId: string; frame: number; tick: number };
}

export function createDrawnAdapter(engine: Engine, ready: Promise<void>): DrawnAdapter {
  return {
    ready,
    info: (shotId?: string) => {
      const f = engine.filmInfo(shotId);
      const row = f.shots.find((s) => s.id === f.activeShotId);
      return {
        fps: f.fps,
        frames: f.frames,
        width: engine.format.width,
        height: engine.format.height,
        shotId: f.activeShotId,
        startTick: row ? row.startTick : 0,
        endTick: row ? row.endTick : 0,
        tickHz: f.tickHz,
        wiredShots: f.wiredShotIds.length,
      };
    },
    frame: (n: number, shotId?: string, options?: RenderFilmFrameOptions) =>
      engine.renderFilmFrame(n, shotId, options),
  };
}
