// Shared PBR material palette for Area 8 (The burial chamber).
// Matches config/look.json recipes and kit/04-LOOK.md; zero self-lit surfaces except fire.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { BurialTextureAtlas } from './textures';

export interface BurialMaterials {
  readonly goldWall: THREE.MeshStandardMaterial;
  readonly sunDiscGold: THREE.MeshStandardMaterial;
  readonly maskGold: THREE.MeshStandardMaterial;
  readonly lapisInlay: THREE.MeshStandardMaterial;
  readonly turquoiseInlay: THREE.MeshStandardMaterial;
  readonly carnelianInlay: THREE.MeshStandardMaterial;
  readonly obsidianInlay: THREE.MeshStandardMaterial;
  readonly graniteSarcophagus: THREE.MeshStandardMaterial;
  readonly graniteLid: THREE.MeshStandardMaterial;
  readonly starCeiling: THREE.MeshStandardMaterial;
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly daisStone: THREE.MeshStandardMaterial;
  readonly hieroglyphStone: THREE.MeshStandardMaterial;
  readonly darkDoorJamb: THREE.MeshStandardMaterial;
  readonly canopicAlabaster: THREE.MeshStandardMaterial;
  readonly chestWood: THREE.MeshStandardMaterial;
  readonly patinatedBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly agedLinen: THREE.MeshStandardMaterial;
  readonly driedGarland: THREE.MeshStandardMaterial;
  readonly coinHeap: THREE.MeshStandardMaterial;
  readonly oilBasin: THREE.MeshStandardMaterial;
  readonly sandVentTrickle: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly ceilingSmoke: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createBurialMaterials(
  atlas: BurialTextureAtlas,
  fireLitUniform: { value: number } = { value: 0 },
): BurialMaterials {
  const goldWall = new THREE.MeshStandardMaterial({
    name: 'burial_gold_wall',
    map: atlas.goldWall.map,
    roughnessMap: atlas.goldWall.roughnessMap,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.035,
    color: 0xf4c654,
    roughness: 0.28,
    metalness: 0.94,
  });

  const sunDiscGold = new THREE.MeshStandardMaterial({
    name: 'burial_sun_disc_gold',
    map: atlas.maskGold.map,
    roughnessMap: atlas.maskGold.roughnessMap,
    bumpMap: atlas.maskGold.bumpMap,
    bumpScale: 0.024,
    color: 0xf6c954,
    roughness: 0.22,
    metalness: 0.96,
  });

  const maskGold = new THREE.MeshStandardMaterial({
    name: 'burial_mask_gold',
    map: atlas.maskGold.map,
    roughnessMap: atlas.maskGold.roughnessMap,
    bumpMap: atlas.maskGold.bumpMap,
    bumpScale: 0.018,
    color: 0xf7ca56,
    roughness: 0.18,
    metalness: 0.96,
  });

  const lapisInlay = new THREE.MeshStandardMaterial({
    name: 'burial_lapis_inlay',
    color: 0x1a3b7a,
    roughness: 0.32,
    metalness: 0.12,
  });

  const turquoiseInlay = new THREE.MeshStandardMaterial({
    name: 'burial_turquoise_inlay',
    color: 0x2d8a84,
    roughness: 0.3,
    metalness: 0.1,
  });

  const carnelianInlay = new THREE.MeshStandardMaterial({
    name: 'burial_carnelian_inlay',
    color: 0x8f241c,
    roughness: 0.3,
    metalness: 0.1,
  });

  const obsidianInlay = new THREE.MeshStandardMaterial({
    name: 'burial_obsidian_inlay',
    color: 0x0d0f14,
    roughness: 0.16,
    metalness: 0.18,
  });

  const graniteSarcophagus = new THREE.MeshStandardMaterial({
    name: 'burial_granite_sarcophagus',
    map: atlas.graniteSarcophagus.map,
    roughnessMap: atlas.graniteSarcophagus.roughnessMap,
    bumpMap: atlas.graniteSarcophagus.bumpMap,
    bumpScale: 0.025,
    roughness: 0.42,
    metalness: 0.08,
  });

  const graniteLid = new THREE.MeshStandardMaterial({
    name: 'burial_granite_lid',
    map: atlas.graniteLid.map,
    roughnessMap: atlas.graniteLid.roughnessMap,
    bumpMap: atlas.graniteLid.bumpMap,
    bumpScale: 0.028,
    roughness: 0.44,
    metalness: 0.08,
  });

  const starCeiling = new THREE.MeshStandardMaterial({
    name: 'burial_star_ceiling',
    map: atlas.starCeiling.map,
    roughnessMap: atlas.starCeiling.roughnessMap,
    bumpMap: atlas.starCeiling.bumpMap,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.14,
  });

  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'burial_sandstone_floor',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.03,
  });

  const daisStone = new THREE.MeshStandardMaterial({
    name: 'burial_dais_stone',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.038,
    color: 0xbda888,
    roughness: 0.84,
    metalness: 0.03,
  });

  const hieroglyphStone = new THREE.MeshStandardMaterial({
    name: 'burial_hieroglyph_stone',
    map: atlas.hieroglyphStone.map,
    roughnessMap: atlas.hieroglyphStone.roughnessMap,
    bumpMap: atlas.hieroglyphStone.bumpMap,
    bumpScale: 0.055,
    roughness: 0.84,
    metalness: 0.05,
  });

  const darkDoorJamb = new THREE.MeshStandardMaterial({
    name: 'burial_dark_door_jamb',
    map: atlas.hieroglyphStone.map,
    roughnessMap: atlas.hieroglyphStone.roughnessMap,
    bumpMap: atlas.hieroglyphStone.bumpMap,
    bumpScale: 0.05,
    color: 0x4a4035,
    roughness: 0.9,
    metalness: 0.04,
  });

  const canopicAlabaster = new THREE.MeshStandardMaterial({
    name: 'burial_canopic_alabaster',
    map: atlas.hieroglyphStone.map,
    roughnessMap: atlas.hieroglyphStone.roughnessMap,
    bumpMap: atlas.hieroglyphStone.bumpMap,
    bumpScale: 0.055,
    color: 0x8e7959,
    roughness: 0.78,
    metalness: 0.04,
  });

  const chestWood = new THREE.MeshStandardMaterial({
    name: 'burial_chest_wood',
    map: atlas.agedWood.map,
    roughnessMap: atlas.agedWood.roughnessMap,
    bumpMap: atlas.agedWood.bumpMap,
    bumpScale: 0.036,
    color: 0x987450,
    roughness: 0.62,
    metalness: 0.08,
  });
  chestWood.onBeforeCompile = (shader) => {
    shader.uniforms.uBurialChestFireLit = fireLitUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vChestWorldPos;
varying vec3 vChestWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vChestWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vChestWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vChestWorldPos;
varying vec3 vChestWorldNormal;
uniform float uBurialChestFireLit;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Oiled ancient cedar horizontal plank joinery, floor contact darkening, and warm bevel sheen (T81)
        float _cwPlank = smoothstep( 0.86, 0.99, abs( sin( vChestWorldPos.y * 28.0 ) ) );
        float _cwFloorAo = mix( 0.52, 1.0, smoothstep( -3.50, -3.12, vChestWorldPos.y ) );
        float _cwInward = clamp( -vChestWorldNormal.x * sign( vChestWorldPos.x ), 0.0, 1.0 );
        float _cwLid = clamp( vChestWorldNormal.y, 0.0, 1.0 );
        float _cwWarmth = 1.0 + 0.16 * _cwLid + 0.12 * _cwInward - 0.32 * _cwPlank;
        diffuseColor.rgb *= vec3( 1.04, 0.98, 0.88 ) * _cwFloorAo * max( _cwWarmth, 0.38 );`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float _cwRPlank = smoothstep( 0.86, 0.99, abs( sin( vChestWorldPos.y * 28.0 ) ) );
        float _cwRLid = clamp( vChestWorldNormal.y, 0.0, 1.0 );
        roughnessFactor = clamp( roughnessFactor - 0.10 * _cwRLid + 0.18 * _cwRPlank, 0.36, 0.92 );`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        if ( uBurialChestFireLit > 0.001 ) {
          // Warm brazier & gold-wall firelight bounce lifting far-corner treasure chests out of deep shadow pockets (Re-Judge 210 Gap #2 / T172)
          float _cwH = clamp( ( vChestWorldPos.y + 3.48 ) * 1.45, 0.0, 1.0 );
          float _cwFront = clamp( vChestWorldNormal.z, 0.0, 1.0 );
          float _cwIn = clamp( -vChestWorldNormal.x * sign( vChestWorldPos.x ), 0.0, 1.0 );
          float _cwTop = clamp( vChestWorldNormal.y, 0.0, 1.0 );
          float _cwF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
          float _cwRim = _cwF1 * _cwF1 * _cwF1;
          float _cwBounce = ( 0.42 + 0.52 * _cwFront + 0.48 * _cwIn + 0.60 * _cwTop ) * ( 0.28 + 0.72 * _cwH );
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3( 1.05, 0.48, 0.13 ) * _cwBounce * uBurialChestFireLit;
          reflectedLight.indirectSpecular += vec3( 0.22, 0.10, 0.028 ) * ( 0.25 * _cwTop + 0.75 * _cwRim ) * _cwH * uBurialChestFireLit;
        }`,
      );
  };
  chestWood.customProgramCacheKey = () => 'burial.chestWood.polish.v1';

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'burial_patinated_bronze',
    map: atlas.goldWall.map,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.018,
    roughnessMap: atlas.goldWall.roughnessMap,
    color: 0xdcc084,
    roughness: 0.40,
    metalness: 0.62,
  });
  patinatedBronze.onBeforeCompile = (shader) => {
    shader.uniforms.uBurialChestFireLit = fireLitUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBronzeWorldPos;
varying vec3 vBronzeWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vBronzeWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vBronzeWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBronzeWorldPos;
varying vec3 vBronzeWorldNormal;
uniform float uBurialChestFireLit;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Shift patinated bronze from reddish tint toward aged antique olive-brass & chase the sarcophagus lock escutcheon (T78)
        diffuseColor.rgb *= vec3( 0.96, 1.03, 0.90 );
        float _bLockZone = step( abs( vBronzeWorldPos.x ), 0.11 ) * step( abs( vBronzeWorldPos.z + 108.85 ), 0.06 );
        if ( _bLockZone > 0.5 ) {
          vec2 _lp = vec2( vBronzeWorldPos.x, vBronzeWorldPos.y + 2.562 );
          float _boxD = max( abs( _lp.x ), abs( _lp.y ) );
          // Beveled outer molding gleam + recessed inner border patina groove
          float _bevelRim = smoothstep( 0.064, 0.075, _boxD );
          float _frameGroove = smoothstep( 0.056, 0.063, _boxD ) * ( 1.0 - smoothstep( 0.064, 0.070, _boxD ) );
          // Circular boss collar crevice & burnished ring
          float _bossR = length( _lp - vec2( 0.0, 0.006 ) );
          float _bossGroove = smoothstep( 0.029, 0.035, _bossR ) * ( 1.0 - smoothstep( 0.036, 0.043, _bossR ) );
          float _bossRim = smoothstep( 0.020, 0.026, _bossR ) * ( 1.0 - smoothstep( 0.027, 0.032, _bossR ) );
          // Four corner chased rivets
          float _rivetD = length( abs( _lp ) - vec2( 0.047, 0.047 ) );
          float _rivetHi = 1.0 - smoothstep( 0.005, 0.009, _rivetD );
          float _rivetRing = smoothstep( 0.008, 0.011, _rivetD ) * ( 1.0 - smoothstep( 0.011, 0.015, _rivetD ) );
          // Recessed dark keyhole bore + tapered slot on the front face of the boss
          float _frontBoss = smoothstep( -108.828, -108.822, vBronzeWorldPos.z );
          float _khBore = 1.0 - smoothstep( 0.007, 0.010, length( _lp - vec2( 0.0, 0.011 ) ) );
          float _khHalfW = mix( 0.0038, 0.0062, (1.0 - smoothstep(-0.013, 0.010, _lp.y )) );
          float _khSlot = ( 1.0 - smoothstep( _khHalfW, _khHalfW + 0.0022, abs( _lp.x ) ) )
                        * smoothstep( -0.015, -0.012, _lp.y )
                        * ( 1.0 - smoothstep( 0.009, 0.012, _lp.y ) );
          float _keyhole = _frontBoss * max( _khBore, _khSlot );
          // Deep chased antique dark-bronze field with burnished antique-gold bevel rim, circular boss ring & corner rivets (T78 / T137)
          float _lPat = 0.5 + 0.5 * ( sin( _lp.x * 165.0 + _lp.y * 120.0 ) * cos( _lp.y * 185.0 - _lp.x * 110.0 ) );
          float _lockHi = clamp( _bevelRim * 0.90 + _bossRim * 1.05 + _rivetHi * 0.85, 0.0, 1.0 );
          float _lockGroove = clamp( _frameGroove * 0.74 + _bossGroove * 0.70 + _rivetRing * 0.52, 0.0, 0.84 );
          vec3 _lockTone = mix( vec3( 0.58, 0.52, 0.36 ), vec3( 1.02, 0.86, 0.50 ), _lockHi );
          diffuseColor.rgb *= _lockTone * ( 0.84 + 0.28 * _lPat ) * ( 1.0 - _lockGroove );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.012, 0.009, 0.006 ), _keyhole );
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float _bRLock = step( abs( vBronzeWorldPos.x ), 0.11 ) * step( abs( vBronzeWorldPos.z + 108.85 ), 0.06 );
        if ( _bRLock > 0.5 ) {
          vec2 _rlp = vec2( vBronzeWorldPos.x, vBronzeWorldPos.y + 2.562 );
          float _rFront = smoothstep( -108.828, -108.822, vBronzeWorldPos.z );
          float _rBore = 1.0 - smoothstep( 0.007, 0.010, length( _rlp - vec2( 0.0, 0.011 ) ) );
          float _rHalfW = mix( 0.0038, 0.0062, (1.0 - smoothstep(-0.013, 0.010, _rlp.y )) );
          float _rSlot = ( 1.0 - smoothstep( _rHalfW, _rHalfW + 0.0022, abs( _rlp.x ) ) )
                       * smoothstep( -0.015, -0.012, _rlp.y )
                       * ( 1.0 - smoothstep( 0.009, 0.012, _rlp.y ) );
          float _rKh = _rFront * max( _rBore, _rSlot );
          roughnessFactor = mix( clamp( roughnessFactor * 0.88, 0.24, 0.85 ), 0.96, _rKh );
        }`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        if ( uBurialChestFireLit > 0.001 && abs( vBronzeWorldPos.x ) > 1.85 && vBronzeWorldPos.y < -2.42 ) {
          // Tasteful warm antique-bronze brazier bounce on far-corner chest straps, clasps & low platters (Re-Judge 210 Gap #2 / T172)
          float _brH = clamp( ( vBronzeWorldPos.y + 3.48 ) * 1.45, 0.0, 1.0 ) * clamp( ( -2.42 - vBronzeWorldPos.y ) * 6.0, 0.0, 1.0 );
          float _brFront = clamp( vBronzeWorldNormal.z, 0.0, 1.0 );
          float _brIn = clamp( -vBronzeWorldNormal.x * sign( vBronzeWorldPos.x ), 0.0, 1.0 );
          float _brTop = clamp( vBronzeWorldNormal.y, 0.0, 1.0 );
          float _brF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
          float _brRim = _brF1 * _brF1;
          float _brGlow = ( 0.30 + 0.38 * _brFront + 0.36 * _brIn + 0.44 * _brTop ) * ( 0.25 + 0.75 * _brH );
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3( 0.14, 0.068, 0.018 ) * _brGlow * uBurialChestFireLit;
          reflectedLight.indirectSpecular += vec3( 0.16, 0.082, 0.022 ) * ( 0.22 * _brTop + 0.24 * _brFront + 0.65 * _brRim ) * _brH * uBurialChestFireLit;
        }`,
      );
  };
  patinatedBronze.customProgramCacheKey = () => 'burial.patinatedBronze.polish.v1';

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'burial_forged_iron',
    map: atlas.goldWall.map,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.025,
    color: 0x7c6244,
    roughness: 0.50,
    metalness: 0.48,
  });

  const agedLinen = new THREE.MeshStandardMaterial({
    name: 'burial_aged_linen',
    map: atlas.agedWood.map,
    bumpMap: atlas.agedWood.bumpMap,
    bumpScale: 0.025,
    color: 0xa68964,
    roughness: 0.94,
    metalness: 0.0,
  });

  const driedGarland = new THREE.MeshStandardMaterial({
    name: 'burial_dried_garland',
    color: 0x7a5c3c,
    roughness: 0.92,
    metalness: 0.02,
  });

  const coinHeap = new THREE.MeshStandardMaterial({
    name: 'burial_coin_heap',
    map: atlas.goldWall.map,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.04,
    color: 0x7a5b28,
    roughness: 0.46,
    metalness: 0.72,
  });

  const oilBasin = new THREE.MeshStandardMaterial({
    name: 'burial_oil_basin',
    color: 0x0e0a08,
    roughness: 0.16,
    metalness: 0.18,
  });
  // Glistening dark liquid temple-oil pool with meniscus edge darkening, zero-trig capillary ripples, and fire-gated flame reflections (T174)
  oilBasin.customProgramCacheKey = () => 'burial.oilBasin.liquidPool.v2';
  oilBasin.onBeforeCompile = (shader) => {
    if (fireLitUniform) {
      shader.uniforms.uBurialOilFireLit = fireLitUniform;
    } else {
      shader.uniforms.uBurialOilFireLit = { value: 0 };
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOilWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOilWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vOilWorldPos;
uniform float uBurialOilFireLit;
float oilTri(float x) { return abs(fract(x) * 2.0 - 1.0); }
float oilRipple(vec2 p) {
  float a = oilTri(p.x * 1.37 + p.y * 0.61) * oilTri(p.y * 1.13 - p.x * 0.43);
  float b = oilTri(p.x * 2.91 - p.y * 1.73 + 0.37) * oilTri(p.y * 2.47 + p.x * 1.19 + 0.19);
  return a * 0.62 + b * 0.38;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  float oilIsFront = step(-109.5, vOilWorldPos.z);
  float oilWallDist = mix(
    abs(vOilWorldPos.z + 112.25) / 0.16,
    abs(abs(vOilWorldPos.x) - 0.812) / 0.16,
    oilIsFront
  );
  float oilEndDist = oilIsFront * smoothstep(0.70, 0.91, abs(vOilWorldPos.z + 106.5));
  float oilEdge = clamp(max(oilWallDist, oilEndDist), 0.0, 1.0);
  float oilMeniscus = smoothstep(0.42, 0.98, oilEdge);
  float oilWave = oilRipple(vOilWorldPos.xz * vec2(7.5, 4.2));
  // Deepen crude bitumen pool toward the charred curb meniscus
  diffuseColor.rgb *= mix(0.85 + 0.30 * oilWave, 0.28, oilMeniscus);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
  float oilWaveR = oilRipple(vOilWorldPos.xz * vec2(7.5, 4.2));
  // Glossy liquid oil crests with slightly duller soot-filmed meniscus at trough walls
  float oilEdgeR = mix(
    abs(vOilWorldPos.z + 112.25) / 0.16,
    abs(abs(vOilWorldPos.x) - 0.812) / 0.16,
    step(-109.5, vOilWorldPos.z)
  );
  roughnessFactor = clamp(mix(0.08, 0.24, 1.0 - oilWaveR) + 0.22 * smoothstep(0.55, 1.0, oilEdgeR), 0.06, 0.55);`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `if (uBurialOilFireLit > 0.001) {
    float oFront = step(-109.5, vOilWorldPos.z);
    float oEdge = clamp(mix(
      abs(vOilWorldPos.z + 112.25) / 0.16,
      abs(abs(vOilWorldPos.x) - 0.812) / 0.16,
      oFront
    ), 0.0, 1.0);
    float oEnd = oFront * clamp((abs(vOilWorldPos.z + 106.5) - 0.68) * 4.3478, 0.0, 1.0);
    float oCore = 1.0 - clamp((max(oEdge, oEnd) - 0.18) * 1.2821, 0.0, 1.0);
    float oRip1 = oilRipple(vOilWorldPos.xz * vec2(8.5, 5.1));
    float oRip2 = oilRipple(vOilWorldPos.xz * vec2(15.2, 9.7) + vec2(0.41, 0.27));
    float oCrest = clamp((oRip1 * 0.65 + oRip2 * 0.35 - 0.32) * 2.0, 0.0, 1.0);
    float oSpark = clamp((oRip2 - 0.62) * 3.3333, 0.0, 1.0);
    // Longitudinal pools matching burning flame tongues along the channel
    float oTongue = 0.55 + 0.45 * oilTri(vOilWorldPos.z * 2.6 + oRip1 * 0.55);
    vec3 oView = normalize(cameraPosition - vOilWorldPos);
    float oG1 = clamp(1.0 - max(oView.y, 0.0), 0.0, 1.0);
    float oGraz = oG1 * oG1;
    float oRefl = oCore * oTongue * (0.28 + 0.72 * oCrest) * (0.65 + 0.75 * oGraz);
    // Deep charred bitumen absorption at wall meniscus + molten amber-gold flame reflections on liquid crests
    gl_FragColor.rgb *= mix(0.62, 0.26, clamp((oEdge - 0.35) * 1.6667, 0.0, 1.0));
    gl_FragColor.rgb += uBurialOilFireLit * (
      vec3(0.48, 0.19, 0.035) * oRefl +
      vec3(0.95, 0.54, 0.14) * oCore * oSpark * oGraz * 0.55
    );
  }
  #include <tonemapping_fragment>`,
      );
  };

  const sandVentTrickle = new THREE.MeshStandardMaterial({
    name: 'burial_sand_vent_trickle',
    color: 0xd4b584,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  // Soften hard cone silhouettes into delicate backlit falling-sand veils with feathered edges, top/bottom fade, and fine vertical grain (T114)
  sandVentTrickle.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSandWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSandWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSandWorldPos;')
      .replace(
        '#include <tonemapping_fragment>',
        `float _sFacing = clamp( abs( dot( normal, geometryViewDir ) ), 0.0, 1.0 );
        float _sEdge = _sFacing * sqrt( _sFacing );
        float _sTop = clamp( ( -0.52 - vSandWorldPos.y ) * 1.8868, 0.0, 1.0 );
        float _sBot = clamp( ( vSandWorldPos.y + 3.32 ) * 1.2987, 0.0, 1.0 );
        float _sStreak = 0.45 + 0.55 * abs( fract( vSandWorldPos.z * 38.0 + vSandWorldPos.y * 1.8 ) * 2.0 - 1.0 );
        float _sGrain = 0.55 + 0.45 * abs( fract( vSandWorldPos.y * 26.0 - vSandWorldPos.z * 19.0 ) * 2.0 - 1.0 );
        gl_FragColor.a *= _sEdge * _sTop * _sBot * _sStreak * _sGrain;
        #include <tonemapping_fragment>`,
      );
  };

  const cobweb = new THREE.MeshStandardMaterial({
    name: 'burial_cobweb',
    color: 0xcfc6b6,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const ceilingSmoke = new THREE.MeshBasicMaterial({
    name: 'burial_ceiling_smoke',
    color: 0xc8925a,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'burial_flame_core',
    color: 0xfff4d6,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'burial_flame_outer',
    color: 0xff8c28,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'burial_dust_mote',
      color: 0xe8be78,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const allMaterials: THREE.Material[] = [
    goldWall,
    sunDiscGold,
    maskGold,
    lapisInlay,
    turquoiseInlay,
    carnelianInlay,
    obsidianInlay,
    graniteSarcophagus,
    graniteLid,
    starCeiling,
    sandstoneFloor,
    daisStone,
    hieroglyphStone,
    darkDoorJamb,
    canopicAlabaster,
    chestWood,
    patinatedBronze,
    forgedIron,
    agedLinen,
    driedGarland,
    coinHeap,
    oilBasin,
    sandVentTrickle,
    cobweb,
    ceilingSmoke,
    flameCore,
    flameOuter,
    dustMote,
  ];

  return {
    goldWall,
    sunDiscGold,
    maskGold,
    lapisInlay,
    turquoiseInlay,
    carnelianInlay,
    obsidianInlay,
    graniteSarcophagus,
    graniteLid,
    starCeiling,
    sandstoneFloor,
    daisStone,
    hieroglyphStone,
    darkDoorJamb,
    canopicAlabaster,
    chestWood,
    patinatedBronze,
    forgedIron,
    agedLinen,
    driedGarland,
    coinHeap,
    oilBasin,
    sandVentTrickle,
    cobweb,
    ceilingSmoke,
    flameCore,
    flameOuter,
    dustMote,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}

/**
 * Attaches the Burial dais standing torch pole cylindrical firelight rim shader
 * (`burial.dais.torchStandRim.v2`). Shared between Burial's `refineDaisProps()`
 * and `roomWarmup.ts` boot proxies so the exact WebGLProgram links behind `#loading`
 * instead of stalling mid-walk when Burial mounts (Order 265).
 */
export function finishBurialTorchStandRim(
  mat: THREE.MeshStandardMaterial,
  vesselFireLitUniform: { value: number } = { value: 0 },
): void {
  mat.customProgramCacheKey = () => 'burial.dais.torchStandRim.v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBurialVesselFireLit = vesselFireLitUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBurialVesselFireLit;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
                if ( uBurialVesselFireLit > 0.001 ) {
                  // Hairline warm rear-trough firelight cylindrical specular rim on the dais standing torch pole (Re-Judge 156 Gap #2 / T86; zero when unlit)
                  float _tsNdv = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
                  float _tsF1 = 1.0 - _tsNdv;
                  float _tsVert = 1.0 - smoothstep( 0.42, 0.82, abs( normal.y ) );
                  float _tsRim = _tsF1 * _tsF1 * sqrt( _tsF1 ) * ( 0.22 + 0.78 * _tsVert );
                  float _tsHair = _tsRim * _tsF1 * _tsF1;
                  reflectedLight.indirectSpecular += ( vec3( 0.56, 0.23, 0.042 ) * _tsHair
                    + vec3( 0.16, 0.068, 0.015 ) * _tsRim ) * uBurialVesselFireLit;
                  reflectedLight.indirectDiffuse += vec3( 0.048, 0.019, 0.005 ) * _tsRim * uBurialVesselFireLit;
                }`,
      );
  };
}

/**
 * Attaches the Burial dais offering bowl / terracotta urn firelight rim shader
 * (`burial.dais.vesselFireRim.v2`). Shared between Burial's `refineDaisProps()`
 * and `roomWarmup.ts` boot proxies so the exact WebGLProgram (+48 vertex / +1,254
 * fragment chars) links behind `#loading` instead of stalling mid-walk (Order 265).
 */
export function finishBurialVesselFireRim(
  mat: THREE.MeshStandardMaterial,
  vesselFireLitUniform: { value: number } = { value: 0 },
): void {
  mat.customProgramCacheKey = () => 'burial.dais.vesselFireRim.v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBurialVesselFireLit = vesselFireLitUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVesselPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVesselPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVesselPos;\nuniform float uBurialVesselFireLit;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
            // Wheel-thrown terracotta lathe rings, shoulder patina band, and base-to-dais contact shadow (T82)
            float _vLathe = 0.94 + 0.06 * sin( vVesselPos.y * 92.0 );
            float _vBaseAo = mix( 0.34, 1.0, smoothstep( 0.0, 0.085, vVesselPos.y ) );
            float _vBandD = ( vVesselPos.y - 0.34 ) * 22.0;
            float _vBand = 1.0 - 0.18 * exp( -( _vBandD * _vBandD ) );
            diffuseColor.rgb *= _vLathe * _vBaseAo * _vBand;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
            if ( uBurialVesselFireLit > 0.001 ) {
              // Crisp warm rear-trough firelight Fresnel rim wrap + glazed terracotta/bronze specular edge catch (zero when fires are out, T82)
              float _vf1 = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
              float _vRim = _vf1 * _vf1 * _vf1;
              float _vShoulder = smoothstep( 0.06, 0.24, vVesselPos.y );
              reflectedLight.indirectDiffuse += ( vec3( 0.56, 0.22, 0.040 ) * _vRim * ( 0.30 + 1.45 * diffuseColor.rgb )
                + vec3( 0.070, 0.028, 0.007 ) * diffuseColor.rgb * _vShoulder ) * uBurialVesselFireLit;
              reflectedLight.indirectSpecular += vec3( 0.34, 0.155, 0.036 ) * _vRim * _vShoulder * uBurialVesselFireLit;
            }`,
      );
  };
}

/**
 * Attaches the Burial dais canopic jar alabaster veining + lid rim shader
 * (`burial.canopic.alabasterVeins.v3`). Shared between Burial's `refineDaisProps()`
 * and `roomWarmup.ts` boot proxies (Order 265).
 */
export function finishBurialCanopicAlabasterVeins(
  mat: THREE.MeshStandardMaterial,
  vesselFireLitUniform: { value: number } = { value: 0 },
): void {
  mat.roughness = 0.56;
  mat.customProgramCacheKey = () => 'burial.canopic.alabasterVeins.v3';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBurialVesselFireLit = vesselFireLitUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAlabPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlabPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAlabPos;\nuniform float uBurialVesselFireLit;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
            {
              // Banded Egyptian calcite/alabaster horizontal strata veining + warm honey depth + dark base contact skirt
              float _y = vAlabPos.y;
              float _w = abs( fract( _y * 13.0 + ( vAlabPos.x - vAlabPos.z ) * 2.6 ) * 2.0 - 1.0 );
              float _v = abs( fract( _y * 29.0 - ( vAlabPos.x + vAlabPos.z ) * 4.0 ) * 2.0 - 1.0 );
              vec3 _vein = mix( vec3( 0.48, 0.37, 0.25 ), vec3( 0.86, 0.76, 0.58 ), _w * 0.65 + _v * 0.35 );
              float _baseAo = mix( 0.24, 1.0, smoothstep( 0.0, 0.16, _y ) );
              diffuseColor.rgb *= _vein * _baseAo;
            }`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
            if ( uBurialVesselFireLit > 0.001 ) {
              // Warm oil-flame rim catch on the sculpted dark animal-head canopic lid & gilded collar trim (zero when fires are out, polish 174)
              float _lidMask = smoothstep( 0.22, 0.30, vAlabPos.y );
              if ( _lidMask > 0.001 ) {
                float _jf1 = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
                float _jRim = _jf1 * _jf1 * _jf1;
                reflectedLight.indirectSpecular += ( vec3( 0.26, 0.125, 0.032 ) * _jRim
                  + vec3( 0.028, 0.014, 0.004 ) * _jf1 ) * _lidMask * uBurialVesselFireLit;
              }
            }`,
      );
  };
}
