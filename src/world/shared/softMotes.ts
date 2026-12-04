// Shared soft dust motes and embers for the tomb rooms. Each room keeps its own instanced mesh, seeds and
// motion; this file only changes how one mote is drawn: a small card that always faces the eye, with a round
// Gaussian falloff that reaches nothing before the card's edge. No square, no diamond, no texture.

import * as THREE from 'three';

/** The card is this many times wider than the mote it stands for, so the falloff has room to fade out. */
export const SOFT_MOTE_SPREAD = 2.4;
const SOFT_MOTE_KEY = 'dte_soft_mote_v1';

export interface SoftMoteOptions {
  /** Add light to what lies behind (a lit mote in dark air). Default true. */
  readonly additive?: boolean;
}

/** A card for one mote of the given radius (the old solid's radius, before the instance scale). */
export function createSoftMoteGeometry(radius: number): THREE.PlaneGeometry {
  const size = radius * 2 * SOFT_MOTE_SPREAD;
  return new THREE.PlaneGeometry(size, size);
}

/**
 * Turns a plain colour material into a soft round mote: the card faces the eye (the instance turn is left out,
 * place and scale are kept) and its alpha falls off as a Gaussian from the centre.
 */
export function softenMoteMaterial<T extends THREE.MeshBasicMaterial>(material: T, options: SoftMoteOptions = {}): T {
  material.transparent = true;
  material.depthWrite = false;
  material.side = THREE.DoubleSide;
  if (options.additive !== false) material.blending = THREE.AdditiveBlending;
  material.userData.softMote = true;
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMoteUv;')
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 moteCentre = vec4(0.0, 0.0, 0.0, 1.0);
        float moteScale = 1.0;
        #ifdef USE_INSTANCING
          moteCentre = instanceMatrix * moteCentre;
          moteScale = length(instanceMatrix[0].xyz);
        #endif
        vec4 mvPosition = modelViewMatrix * moteCentre;
        mvPosition.xy += position.xy * moteScale;
        gl_Position = projectionMatrix * mvPosition;
        vMoteUv = uv * 2.0 - 1.0;
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMoteUv;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        #include <map_fragment>
        float moteR2 = dot(vMoteUv, vMoteUv);
        diffuseColor.a *= exp(-moteR2 * 4.5) * (1.0 - smoothstep(0.55, 1.0, moteR2));
        diffuseColor.rgb *= 1.0 + 0.6 * exp(-moteR2 * 16.0);
        `,
      );
  };
  material.customProgramCacheKey = (): string => SOFT_MOTE_KEY;
  return material;
}
