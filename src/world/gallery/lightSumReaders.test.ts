import { describe, expect, it, vi } from 'vitest';
import { Group, Mesh, Scene, PerspectiveCamera, type WebGLRenderer } from 'three';
import { bindLightSumReaders } from './lightSumReaders';

const renderer = {} as WebGLRenderer;
const scene = new Scene(), camera = new PerspectiveCamera(), group = new Group();
function draw(m: Mesh) {
  m.onBeforeRender(renderer, scene, camera, m.geometry, Array.isArray(m.material) ? m.material[0]! : m.material, group);
}
describe('shared lightmap readers', () => {
  it('updates before any visible part reads, once per lighting change, regardless of sorting or culling', () => {
    const root = new Group(), body = new Mesh(), collar = new Mesh(), crown = new Mesh();
    root.add(body, collar, crown);
    let tick = 177, baked = -1, writes = 0;
    const reads: number[] = [];
    for (const mesh of [body, collar, crown]) mesh.onBeforeRender = () => { reads.push(baked); };
    bindLightSumReaders(root, () => { if (baked !== tick) { baked = tick; writes++; } });
    draw(crown); draw(collar); // first traversed body off-camera
    tick = 360; draw(collar); draw(body); draw(crown);
    expect(reads).toEqual([177,177,360,360,360]);expect(writes).toBe(2);
  });
  it('does not execute primary hooks on a clone with its own fire sheets', () => {
    const clone = new Mesh(), primary = vi.fn(), own = vi.fn();
    clone.onBeforeRender = primary;
    bindLightSumReaders(clone, own, false); draw(clone);
    expect(own).toHaveBeenCalledWith(renderer);expect(primary).not.toHaveBeenCalled();
  });
});
