import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { pickTargets, storedWithCurve, EXTENSIONS_USED } from './sampler';

describe('the targets the sampler draws into', () => {
  it('with EXT_color_buffer_float: RGBA16F for a sample and RGBA32F for the sum, as before', () => {
    const t = pickTargets((n) => n === 'EXT_color_buffer_float');
    expect(t).toEqual({ kind: 'float', sample: THREE.HalfFloatType, sum: THREE.FloatType });
    // the half-float extension beside it changes nothing
    expect(pickTargets(() => true)).toEqual(t);
    expect([...EXTENSIONS_USED]).toEqual(['EXT_color_buffer_float']);
  });
  it('without it, with EXT_color_buffer_half_float: half floats for both, and no throw', () => {
    const asked: string[] = [];
    const t = pickTargets((n) => { asked.push(n); return n === 'EXT_color_buffer_half_float'; });
    expect(t).toEqual({ kind: 'half-float', sample: THREE.HalfFloatType, sum: THREE.HalfFloatType });
    expect(asked).toEqual(['EXT_color_buffer_float', 'EXT_color_buffer_half_float']);
  });
  it('with neither: bytes, which every WebGL2 browser draws into, and no throw', () => {
    expect(pickTargets(() => false)).toEqual({ kind: 'bytes', sample: THREE.UnsignedByteType, sum: THREE.UnsignedByteType });
  });
  it('stores byte targets with the sRGB curve, and never touches float or half-float ones', () => {
    expect(storedWithCurve('bytes')).toBe(true);
    expect(storedWithCurve('half-float')).toBe(false);
    expect(storedWithCurve('float')).toBe(false);
    expect(storedWithCurve(pickTargets(() => true).kind)).toBe(false);
    expect(storedWithCurve(pickTargets((n) => n === 'EXT_color_buffer_half_float').kind)).toBe(false);
  });
});
