import { World } from '@iwsdk/core';
import * as THREE from 'three';
(window as any).__DTE__ = { ready: (async () => {
  const t: any = {};
  t.three = THREE.REVISION;
  try {
    const world: any = await World.create(document.getElementById('stage') as HTMLDivElement, { xr: false, features: { locomotion: false, grabbing: false, physics: false, sceneUnderstanding: false, spatialUI: false } } as any);
    t.world = Object.keys(world).slice(0, 60);
    t.renderer = !!world.renderer; t.hasUpdate = typeof world.update;
    t.gl2 = world.renderer.capabilities.isWebGL2 ?? 'n/a';
    world.renderer.setAnimationLoop(null);
    world.update(1/60, 0);
    world.renderer.render(world.scene, world.camera);
    t.stepped = true;
  } catch (e: any) { t.error = String(e && e.stack || e); }
  return t;
})() };
