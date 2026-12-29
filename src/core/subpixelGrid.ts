import type * as THREE from 'three';

const cachedGrid = new WeakMap<WebGLRenderingContext | WebGL2RenderingContext, number>();

/**
 * Read and cache the WebGL context's rasterizer sub-pixel grid (`2 ** SUBPIXEL_BITS`).
 * Pre-read once during Engine startup (before Enter VR) so in-session `onBeforeRender`
 * hooks never issue a synchronous `gl.getParameter(gl.SUBPIXEL_BITS)` GPU pipeline flush.
 */
export function readSubpixelGrid(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  fallback = 16,
): number {
  const hit = cachedGrid.get(gl);
  if (hit !== undefined) return hit;
  const bits = gl.getParameter(gl.SUBPIXEL_BITS) as number | null;
  const grid = typeof bits === 'number' && bits >= 1 && bits <= 12 ? 2 ** bits : fallback;
  cachedGrid.set(gl, grid);
  return grid;
}

export function getSubpixelGrid(renderer: THREE.WebGLRenderer, fallback = 16): number {
  return readSubpixelGrid(renderer.getContext(), fallback);
}
