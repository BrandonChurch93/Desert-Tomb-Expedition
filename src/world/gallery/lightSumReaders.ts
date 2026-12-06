import { Mesh, type Object3D, type WebGLRenderer } from 'three';

/**
 * Three sorts visible drawables, not GLTF nodes. The first mesh traversed may
 * be culled or drawn after the eyes, collar or crown that share its lightmap.
 * sumIfDirty is already guarded: only the first actual reader performs a
 * render-target update; all later callbacks are no-ops until the lights change.
 */
export function bindLightSumReaders(root: Object3D, sumIfDirty: (renderer: WebGLRenderer) => void, preserveHooks = true): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const previous = preserveHooks ? object.onBeforeRender : undefined;
    object.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      sumIfDirty(renderer);
      previous?.call(this, renderer, scene, camera, geometry, material, group);
    };
  });
}
