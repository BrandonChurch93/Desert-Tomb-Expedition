// The presets by name (kit/05-ARCHITECTURE.md). Phase 0 holds one: the heavy test scene, which does not ship.
// The world's own presets (the start, the start of every unit, every set-back point...) are added as units are built.
import { HEAVY_PRESET, HEAVY_TAKE, HEAVY_VIEW } from '../testscene/take';

export const PRESETS = [HEAVY_PRESET] as const;
export const VIEWS: Record<string, string[]> = { [HEAVY_PRESET]: [HEAVY_VIEW] };
export const TAKES: Record<string, string[]> = { [HEAVY_PRESET]: [HEAVY_TAKE] };
export const TIERS = ['rough', 'preview', 'film'] as const;

function distance(a: string, b: string): number {
  const m = a.length, n = b.length; const d: number[] = [];
  for (let j = 0; j <= n; j++) d[j] = j;
  for (let i = 1; i <= m; i++) { let prev = d[0]; d[0] = i; for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
  return d[n];
}
/** A bad value is repaired to the nearest good one with a console note; it never fails a visitor. */
export function repair(what: string, value: string | null, good: readonly string[], fallback: string): string {
  if (value === null || value === '') return fallback;
  if (good.includes(value)) return value;
  let best = fallback, bestD = Infinity;
  for (const g of good) { const dd = distance(value.toLowerCase(), g.toLowerCase()); if (dd < bestD) { bestD = dd; best = g; } }
  console.info(`[address] ${what} "${value}" is not one of ${good.join(', ')}; using "${best}"`);
  return best;
}
