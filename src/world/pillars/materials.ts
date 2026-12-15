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
    wallMaskUniform,
    ceilMaskUniform,
    textureBytes: sandTexData.byteLength + webTexData.byteLength,
    dispose: () => {
      sandDriftMap.dispose();
      cobwebMap.dispose();
      for (const m of all) m.dispose();
    },
  };
}
