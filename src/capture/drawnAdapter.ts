// window.drawn adapter (FR-1): exposes { ready, info(), frame(n) } for the 4K Recorder
// while delegating all deterministic state and drawing to Engine's kit-governed film runner.

import type { Engine, FrameResult } from '../core/engine';

export interface DrawnInfo {
  readonly fps: number;
  readonly frames: number;
  readonly width: number;
  readonly height: number;
  readonly shotId: string;
  readonly startTick: number;
  readonly endTick: number;
  readonly tickHz: number;
}

export interface DrawnAdapter {
  readonly ready: Promise<void>;
  info: () => DrawnInfo;
  frame: (n: number) => FrameResult & { shotId: string; frame: number; tick: number };
}

export function createDrawnAdapter(engine: Engine, ready: Promise<void>): DrawnAdapter {
  return {
    ready,
    info: () => {
      const f = engine.filmInfo();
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
      };
    },
    frame: (n: number) => engine.renderFilmFrame(n),
  };
}
