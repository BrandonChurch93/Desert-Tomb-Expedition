// Shared PBR material palette for Area 4 (The hall of pillars).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createPillarsTextureAtlas.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { PillarsTextureAtlas } from './textures';
import { createPlumeMaterial, createShaftMaterial } from './softFx';

export interface PillarsMaterials {
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly sandstoneWallRelief: THREE.MeshStandardMaterial;
  readonly carvedSandstone: THREE.MeshStandardMaterial;
  readonly farDoorSurround: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly gildedColumn: THREE.MeshStandardMaterial;
  readonly sunSealGold: THREE.MeshStandardMaterial;
  readonly patinatedBronze: THREE.MeshStandardMaterial;
  readonly polishedMirrorBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly darkOilBed: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshLambertMaterial;
  readonly cobweb: THREE.MeshLambertMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly sunShaft: THREE.ShaderMaterial;
  readonly mirrorBeam: THREE.ShaderMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly sunPoolUniform: { value: number };
  readonly troughFireGlowUniform: { value: number };
  readonly beamActiveUniform: { value: number };
  readonly unlitCueUniform: { value: number };
  readonly mirrorCueUniform: { value: number };
  readonly mirrorAlignedUniform: { value: THREE.Vector4 };
  readonly wallMaskUniform: { value: THREE.Texture | null };
  readonly ceilMaskUniform: { value: THREE.Texture | null };
  readonly textureBytes: number;
  readonly dispose: () => void;
}

