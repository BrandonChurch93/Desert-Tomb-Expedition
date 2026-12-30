import * as THREE from 'three';

/**
 * The flames of the hall's two oil troughs, drawn the Blade Bridge way (Ruling 538mj item 3;
 * `src/world/bridge/braziersFlamesLoader.ts`): once the baked flame picture has loaded, both code-drawn
 * `createPlumeMaterial` shader materials on `pillars_flames_core` and `pillars_flames_outer` give way to one plain
 * `THREE.MeshBasicMaterial` that carries the picture, and the two meshes stop being stand-ins.
 *
 * The picture is the Blade Bridge's own (`bridge_flame_plume.webp`: flame core in the left half, outer tongue in
 * the right half), so the hall's fire and the bridge's fire are one look. Each card's `uv` is moved into its half
 * here, at the swap, so the code-drawn flame keeps its whole-card `uv` until then and if the load fails.
 *
 * Nothing here touches a light, the race of the fire along the troughs, or which state shows the flames.
 */

export const HALL_TROUGH_FLAME_PLUME_URL = '/assets/bridge_keyroom/bridge_flame_plume.webp';

/** The two halves of the picture, as on the Blade Bridge (`src/world/bridge/geometry.ts`). */
export const HALL_TROUGH_FLAME_CORE_U: readonly [number, number] = [0.004, 0.496];
export const HALL_TROUGH_FLAME_OUTER_U: readonly [number, number] = [0.504, 0.996];

