// Shared cobweb drawing for the tomb rooms. The rooms hang their webs on flat sheets (a plane or a fan); drawn
// as one even film, a sheet reads as a faint see-through rectangle. Here only the threads are drawn (spokes and
// sagging rings from a centre), and the whole web fades to nothing before the sheet's edge, so no outline of
// the sheet is left. No texture: a pure function of the sheet's own coordinates.

import * as THREE from 'three';

const SOFT_WEB_KEY = 'dte_soft_web_v1';

/** Turns an even see-through film into a web of threads. The material's own colour and opacity still apply. */
export function threadCobwebMaterial<T extends THREE.Material>(material: T): T {
  material.transparent = true;
  material.depthWrite = false;
  material.side = THREE.DoubleSide;
  material.userData.softWeb = true;
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWebUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWebUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWebUv;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        #include <map_fragment>
        vec2 webD = (vWebUv - 0.5) * 2.0;
        float webR = length(webD);
        float webA = atan(webD.y, webD.x);
        // Eleven spokes, each a little off its even place
        float webSpokeAt = webA * (11.0 / 6.2831853) + 0.31 * sin(webA * 3.0 + 1.7);
        float webSpokeDist = abs(fract(webSpokeAt) - 0.5);
        float webSpokeW = 0.018 / max(webR, 0.06) + fwidth(webSpokeAt);
        float webSpoke = 1.0 - smoothstep(0.0, webSpokeW, webSpokeDist);
        // Rings that sag between the spokes
        float webRingAt = webR * 7.5 + 1.6 * webSpokeDist * webSpokeDist + 0.12 * sin(webA * 5.0);
        float webRingDist = abs(fract(webRingAt) - 0.5);
        float webRing = 1.0 - smoothstep(0.0, 0.07 + fwidth(webRingAt), webRingDist);
        float webFade = (1.0 - smoothstep(0.62, 0.96, webR)) * smoothstep(0.02, 0.10, webR);
        float webThread = max(webSpoke, webRing * 0.8);
        diffuseColor.a = clamp(diffuseColor.a * webFade * (0.10 + 2.4 * webThread), 0.0, 1.0);
        `,
      );
  };
  material.customProgramCacheKey = (): string => SOFT_WEB_KEY;
  return material;
}
