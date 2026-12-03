import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function relLuminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function wcagContrast(fg: [number, number, number], bg: [number, number, number]): number {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function compositeOver(
  top: [number, number, number],
  alpha: number,
  under: [number, number, number],
): [number, number, number] {
  return [
    top[0] * alpha + under[0] * (1 - alpha),
    top[1] * alpha + under[1] * (1 - alpha),
    top[2] * alpha + under[2] * (1 - alpha),
  ];
}

function parseHexColor(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

describe('bottom-left hint text (#note) contrast', () => {
  it('meets WCAG AA (>= 4.5:1) on bright camp sand, white worst-case, and dark interior', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

    const fgMatch = /html,\s*body\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/.exec(html);
    expect(fgMatch, 'body text color must be defined in index.html').not.toBeNull();
    const fg = parseHexColor(fgMatch![1]);

    const bgMatch = /#note:not\(:empty\)\s*\{[^}]*background:\s*rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\s*\)/.exec(html);
    expect(bgMatch, '#note:not(:empty) must have a translucent dark backing in index.html').not.toBeNull();
    const panelRgb: [number, number, number] = [Number(bgMatch![1]), Number(bgMatch![2]), Number(bgMatch![3])];
    const alpha = Number(bgMatch![4]);

    const campSand: [number, number, number] = [200, 148, 60];
    const pureWhite: [number, number, number] = [255, 255, 255];
    const darkHall: [number, number, number] = [10, 8, 6];

    expect(wcagContrast(fg, compositeOver(panelRgb, alpha, campSand))).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrast(fg, compositeOver(panelRgb, alpha, pureWhite))).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrast(fg, compositeOver(panelRgb, alpha, darkHall))).toBeGreaterThanOrEqual(4.5);
  });
});
