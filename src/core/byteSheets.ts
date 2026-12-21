import * as THREE from 'three';

/**
 * A browser with neither `EXT_color_buffer_float` nor `EXT_color_buffer_half_float` refuses every draw into a float or
 * half-float sheet, so such a sheet stays black: baked light that is summed into one, a captured reflection, and the
 * blurred reflection sheets three.js makes by itself. There, hand the browser a byte sheet instead, at the moment a
 * sheet is first drawn into. Light above 1 is cut off in a byte sheet; that is coarser, but it is not black.
 * With either extension this does nothing at all and returns false.
 */
export function byteSheetsWhereFloatIsRefused(renderer: THREE.WebGLRenderer): boolean {
  const ext = renderer.extensions;
  if (!ext || ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float')) return false;
  const seen = new WeakSet<object>();
  const setRenderTarget = renderer.setRenderTarget.bind(renderer);
  renderer.setRenderTarget = (target, ...rest) => {
    if (target && !seen.has(target)) {
      seen.add(target);
      for (const t of (target as THREE.RenderTarget).textures as THREE.Texture[]) if (t.type === THREE.HalfFloatType || t.type === THREE.FloatType) t.type = THREE.UnsignedByteType;
    }
    setRenderTarget(target, ...rest);
  };
  return true;
}
