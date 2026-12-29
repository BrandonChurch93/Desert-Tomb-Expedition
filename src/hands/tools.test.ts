// Tests for src/hands/tools.ts: tool slots, iron holders, dropped/far/unreachable timers,
// door-seal gate, and floating world-space message styling per config/showcase.json messages.look.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  IRON_TORCH_HOLDERS,
  LIVE_MESSAGE_CANVAS_SCALE,
  MESSAGE_CANVAS_SPEC,
  MESSAGE_FONT_FAMILY,
  MESSAGE_FONT_LICENSE,
  MESSAGE_FONT_WEIGHT,
  MESSAGE_VISUAL_STYLE,
  PRIMARY_TOOL_IDS,
  createFloatingWordSprite,
  wrapFloatingMessageLines,
  DROPPED_THING_REACH,
  DROPPED_WORDS_ABOVE_M,
  createToolSystemState,
  droppedWordsHeightM,
  dropTool,
  evaluateDoorSealGate,
  holsterTool,
  lightWalkerTorch,
  markToolUnreachable,
  pickUpTool,
  placeTorchInHolder,
  stepToolSystem,
} from './tools';
import { FAR_WORDS_FADE_SECONDS, FAR_WORDS_HOLD_SECONDS } from '../walk/state-table';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

describe('src/hands/tools.ts', () => {
  it('defines the four primary tools and places iron holders in every inside room plus door seal and sarcophagus', () => {
    expect(PRIMARY_TOOL_IDS).toEqual(['torch', 'prybar', 'disc', 'brush']);
    const coveredAreas = new Set(IRON_TORCH_HOLDERS.map((h) => h.areaId));
    for (const areaId of ['2', '3', '4', '4a', '5', '6', '7', '8']) {
      expect(coveredAreas.has(areaId)).toBe(true);
    }
    expect(IRON_TORCH_HOLDERS.some((h) => h.isDoorSealHolder)).toBe(true);
  });

  it('styles floating world-space messages per messages.look with NO panel/box/card and zero sound', () => {
    expect(MESSAGE_VISUAL_STYLE.look).toBe(showcaseConfig.messages.look);
    expect(MESSAGE_VISUAL_STYLE.hasPanel).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.hasBox).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.hasCard).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.fixedToScreen).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.sound).toBe('none');
    expect(MESSAGE_VISUAL_STYLE.readDistanceM).toBe(showcaseConfig.messages.readDistanceM);

    const sys = createToolSystemState();
    const msgs = stepToolSystem(sys, 0, [25.556, -1.2, 55.011], 1.65, true);
    expect(msgs.map((m) => m.text)).toEqual([
      'Take the torch.',
      'Take the pry bar.',
      'Take the sun disc.',
    ]);
    // Every start message floats at a distinct non-overlapping world position
    const posStrings = new Set(msgs.map((m) => m.worldPosition.map((v) => v.toFixed(2)).join(',')));
    expect(posStrings.size).toBe(3);

    const sprite = createFloatingWordSprite(msgs[0]);
    expect(sprite.userData.fixedToScreen).toBe(false);
    expect(sprite.userData.hasPanel).toBe(false);
    expect(sprite.userData.sound).toBe('none');
  });

  it('enforces dropped timer (dropSeconds), far-drop distance (dropFarM), and unreachable return timer (returnSeconds)', () => {
    const sys = createToolSystemState();
    pickUpTool(sys, 'torch', 'other');
    lightWalkerTorch(sys);
    pickUpTool(sys, 'prybar', 'main');
    pickUpTool(sys, 'disc');
    holsterTool(sys, 'disc');

    // Drop prybar 1.5 m away
    dropTool(sys, 'prybar', [1.5, 0, 0]);
    expect(stepToolSystem(sys, 2.9, [0, 0, 0])).toEqual([]);
    const atDrop = stepToolSystem(sys, 0.2, [0, 0, 0]);
    expect(atDrop).toHaveLength(1);
    expect(atDrop[0].text).toBe('Pick up your pry bar.');
    expect(atDrop[0].kind).toBe('dropped_above');

    // Walk past dropFarM (4 m): shows once at reading distance, then fades
    const far = stepToolSystem(sys, 0.5, [6.0, 0, 0]);
    expect(far).toHaveLength(1);
    expect(far[0].kind).toBe('dropped_far_once');
    expect(far[0].atReadingDistance).toBe(true);
    expect(far[0].opacity).toBe(1);
    // They stand whole (FAR_WORDS_HOLD_SECONDS), fade (FAR_WORDS_FADE_SECONDS) and are gone; they do not come again.
    expect(stepToolSystem(sys, 0.5, [6.0, 0, 0])[0].opacity).toBe(1);
    const fading = stepToolSystem(sys, FAR_WORDS_HOLD_SECONDS, [6.0, 0, 0]);
    expect(fading).toHaveLength(1);
    expect(fading[0].opacity).toBeCloseTo(0.5, 9);
    expect(stepToolSystem(sys, FAR_WORDS_FADE_SECONDS, [6.0, 0, 0])).toEqual([]);
    expect(stepToolSystem(sys, 0.5, [6.0, 0, 0])).toEqual([]);

    // Unreachable tool: clears words immediately and returns after returnSeconds (8 s) with no message
    markToolUnreachable(sys, 'prybar', [0, -14, -59]);
    expect(stepToolSystem(sys, 4.0, [0, -3.5, -55])).toEqual([]);
    expect(sys.inventory.prybar.location).toBe('unreachable');
    expect(stepToolSystem(sys, 4.1, [0, -3.5, -55])).toEqual([]);
    expect(sys.inventory.prybar.location).toBe('rides_at');
  });

  // kit/03-METHOD.md, The pick-up messages, Verification test: every message "never hides the thing it names".
  it('keeps the words above a dropped thing clear of its box, as a standing eye sees it from beside it and from further off', () => {
    const half = MESSAGE_VISUAL_STYLE.worldLineHeightM / 2;
    const eyeHeight = 1.65;
    for (const thing of ['torch', 'prybar', 'disc', 'brush', 'key', 'mask'] as const) {
      const reach = DROPPED_THING_REACH[thing];
      for (const across of [0.3, 0.45, 0.5, 0.75, 1, 2, 3.9]) {
        const lies: [number, number, number] = [2, 0.08, -3];
        const eye: [number, number, number] = [2 + across, eyeHeight, -3];
        const h = droppedWordsHeightM(thing, lies, eye);
        // The words stand above the thing's top, and not above the eye.
        expect(h - half).toBeGreaterThan(reach.up);
        expect(h).toBeLessThanOrEqual(eye[1] - lies[1]);
        // The lower edge of a line turned to the eye, as a point, and the far top edge of the thing's box:
        // seen from the eye the line's lower edge stands above the thing's top (a smaller angle below the level).
        const dy = lies[1] + h - eye[1];
        const len = Math.hypot(across, dy);
        const lowAcross = across - (half * dy) / len;
        const lowUp = dy - (half * across) / len;
        const lowEdge = Math.atan2(-lowUp, lowAcross);
        const top = Math.atan2(eye[1] - lies[1] - reach.up, across + reach.side);
        expect(lowEdge).toBeLessThan(top);
      }
      // Never lower than the plain height, and from further off near it.
      const plain = Math.max(DROPPED_WORDS_ABOVE_M, reach.up + half + 0.05);
      expect(droppedWordsHeightM(thing, [0, 0.08, 0], [0.5, eyeHeight, 0])).toBeGreaterThanOrEqual(plain);
      expect(droppedWordsHeightM(thing, [0, 0.08, 0], [3.9, eyeHeight, 0]) - plain).toBeLessThan(0.15);
    }
    // A small thing seen from further off: its words stand at the plain height, as before.
    expect(droppedWordsHeightM('brush', [0, 0.08, 0], [3.9, eyeHeight, 0])).toBe(DROPPED_WORDS_ABOVE_M);
    expect(droppedWordsHeightM('brush', [0, 0.08, 0], [1.5, eyeHeight, 0])).toBe(DROPPED_WORDS_ABOVE_M);
    // The same input gives the same number: the height is a pure number of the state.
    expect(droppedWordsHeightM('brush', [1, 0.08, 1], [1.45, 1.65, 1])).toBe(droppedWordsHeightM('brush', [1, 0.08, 1], [1.45, 1.65, 1]));
  });

  it('counts the torch standing in the door-seal iron holder as with the walker at the door seal', () => {
    const sys = createToolSystemState();
    pickUpTool(sys, 'torch', 'other');
    lightWalkerTorch(sys);
    pickUpTool(sys, 'prybar', 'main');
    holsterTool(sys, 'prybar');
    pickUpTool(sys, 'disc', 'main');
    placeTorchInHolder(sys, 'holder_door_seal');

    const check = evaluateDoorSealGate(sys, true, [0, -0.1, 1.1]);
    expect(check.allowed).toBe(true);
    expect(check.missingTools).toEqual([]);
    expect(check.worldMessages).toEqual([]);
  });

  it('uses the bundled SIL OFL regular-weight Gelasio serif face with no system font fallback', () => {
    expect(MESSAGE_FONT_FAMILY).toBe('Gelasio');
    expect(MESSAGE_FONT_WEIGHT).toBe('400');
    expect(MESSAGE_FONT_LICENSE).toBe('OFL-1.1');
    expect(MESSAGE_VISUAL_STYLE.fontFamily).toBe('"Gelasio"');
    expect(MESSAGE_VISUAL_STYLE.fontFamily).not.toMatch(/Georgia|Times|serif/i);
  });

  it('draws letters sharp at 4K film resolution from messages.readDistanceM down to half that distance', () => {
    // 16:9 horizontal capture FOV from config/showcase.json (70 deg) -> vertical half-tan
    const hFovDeg = showcaseConfig.formats.captureFovDegrees;
    const aspect = 16 / 9;
    const tanHalfV = Math.tan(((hFovDeg * Math.PI) / 180) / 2) / aspect;
    const filmHeightPx = 2160; // film.finalResolution: 4K (3840x2160)
    const readDistM = showcaseConfig.messages.readDistanceM;
    const worldH = MESSAGE_VISUAL_STYLE.worldLineHeightM;

    // World size remains unchanged at Phase 2's 0.14 m
    expect(worldH).toBe(0.14);

    // At readDistanceM and at half readDistanceM, 1 letter pixel covers <= 1 frame pixel at 4K
    for (const d of [readDistM, readDistM / 2]) {
      const frustumHeightM = 2 * d * tanHalfV;
      const projectedSpritePx = (worldH / frustumHeightM) * filmHeightPx;
      const framePxPerLetterPx = projectedSpritePx / MESSAGE_CANVAS_SPEC.canvasHeightPx;
      expect(framePxPerLetterPx).toBeLessThanOrEqual(1.0);
    }

    // Exact 4x scale preserves Phase 2 CAP_RATIO
    const phase2CapRatio = (64 * 0.7) / Math.ceil(64 * 1.4 + 28 * 2);
    const currentCapRatio = (MESSAGE_CANVAS_SPEC.fontPx * 0.7) / MESSAGE_CANVAS_SPEC.canvasHeightPx;
    expect(currentCapRatio).toBeCloseTo(phase2CapRatio, 6);
  });

  it('draws floating word sprites last with depthTest disabled and wraps wide cues into two centered lines', () => {
    const sprite = createFloatingWordSprite({
      thing: 'torch',
      kind: 'leftBehind',
      text: 'Hold your lit torch in hand to drive it back; strike with the pry bar.',
      worldPosition: [0, -1.9, -96.25],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: 1.25,
      opacity: 1,
    });
    expect(sprite.material.depthTest).toBe(false);
    expect(sprite.material.depthWrite).toBe(false);
    expect(sprite.renderOrder).toBe(999);

    expect(wrapFloatingMessageLines('Jam gears with pry bar')).toEqual(['Jam gears with pry bar']);
    expect(wrapFloatingMessageLines('Hold your lit torch in hand to drive it back; strike with the pry bar.')).toEqual([
      'Hold your lit torch in hand to drive it back;',
      'strike with the pry bar.',
    ]);
  });

  it('Order 234: draws two-pass dark rounded edge before fill with >= 7:1 contrast on white, gold, and sand', () => {
    const calls: Array<{
      op: 'strokeText' | 'fillText';
      text: string;
      strokeStyle: string;
      fillStyle: string;
      lineWidth: number;
      lineJoin: string;
      shadowBlur: number;
    }> = [];
    const ctx = {
      font: '',
      textAlign: '',
      textBaseline: '',
      lineJoin: '',
      lineWidth: 0,
      strokeStyle: '',
      fillStyle: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      measureText: (t: string) => ({ width: t.length * 110 }),
      clearRect: () => {},
      strokeText: (text: string) => {
        calls.push({
          op: 'strokeText',
          text,
          strokeStyle: ctx.strokeStyle,
          fillStyle: ctx.fillStyle,
          lineWidth: ctx.lineWidth,
          lineJoin: ctx.lineJoin,
          shadowBlur: ctx.shadowBlur,
        });
      },
      fillText: (text: string) => {
        calls.push({
          op: 'fillText',
          text,
          strokeStyle: ctx.strokeStyle,
          fillStyle: ctx.fillStyle,
          lineWidth: ctx.lineWidth,
          lineJoin: ctx.lineJoin,
          shadowBlur: ctx.shadowBlur,
        });
      },
    };
    const origDoc = globalThis.document;
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
    };
    try {
      const sprite = createFloatingWordSprite({
        thing: 'torch',
        kind: 'leftBehind',
        text: 'Hold your lit torch in hand to drive it back; strike with the pry bar.',
        worldPosition: [0, 0, 0],
        atReadingDistance: true,
        strongShadow: false,
        style: MESSAGE_VISUAL_STYLE,
      });
      expect(sprite.userData.hasEdge).toBe(true);
      expect(sprite.userData.hasPanel).toBe(false);
    } finally {
      (globalThis as unknown as { document: unknown }).document = origDoc;
    }

    const strokes = calls.filter((c) => c.op === 'strokeText');
    const fills = calls.filter((c) => c.op === 'fillText');
    expect(strokes).toHaveLength(2);
    expect(fills).toHaveLength(2);
    const lastStrokeIdx = calls.map((c) => c.op).lastIndexOf('strokeText');
    const firstFillIdx = calls.findIndex((c) => c.op === 'fillText');
    expect(lastStrokeIdx).toBeLessThan(firstFillIdx);
    for (const s of strokes) {
      expect(s.strokeStyle).toBe(MESSAGE_VISUAL_STYLE.edgeColor);
      expect(s.lineWidth).toBe(MESSAGE_VISUAL_STYLE.edgeWidthPx);
      expect(s.lineJoin).toBe('round');
      expect(s.shadowBlur).toBeGreaterThan(0);
    }
    for (const f of fills) {
      expect(f.shadowBlur).toBe(0);
      expect(f.fillStyle).toBe(MESSAGE_VISUAL_STYLE.color);
    }

    // WCAG contrast of letter color (#F6EFE0) against edgeColor composited over white, gold, and camp sand
    const parseHex = (hex: string): [number, number, number] => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];
    const m = MESSAGE_VISUAL_STYLE.edgeColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    expect(m).not.toBeNull();
    const edgeRgb: [number, number, number] = [Number(m![1]), Number(m![2]), Number(m![3])];
    const edgeA = m![4] !== undefined ? Number(m![4]) : 1;
    const relLum = ([r, g, b]: [number, number, number]): number => {
      const lin = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const fgLum = relLum(parseHex(MESSAGE_VISUAL_STYLE.color));
    for (const bg of [[255, 255, 255], [255, 214, 90], [200, 148, 60]] as [number, number, number][]) {
      const comp: [number, number, number] = [
        edgeRgb[0] * edgeA + bg[0] * (1 - edgeA),
        edgeRgb[1] * edgeA + bg[1] * (1 - edgeA),
        edgeRgb[2] * edgeA + bg[2] * (1 - edgeA),
      ];
      const bgLum = relLum(comp);
      const ratio = (Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05);
      expect(ratio).toBeGreaterThanOrEqual(7);
    }
  });

  it('Order 250: live canvasScale keeps identical world line height while slashing canvas height below 250 px', () => {
    const liveH = Math.round(MESSAGE_CANVAS_SPEC.canvasHeightPx * LIVE_MESSAGE_CANVAS_SCALE);
    expect(liveH).toBeLessThan(250);
    expect(liveH).toBeGreaterThanOrEqual(140);
    const singleLine = createFloatingWordSprite(
      {
        thing: 'torch',
        kind: 'take',
        text: 'Light the wall torch',
        worldPosition: [0, 1.5, -10],
        atReadingDistance: true,
        strongShadow: true,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: 1.25,
        opacity: 1,
      },
      { canvasScale: LIVE_MESSAGE_CANVAS_SCALE },
    );
    expect(singleLine.scale.y).toBeCloseTo(MESSAGE_VISUAL_STYLE.worldLineHeightM, 6);
    const twoLineMsg = {
      thing: 'torch' as const,
      kind: 'take' as const,
      text: 'Use left grip or trigger to light the wall torch',
      worldPosition: [0, 1.5, -10] as [number, number, number],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: 1.25,
      opacity: 1,
    };
    const twoLine4k = createFloatingWordSprite(twoLineMsg);
    const twoLineLive = createFloatingWordSprite(twoLineMsg, { canvasScale: LIVE_MESSAGE_CANVAS_SCALE });
    expect(twoLineLive.scale.y).toBeCloseTo(twoLine4k.scale.y, 3);
  });
});