export interface LoadedHallTroughFlames {
  readonly flamePlume: THREE.Texture;
  readonly material: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

function moveUvIntoHalf(geometry: THREE.BufferGeometry, [uMin, uMax]: readonly [number, number]): Float32Array {
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  const before = Float32Array.from(uv.array as ArrayLike<number>);
  for (let i = 0; i < uv.count; i++) uv.setX(i, uMin + uv.getX(i) * (uMax - uMin));
  uv.needsUpdate = true;
  return before;
}

export async function loadHallTroughFlamesAsset(
  flameCoreMesh: THREE.InstancedMesh,
  flameOuterMesh: THREE.InstancedMesh,
  loadTexture: (url: string) => Promise<THREE.Texture>,
  isDisposed: () => boolean,
): Promise<LoadedHallTroughFlames | null> {
  if (isDisposed()) return null;

  let flamePlume: THREE.Texture;
  try {
    flamePlume = await loadTexture(HALL_TROUGH_FLAME_PLUME_URL);
  } catch {
    return null; // the code-drawn flames stay, flagged as stand-ins
  }
  if (isDisposed()) {
    flamePlume.dispose();
    return null;
  }

  flamePlume.colorSpace = THREE.SRGBColorSpace;
  flamePlume.wrapS = THREE.ClampToEdgeWrapping;
  flamePlume.wrapT = THREE.ClampToEdgeWrapping;
  flamePlume.anisotropy = 4;
  flamePlume.needsUpdate = true;

  // Shared MeshBasicMaterial carrying the baked flame map, shaped in-shader into soft flickering multi-tongue
  // fire with a bright warm core and completely transparent feathered edges (no hard cut-out shards; Order 203).
  const uTime = { value: 0 };
  const material = new THREE.MeshBasicMaterial({
    name: 'pillars_flame_plume_baked',
    map: flamePlume,
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  material.userData.uTime = uTime;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vFlamePhase;
        varying float vFlameH;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 _fOrig = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 _fOrig = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float _fPh = fract(sin(dot(_fOrig.xz, vec2(12.9898, 78.233))) * 43758.5453) * 31.4159 + step(0.0001, abs(position.z)) * 5.7;
        vFlamePhase = _fPh;
        vFlameH = 0.66 + 0.44 * fract(_fPh * 0.371);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying float vFlamePhase;
        varying float vFlameH;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef USE_MAP
          float _isOuter = step(0.5, vMapUv.x);
          float _lu = clamp(fract(vMapUv.x * 2.0), 0.0, 1.0);
          float _lv = clamp(vMapUv.y, 0.0, 1.0);
          // Soft horizontal envelope dissolves card edges completely
          float _side = smoothstep(0.0, 0.34, _lu) * (1.0 - smoothstep(0.66, 1.0, _lu));
          float _t = uTime * 2.6 + vFlamePhase;
          // Gentle rising flame sway and curl
          float _curl = (sin(_lv * 5.2 - _t * 1.45 + vFlamePhase) * 0.09 + sin(_lv * 9.0 - _t * 2.3 + _lu * 4.0) * 0.04) * _lv;
          float _u = _lu + _curl;
          // 2-3 varied organic tongues across each card with lively animated flicker
          float _w1 = 0.5 + 0.5 * sin(_u * 12.566 + vFlamePhase * 1.3 + sin(_t * 0.9 + vFlamePhase) * 0.9);
          float _w2 = 0.5 + 0.5 * sin(_u * 21.991 - vFlamePhase * 0.8 + _t * 0.7);
          float _flicker = 0.84 + 0.16 * sin(_t * 2.4 + _u * 6.283);
          float _tongue = clamp(_w1 * 0.62 + _w2 * 0.38, 0.0, 1.0);
          float _crest = (0.28 + 0.64 * (_tongue * (0.45 + 0.55 * _tongue))) * vFlameH * _flicker * mix(0.82, 1.0, _isOuter);
          // Rising internal turbulence for soft licking wisps
          float _wisp = 0.5 + 0.5 * sin(_u * 18.0 + sin(_lv * 7.5 - _t * 2.1) * 1.6 + vFlamePhase);
          float _body = _side * _crest - _lv + (_wisp - 0.5) * 0.18 * _side;
          // Wide velvety falloff to fully transparent edges (zero hard cut-out outline)
          float _feather = smoothstep(-0.14, 0.36, _body);
          float _baseSoft = smoothstep(0.0, 0.14, _lv);
          float _tipSoft = 1.0 - smoothstep(0.62, 0.98, _lv);
          float _texLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float _texBreakup = 0.82 + 0.18 * smoothstep(0.04, 0.80, _texLuma);
          float _shape = _feather * _feather * _baseSoft * _tipSoft * _side * _texBreakup;
          // Blackbody fire gradient: bright incandescent white-gold core -> rich orange mid -> deep amber outer halo
          float _coreHeat = clamp(smoothstep(0.06, 0.52, _body) * (1.0 - smoothstep(0.18, 0.66, _lv)) * (0.72 + 0.28 * _wisp), 0.0, 1.0);
          vec3 _amber = vec3(0.76, 0.17, 0.015);
          vec3 _orange = vec3(1.04, 0.46, 0.055);
          vec3 _coreCol = vec3(1.22, 1.06, 0.72);
          vec3 _fireCol = mix(_amber, _orange, smoothstep(0.0, 0.45, _feather));
          _fireCol = mix(_fireCol, _coreCol, smoothstep(0.28, 0.88, _coreHeat) * mix(1.0, 0.42, _isOuter));
          float _layerAlpha = mix(0.62, 0.36, _isOuter);
          float _finalAlpha = clamp(_shape * _layerAlpha, 0.0, 1.0);
          diffuseColor.rgb = _fireCol;
          diffuseColor.a = _finalAlpha;
        #endif`,
      );
  };
  material.customProgramCacheKey = () => 'pillars-trough-flame-soft-fire-v2';

  const codeDrawn = [flameCoreMesh.material, flameOuterMesh.material] as const;
  const uvBefore = [
    moveUvIntoHalf(flameCoreMesh.geometry, HALL_TROUGH_FLAME_CORE_U),
    moveUvIntoHalf(flameOuterMesh.geometry, HALL_TROUGH_FLAME_OUTER_U),
  ] as const;
  flameCoreMesh.material = material;
  flameOuterMesh.material = material;
  for (const m of [flameCoreMesh, flameOuterMesh]) {
    m.userData = { ...m.userData, isStandIn: false, standin: false };
  }

  return {
    flamePlume,
    material,
    dispose: () => {
      [flameCoreMesh, flameOuterMesh].forEach((m, i) => {
        m.material = codeDrawn[i];
        const uv = m.geometry.attributes.uv as THREE.BufferAttribute | undefined;
        if (uv) {
          (uv.array as Float32Array).set(uvBefore[i]);
          uv.needsUpdate = true;
        }
        m.userData = { ...m.userData, isStandIn: true, standin: true };
      });
      material.dispose();
      flamePlume.dispose();
    },
  };
}
