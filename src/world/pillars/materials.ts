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
  readonly wallMaskUniform: { value: THREE.Texture | null };
  readonly ceilMaskUniform: { value: THREE.Texture | null };
  readonly textureBytes: number;
  readonly dispose: () => void;
}

export function createPillarsMaterials(_atlas: PillarsTextureAtlas): PillarsMaterials {
  const sunPoolUniform = { value: 1.0 };
  const wallMaskUniform: { value: THREE.Texture | null } = { value: null };
  const ceilMaskUniform: { value: THREE.Texture | null } = { value: null };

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
    color: new THREE.Color(0xc2ccd6),
    roughness: 0.88,
    metalness: 0.03,
  });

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
        '#include <common>\nuniform float uSunPoolIntensity;\nuniform sampler2D uWallMaskMap;\nvarying vec3 vWallWorldPos;\nvarying vec2 vWallUv1;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  vec4 wallMask = texture2D(uWallMaskMap, vWallUv1);
  diffuseColor.rgb *= wallMask.rgb;`,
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
  if (vWallWorldPos.z < -52.1 && vWallWorldPos.z > -53.04 && uSunPoolIntensity > 0.001) {
    float notFarDoorJamb = 1.0 - (1.0 - smoothstep(1.42, 1.48, abs(vWallWorldPos.x))) * (1.0 - smoothstep(1.42, 1.48, vWallWorldPos.y));
    float farWallMask = (1.0 - smoothstep(-52.8, -52.1, vWallWorldPos.z)) * smoothstep(-53.04, -53.005, vWallWorldPos.z) * notFarDoorJamb;
    // Dusty sunlit atmospheric veil across the far end wall (veil in code)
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
  sandstoneWallRelief.customProgramCacheKey = () => 'pillars-wall-image-maps-v1';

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
        '#include <common>\nuniform sampler2D uCeilMaskMap;\nvarying vec3 vCeilWorldPos;\nvarying vec3 vCeilWorldNorm;\nvarying vec2 vCeilUv1;',
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      diffuseColor.rgb *= texture2D(uCeilMaskMap, vCeilUv1).rgb;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      // Softly feathered dusty pale-ivory daylight bounce spreading from the roof skylight rim (bounce light in code)
      vec3 holeDelta = (vCeilWorldPos - vec3(0.28, 5.5, -39.55)) * vec3(0.54, 1.35, 0.44);
      float holeDistSq = dot(holeDelta, holeDelta);
      float nearHalo = 2.65 / (1.0 + holeDistSq * 0.48);
      float broadWash = 1.52 / (1.0 + holeDistSq * 0.056);
      float rimBounce = nearHalo + broadWash;
      vec3 bounceTint = mix(vec3(0.92, 0.93, 0.94), vec3(1.0, 0.99, 0.97), clamp(nearHalo * 0.42, 0.0, 1.0));
      float ceilVertFace = 1.0 - smoothstep(0.25, 0.70, abs(vCeilWorldNorm.y));
      float beamSoffit = 1.0 - smoothstep(4.96, 5.22, vCeilWorldPos.y);
      float beamBounceBoost = 1.0 + beamSoffit * 0.24 + ceilVertFace * 0.14;
      totalEmissiveRadiance *= (diffuseColor.rgb + vec3(0.036, 0.036, 0.036)) * bounceTint * rimBounce * beamBounceBoost;`,
      );
  };
  ceilingStone.customProgramCacheKey = () => 'pillars-ceiling-image-maps-v1';

  const gildedColumn = new THREE.MeshStandardMaterial({
    name: 'pillars_gilded_column',
    roughness: 0.42,
    metalness: 0.72,
  });

  // Sun seal gold: baked hammered-gold albedo map bound at load (hall_sun_seal_albedo.png), beam-driven solar glint
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    color: 0xffd572,
    roughness: 0.17,
    metalness: 0.58,
    emissive: new THREE.Color(0xffdc7c),
    emissiveIntensity: 0.0,
  });

  // Patinated bronze: baked offline maps (hall_bronze_{albedo,roughness,bump}.png) + baked vertex colors
  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    bumpScale: 0.048,
    color: 0xa68964,
    roughness: 0.46,
    metalness: 0.56,
    emissive: new THREE.Color(0xc89a5c),
    emissiveIntensity: 0.0,
    vertexColors: true,
  });

  // Polished antique bronze mirror plate: baked oval sheen & solar strike emissive maps (hall_mirror_face_{albedo,emissive}.png)
  const polishedMirrorBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_polished_mirror_bronze',
    color: 0xe6cfa0,
    roughness: 0.24,
    metalness: 0.42,
    emissive: new THREE.Color(0xd8a85c),
    emissiveIntensity: 0.34,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'pillars_forged_iron',
    color: 0x352e27,
    roughness: 0.40,
    metalness: 0.90,
    emissive: 0x1a0c04,
    emissiveIntensity: 0.14,
  });

  // Dark oil bed: baked molten-ember emissive & crust roughness maps (hall_oil_bed_{emissive,roughness}.png)
  const darkOilBed = new THREE.MeshStandardMaterial({
    name: 'pillars_dark_oil_bed',
    color: 0x0e0906,
    emissive: 0xc85210,
    emissiveIntensity: 0.58,
    roughness: 0.85,
    metalness: 0.26,
    vertexColors: true,
  });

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
    color: 0xf0ece2,
    emissive: 0xd6d0c4,
    emissiveIntensity: 0.34,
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

  // Light in dusty air: luminous sunlit shaft pouring from ceiling oculus to near-right mirror, god-ray striations (Order 495dy)
  const sunShaft = createShaftMaterial({
    name: 'pillars_sun_shaft',
    color: 0xfff6e0,
    opacity: 0.82,
    rimPower: 2.35,
    fadeLowY: -3.2,
    fadeHighY: 5.3,
    lowLevel: 0.42,
    lengthFalloff: 0.28,
    endFeather: 0.24,
    streakStrength: 0.88,
  });

  const mirrorBeam = createShaftMaterial({
    name: 'pillars_mirror_beam',
    color: 0xfff6dc,
    opacity: 0.46,
    rimPower: 2.15,
    fadeLowY: -10,
    fadeHighY: -9,
    lowLevel: 1.0,
    lengthFalloff: 0.20,
    endFeather: 0.16,
    streakStrength: 0.44,
    endFlare: 2.8,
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
    wallMaskUniform,
    ceilMaskUniform,
    textureBytes: PREBAKED_SURFACE_MAP_BYTES,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
