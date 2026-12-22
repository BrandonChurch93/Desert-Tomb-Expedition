// Ruling 538rm item 4 — 494rq: each dropped tool carries its own floating line at once (up to 5).
import { describe, it, expect } from 'vitest';
import { BlockoutScene } from '../scenes/blockout';
import { createInitialMechanismState } from '../scenes/mechanisms';
import { MESSAGE_VISUAL_STYLE, type WorldMessagePlacement } from '../hands/tools';
import type { ToolId } from '../walk/state-table';

function makeDroppedMsg(thing: ToolId, text: string, pos: [number, number, number]): WorldMessagePlacement {
  return {
    thing,
    kind: 'dropped_above',
    text,
    worldPosition: pos,
    atReadingDistance: true,
    strongShadow: true,
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: 1.2,
    opacity: 1,
  };
}

describe('Ruling 538rm item 4 / 494rq: simultaneous dropped-item prompt lines', () => {
  it('draws two floating lines when two tools are dropped at once, and caps at 5 distinct dropped tools', () => {
    const scene = new BlockoutScene(1);
    try {
      const m = createInitialMechanismState(1);

      // Two dropped tools at once (pry bar and tomb key, as in Key Room Words Table)
      const twoDropped: WorldMessagePlacement[] = [
        makeDroppedMsg('prybar', 'Pinch to pick up your pry bar.', [0.71, -2.72, -68.84]),
        makeDroppedMsg('key', 'Pinch to pick up the key.', [-0.45, -2.72, -68.20]),
      ];
      scene.syncFromMechanisms(m, twoDropped);
      expect(scene.messagesGroup.children.length).toBe(2);

      // Cap at 5 distinct dropped tools even if 6 dropped messages are passed
      const sixDropped: WorldMessagePlacement[] = [
        makeDroppedMsg('torch', 'Pick up your torch.', [0.1, 0.5, 50]),
        makeDroppedMsg('prybar', 'Pick up your pry bar.', [0.5, 0.5, 50]),
        makeDroppedMsg('disc', 'Pick up the sun disc.', [0.9, 0.5, 50]),
        makeDroppedMsg('brush', 'Pick up your brush.', [1.3, 0.5, 50]),
        makeDroppedMsg('key', 'Pick up the key.', [1.7, 0.5, 50]),
        makeDroppedMsg('mask', 'Pick up the mask.', [2.1, 0.5, 50]),
      ];
      scene.syncFromMechanisms(m, sixDropped);
      expect(scene.messagesGroup.children.length).toBe(5);
    } finally {
      scene.dispose();
    }
  });
});
