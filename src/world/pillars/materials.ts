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
  readonly dispose: () => void;
}

export function createPillarsMaterials(atlas: PillarsTextureAtlas): PillarsMaterials {
  const sunPoolUniform = { value: 1.0 };

  // Shared world-space contact-shadow AO + daylight sun-dappled floor pools for the hall floor
  // and trough-side sand drifts: tight dark crevice shadows at oil-trough base plinths & mirror
  // pedestals, plus soft warm oval sunlit spill pools matching S04 (zero in escape night).
  const FLOOR_CONTACT_AO_GLSL = `
    uniform float uSunPoolIntensity;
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
  `;
  const applyFloorContactAo = (mat: THREE.Material) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunPoolIntensity = sunPoolUniform;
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
          float farSealZone = step(vContactWorldPos.z, -48.0);
          vec3 poolDiffTint = mix(vec3(0.75, 0.82, 0.92), vec3(0.96, 0.78, 0.46), farSealZone);
          diffuseColor.rgb *= cAo * (vec3(1.0) + sPool * poolDiffTint);
          `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          vec3 poolEmTint = mix(vec3(0.34, 0.31, 0.25), vec3(0.46, 0.34, 0.18), farSealZone);
          totalEmissiveRadiance += diffuseColor.rgb * sPool * poolEmTint;
          `,
        );
    };
    mat.customProgramCacheKey = () => 'pillars-floor-contact-ao-v3';
  };

  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_floor',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.045,
    color: new THREE.Color(0xc2ccd6),
    roughness: 0.88,
    metalness: 0.03,
  });
  applyFloorContactAo(sandstoneFloor);

  const sandstoneWallRelief = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_wall_relief',
    map: atlas.sandstoneWallRelief.map,
    color: new THREE.Color(0x847666),
    roughness: 0.94,
    metalness: 0.02,
  });
  // World-space rising charcoal oil-fire soot plumes on left & right side walls behind the oil troughs (matching S04)
  // plus subtle dusty atmospheric ambient bounce on the far end wall (z < -52.2) so it reads as shadowed masonry rather than pitch-black void
  sandstoneWallRelief.onBeforeCompile = (shader) => {
    shader.uniforms.uSunPoolIntensity = sunPoolUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWallWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvWallWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
  // Clip unseen exterior +x face of frozen right-wall boxes (x = 5.60) in vertex stage so it never z-fights Treasury's interior west wall and keeps early-Z intact
  if ((modelMatrix * vec4(transformed, 1.0)).x > 5.58 && (mat3(modelMatrix) * objectNormal).x > 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uSunPoolIntensity;
varying vec3 vWallWorldPos;
float pillarsWallSootPlume(vec3 wp) {
  if (abs(wp.x) < 4.55 || wp.y > 4.55) return 0.0;
  float sideMask = smoothstep(4.55, 4.78, abs(wp.x));
  float zBand = smoothstep(-52.2, -50.8, wp.z) * (1.0 - smoothstep(-28.4, -27.6, wp.z));
  float rightDoorGap = (wp.x > 0.0)
    ? (1.0 - smoothstep(-40.6, -40.1, wp.z) * (1.0 - smoothstep(-39.4, -38.9, wp.z)))
    : 1.0;
  // Asymmetric billowing smoke tongues anchored in the visible bays between columns
  float zPhase = wp.z + (wp.x > 0.0 ? 0.55 : -0.25);
  float sway = 0.28 * sin(wp.y * 1.1 + zPhase * 0.65) + 0.14 * sin(wp.y * 2.5 - zPhase * 1.4);
  float zS = zPhase + sway;
  // Hero soot plumes aligned with flame bays (period ~4.8m matching column spacing)
  float p1 = 0.5 + 0.5 * cos((zS + 31.6) * 1.32);
  float p2 = 0.5 + 0.5 * sin(zS * 2.85 - 0.8 + 0.45 * sin(wp.y * 0.9));
  float p3 = 0.5 + 0.5 * sin(zS * 5.8 + wp.y * 0.75);
  float tongue = clamp(p1 * 0.58 + p2 * 0.27 + p3 * 0.15, 0.0, 1.0);
  float tongueSharp = smoothstep(0.10, 0.80, tongue);
  float h = clamp((wp.y + 2.85) / 7.4, 0.0, 1.0);
  float maxH = 0.46 + 0.54 * tongueSharp;
  float vertFalloff = 1.0 - smoothstep(maxH * 0.30, maxH, h);
  float baseChar = (1.0 - smoothstep(-2.7, -0.55, wp.y)) * (0.28 + 0.56 * tongueSharp);
  float plume = vertFalloff * (0.42 + 0.54 * tongueSharp);
  return clamp(max(baseChar, plume) * sideMask * zBand * rightDoorGap, 0.0, 0.91);
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  float wallSoot = pillarsWallSootPlume(vWallWorldPos);
  float upperWallShadow = mix(1.0, 0.64, smoothstep(-0.2, 4.2, vWallWorldPos.y));
  diffuseColor.rgb *= upperWallShadow;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.017, 0.013), wallSoot);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.99, wallSoot * 0.92);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  // Warm amber firelight bounce grazing lower side-wall ashlar blocks between rising soot plumes (matching S04)
  if (abs(vWallWorldPos.x) > 4.55 && vWallWorldPos.y < 0.25 && uSunPoolIntensity > 0.001) {
    float sideW = smoothstep(4.55, 4.78, abs(vWallWorldPos.x));
    float zW = smoothstep(-51.8, -50.2, vWallWorldPos.z) * (1.0 - smoothstep(-28.6, -27.8, vWallWorldPos.z));
    float rGap = (vWallWorldPos.x > 0.0)
      ? (1.0 - smoothstep(-40.5, -40.0, vWallWorldPos.z) * (1.0 - smoothstep(-39.5, -39.0, vWallWorldPos.z)))
      : 1.0;
    float fireH = smoothstep(-3.05, -2.55, vWallWorldPos.y) * (1.0 - smoothstep(-2.05, 0.25, vWallWorldPos.y));
    float uSoot = max(0.0, 1.0 - wallSoot * 0.86);
    float uncharred = uSoot * (0.65 + 0.35 * uSoot);
    totalEmissiveRadiance += max(diffuseColor.rgb, vec3(0.04, 0.032, 0.024)) * vec3(2.15, 0.96, 0.24) * fireH * uncharred * sideW * zW * rGap * uSunPoolIntensity;
  }
  if (vWallWorldPos.z < -52.1 && vWallWorldPos.z > -53.04 && uSunPoolIntensity > 0.001) {
    float notFarDoorJamb = 1.0 - (1.0 - smoothstep(1.42, 1.48, abs(vWallWorldPos.x))) * (1.0 - smoothstep(1.42, 1.48, vWallWorldPos.y));
    float farWallMask = (1.0 - smoothstep(-52.8, -52.1, vWallWorldPos.z)) * smoothstep(-53.04, -53.005, vWallWorldPos.z) * notFarDoorJamb;
    // Soft dusty sunlit atmospheric veil across the far end wall & upper wall above the door lintel matching S04
    // (warmer & brighter on the right side near the descending sunbeam, gentle cornice shadow just above y=2.7)
    float farX = 1.0 - smoothstep(1.8, 5.2, abs(vWallWorldPos.x)) * 0.34;
    float beamSide = 1.0 + smoothstep(-0.8, 3.2, vWallWorldPos.x) * 0.44;
    float farY = 1.0 - smoothstep(3.8, 5.8, vWallWorldPos.y) * 0.16;
    float corniceDip = mix(0.84, 1.0, smoothstep(2.65, 3.15, vWallWorldPos.y));
    float upperZone = step(2.55, vWallWorldPos.y);
    float farLift = mix(1.0, corniceDip, upperZone);
    vec3 dustyStone = max(diffuseColor.rgb, vec3(0.032, 0.026, 0.019));
    totalEmissiveRadiance += (dustyStone * vec3(2.35, 1.92, 1.42) + vec3(0.048, 0.038, 0.025))
      * farWallMask * farX * beamSide * farY * farLift * uSunPoolIntensity;
  }
  if (vWallWorldPos.z > -28.65 && uSunPoolIntensity > 0.001) {
    float nearWallMask = smoothstep(-28.65, -28.15, vWallWorldPos.z);
    // Warm fire-bounced temple limestone across the near south entry wall (z ~ -28.0) on walk.return,
    // lifting the south doorway surround with flanking oil-trough warmth while tapering into ceiling shadow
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
  sandstoneWallRelief.customProgramCacheKey = () => 'pillars-wall-soot-plumes-v18';

  const carvedSandstone = new THREE.MeshStandardMaterial({
    name: 'pillars_carved_sandstone',
    map: atlas.carvedSandstone.map,
    roughnessMap: atlas.carvedSandstone.roughnessMap,
    bumpMap: atlas.carvedSandstone.bumpMap,
    bumpScale: 0.085,
    color: 0xd8dce0,
    roughness: 0.86,
    metalness: 0.03,
    vertexColors: true,
  });
  // Crisp transverse ashlar block joints, subtle per-block limestone variation, and scorched inner fire-edge
  // along the oil-trough coping rims so they read as dressed individual sandstone blocks in walk.forward & S04.
  carvedSandstone.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCarvedWorldPos;\nvarying vec3 vCarvedWorldNorm;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvCarvedWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCarvedWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCarvedWorldPos;\nvarying vec3 vCarvedWorldNorm;')
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float csAx = abs(vCarvedWorldPos.x);
      float csY = vCarvedWorldPos.y;
      float csZ = vCarvedWorldPos.z;
      if (csAx > 2.08 && csAx < 2.98 && csY > -3.52 && csY < -2.68 && csZ > -52.2 && csZ < -28.8) {
        vec3 csN = normalize(vCarvedWorldNorm);
        float csTopMask = smoothstep(0.35, 0.80, csN.y);
        if (csY > -2.96) {
          float csLipMask = smoothstep(-2.94, -2.84, csY);
          float csBlock = floor((csZ + 29.0) / 0.94);
          float csPhase = fract((csZ + 29.0) / 0.94);
          float csSeamDist = min(csPhase, 1.0 - csPhase);
          float csJoint = (1.0 - smoothstep(0.008, 0.032, csSeamDist)) * csLipMask;
          float csHash = fract(sin(csBlock * 12.9898 + sign(vCarvedWorldPos.x) * 4.1414) * 43758.5453);
          float csTone = mix(0.90, 1.08, csHash);
          // Heat-darkened inner rim right beside the molten oil bed
          float csInnerChar = smoothstep(2.26, 2.40, csAx) * (1.0 - smoothstep(2.68, 2.84, csAx)) * csTopMask * 0.54;
          diffuseColor.rgb *= mix(1.0, csTone, csLipMask * 0.88) * (1.0 - csJoint * (0.54 + 0.20 * csTopMask)) * (1.0 - csInnerChar);
        } else {
          // Crisp under-coping overhang shadow groove (y ~ -2.96..-3.10) on the aisle-facing trough wall
          float csSideWall = smoothstep(0.45, 0.85, abs(csN.x)) * (1.0 - smoothstep(2.38, 2.48, csAx));
          float csUnderShadow = smoothstep(-3.12, -2.965, csY) * csSideWall * 0.70;
          // Subtle plinth-step ledge dust & floor-contact crease (y = -3.39 plinth top, y = -3.50 floor)
          float csPlinthDust = smoothstep(-3.43, -3.385, csY) * (1.0 - smoothstep(-3.385, -3.35, csY)) * csTopMask * 0.34;
          float csFloorToe = (1.0 - smoothstep(-3.50, -3.42, csY)) * csSideWall * 0.54;
          // Cooler weathered desert limestone on aisle-facing trough walls so curbs read as ancient carved stone rather than warm orange-ochre (S04)
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.48, 0.49, 0.48), csSideWall * 0.48);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.46, 0.43), csPlinthDust);
          diffuseColor.rgb *= (1.0 - csUnderShadow) * (1.0 - csFloorToe);
        }
      }
      // Treasury doorway Egyptian pylon surround (x in 4.68..5.04, z in -39.75 +- 1.10, y <= -0.58):
      // matte stone response + highlight roll-off below so close carried-torch firelight never clips the surround
      float csPylonMask = smoothstep(4.65, 4.72, vCarvedWorldPos.x)
        * (1.0 - smoothstep(1.06, 1.14, abs(vCarvedWorldPos.z + 39.75)))
        * (1.0 - smoothstep(-0.62, -0.54, vCarvedWorldPos.y));
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `if (csPylonMask > 0.001) {
        float pyLum = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
        if (pyLum > 0.32) {
          float pyRolled = 0.32 + (pyLum - 0.32) / (1.0 + (pyLum - 0.32) * 6.0);
          outgoingLight *= mix(1.0, pyRolled / pyLum, csPylonMask);
        }
      }
      #include <opaque_fragment>`,
      );
  };
  carvedSandstone.customProgramCacheKey = () => 'pillars-carved-sandstone-coping-v7';

  // Dedicated pale carved limestone for the monumental far door surround and leaves,
  // with beam-driven radial sunlight bounce radiating softly from the struck sun seal (0 in dark/escape state)
  const farDoorSurround = new THREE.MeshStandardMaterial({
    name: 'pillars_far_door_surround_mat',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.08,
    color: 0xc8c0b2,
    roughness: 0.80,
    metalness: 0.03,
    emissive: new THREE.Color(0xf6e6c4),
    emissiveMap: atlas.sandstoneFloor.map,
    emissiveIntensity: 0.0,
  });
  farDoorSurround.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFarDoorWorldPos;\nvarying vec3 vFarDoorWorldNorm;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvFarDoorWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFarDoorWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFarDoorWorldPos;\nvarying vec3 vFarDoorWorldNorm;')
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      // Architectural recessed door-jamb contact AO and firelit bevel relief on the far portal surround
      float fdAx = abs(vFarDoorWorldPos.x);
      float fdY = vFarDoorWorldPos.y;
      float fdZ = vFarDoorWorldPos.z;
      vec3 fdN = normalize(vFarDoorWorldNorm);
      // 1. Deep recessed jamb & lintel-soffit contact AO where the surround meets the recessed door leaves
      //    (inner reveal return faces at |x| ~ 1.40, lintel soffit at y ~ 1.40, and stepped pilaster seam at |x| ~ 1.62)
      float jambDepthAo = 1.0 - smoothstep(-52.95, -52.68, fdZ);
      float jambPerimeter = max(smoothstep(0.92, 1.38, fdAx), smoothstep(0.85, 1.40, fdY));
      float jambRevealAo = 1.0 - jambDepthAo * (0.44 * jambPerimeter + 0.24);
      float centerSeamAo = 1.0 - jambDepthAo * (1.0 - smoothstep(0.015, 0.07, fdAx)) * 0.40;
      float pilasterSeam = (1.0 - smoothstep(0.0, 0.14, abs(fdAx - 1.62))) * step(fdY, 1.42) * smoothstep(-52.78, -52.70, fdZ) * (1.0 - smoothstep(-52.70, -52.66, fdZ));
      // 2. Crisp architectural overhang shadows under cavetto cornice (y < 2.46) and under architrave (y < 1.42)
      float underCornice = (1.0 - smoothstep(0.0, 0.44, 2.45 - fdY)) * step(fdY, 2.45) * (1.0 - smoothstep(-52.71, -52.58, fdZ));
      float corniceShadowLine = exp(-pow((fdY - 2.35) / 0.065, 2.0)) * step(fdAx, 2.96) * smoothstep(0.5, 0.9, fdN.z);
      float underArch = (1.0 - smoothstep(0.0, 0.28, 1.42 - fdY)) * step(fdY, 1.42) * (1.0 - smoothstep(-52.70, -52.64, fdZ));
      float underLintelSoffit = smoothstep(0.35, 0.85, -fdN.y) * (1.0 - smoothstep(0.0, 0.18, abs(fdY - 1.40)));
      float sillAo = 1.0 - (1.0 - smoothstep(-3.52, -2.96, fdY)) * 0.38;
      // 2b. Carved Egyptian winged-sun bas-relief & cavetto-cornice reed fluting on the upper lintel frieze (y ~ 2.02)
      float frontLintelFace = smoothstep(0.5, 0.9, fdN.z) * smoothstep(1.66, 1.72, fdY) * (1.0 - smoothstep(2.36, 2.42, fdY));
      float dSunDisk = length(vec2(fdAx, fdY - 2.02));
      float sunDiskFill = smoothstep(0.17, 0.125, dSunDisk) * frontLintelFace;
      float sunDiskGroove = exp(-pow((dSunDisk - 0.172) / 0.028, 2.0)) * frontLintelFace;
      float wingT = clamp((fdAx - 0.18) / 1.66, 0.0, 1.0);
      float wingMidY = 2.03 + 0.055 * sin(wingT * 3.14159) - 0.03 * wingT;
      float wingHalfH = mix(0.135, 0.032, pow(wingT, 0.85));
      float dyWing = (fdY - wingMidY) / max(wingHalfH, 0.01);
      float wingSpan = smoothstep(0.16, 0.22, fdAx) * (1.0 - smoothstep(1.62, 1.84, fdAx)) * frontLintelFace;
      float wingFill = wingSpan * (1.0 - smoothstep(0.76, 1.02, abs(dyWing)));
      float wingGroove = wingSpan * exp(-pow((abs(dyWing) - 1.02) / 0.22, 2.0));
      float featherFlute = (0.5 + 0.5 * sin(fdAx * 17.0 - (fdY - 2.02) * 11.0)) * (0.65 + 0.35 * sin(dyWing * 6.28318));
      float cavettoFlute = smoothstep(2.50, 2.55, fdY) * (1.0 - smoothstep(2.74, 2.82, fdY)) * step(fdAx, 3.04) * smoothstep(0.4, 0.9, fdN.z) * (0.5 + 0.5 * sin(fdAx * 18.0));
      float reliefShadow = clamp(sunDiskGroove * 0.50 + wingGroove * 0.46 + corniceShadowLine * 0.48 + cavettoFlute * 0.17, 0.0, 0.68);
      float reliefHighlight = clamp(sunDiskFill * 0.36 + wingFill * (0.19 + 0.17 * featherFlute) + (1.0 - cavettoFlute) * smoothstep(2.52, 2.58, fdY) * (1.0 - smoothstep(2.74, 2.80, fdY)) * step(fdAx, 3.04) * smoothstep(0.4, 0.9, fdN.z) * 0.15, 0.0, 0.42);
      float portalAo = jambRevealAo * centerSeamAo * (1.0 - pilasterSeam * 0.46) * (1.0 - underCornice * 0.68) * (1.0 - underArch * 0.46) * (1.0 - underLintelSoffit * 0.50) * sillAo * (1.0 - reliefShadow);
      // 3. Firelit warm bevel relief catching the stepped reveal pilasters, architrave lip, torus roll, cavetto bevel & winged-sun carving
      float fireWarmthY = 1.0 - smoothstep(-3.4, 2.2, fdY);
      float sideBevel = smoothstep(0.30, 0.85, abs(fdN.x));
      float underBevel = smoothstep(0.18, 0.72, -fdN.y) * smoothstep(2.35, 2.48, fdY);
      float pilasterFrontEdge = (1.0 - smoothstep(0.0, 0.09, abs(fdAx - 1.44))) * step(fdY, 1.42) * smoothstep(-52.70, -52.66, fdZ);
      float archEdge = (1.0 - smoothstep(0.0, 0.08, abs(fdY - 1.44))) * smoothstep(-52.68, -52.64, fdZ);
      float torusBand = (1.0 - smoothstep(0.0, 0.11, abs(fdY - 2.45))) * smoothstep(-52.68, -52.62, fdZ);
      float bevelCatch = clamp(sideBevel * (0.55 + 0.45 * fireWarmthY) + underBevel * 0.88 + pilasterFrontEdge * (0.55 + 0.45 * fireWarmthY) + archEdge * 0.65 + torusBand * 0.82 + reliefHighlight * 1.15, 0.0, 1.0);
      vec3 fireTint = mix(vec3(1.0), vec3(1.22, 1.12, 0.96), bevelCatch * 0.65);
      // Warm-dark tonal separation on outer pylon piers so the inner reveal pilasters & sun seal read with monumental contrast
      float outerPierTone = 1.0 - smoothstep(1.58, 1.72, fdAx) * step(fdY, 1.40) * 0.22;
      // Recessed far door leaves (front face at z ~ -53.00): pale dusty sandstone slab lift in the middle
      // while preserving crisp jamb perimeter AO, center meeting seam, and weathered threshold darkening
      float doorLeafMask = (1.0 - smoothstep(-52.98, -52.92, fdZ)) * (1.0 - smoothstep(1.36, 1.44, fdAx)) * (1.0 - smoothstep(1.36, 1.44, fdY));
      float leafCenterField = doorLeafMask * (1.0 - jambPerimeter * 0.72) * smoothstep(-3.48, -2.85, fdY);
      vec3 leafSandLift = mix(vec3(1.0), vec3(1.52, 1.50, 1.46), leafCenterField * 0.88);
      diffuseColor.rgb *= portalAo * outerPierTone * fireTint * leafSandLift * (1.0 + reliefHighlight * 0.55);
    `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      // Soft radial sunlight bounce from the blazing sun seal impact point (0, -1.65, -52.85)
      // with tighter pylon falloff so the outer sandstone piers stay weathered and monumental (matching S04)
      vec3 sealDelta = vFarDoorWorldPos - vec3(0.0, -1.65, -52.85);
      float sealDist = length(sealDelta * vec3(0.82, 0.68, 1.0));
      float sealHalo = exp(-sealDist * 0.65) * 1.15;
      float pylonFill = exp(-sealDist * 0.26) * 0.38;
      // Broad luminous golden-sandstone bounce across the recessed door leaves around the struck sun seal (S04 centerpiece)
      float leafSealDist = length((vFarDoorWorldPos.xy - vec2(0.0, -1.65)) * vec2(0.78, 0.56));
      float leafSealBounce = doorLeafMask * (exp(-leafSealDist * 0.85) * 1.42 + exp(-leafSealDist * 0.34) * 0.62) * (1.0 - jambPerimeter * 0.48);
      // Modulate bounce by jamb recess AO & warm firelit bevel catch so the portal frame reads with sculpted depth
      float baseGround = smoothstep(-3.55, -2.95, vFarDoorWorldPos.y);
      totalEmissiveRadiance *= (sealHalo + pylonFill + leafSealBounce) * (0.62 + 0.38 * baseGround) * portalAo * (1.0 + bevelCatch * 0.62 + reliefHighlight * 0.85);
    `,
      );
  };
  farDoorSurround.customProgramCacheKey = () => 'pillars-far-door-surround-v8';

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'pillars_ceiling_stone',
    map: atlas.ceilingStone.map,
    color: new THREE.Color(0x7d7a76),
    roughness: 0.94,
    metalness: 0.02,
    emissive: new THREE.Color(0xf4f0e8),
    emissiveIntensity: 0.0,
  });
  ceilingStone.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCeilWorldPos;\nvarying vec3 vCeilWorldNorm;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvCeilWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCeilWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCeilWorldPos;\nvarying vec3 vCeilWorldNorm;')
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      // Architectural coffer-recess depth and transverse/longitudinal beam soffit relief (ceiling slab at y=5.5, beams y=4.86..5.5)
      float ceilVertFace = 1.0 - smoothstep(0.25, 0.70, abs(vCeilWorldNorm.y));
      float beamSoffit = 1.0 - smoothstep(4.96, 5.22, vCeilWorldPos.y);
      float upperCoffer = smoothstep(5.36, 5.48, vCeilWorldPos.y);
      float beamWallCrease = mix(1.0, 0.72 + 0.28 * (1.0 - smoothstep(2.4, 4.4, abs(vCeilWorldPos.x))), upperCoffer);
      // Cool weathered desert-limestone beam soffits with subtle warm sandstone firelight bounce on lower mouldings
      vec3 beamWarm = mix(vec3(0.94, 0.95, 0.98), vec3(1.11, 1.04, 0.93), clamp(beamSoffit * 0.68 + ceilVertFace * 0.42, 0.0, 1.0));
      diffuseColor.rgb *= beamWallCrease * beamWarm * (1.0 - ceilVertFace * 0.25);
    `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      // Softly feathered dusty pale-ivory daylight bounce spreading from the ragged roof skylight rim (0, 5.5, -40.0) across surrounding coffers
      vec3 holeDelta = (vCeilWorldPos - vec3(0.28, 5.5, -39.55)) * vec3(0.54, 1.35, 0.44);
      float holeDistSq = dot(holeDelta, holeDelta);
      float nearHalo = 2.65 / (1.0 + holeDistSq * 0.48);
      float broadWash = 1.52 / (1.0 + holeDistSq * 0.056);
      float rimBounce = nearHalo + broadWash;
      vec3 bounceTint = mix(vec3(0.92, 0.93, 0.94), vec3(1.0, 0.99, 0.97), clamp(nearHalo * 0.42, 0.0, 1.0));
      float beamBounceBoost = 1.0 + beamSoffit * 0.24 + ceilVertFace * 0.14;
      totalEmissiveRadiance *= (diffuseColor.rgb + vec3(0.036, 0.036, 0.036)) * bounceTint * rimBounce * beamBounceBoost;
    `,
      );
  };
  ceilingStone.customProgramCacheKey = () => 'pillars-ceiling-stone-v8';

  const gildedColumn = new THREE.MeshStandardMaterial({
    name: 'pillars_gilded_column',
    map: atlas.gildedColumn.map,
    roughnessMap: atlas.gildedColumn.roughnessMap,
    bumpMap: atlas.gildedColumn.bumpMap,
    bumpScale: 0.05,
    roughness: 0.42,
    metalness: 0.72,
  });

  // Sun seal gold: rich burnished antique hammered gold with crisp 3D relief and beam-driven solar glint (starts 0 in dark state)
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.048,
    color: 0xffd572,
    roughness: 0.17,
    metalness: 0.58,
    emissive: new THREE.Color(0xffdc7c),
    emissiveMap: atlas.hammeredGold.map,
    emissiveIntensity: 0.0,
  });

  // Sculpted 3D relief contrast in both unaligned and beam-lit states:
  // raised sun-boss and ring crests gleam bright burnished gold against dark recessed starburst flanks,
  // while the reflected solar shaft concentrates a radiant ivory-gold strike core on the convex central orb.
  sunSealGold.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSealLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSealLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSealLocal;')
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        float sealR = length(vSealLocal.xy);
        float sealDome = 1.0 - smoothstep(0.06, 0.32, sealR);
        float sealCollarAo = 1.0 - exp(-pow((sealR - 0.355) / 0.042, 2.0)) * 0.72;
        float sealCrest = pow(clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 1.40);
        diffuseColor.rgb *= mix(vec3(0.32, 0.21, 0.08), vec3(1.76, 1.48, 0.96), sealCrest) * sealCollarAo;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.24, 1.16, 0.94), sealDome * 0.58);
      `)
      .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec3 toMirror = normalize(mat3(viewMatrix) * vec3(2.0, -0.49, 7.93));
        vec3 halfway = normalize(toMirror + normalize(vViewPosition));
        float incidence = max(dot(normal, toMirror), 0.0);
        float glint = pow(max(dot(normal, halfway), 0.0), 14.0);
        float strikeDome = 1.0 - smoothstep(0.03, 0.30, sealR);
        float rayScale = mix(0.42 + 0.88 * incidence + 2.65 * glint, 1.00 + 1.54 * incidence + 5.35 * glint, strikeDome);
        totalEmissiveRadiance *= rayScale * sealCollarAo;
        float hotCore = strikeDome * (0.44 + 0.56 * clamp(incidence * 0.62 + glint * 1.25, 0.0, 1.0));
        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(1.0, 0.95, 0.74) * max(totalEmissiveRadiance.r, 0.0) * 1.60, hotCore * 0.76);
      `);
  };
  sunSealGold.customProgramCacheKey = () => 'pillars-sun-seal-gold-v8';

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.048,
    color: 0x7c6850,
    roughness: 0.54,
    metalness: 0.52,
    emissive: new THREE.Color(0xc89a5c),
    emissiveIntensity: 0.0,
    vertexColors: true,
  });
  // Aged dark temple bronze with restrained verdigris patina on pedestals, mirror backs & collars (matching S04),
  // grounded floor-contact AO, and warm antique-bronze rim glint without chartreuse/olive-yellow shift under torchlight
  patinatedBronze.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBronzeWorldPos;\nvarying vec3 vBronzeWorldNorm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvBronzeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvBronzeWorldNorm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBronzeWorldPos;\nvarying vec3 vBronzeWorldNorm;')
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        float bzFacing = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
        float bzBezelZone = smoothstep(-2.58, -2.28, vBronzeWorldPos.y);
        float bzPatina = smoothstep(0.14, 0.72, bzFacing) * mix(0.42, 0.14, bzBezelZone);
        vec3 bzVerdigris = mix(diffuseColor.rgb * vec3(0.56, 0.74, 0.62), vec3(0.08, 0.13, 0.10), 0.58);
        diffuseColor.rgb = mix(diffuseColor.rgb, bzVerdigris, bzPatina);
        // Dark burnished antique bronze on the mirror bezel and yoke so warm torch/fire light never turns olive-yellow
        vec3 bzAntique = diffuseColor.rgb * vec3(1.12, 0.80, 0.44);
        diffuseColor.rgb = mix(diffuseColor.rgb, bzAntique, bzBezelZone * (0.48 + 0.36 * (1.0 - bzFacing)));
        // Settled desert limestone-sand dust on upward-facing stepped pedestal base ledges (matching S04)
        float bzUpDust = smoothstep(0.24, 0.76, normalize(vBronzeWorldNorm).y) * (1.0 - smoothstep(-3.32, -2.98, vBronzeWorldPos.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.61, 0.52), bzUpDust * 0.74);
        // Tight floor-contact shadow at the bottom rim only so the stepped bell base stays sculpted
        float bzFootAo = mix(0.26, 1.0, smoothstep(-3.50, -3.37, vBronzeWorldPos.y));
        diffuseColor.rgb *= bzFootAo;
      `)
      .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        float bzNdv = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
        float bzRim = 1.0 - bzNdv;
        float bzRim2 = bzRim * bzRim;
        float bzHairline = bzRim2 * bzRim;
        float bzBurnish = clamp(1.25 - roughnessFactor * 1.45, 0.0, 1.0);
        float bzBezelEm = smoothstep(-2.58, -2.28, vBronzeWorldPos.y);
        // Keep the dusty stepped pedestal base matte and grounded while letting the stem & mirror bezel catch warm bronze rim glint
        float bzUpMask = smoothstep(0.32, 0.76, normalize(vBronzeWorldNorm).y) * (1.0 - bzBezelEm);
        float bzFootRimFade = smoothstep(-3.34, -2.92, vBronzeWorldPos.y) * (1.0 - bzUpMask * 0.85);
        float bzEdgeGate = smoothstep(0.38, 0.84, bzRim);
        vec3 bzRimTint = mix(vec3(0.92, 0.66, 0.34), mix(vec3(1.12, 0.74, 0.34), vec3(1.18, 0.72, 0.30), bzBezelEm), smoothstep(0.40, 0.88, bzRim));
        totalEmissiveRadiance *= bzFootRimFade * (0.30 + 0.70 * bzEdgeGate) * (1.0 + 0.22 * bzBezelEm * bzEdgeGate) * bzRimTint * (bzRim2 * (0.24 + 0.96 * bzRim2) * (0.30 + 0.85 * bzBurnish) + bzHairline * 1.25);
      `);
  };
  patinatedBronze.customProgramCacheKey = () => 'pillars-patinated-bronze-glint-v16';

  const polishedMirrorBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_polished_mirror_bronze',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.008,
    color: 0xc2ab7e,
    roughness: 0.22,
    metalness: 0.78,
    emissive: new THREE.Color(0xfff2cc),
    emissiveIntensity: 0.0,
  });
  // Polished antique bronze mirror plate reflecting warm firelight & blazing white-gold sunlight:
  // true metallic burnished bronze when unlit/unsolved (no flat matte orange),
  // intense sunlit white-gold core when aligned, diagonal hammered-bronze sheen gradient,
  // and a subtle antique olive-bronze tarnish ring tucked right inside the bezel lip.
  polishedMirrorBronze.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec2 mDiffPos = (vMapUv - vec2(0.5)) * 2.0;
          float mDiffRad = clamp(length(mDiffPos), 0.0, 1.0);
          float mDiffAng = atan(mDiffPos.y, mDiffPos.x);
          float mLipWobble = 0.055 * sin(mDiffAng * 7.0 + mDiffRad * 11.0) + 0.035 * cos(mDiffAng * 13.0 - mDiffRad * 8.0);
          float mLipTarnish = smoothstep(0.76, 0.995, mDiffRad + mLipWobble * 0.7);
          float mDiffSheen = 0.76 + 0.42 * smoothstep(-0.80, 0.85, dot(mDiffPos, vec2(0.58, 0.81)));
          float mDiffCenter = 0.88 + 0.24 * exp(-dot(mDiffPos - vec2(0.05, 0.08), mDiffPos - vec2(0.05, 0.08)) * 1.35);
          // Cool slightly toward antique tarnished bronze so unlit discs read as burnished metal instead of matte orange
          vec3 mAntiqueBronze = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11))) * vec3(1.06, 0.96, 0.76), 0.38);
          diffuseColor.rgb = mAntiqueBronze * mDiffSheen * mDiffCenter * mix(vec3(1.0), vec3(0.42, 0.39, 0.28), mLipTarnish * 0.62);
        #endif
      `)
      .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        #ifdef USE_MAP
          vec2 mPos = (vMapUv - vec2(0.5)) * 2.0;
          float mRad = clamp(length(mPos), 0.0, 1.0);
          float mAng = atan(mPos.y, mPos.x);
          float mTarnishWobble = 0.055 * sin(mAng * 7.0 + mRad * 11.0) + 0.035 * cos(mAng * 13.0 - mRad * 8.0);
          float mTarnishRing = smoothstep(0.81, 0.99, mRad + mTarnishWobble * 0.7);
          // Broad blazing champagne-ivory solar reflection filling the oval plate into a recessed bronze bezel lip (matching S04)
          float mCoreDist = length((mPos - vec2(0.04, 0.06)) * vec2(0.96, 0.90));
          float mHotspot = exp(-mCoreDist * mCoreDist * 1.95);
          float mHalo = exp(-mCoreDist * mCoreDist * 0.68);
          float mRimShadow = smoothstep(1.0, 0.42, mRad) * (1.0 - 0.44 * mTarnishRing);
          float mSpecGrad = 0.90 + 0.24 * smoothstep(-0.8, 0.85, dot(mPos, vec2(0.58, 0.81)));
          // Tactile hammered-bronze micro-variation from the hammered map
          float mGrain = 0.92 + 0.16 * dot(diffuseColor.rgb, vec3(0.333));
          float mView = 0.78 + 0.22 * pow(clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 0.45);
          // Blazing champagne-ivory solar strike core surrounded by warm burnished-gold halo & recessed antique bronze bezel lip
          vec3 mTint = mix(vec3(0.98, 0.72, 0.32), vec3(1.28, 1.06, 0.66), mHalo);
          mTint = mix(mTint, vec3(1.64, 1.50, 1.18), mHotspot);
          mTint = mix(mTint, vec3(0.48, 0.37, 0.20), mTarnishRing * 0.52);
          float mFalloff = (0.36 + 0.42 * mHalo + 0.64 * mHotspot) * (0.44 + 0.56 * mRimShadow) * mSpecGrad * mGrain * mView;
          totalEmissiveRadiance *= mTint * mFalloff;
        #else
          float mirrorFace = abs(dot(normalize(normal), normalize(vViewPosition)));
          totalEmissiveRadiance *= 0.35 + 0.65 * pow(clamp(mirrorFace, 0.0, 1.0), 0.8);
        #endif
      `);
  };
  polishedMirrorBronze.customProgramCacheKey = () => 'pillars-polished-mirror-bronze-v7';

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'pillars_forged_iron',
    color: 0x352e27,
    roughness: 0.40,
    metalness: 0.90,
    emissive: 0x1a0c04,
    emissiveIntensity: 0.14,
  });

  const darkOilBed = new THREE.MeshStandardMaterial({
    name: 'pillars_dark_oil_bed',
    color: 0x0e0906,
    emissive: 0xc85210,
    emissiveIntensity: 0.58,
    roughness: 0.14,
    metalness: 0.26,
    vertexColors: true,
  });
  darkOilBed.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vOilWorldPos;',
      )
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvOilWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vOilWorldPos;
float oilHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float oilNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(oilHash(i), oilHash(i + vec2(1.0, 0.0)), f.x),
    mix(oilHash(i + vec2(0.0, 1.0)), oilHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        {
          vec2 op = vOilWorldPos.xz * vec2(4.2, 2.8);
          float crust = oilNoise(op) * 0.65 + oilNoise(op * 2.3 + vec2(7.1, 3.9)) * 0.35;
          roughnessFactor = mix(0.10, 0.48, smoothstep(0.46, 0.78, crust));
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec2 op = vOilWorldPos.xz * vec2(4.2, 2.8);
          float ripple = oilNoise(op) * 0.62 + oilNoise(op * 2.4 + vec2(11.3, 5.7)) * 0.38;
          // Concentrate molten ember glow in narrow center veins under active flame surges; keep outer oil pitch-dark
          float centerBand = 1.0 - smoothstep(0.04, 0.24, abs(abs(vOilWorldPos.x) - 2.50));
          float heatFactor = 1.0;
          #ifdef USE_COLOR
          heatFactor = pow(clamp(vColor.r, 0.0, 1.0), 2.1);
          #endif
          float emberVein = smoothstep(0.32, 0.76, ripple) * centerBand;
          float glow = (0.06 + 0.82 * emberVein) * heatFactor;
          vec3 emberTint = mix(vec3(0.72, 0.22, 0.05), vec3(1.18, 0.62, 0.18), emberVein * heatFactor);
          totalEmissiveRadiance *= glow * emberTint;
        }`,
      );
  };
  darkOilBed.customProgramCacheKey = () => 'pillars-dark-oil-bed-v2';

  // Single RGBA feathered wind-blown sand drift texture (256x256: warm rippled sand RGB + dense multi-scale desert grit/pebbles + wind-feathered alpha)
  const sandTexSize = 256;
  const sandTexData = new Uint8Array(sandTexSize * sandTexSize * 4);
  const sandHash = (a: number, b: number): number => {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const sandVNoise = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = sandHash(ix, iy);
    const b = sandHash(ix + 1, iy);
    const c = sandHash(ix, iy + 1);
    const d = sandHash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const sandFbm = (x: number, y: number): number =>
    sandVNoise(x, y) * 0.54 +
    sandVNoise(x * 2.07 + 11.3, y * 2.07 + 5.7) * 0.30 +
    sandVNoise(x * 4.19 + 23.1, y * 4.19 + 17.9) * 0.16;

  for (let py = 0; py < sandTexSize; py++) {
    const dy = ((py + 0.5) / sandTexSize) * 2 - 1;
    for (let px = 0; px < sandTexSize; px++) {
      const dx = ((px + 0.5) / sandTexSize) * 2 - 1;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      // Anisotropic wind-swept fBm breaks up the circular pool silhouette into feathered wisps
      const wx = dx * 2.15 + dy * 0.65;
      const wy = -dx * 0.55 + dy * 4.60;
      const windCloud = sandFbm(wx + 4.2, wy + 7.8) - 0.5;
      const windWisps = sandVNoise(dx * 5.2 + dy * 1.4 + 9.1, dy * 11.5 + 3.4) - 0.5;
      const lobe = 0.11 * Math.sin(ang * 3.0 + 0.7) + 0.07 * Math.cos(ang * 5.0 - 1.2) + 0.04 * Math.sin(ang * 7.0 + 2.1);
      const grain = sandHash(px, py);
      const speck = sandHash(px * 1.7 + 13.1, py * 1.9 + 7.3);
      // Wide feathered perimeter modulated by coherent wind wisps so sand melts into flagstones
      const edge = (r + lobe + windCloud * 0.38 + windWisps * 0.16 + (grain - 0.5) * 0.08 - 0.12) / 0.76;
      const t = edge <= 0 ? 0 : edge >= 1 ? 1 : edge;
      const smooth = 1 - t * t * (3 - 2 * t);

      // Multi-scale desert gravel & pebble scatter (cell-jittered 2-4 px stones + fine dark/light mineral grit)
      let pebbleMask = 0;
      let pebbleShade = 1.0;
      for (let scale = 0; scale < 2; scale++) {
        const cellSz = scale === 0 ? 9 : 5;
        const cx = Math.floor(px / cellSz);
        const cy = Math.floor(py / cellSz);
        const present = sandHash(cx + scale * 71, cy + scale * 43);
        const threshold = scale === 0 ? 0.62 : 0.70;
        if (present > threshold && smooth > 0.08) {
          const jx = (cx + 0.22 + 0.56 * sandHash(cx * 3 + 1, cy * 5 + scale)) * cellSz;
          const jy = (cy + 0.22 + 0.56 * sandHash(cx * 7 + 2, cy * 2 + scale)) * cellSz;
          const pr = (scale === 0 ? 1.55 : 0.95) * (0.75 + 0.5 * sandHash(cx + 19, cy + 29));
          const d = Math.hypot(px - jx, py - jy);
          if (d < pr) {
            pebbleMask = Math.max(pebbleMask, 1.0 - d / pr);
            // Dark umber/charcoal desert stones + occasional pale limestone chips (matching S04 floor scatter)
            const tone = sandHash(cx * 11, cy * 13 + scale);
            pebbleShade = tone > 0.84 ? 1.18 : 0.26 + tone * 0.34;
          } else if (d < pr * 1.45 && py > jy) {
            // Subtle contact shadow beneath larger gravel pieces
            pebbleShade = Math.min(pebbleShade, 0.76);
          }
        }
      }

      // Fine high-frequency dark/light desert grit specks across the sand sheet
      const fineDarkGrit = speck > 0.89 && smooth > 0.12 ? 0.44 + grain * 0.24 : 1.0;
      const finePaleGrit = speck < 0.06 && smooth > 0.18 ? 1.13 : 1.0;

      // Soft feathered perimeter alpha with faint wind-grain density variation so patches melt into flagstones
      const windDensity = 0.84 + 0.28 * (windWisps + 0.5);
      const baseAlpha = Math.pow(smooth, 3.2) * 118 * windDensity;
      const alpha = Math.max(0, Math.min(255, Math.round(Math.max(baseAlpha, pebbleMask * Math.pow(smooth, 1.8) * 178))));

      // Cool dusty desert silica-limestone sand matching S04 flagstones with directional wind-grain striations & fine grit
      const ripple = Math.sin(dx * 15.0 + dy * 4.8 + windCloud * 3.2) * 0.068;
      const microWindGrain = (sandVNoise(dx * 18.0 + dy * 4.0 + 2.3, dy * 38.0 + 6.1) - 0.5) * 0.088;
      const crestLift = (1 - Math.min(1, r)) * 0.055;
      const shade = (0.93 + ripple + microWindGrain + crestLift + (grain - 0.5) * 0.060) * pebbleShade * fineDarkGrit * finePaleGrit;
      const idx = (py * sandTexSize + px) * 4;
      sandTexData[idx] = Math.max(0, Math.min(255, Math.round(226 * shade)));
      sandTexData[idx + 1] = Math.max(0, Math.min(255, Math.round(206 * shade)));
      sandTexData[idx + 2] = Math.max(0, Math.min(255, Math.round(174 * shade)));
      sandTexData[idx + 3] = alpha;
    }
  }
  const sandDriftMap = new THREE.DataTexture(sandTexData, sandTexSize, sandTexSize, THREE.RGBAFormat);
  sandDriftMap.colorSpace = THREE.SRGBColorSpace;
  sandDriftMap.wrapS = THREE.ClampToEdgeWrapping;
  sandDriftMap.wrapT = THREE.ClampToEdgeWrapping;
  sandDriftMap.magFilter = THREE.LinearFilter;
  sandDriftMap.minFilter = THREE.LinearMipmapLinearFilter;
  sandDriftMap.generateMipmaps = true;
  sandDriftMap.needsUpdate = true;

  const sandDrift = new THREE.MeshLambertMaterial({
    name: 'pillars_sand_drift',
    map: sandDriftMap,
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  applyFloorContactAo(sandDrift);

  // Procedural 256x256 RGBA corner cobweb drape texture (tattered dusty tomb gossamer anchored at top-left u=0, v=1)
  const webTexSize = 256;
  const webTexData = new Uint8Array(webTexSize * webTexSize * 4);
  for (let py = 0; py < webTexSize; py++) {
    // DataTexture has flipY=false: py=0 is v=0 (floor), py=webTexSize-1 is v=1 (trough lip / upper anchor)
    const v = (py + 0.5) / webTexSize;
    for (let px = 0; px < webTexSize; px++) {
      // u = 0 at anchor edge (trough wall), u = 1 at aisle-side edge
      const u = (px + 0.5) / webTexSize;
      // Corner origin at top-left (u=0, v=1)
      const dx = u;
      const dy = 1.0 - v;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx); // 0..PI/2 inside quadrant

      // Organic concave tattered drape silhouette with generous soft border fade so no quad edges ever read
      const catenaryCut =
        0.86 - 0.19 * Math.sin(ang * 2.0) + 0.07 * Math.sin(ang * 5.0 + 0.8) + 0.04 * Math.cos(ang * 9.0 - 0.5);
      const edgeMask = r < catenaryCut ? Math.pow(1.0 - Math.max(0, (r - 0.18) / (catenaryCut - 0.18)), 1.65) : 0.0;
      const borderFade =
        Math.min(1, u / 0.08) *
        Math.min(1, (1 - u) / 0.18) *
        Math.min(1, v / 0.16) *
        Math.min(1, (1 - v) / 0.08);

      // Irregular wispy silk filaments with organic breaks (not a rigid geometric spiderweb grid)
      const wobble = 0.042 * Math.sin(r * 13.0 + ang * 3.0) + 0.024 * Math.cos(r * 7.5 - ang * 6.0);
      const spokePhase = ((ang + wobble) / (Math.PI * 0.5)) * 5.2;
      const spokeDist = Math.abs(spokePhase - Math.round(spokePhase));
      const spokeW = 0.036 / Math.max(0.28, r);
      const spokeTear = Math.max(0.15, 0.45 + 0.55 * Math.sin(ang * 7.0 + r * 9.0));
      const spoke = Math.max(0, 1.0 - spokeDist / spokeW) * spokeTear;

      // Broken sagging cross-filaments with wide tattered gaps
      const sag = 0.068 * Math.sin(spokePhase * Math.PI) * Math.sin(spokePhase * Math.PI);
      const ringCoord = (r + sag) * 8.5 + 0.18 * Math.sin(ang * 4.0);
      const ringDist = Math.abs(ringCoord - Math.round(ringCoord));
      const tearMask = Math.max(0.0, 0.35 + 0.65 * Math.sin(ang * 8.0 + r * 10.0) * Math.cos(ang * 4.5 - r * 6.5));
      const ring = r > 0.10 && r < catenaryCut ? Math.max(0, 1.0 - ringDist / 0.115) * tearMask : 0.0;

      // Delicate dusty gossamer veil tucked softly near the upper corner with shredded wisps
      const veilWave = 0.5 + 0.5 * Math.sin(u * 11.0 + v * 9.0) * Math.cos(u * 6.5 - v * 13.0);
      const cornerHaze = (Math.exp(-r * 3.1) * 0.28 + Math.exp(-r * 1.85) * veilWave * 0.16) * edgeMask;

      const grainHash = Math.sin(px * 127.1 + py * 311.7) * 43758.5453;
      const grain = 0.78 + 0.44 * (grainHash - Math.floor(grainHash));
      const strand = Math.min(1.0, Math.max(spoke * 0.78, ring * 0.64) * grain + cornerHaze * 0.85);
      const alpha = Math.max(0, Math.min(255, Math.round(strand * edgeMask * borderFade * 212)));
      const idx = (py * webTexSize + px) * 4;
      webTexData[idx] = 228;
      webTexData[idx + 1] = 224;
      webTexData[idx + 2] = 214;
      webTexData[idx + 3] = alpha;
    }
  }
  const cobwebMap = new THREE.DataTexture(webTexData, webTexSize, webTexSize, THREE.RGBAFormat);
  cobwebMap.colorSpace = THREE.SRGBColorSpace;
  cobwebMap.wrapS = THREE.ClampToEdgeWrapping;
  cobwebMap.wrapT = THREE.ClampToEdgeWrapping;
  cobwebMap.magFilter = THREE.LinearFilter;
  cobwebMap.minFilter = THREE.LinearMipmapLinearFilter;
  cobwebMap.generateMipmaps = true;
  cobwebMap.needsUpdate = true;

  const cobweb = new THREE.MeshLambertMaterial({
    name: 'pillars_cobweb',
    map: cobwebMap,
    color: 0xf0ece2,
    emissive: 0xd6d0c4,
    emissiveIntensity: 0.34,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Soft fire plumes (no cone): incandescent creamy white-gold hearts with distinct licking tongues inside a rich amber-vermilion outer body
  const flameCore = createPlumeMaterial({
    name: 'pillars_flame_core',
    core: 0xfffbe0,
    mid: 0xffb436,
    tip: 0xea4e0c,
    opacity: 0.54,
    tongues: 5.0,
  });

  const flameOuter = createPlumeMaterial({
    name: 'pillars_flame_outer',
    core: 0xff9422,
    mid: 0xe0420a,
    tip: 0x7c1602,
    opacity: 0.38,
    tongues: 5.7,
  });

  // Light in dusty air: luminous sunlit shaft pouring from ceiling oculus to near-right mirror, god-ray striations
  const sunShaft = createShaftMaterial({
    name: 'pillars_sun_shaft',
    color: 0xfff6e0,
    opacity: 0.78,
    rimPower: 2.85,
    fadeLowY: -3.2,
    fadeHighY: 5.3,
    lowLevel: 0.68,
    lengthFalloff: 0.14,
    endFeather: 0.045,
    streakStrength: 0.92,
  });

  const mirrorBeam = createShaftMaterial({
    name: 'pillars_mirror_beam',
    color: 0xfff6dc,
    opacity: 0.46,
    rimPower: 3.8,
    fadeLowY: -10,
    fadeHighY: -9,
    lowLevel: 1.0,
    lengthFalloff: 0.22,
    endFeather: 0.16,
    streakStrength: 0.44,
    endFlare: 2.15,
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
    dispose: () => {
      sandDriftMap.dispose();
      cobwebMap.dispose();
      for (const m of all) m.dispose();
    },
  };
}