export function createPillarsMaterials(_atlas: PillarsTextureAtlas): PillarsMaterials {
  const sunPoolUniform = { value: 1.0 };
  const troughFireGlowUniform = { value: 0.0 };
  const beamActiveUniform = { value: 1.0 };
  const unlitCueUniform = { value: 0.0 };
  const mirrorCueUniform = { value: 0.0 };
  const mirrorAlignedUniform = { value: new THREE.Vector4(0, 0, 0, 0) };
  const wallMaskUniform: { value: THREE.Texture | null } = { value: null };
  const ceilMaskUniform: { value: THREE.Texture | null } = { value: null };

  // Shared world-space contact-shadow AO + daylight sun-dappled floor pools for the hall floor
  // and trough-side sand drifts: tight dark crevice shadows at oil-trough base plinths & mirror
  // pedestals, plus soft warm oval sunlit spill pools matching S04 (zero in escape night).
  const FLOOR_CONTACT_AO_GLSL = `
    uniform float uSunPoolIntensity;
    uniform float uTroughFireGlow;
    uniform float uUnlitCue;
    varying vec3 vContactWorldPos;
    float sdBox2D(vec2 p, vec2 b) {
      vec2 d = abs(p) - b;
      return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    }
    float pillarsFloorContactAo(vec2 xz) {
      float ax = abs(xz.x);
      if (ax < 1.20) return 1.0;
      float troughAo = 1.0;
      if (ax > 1.77) {
        float dLeft   = sdBox2D(xz - vec2(-2.55, -40.50),  vec2(0.335, 11.50));
        float dRNear  = sdBox2D(xz - vec2( 2.55, -34.025), vec2(0.335,  5.025));
        float dRFar   = sdBox2D(xz - vec2( 2.55, -46.225), vec2(0.335,  5.775));
        float dTrough = min(dLeft, min(dRNear, dRFar));
        float troughCrevice = 1.0 - smoothstep(0.0, 0.14, dTrough);
        float troughSoft    = 1.0 - smoothstep(0.0, 0.44, dTrough);
        troughAo = 1.0 - (0.58 * troughCrevice + 0.20 * troughSoft);
      }

      float dMirror = 1.0;
      vec2 v0 = xz - vec2( 2.000, -32.337);
      if (dot(v0, v0) < 0.44) dMirror = min(dMirror, length(v0) - 0.300);
      vec2 v1 = xz - vec2(-1.867, -37.996);
      if (dot(v1, v1) < 0.43) dMirror = min(dMirror, length(v1) - 0.288);
      vec2 v2 = xz - vec2( 2.000, -38.382);
      if (dot(v2, v2) < 0.41) dMirror = min(dMirror, length(v2) - 0.276);
      vec2 v3 = xz - vec2( 2.000, -44.993);
      if (dot(v3, v3) < 0.38) dMirror = min(dMirror, length(v3) - 0.246);
      float mirrorAo = 1.0;
      if (dMirror < 0.36) {
        float mirrorCrevice = 1.0 - smoothstep(0.0, 0.13, dMirror);
        float mirrorSoft    = 1.0 - smoothstep(0.0, 0.36, dMirror);
        mirrorAo = 1.0 - (0.64 * mirrorCrevice + 0.22 * mirrorSoft);
      }

      return min(troughAo, mirrorAo);
    }
    float pillarsFloorSunPool(vec2 xz) {
      if (xz.y > -30.5) return 0.0;
      // 4. Far-door aisle warm circular reflection halo beneath the sunbeam's final bounce onto the gold sun seal
      if (xz.y < -48.2 && xz.y > -53.2 && abs(xz.x) < 2.15) {
        vec2 p4 = xz - vec2(0.0, -51.25);
        float d4 = length(p4 / vec2(1.48, 1.42));
        return (1.0 - smoothstep(0.12, 1.0, d4)) * 0.62;
      }
      if (xz.x < -0.40 || xz.y < -44.6) return 0.0;
      // Organic jagged-oculus edge ripple
      float edgeWobble = 0.06 * sin(xz.x * 5.2 + xz.y * 3.7) + 0.04 * cos(xz.x * 8.1 - xz.y * 6.3);
      // 1. Hero foreground right sunlit oval beside near-right mirror (matching S04)
      vec2 p1 = xz - vec2(1.22, -31.82);
      vec2 r1 = vec2(p1.x * 0.88 - p1.y * 0.47, p1.x * 0.47 + p1.y * 0.88);
      float d1 = length(r1 / vec2(0.82, 0.50)) + edgeWobble;
      float pool1 = (1.0 - smoothstep(0.38, 1.02, d1)) * 0.98;
      // 2. Mid-aisle dappled mirror-bounce oval
      vec2 p2 = xz - vec2(0.58, -38.65);
      float d2 = length(p2 / vec2(0.88, 0.42)) + edgeWobble * 0.7;
      float pool2 = (1.0 - smoothstep(0.30, 1.04, d2)) * 0.56;
      // 3. Far-aisle subtle bounce pool
      vec2 p3 = xz - vec2(0.95, -43.90);
      float d3 = length(p3 / vec2(0.65, 0.34)) + edgeWobble * 0.6;
      float pool3 = (1.0 - smoothstep(0.28, 1.04, d3)) * 0.42;
      return clamp(pool1 + pool2 + pool3, 0.0, 1.0);
    }
    float pFloorHash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float pFloorNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(pFloorHash(i), pFloorHash(i + vec2(1.0, 0.0)), u.x),
        mix(pFloorHash(i + vec2(0.0, 1.0)), pFloorHash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
  `;
  const applyFloorContactAo = (mat: THREE.Material) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunPoolIntensity = sunPoolUniform;
      shader.uniforms.uTroughFireGlow = troughFireGlowUniform;
      shader.uniforms.uUnlitCue = unlitCueUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vContactWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvContactWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FLOOR_CONTACT_AO_GLSL}`)
        .replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          float cAo = pillarsFloorContactAo(vContactWorldPos.xz);
          float sPool = pillarsFloorSunPool(vContactWorldPos.xz) * uSunPoolIntensity * smoothstep(0.25, 0.85, cAo);
          // Fine dusty desert sand drifts, weathered sandstone grit & tiny scattered rubble chips across aisle flagstones (SR1 04)
          vec2 _fxz = vContactWorldPos.xz;
          float _sandWave = pFloorNoise(_fxz * 0.95 + vec2(2.3, -1.7)) * 0.62 + pFloorNoise(_fxz * 2.8 + vec2(-1.1, 3.4)) * 0.38;
          float _fineGrit = pFloorNoise(_fxz * 24.0) * 0.55 + pFloorHash(floor(_fxz * 78.0)) * 0.45;
          float _pebble = smoothstep(0.81, 0.94, pFloorHash(floor(_fxz * 28.0 + vec2(4.1, 7.3))));
          float _edgeSand = smoothstep(1.05, 2.25, abs(_fxz.x)) * 0.54;
          float _sandMask = clamp((smoothstep(0.36, 0.76, _sandWave) * 0.46 + _edgeSand) * (0.45 + 0.55 * cAo), 0.0, 0.76);
          vec3 _dustSandCol = vec3(0.68, 0.61, 0.50) * (0.86 + 0.28 * _fineGrit);
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.84 + 0.32 * _fineGrit), _dustSandCol, _sandMask) * mix(1.0, 0.36, _pebble * 0.78);
          if (uSunPoolIntensity > 0.001) {
            // Soft dusty sandstone taupe balance on the central aisle floor matching SR1 04
            float _flLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(_flLuma) * vec3(1.06, 1.00, 0.90), 0.15);
          }
          float farSealZone = step(vContactWorldPos.z, -48.0);
          vec3 poolDiffTint = mix(vec3(1.48, 1.38, 1.16), vec3(1.42, 1.22, 0.86), farSealZone);
          diffuseColor.rgb *= cAo * (vec3(1.0) + sPool * poolDiffTint);
          `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          vec3 poolEmTint = mix(vec3(0.88, 0.79, 0.60), vec3(0.84, 0.68, 0.42), farSealZone);
          totalEmissiveRadiance += diffuseColor.rgb * sPool * poolEmTint;
          // Warm torchlight bounce spilling from both oil-trough curbs onto the outer aisle flagstones (strictly zero when unlit)
          if (uTroughFireGlow > 0.001) {
            float _tEdge = smoothstep(0.85, 2.18, abs(vContactWorldPos.x)) * (1.0 - smoothstep(2.26, 2.48, abs(vContactWorldPos.x)));
            float _tZ = smoothstep(-51.8, -49.8, vContactWorldPos.z) * (1.0 - smoothstep(-29.2, -28.0, vContactWorldPos.z));
            float _tGap = (vContactWorldPos.x > 0.0)
              ? (1.0 - smoothstep(-40.55, -40.05, vContactWorldPos.z) * (1.0 - smoothstep(-39.45, -38.95, vContactWorldPos.z)))
              : 1.0;
            float _tFore = mix(0.62, 1.18, smoothstep(-47.5, -30.5, vContactWorldPos.z));
            float _tCrevice = smoothstep(0.30, 0.88, cAo);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(0.92, 0.44, 0.11) * _tEdge * _tZ * _tGap * _tFore * _tCrevice * 0.46 * uTroughFireGlow;
          }
          // Subtle deep-aisle atmospheric separation along the far flagstones toward the doorway
          if (uSunPoolIntensity > 0.001 && vContactWorldPos.z < -40.5) {
            float _aisleDepth = (1.0 - smoothstep(-52.2, -40.5, vContactWorldPos.z));
            totalEmissiveRadiance += vec3(0.018, 0.022, 0.036) * _aisleDepth * (1.0 - sPool * 0.7) * uSunPoolIntensity;
          }
          // Unlit arrival foreground lift: soft sandstone daylight spill on near walkway & curbs (0 when lit or night)
          if (uUnlitCue > 0.001) {
            float _nearEntry = smoothstep(-40.5, -28.0, vContactWorldPos.z);
            float _curbGuide = smoothstep(1.15, 2.15, abs(vContactWorldPos.x)) * smoothstep(-36.5, -28.5, vContactWorldPos.z);
            vec3 _unlitLift = vec3(0.32, 0.24, 0.14) * _nearEntry + vec3(0.28, 0.16, 0.06) * _curbGuide;
            totalEmissiveRadiance += max(diffuseColor.rgb, vec3(0.05, 0.04, 0.03)) * _unlitLift * smoothstep(0.20, 0.85, cAo) * uUnlitCue;
          }
          `,
        );
    };
    mat.customProgramCacheKey = () => 'pillars-floor-contact-ao-v8';
  };

  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_floor',
    color: new THREE.Color(0xd8ccb8),
    roughness: 0.88,
    metalness: 0.03,
  });
  applyFloorContactAo(sandstoneFloor);

  // Wall material bound at load to existing image-file stone maps (bridge_keyroom/blocks_{albedo,normal,orm}.png)
  // plus offline-script-made second-UV mask (hall_walls_soot_mask.png). Only bounce light & atmospheric veil stay in code.
  const sandstoneWallRelief = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_wall_relief',
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.02,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMapIntensity: 0.65,
  });
  sandstoneWallRelief.onBeforeCompile = (shader) => {
    shader.uniforms.uSunPoolIntensity = sunPoolUniform;
    shader.uniforms.uWallMaskMap = wallMaskUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec3 vWallWorldPos;\nvarying vec2 vWallUv1;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvWallWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWallUv1 = uv1;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uSunPoolIntensity;
uniform sampler2D uWallMaskMap;
varying vec3 vWallWorldPos;
varying vec2 vWallUv1;
float pWallHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float pWallNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(pWallHash(i), pWallHash(i + vec2(1.0, 0.0)), u.x),
    mix(pWallHash(i + vec2(0.0, 1.0)), pWallHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  vec4 wallMask = texture2D(uWallMaskMap, vWallUv1);
  // Deepen rising charcoal soot plumes above oil troughs for SR1 04 chiaroscuro contrast
  diffuseColor.rgb *= wallMask.rgb * mix(1.0, 0.56, wallMask.a);
  // Weathered sandstone ashlar block courses on the far end wall above & around the door surround (SR1 04)
  if (vWallWorldPos.z < -52.1 && vWallWorldPos.z > -53.04) {
    float _row = vWallWorldPos.y * 1.65;
    float _rIdx = floor(_row);
    float _rf = fract(_row);
    float _col = vWallWorldPos.x * 0.82 + mod(_rIdx, 2.0) * 0.5;
    float _cIdx = floor(_col);
    float _cf = fract(_col);
    float _hJoint = smoothstep(0.0, 0.055, _rf) * smoothstep(0.0, 0.055, 1.0 - _rf);
    float _vJoint = smoothstep(0.0, 0.038, _cf) * smoothstep(0.0, 0.038, 1.0 - _cf);
    float _joint = mix(0.38, 1.0, _hJoint * _vJoint);
    float _blockTone = 0.78 + 0.34 * pWallHash(vec2(_cIdx, _rIdx));
    float _grain = 0.82 + 0.36 * pWallNoise(vWallWorldPos.xy * 6.5);
    float _soot = 1.0 - 0.38 * pWallNoise(vWallWorldPos.xy * 1.35 + vec2(2.1, -1.4));
    diffuseColor.rgb *= vec3(0.84, 0.74, 0.60) * _joint * _blockTone * _grain * _soot;
  }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.99, wallMask.a);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  // Warm amber firelight bounce grazing lower side-wall ashlar blocks between rising soot plumes (bounce light in code)
  if (abs(vWallWorldPos.x) > 4.55 && vWallWorldPos.y < 0.25 && uSunPoolIntensity > 0.001) {
    float sideW = smoothstep(4.55, 4.78, abs(vWallWorldPos.x));
    float zW = smoothstep(-51.8, -50.2, vWallWorldPos.z) * (1.0 - smoothstep(-28.6, -27.8, vWallWorldPos.z));
    float rGap = (vWallWorldPos.x > 0.0)
      ? (1.0 - smoothstep(-40.5, -40.0, vWallWorldPos.z) * (1.0 - smoothstep(-39.5, -39.0, vWallWorldPos.z)))
      : 1.0;
    float fireH = smoothstep(-3.05, -2.55, vWallWorldPos.y) * (1.0 - smoothstep(-2.05, 0.25, vWallWorldPos.y));
    float uSoot = max(0.0, 1.0 - wallMask.a * 0.93);
    float uncharred = uSoot * (0.65 + 0.35 * uSoot);
    totalEmissiveRadiance += max(diffuseColor.rgb, vec3(0.04, 0.032, 0.024)) * vec3(2.15, 0.96, 0.24) * fireH * uncharred * sideW * zW * rGap * uSunPoolIntensity;
  }
  // Subtle deep-aisle atmospheric separation on the far side walls
  if (abs(vWallWorldPos.x) > 4.45 && vWallWorldPos.z < -41.5 && uSunPoolIntensity > 0.001) {
    float _farSideDepth = (1.0 - smoothstep(-52.2, -41.5, vWallWorldPos.z));
    float _farSideH = smoothstep(-2.4, 3.6, vWallWorldPos.y);
    totalEmissiveRadiance += vec3(0.016, 0.021, 0.038) * _farSideDepth * (0.45 + 0.55 * _farSideH) * uSunPoolIntensity;
  }
  if (vWallWorldPos.z < -52.1 && vWallWorldPos.z > -53.04 && uSunPoolIntensity > 0.001) {
    float notFarDoorJamb = 1.0 - (1.0 - smoothstep(1.42, 1.48, abs(vWallWorldPos.x))) * (1.0 - smoothstep(1.42, 1.48, vWallWorldPos.y));
    float farWallMask = (1.0 - smoothstep(-52.8, -52.1, vWallWorldPos.z)) * smoothstep(-53.04, -53.005, vWallWorldPos.z) * notFarDoorJamb;
    // Moody weathered sandstone atmospheric veil across the far end wall (no flat beige wash; SR1 04)
    float farX = 1.0 - smoothstep(1.4, 4.6, abs(vWallWorldPos.x)) * 0.44;
    float beamSide = 1.0 + smoothstep(-0.6, 2.8, vWallWorldPos.x) * 0.36;
    float farCeilAo = 1.0 - smoothstep(3.10, 5.20, vWallWorldPos.y) * 0.42;
    float corniceShadow = mix(0.68, 1.0, smoothstep(2.45, 3.05, vWallWorldPos.y));
    float upperZone = step(2.35, vWallWorldPos.y);
    float farLift = mix(1.0, corniceShadow, upperZone);
    vec3 dustyStone = max(diffuseColor.rgb, vec3(0.026, 0.022, 0.017));
    totalEmissiveRadiance += (dustyStone * vec3(1.64, 1.38, 1.06) + vec3(0.016, 0.013, 0.009))
      * farWallMask * farX * beamSide * farCeilAo * farLift * uSunPoolIntensity;
  }
  if (vWallWorldPos.z > -28.65 && uSunPoolIntensity > 0.001) {
    float nearWallMask = smoothstep(-28.65, -28.15, vWallWorldPos.z);
    // Warm fire-bounced atmospheric veil across the near south entry wall on return view (veil in code)
    float nearX = 1.0 - smoothstep(1.8, 5.2, abs(vWallWorldPos.x)) * 0.30;
    float nearBeamSide = 1.0 + smoothstep(-0.6, 2.8, vWallWorldPos.x) * 0.44;
    float nearCeilAo = 1.0 - smoothstep(3.60, 5.15, vWallWorldPos.y) * 0.56;
    float nearLowerFire = 1.0 - smoothstep(-3.4, 1.4, vWallWorldPos.y);
    float nearUpperLift = mix(0.96, 0.76, smoothstep(1.5, 3.8, vWallWorldPos.y));
    vec3 nearDustyStone = max(diffuseColor.rgb, vec3(0.032, 0.025, 0.018));
    totalEmissiveRadiance += (nearDustyStone * vec3(2.15, 1.72, 1.24) + vec3(0.036, 0.026, 0.016))
      * nearWallMask * nearX * nearBeamSide * nearUpperLift * nearCeilAo * (1.0 + 0.38 * nearLowerFire) * uSunPoolIntensity;
  }`,
      );
  };
  sandstoneWallRelief.customProgramCacheKey = () => 'pillars-wall-image-maps-v3';

  const carvedSandstone = new THREE.MeshStandardMaterial({
    name: 'pillars_debris_sandstone',
    color: 0xb8a88c,
    roughness: 0.90,
    metalness: 0.03,
  });

  // Dedicated pale carved limestone for the monumental far door surround:
  // baked offline maps (hall_far_door_surround_{albedo,emissive,bump}.png) bound at load.
  const farDoorSurround = new THREE.MeshStandardMaterial({
    name: 'pillars_far_door_surround_mat',
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.80,
    metalness: 0.03,
    emissive: new THREE.Color(0xf6e6c4),
    emissiveIntensity: 0.0,
  });
  farDoorSurround.onBeforeCompile = (shader) => {
    shader.uniforms.uSunPoolIntensity = sunPoolUniform;
    shader.uniforms.uBeamActive = beamActiveUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFdsWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvFdsWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSunPoolIntensity;\nuniform float uBeamActive;\nvarying vec3 vFdsWorldPos;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uSunPoolIntensity > 0.001) {
          // Soft dusty sunlit sandstone atmospheric haze across the monumental far door lintel & jambs (SR1 04; 0 in escape night)
          float _lintelH = mix(1.0, 0.72, smoothstep(1.8, 3.6, vFdsWorldPos.y));
          vec3 _fdsBase = max(diffuseColor.rgb, vec3(0.050, 0.042, 0.032));
          totalEmissiveRadiance += (_fdsBase * vec3(0.42, 0.36, 0.28) + vec3(0.016, 0.013, 0.009)) * _lintelH * uSunPoolIntensity;
          if (uBeamActive > 0.001) {
            float _dSeal = length(vFdsWorldPos.xy - vec2(0.0, -0.50));
            float _sealBounce = 1.0 / (1.0 + _dSeal * _dSeal * 0.50);
            totalEmissiveRadiance += vec3(0.24, 0.18, 0.09) * _sealBounce * uBeamActive;
          }
        }`,
      );
  };
  farDoorSurround.customProgramCacheKey = () => 'pillars-far-door-surround-haze-v1';

  // Ceiling material bound at load to existing image-file stone maps (bridge_keyroom/slab_{albedo,normal,orm}.png)
  // plus offline-script-made second-UV mask (hall_ceiling_mask.png). Only roof-hole daylight bounce stays in code.
  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'pillars_ceiling_stone',
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.02,
    normalScale: new THREE.Vector2(0.75, 0.75),
    aoMapIntensity: 0.65,
    emissive: new THREE.Color(0xf4f0e8),
    emissiveIntensity: 0.0,
  });
  ceilingStone.onBeforeCompile = (shader) => {
    shader.uniforms.uCeilMaskMap = ceilMaskUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec3 vCeilWorldPos;\nvarying vec3 vCeilWorldNorm;\nvarying vec2 vCeilUv1;',
      )
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvCeilWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCeilWorldNorm = normalize(mat3(modelMatrix) * objectNormal);\nvCeilUv1 = uv1;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uCeilMaskMap;
varying vec3 vCeilWorldPos;
varying vec3 vCeilWorldNorm;
varying vec2 vCeilUv1;
float pCeilHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float pCeilNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(pCeilHash(i), pCeilHash(i + vec2(1.0, 0.0)), u.x),
    mix(pCeilHash(i + vec2(0.0, 1.0)), pCeilHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      diffuseColor.rgb *= texture2D(uCeilMaskMap, vCeilUv1).rgb;
      // Weathered ochre-sandstone megalithic roof blocks & chiseled slab joints (replaces clean grey plaster; SR1 04)
      {
        float _cz = vCeilWorldPos.z * 0.72;
        float _zIdx = floor(_cz);
        float _zf = fract(_cz);
        float _cx = vCeilWorldPos.x * 0.56 + mod(_zIdx, 2.0) * 0.5;
        float _xIdx = floor(_cx);
        float _xf = fract(_cx);
        float _zJoint = smoothstep(0.0, 0.048, _zf) * smoothstep(0.0, 0.048, 1.0 - _zf);
        float _xJoint = smoothstep(0.0, 0.042, _xf) * smoothstep(0.0, 0.042, 1.0 - _xf);
        float _slabJoint = mix(0.32, 1.0, _zJoint * _xJoint);
        float _slabTone = 0.74 + 0.38 * pCeilHash(vec2(_xIdx, _zIdx));
        float _chisel = 0.78 + 0.44 * pCeilNoise(vCeilWorldPos.xz * 4.8);
        float _sootPatch = 1.0 - 0.44 * pCeilNoise(vCeilWorldPos.xz * 0.85 + vec2(3.7, -2.1));
        diffuseColor.rgb *= vec3(0.86, 0.70, 0.52) * _slabJoint * _slabTone * _chisel * _sootPatch;
      }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      // Warm dusty sunlit sandstone bounce around the jagged roof oculus, transitioning into deep-indigo atmospheric depth down the far colonnade (SR3 04)
      vec3 holeDelta = (vCeilWorldPos - vec3(0.28, 5.5, -39.55)) * vec3(0.58, 1.35, 0.48);
      float holeDistSq = dot(holeDelta, holeDelta);
      float nearHalo = 1.78 / (1.0 + holeDistSq * 0.72);
      float broadWash = 0.56 / (1.0 + holeDistSq * 0.14);
      float farDepth = mix(0.26, 1.0, smoothstep(-53.0, -40.5, vCeilWorldPos.z));
      float indigoDepth = (1.0 - smoothstep(-52.5, -39.0, vCeilWorldPos.z));
      float sideShadow = 1.0 - smoothstep(1.8, 4.8, abs(vCeilWorldPos.x)) * 0.40;
      float rimBounce = (nearHalo + broadWash) * farDepth * sideShadow;
      vec3 warmBounce = mix(vec3(0.88, 0.64, 0.38), vec3(1.06, 0.90, 0.64), clamp(nearHalo * 0.52, 0.0, 1.0));
      vec3 bounceTint = mix(warmBounce, vec3(0.36, 0.44, 0.68), indigoDepth * 0.58);
      float ceilVertFace = 1.0 - smoothstep(0.25, 0.70, abs(vCeilWorldNorm.y));
      float beamSoffit = 1.0 - smoothstep(4.96, 5.22, vCeilWorldPos.y);
      float beamBounceBoost = 1.0 + beamSoffit * 0.18 + ceilVertFace * 0.12;
      vec3 indigoVeil = vec3(0.020, 0.030, 0.066) * indigoDepth * (0.65 + 0.35 * sideShadow);
      totalEmissiveRadiance = totalEmissiveRadiance * (diffuseColor.rgb + vec3(0.008, 0.006, 0.004)) * bounceTint * rimBounce * beamBounceBoost + indigoVeil;`,
      );
  };
  ceilingStone.customProgramCacheKey = () => 'pillars-ceiling-image-maps-v3';

  const gildedColumn = new THREE.MeshStandardMaterial({
    name: 'pillars_gilded_column',
    roughness: 0.36,
    metalness: 0.70,
  });
  gildedColumn.onBeforeCompile = (shader) => {
    shader.uniforms.uSunPoolIntensity = sunPoolUniform;
    shader.uniforms.uTroughFireGlow = troughFireGlowUniform;
    shader.uniforms.uUnlitCue = unlitCueUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vColWorldPos;\nvarying vec3 vColWorldNorm;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvColWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvColWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSunPoolIntensity;\nuniform float uTroughFireGlow;\nuniform float uUnlitCue;\nvarying vec3 vColWorldPos;\nvarying vec3 vColWorldNorm;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Column shaft & lotus-capital carving relief contrast (deepen dark carved grooves while preserving hammered-gold ridges)
        {
          float _lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float _carveZone = max(smoothstep(1.65, 2.55, vColWorldPos.y), 1.0 - smoothstep(-0.35, 0.85, vColWorldPos.y));
          float _grooveDark = mix(0.76, 1.08, smoothstep(0.06, 0.34, _lum));
          diffuseColor.rgb *= mix(1.0, _grooveDark, _carveZone * 0.72);
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uSunPoolIntensity > 0.001 || uTroughFireGlow > 0.001) {
          // Antique hammered gold-leaf grazing sheen + curb fire-trough upward bounce on lower gilded shafts (SR1 04)
          float _goldMask = smoothstep(1.22, 1.58, diffuseColor.r / max(diffuseColor.b, 0.015)) * smoothstep(0.10, 0.24, diffuseColor.g);
          vec3 _vDir = normalize(cameraPosition - vColWorldPos);
          vec3 _n = normalize(vColWorldNorm);
          if (uSunPoolIntensity > 0.001) {
            float _fres = pow(1.0 - clamp(abs(dot(_n, _vDir)), 0.0, 1.0), 2.2);
            vec3 _oculusDir = normalize(vec3(-0.35, 0.78, -0.52));
            float _oculusLift = smoothstep(-44.0, -34.0, vColWorldPos.z) * smoothstep(-0.5, 4.2, vColWorldPos.y) * clamp(dot(_n, _oculusDir), 0.0, 1.0);
            float _ridgeSpec = pow(clamp(dot(_n, normalize(_vDir + _oculusDir)), 0.0, 1.0), 16.0);
            vec3 _goldSheen = vec3(0.32, 0.24, 0.08) * _fres + vec3(0.38, 0.30, 0.14) * _oculusLift + vec3(0.46, 0.34, 0.12) * _ridgeSpec;
            totalEmissiveRadiance += diffuseColor.rgb * _goldSheen * _goldMask * uSunPoolIntensity;
            // Subtle warm-amber to deep-indigo atmospheric depth gradient along high lotus capitals & deep-aisle colonnade separation
            float _capH = smoothstep(1.85, 4.45, vColWorldPos.y);
            float _capDepth = (1.0 - smoothstep(-50.5, -34.5, vColWorldPos.z));
            vec3 _capAtmo = mix(vec3(0.032, 0.020, 0.006), vec3(0.022, 0.034, 0.072), _capDepth);
            totalEmissiveRadiance += _capAtmo * _capH * (0.35 + 0.65 * _capDepth) * uSunPoolIntensity;
            float _farColSep = (1.0 - smoothstep(-51.5, -39.5, vColWorldPos.z));
            totalEmissiveRadiance += vec3(0.016, 0.020, 0.034) * _farColSep * (1.0 - _capH * 0.5) * uSunPoolIntensity;
          }
          if (uTroughFireGlow > 0.001 && vColWorldPos.y < 0.75) {
            // Warm curb fire-trough upward glow/bounce onto lower foreground gilded pillar shafts (zero when troughs unlit)
            float _curbH = smoothstep(-3.32, -2.50, vColWorldPos.y) * (1.0 - smoothstep(-2.05, 0.65, vColWorldPos.y));
            float _lowBand = smoothstep(-3.30, -2.50, vColWorldPos.y) * (1.0 - smoothstep(-2.15, -0.35, vColWorldPos.y));
            float _foreBoost = mix(0.58, 1.26, smoothstep(-46.0, -30.5, vColWorldPos.z));
            vec3 _toTrough = normalize(vec3(-sign(vColWorldPos.x) * 0.88, -0.44, 0.16));
            float _fireDot = clamp(dot(_n, _toTrough), 0.0, 1.0);
            float _fireWrap = pow(_fireDot, 1.25) * 0.86 + 0.14;
            float _fireGrazing = pow(1.0 - clamp(abs(dot(_n, _vDir)), 0.0, 1.0), 1.85) * 0.28 * _fireDot;
            vec3 _shaftBase = max(diffuseColor.rgb, vec3(0.042, 0.030, 0.015));
            vec3 _goldFire = vec3(0.92, 0.46, 0.10) * (_curbH * (_fireWrap + _fireGrazing)) * _goldMask;
            vec3 _reliefFire = vec3(0.68, 0.30, 0.07) * (_lowBand * _fireWrap) * (1.0 - _goldMask * 0.60);
            totalEmissiveRadiance += _shaftBase * (_goldFire + _reliefFire) * _foreBoost * uTroughFireGlow;
          }
          // Luminous hammered-gold vertical mid-shaft specular sheen catching overhead oculus daylight (SR1 04; 0 in escape night)
          if (uSunPoolIntensity > 0.001 && vColWorldPos.y > -1.45 && vColWorldPos.y < 3.05) {
            float _midGoldBand = smoothstep(-1.45, -0.35, vColWorldPos.y) * (1.0 - smoothstep(2.10, 3.05, vColWorldPos.y));
            float _goldMaskS = smoothstep(1.16, 1.52, diffuseColor.r / max(diffuseColor.b, 0.015)) * smoothstep(0.08, 0.22, diffuseColor.g);
            vec3 _sunKeyDir = normalize(vec3(-sign(vColWorldPos.x) * 0.62, 0.56, 0.55));
            vec3 _halfGold = normalize(_vDir + _sunKeyDir);
            float _goldSpec = pow(clamp(dot(_n, _halfGold), 0.0, 1.0), 18.0) * 0.72;
            float _goldBroad = pow(clamp(dot(_n, _sunKeyDir), 0.0, 1.0), 2.4) * 0.13;
            float _foreGold = mix(0.55, 1.10, smoothstep(-47.0, -31.0, vColWorldPos.z));
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.00, 0.74, 0.26)
              * (_goldSpec + _goldBroad) * _midGoldBand * _goldMaskS * _foreGold * uSunPoolIntensity;
          }
          if (uUnlitCue > 0.001) {
            // Unlit arrival foreground lift so near columns stay readable instead of dark silhouettes (0 when lit or night)
            float _nearCol = smoothstep(-40.5, -28.5, vColWorldPos.z);
            float _aisleFacing = clamp(dot(_n, normalize(vec3(-sign(vColWorldPos.x) * 0.78, 0.25, 0.58))), 0.0, 1.0) * 0.75 + 0.25;
            totalEmissiveRadiance += max(diffuseColor.rgb, vec3(0.045, 0.036, 0.022)) * vec3(0.42, 0.32, 0.18) * _nearCol * _aisleFacing * uUnlitCue;
          }
        }`,
      );
  };
  gildedColumn.customProgramCacheKey = () => 'pillars-gilded-column-sheen-v5';

  // Sun seal gold: baked hammered-gold albedo map bound at load (hall_sun_seal_albedo.png), beam-driven solar glint
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    color: 0xffe088,
    roughness: 0.15,
    metalness: 0.62,
    emissive: new THREE.Color(0xffe89e),
    emissiveIntensity: 0.0,
  });
  sunSealGold.onBeforeCompile = (shader) => {
    shader.uniforms.uBeamActive = beamActiveUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSealWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvSealWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBeamActive;\nvarying vec3 vSealWorldPos;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uBeamActive > 0.001) {
          // Incandescent sunlit cream-gold central dome bloom + sculpted burnished-gold rays (SR1 04)
          float _rSeal = length(vSealWorldPos.xy - vec2(0.0, -0.50));
          float _domeCore = 1.0 - smoothstep(0.06, 0.38, _rSeal);
          float _raySheen = (1.0 - smoothstep(0.28, 0.92, _rSeal)) * 0.45;
          totalEmissiveRadiance += (vec3(2.20, 1.88, 1.12) * _domeCore + vec3(0.82, 0.60, 0.20) * _raySheen) * uBeamActive;
        }`,
      );
  };
  sunSealGold.customProgramCacheKey = () => 'pillars-sun-seal-bloom-v1';

  // Patinated bronze: baked offline maps (hall_bronze_{albedo,roughness,bump}.png) + baked vertex colors
  // Directional sunlit/firelight Fresnel rim catch keeps stands 3D-sculpted verdigris bronze (never flat cutout or black silhouette; SR1 04)
  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    bumpScale: 0.052,
    color: 0x90a888,
    roughness: 0.32,
    metalness: 0.50,
    emissive: new THREE.Color(0xc89a5c),
    emissiveIntensity: 0.0,
    vertexColors: true,
  });
  patinatedBronze.onBeforeCompile = (shader) => {
    shader.uniforms.uSunPoolIntensity = sunPoolUniform;
    shader.uniforms.uBeamActive = beamActiveUniform;
    shader.uniforms.uMirrorCue = mirrorCueUniform;
    shader.uniforms.uMirrorAligned = mirrorAlignedUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uMirrorAligned;\nvarying vec3 vBzWorldPos;\nvarying vec3 vBzWorldNorm;\nvarying float vBzAligned;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        #ifdef USE_INSTANCING
          vBzWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vBzWorldNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
          vBzAligned = gl_InstanceID == 0 ? uMirrorAligned.x : (gl_InstanceID == 1 ? uMirrorAligned.y : (gl_InstanceID == 2 ? uMirrorAligned.z : uMirrorAligned.w));
        #else
          vBzWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vBzWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
          vBzAligned = 0.0;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSunPoolIntensity;\nuniform float uBeamActive;\nuniform float uMirrorCue;\nvarying vec3 vBzWorldPos;\nvarying vec3 vBzWorldNorm;\nvarying float vBzAligned;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uSunPoolIntensity > 0.001) {
          vec3 _vDir = normalize(cameraPosition - vBzWorldPos);
          vec3 _n = normalize(vBzWorldNorm);
          float _fres = pow(1.0 - clamp(abs(dot(_n, _vDir)), 0.0, 1.0), 1.85);
          float _topSun = clamp(dot(_n, normalize(vec3(-0.22, 0.86, -0.46))), 0.0, 1.0);
          float _aisleBounce = clamp(dot(_n, normalize(vec3(-sign(vBzWorldPos.x) * 0.65, 0.45, 0.60))), 0.0, 1.0);
          float _troughSide = clamp(dot(_n, normalize(vec3(sign(vBzWorldPos.x), 0.18, 0.35))), 0.0, 1.0);
          float _nearRightSun = (1.0 - smoothstep(0.6, 2.8, length(vBzWorldPos.xz - vec2(2.0, -32.34)))) * smoothstep(-3.4, -0.5, vBzWorldPos.y);
          // 3D-sculpted verdigris-bronze with crisp sunlit brass-ivory Fresnel rim & soft verdigris bounce (SR1 04)
          vec3 _baseVerdigris = max(diffuseColor.rgb, vec3(0.06, 0.085, 0.065));
          vec3 _rimCol = vec3(0.86, 0.76, 0.48) * _fres + vec3(0.58, 0.56, 0.38) * _topSun * (0.45 + 0.55 * _fres) + vec3(0.22, 0.32, 0.24) * _aisleBounce + vec3(0.28, 0.17, 0.06) * _troughSide;
          totalEmissiveRadiance += _baseVerdigris * _rimCol * (1.0 + 0.68 * _nearRightSun) * uSunPoolIntensity;
          float _turnedLit = max(uBeamActive, vBzAligned);
          if (_turnedLit > 0.001) {
            // Crisp warm-gold specular catchlight on the bronze mirror bezel & central boss once turned into the sun
            float _bezelZone = smoothstep(-2.45, -1.55, vBzWorldPos.y);
            vec3 _beamDir = normalize(vec3(-sign(vBzWorldPos.x) * 0.42, 0.54, 0.72));
            vec3 _halfSun = normalize(_vDir + _beamDir);
            float _goldSpec = pow(clamp(dot(_n, _halfSun), 0.0, 1.0), 26.0);
            float _bezelGlint = pow(_fres, 1.45) * 0.58 + _goldSpec * 1.45;
            totalEmissiveRadiance += vec3(1.55, 1.18, 0.50) * _bezelGlint * _bezelZone * (0.45 + 0.55 * _nearRightSun) * _turnedLit;
          } else if (uMirrorCue > 0.001) {
            // Subtle breathing glint on unturned bezels only (0 once turned or when beam active)
            float _bezelCueZone = smoothstep(-2.45, -1.55, vBzWorldPos.y);
            float _cueRim = pow(_fres, 1.55) * 0.52 + _topSun * 0.22;
            totalEmissiveRadiance += vec3(1.18, 0.88, 0.36) * _cueRim * _bezelCueZone * uMirrorCue;
          }
        }`,
      );
  };
  patinatedBronze.customProgramCacheKey = () => 'pillars-patinated-bronze-rim-v7';

  // Polished antique bronze mirror plate: baked oval sheen & solar strike emissive maps (hall_mirror_face_{albedo,emissive}.png)
  const polishedMirrorBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_polished_mirror_bronze',
    color: 0xe6cfa0,
    roughness: 0.20,
    metalness: 0.48,
    emissive: new THREE.Color(0xd8a85c),
    emissiveIntensity: 0.34,
  });
  polishedMirrorBronze.onBeforeCompile = (shader) => {
    shader.uniforms.uSunPoolIntensity = sunPoolUniform;
    shader.uniforms.uBeamActive = beamActiveUniform;
    shader.uniforms.uMirrorCue = mirrorCueUniform;
    shader.uniforms.uMirrorAligned = mirrorAlignedUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uMirrorAligned;\nvarying vec3 vMirWorldPos;\nvarying vec3 vMirWorldNorm;\nvarying float vMirAligned;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        #ifdef USE_INSTANCING
          vMirWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vMirWorldNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
          vMirAligned = gl_InstanceID == 0 ? uMirrorAligned.x : (gl_InstanceID == 1 ? uMirrorAligned.y : (gl_InstanceID == 2 ? uMirrorAligned.z : uMirrorAligned.w));
        #else
          vMirWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vMirWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
          vMirAligned = 0.0;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSunPoolIntensity;\nuniform float uBeamActive;\nuniform float uMirrorCue;\nvarying vec3 vMirWorldPos;\nvarying vec3 vMirWorldNorm;\nvarying float vMirAligned;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uSunPoolIntensity > 0.001) {
          vec3 _vDir = normalize(cameraPosition - vMirWorldPos);
          vec3 _n = normalize(vMirWorldNorm);
          float _ndv = clamp(abs(dot(_n, _vDir)), 0.0, 1.0);
          float _turned = max(uBeamActive, vMirAligned);
          if (_turned > 0.5) {
            // Turned mirror: catches the golden sunbeam across the polished bronze disc (converges to SR1 04 when all 4 are turned)
            float _discWash = 0.52;
            float _broadGold = pow(_ndv, 3.0) * 0.72;
            float _focalGlint = pow(_ndv, 14.0) * 1.05;
            totalEmissiveRadiance += vec3(1.65, 1.24, 0.48) * (_discWash + _broadGold + _focalGlint) * uSunPoolIntensity;
          } else {
            // Unturned mirror: cool dark tarnished bronze face so turned vs unturned mirrors separate unmistakably at a glance
            diffuseColor.rgb *= vec3(0.24, 0.27, 0.25);
            totalEmissiveRadiance *= 0.04;
            if (uMirrorCue > 0.001) {
              float _rimCue = pow(1.0 - _ndv, 2.5) * 0.22;
              totalEmissiveRadiance += vec3(1.05, 0.78, 0.34) * _rimCue * uMirrorCue;
            }
          }
        }`,
      );
  };
  polishedMirrorBronze.customProgramCacheKey = () => 'pillars-mirror-disc-glint-v3';

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'pillars_forged_iron',
    color: 0x352e27,
    roughness: 0.40,
    metalness: 0.90,
    emissive: 0x1a0c04,
    emissiveIntensity: 0.14,
  });

  // Dark oil bed: baked molten-ember emissive & crust roughness maps (hall_oil_bed_{emissive,roughness}.png)
  // When unlit by day, a glossy wet-oil sheen + warm amber glint along the near channels cues the player to light the troughs.
  const darkOilBed = new THREE.MeshStandardMaterial({
    name: 'pillars_dark_oil_bed',
    color: 0x0e0906,
    emissive: 0xc85210,
    emissiveIntensity: 0.58,
    roughness: 0.85,
    metalness: 0.26,
    vertexColors: true,
  });
  darkOilBed.onBeforeCompile = (shader) => {
    shader.uniforms.uUnlitCue = unlitCueUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOilWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvOilWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uUnlitCue;\nvarying vec3 vOilWorldPos;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uUnlitCue > 0.001) {
          // Glossy wet-oil amber sheen + gentle near-entry glint guiding a torch-bearing player to the oil troughs (0 when lit or night)
          vec3 _vDir = normalize(cameraPosition - vOilWorldPos);
          float _graz = pow(1.0 - clamp(abs(_vDir.y), 0.0, 1.0), 1.6);
          float _nearBoost = mix(0.45, 1.25, smoothstep(-40.0, -29.0, vOilWorldPos.z));
          float _ripple = 0.78 + 0.22 * sin(vOilWorldPos.z * 3.8 + vOilWorldPos.x * 5.0);
          totalEmissiveRadiance += vec3(0.58, 0.30, 0.08) * (0.38 + 0.72 * _graz) * _nearBoost * _ripple * uUnlitCue;
        }`,
      );
  };
  darkOilBed.customProgramCacheKey = () => 'pillars-oil-bed-unlit-cue-v1';

  // Pre-baked 256x256 RGBA wind-blown sand drift and corner cobweb drape maps
  // (baked by pipeline/pillars/bake_hall_sand_cobweb_maps.mjs and loaded in pillars_treasury group by index.ts).
  const PREBAKED_SURFACE_MAP_BYTES = 256 * 256 * 4 * 2;

  const sandDrift = new THREE.MeshLambertMaterial({
    name: 'pillars_sand_drift',
    map: null,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  applyFloorContactAo(sandDrift);

  const cobweb = new THREE.MeshLambertMaterial({
    name: 'pillars_cobweb',
    map: null,
    color: 0xf4efe4,
    emissive: 0xded6c8,
    emissiveIntensity: 0.46,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Soft fire plumes (no cone): incandescent creamy white-gold hearts hugging the sculpted oil-trough beds
  const flameCore = createPlumeMaterial({
    name: 'pillars_flame_core',
    core: 0xfffde8,
    mid: 0xffbe3a,
    tip: 0xea4c08,
    opacity: 0.58,
    tongues: 5.0,
    heightScale: 0.80,
  });

  const flameOuter = createPlumeMaterial({
    name: 'pillars_flame_outer',
    core: 0xff9d22,
    mid: 0xe0420a,
    tip: 0x7c1602,
    opacity: 0.40,
    tongues: 5.7,
    heightScale: 0.82,
  });

  // Light in dusty air: warm golden sunlit shaft pouring from ceiling oculus to near-right mirror, god-ray striations (Order 192)
  const sunShaft = createShaftMaterial({
    name: 'pillars_sun_shaft',
    color: 0xffdba0,
    opacity: 0.68,
    rimPower: 2.25,
    fadeLowY: -3.2,
    fadeHighY: 5.3,
    lowLevel: 0.56,
    lengthFalloff: 0.14,
    endFeather: 0.16,
    streakStrength: 0.88,
  });

  const mirrorBeam = createShaftMaterial({
    name: 'pillars_mirror_beam',
    color: 0xffd592,
    opacity: 0.36,
    rimPower: 3.6,
    fadeLowY: -10,
    fadeHighY: -9,
    lowLevel: 1.0,
    lengthFalloff: 0.14,
    endFeather: 0.16,
    streakStrength: 0.80,
    endFlare: 0.55,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'pillars_dust_mote',
      color: 0xfff3dc,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  const all: THREE.Material[] = [
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    farDoorSurround,
    ceilingStone,
    gildedColumn,
    sunSealGold,
    patinatedBronze,
    polishedMirrorBronze,
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
  ];

  return {
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    farDoorSurround,
    ceilingStone,
    gildedColumn,
    sunSealGold,
    patinatedBronze,
    polishedMirrorBronze,
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
    sunPoolUniform,
    troughFireGlowUniform,
    beamActiveUniform,
    unlitCueUniform,
    mirrorCueUniform,
    mirrorAlignedUniform,
    wallMaskUniform,
    ceilMaskUniform,
    textureBytes: PREBAKED_SURFACE_MAP_BYTES,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
