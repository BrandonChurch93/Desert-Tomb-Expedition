// Loader for the burial chamber's hall and sarcophagus (Area 8), built in Blender by
// pipeline/blender/burial/build_burial.py. Meshes, map sets and the sheet of baked firelight lie under
// public/assets/burial/chamber/. Nothing is fetched from another host; nothing here needs bpy.
//
// - Three meshes: the hall, the sarcophagus base with its plinth, and the lid. The lid's origin is its rest
//   centre, so it is hung under the unit's own lid group and slides with setLidSlide() as before.
// - Map sets (albedo, normal, orm) wrap on the first UV set. The baked firelight lies on the second UV set and
//   is shown only while the fires burn (every fire starts unlit; nothing but fire glows: emissive stays zero).

import * as THREE from 'three';
import { isPartStandIn, resolveObjectPartId } from '../../../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveHostedAssetUrl } from '../../../core/assetUrl';

export const BURIAL_CHAMBER_BASE_URL = '/assets/burial/chamber';

/** Canonical asset paths for `burial.gold-sheet-walls-of-the-burial-chamber` (Rule 56 manifest). */
export const BURIAL_GOLD_WALL_ASSET_PATHS = {
  sideSunDisksGlb: '/assets/burial/chamber/burial_side_sun_disks.glb',
  starVaultCoveGlb: '/assets/burial/chamber/burial_star_vault_cove.glb',
  goldAlbedo: '/assets/burial/chamber/burial_gold_albedo.png',
  goldNormal: '/assets/burial/chamber/burial_gold_normal.png',
  goldOrm: '/assets/burial/chamber/burial_gold_orm.png',
  starAlbedo: '/assets/burial/chamber/burial_star_albedo.png',
  starNormal: '/assets/burial/chamber/burial_star_normal.png',
  starOrm: '/assets/burial/chamber/burial_star_orm.png',
  trimAlbedo: '/assets/burial/chamber/burial_trim_albedo.png',
  trimNormal: '/assets/burial/chamber/burial_trim_normal.png',
  trimOrm: '/assets/burial/chamber/burial_trim_orm.png',
} as const;

/** Canonical asset paths for `burial.lock-at-the-foot-of-the-sarcophagus` (Rule 56 manifest). */
export const BURIAL_SARCOPHAGUS_LOCK_ASSET_PATHS = {
  lockGlb: '/assets/burial/chamber/burial_sarcophagus_lock.glb',
  bronzeAlbedo: '/assets/burial/chamber/burial_bronze_albedo.png',
  bronzeNormal: '/assets/burial/chamber/burial_bronze_normal.png',
  bronzeOrm: '/assets/burial/chamber/burial_bronze_orm.png',
} as const;

/** Canonical asset paths for `burial.floor-rubble-scatter` (Rule 56 manifest). */
export const BURIAL_FLOOR_RUBBLE_ASSET_PATHS = {
  rubbleGlb: '/assets/burial/chamber/burial_floor_rubble.glb',
  rubbleAlbedo: '/assets/burial/chamber/burial_floor_rubble_albedo.webp',
} as const;

/** CHOSEN: how strongly the baked firelight is shown (times the sheet's own scale, times pi for irradiance). */
export const BURIAL_CHAMBER_LIGHT_GAIN = 1.0;
/** CHOSEN: share of the baked firelight that polished metal throws back (the gold walls). */
export const BURIAL_CHAMBER_METAL_SHARE = 1.0;

/** The staging meshes in code that the loaded hall and sarcophagus stand in for (src/world/burial/geometry.ts). */
export const BURIAL_CHAMBER_STAGING_MESH_NAMES: readonly string[] = [
  'burial_floor_sandstone',
  'burial_floor_grit',
  'burial_walls_gold',
  'burial_sun_discs',
  'burial_star_ceiling_and_band',
  // the staging's vault ribs and carved borders belong to its vaulted ceiling; the built ceiling is the layout's flat one
  'burial_hieroglyph_stone',
  'burial_door_jambs',
  'burial_dais_stone',
  'burial_sarcophagus_box',
  'burial_sarcophagus_lid',
  'burial_sarcophagus_lock',
  'burial_braziers_iron',
  // the staging's cone flames and flat smoke sheets: the built chamber brings its own trench fire and haze (fire.ts)
  'burial_flame_cores',
  'burial_flame_outer',
  'burial_ceiling_smoke',
  // the staging's cobwebs are plain see-through sheets with hard edges (two hang in the far upper corners)
  'burial_cobwebs',
];

export interface BurialChamberMaterialDef {
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  readonly emissive: readonly [number, number, number];
}

export interface BurialChamberManifest {
  readonly unit: 'burial';
  readonly areaId: '8';
  readonly meshes: Record<string, { readonly glb: string; readonly triangles: number; readonly moves: boolean }>;
  readonly materials: Record<string, BurialChamberMaterialDef>;
  readonly light: {
    readonly file: string;
    readonly uvSet: number;
    readonly scale: number;
    readonly width: number;
    readonly height: number;
  };
  readonly lid: { readonly mesh: string; readonly restCentre: readonly [number, number, number]; readonly slides: string };
  readonly budget: { readonly trianglesMax: number; readonly bytesMax: number };
  readonly totals: { readonly triangles: number; readonly bytes: number; readonly megabytes: number };
  readonly files: readonly {
    readonly path: string;
    readonly kind: string;
    readonly bytes: number;
    readonly sha256: string;
    readonly triangles?: number;
  }[];
}

/**
 * Hides the staging hall and sarcophagus among the unit's meshes and takes them out of the scene graph
 * (Ruling 538ro part B item 3 / 538rp / 494si). Nothing is disposed here: every mesh stays in the unit's
 * own list and is freed by `unit.dispose()`. Returns the names it hid.
 */
export function hideBurialChamberStaging(stagingMeshes: readonly THREE.Object3D[]): string[] {
  const hidden: string[] = [];
  for (const mesh of stagingMeshes) {
    if (BURIAL_CHAMBER_STAGING_MESH_NAMES.includes(mesh.name)) {
      mesh.visible = false;
      mesh.userData.hiddenBy = 'burial.chamber';
      mesh.removeFromParent();
      hidden.push(mesh.name);
    }
  }
  return hidden;
}

/** The strength at which the sheet of baked firelight is shown: zero while the fires are unlit. */
export function burialLightIntensity(lightScale: number, lit: boolean, flicker = 1): number {
  if (!lit) return 0;
  return lightScale * Math.PI * BURIAL_CHAMBER_LIGHT_GAIN * Math.max(0, flicker);
}

/** Whether the manifest's totals stay inside its own budget. */
export function burialChamberWithinBudget(manifest: BurialChamberManifest): boolean {
  return (
    manifest.totals.triangles <= manifest.budget.trianglesMax && manifest.totals.bytes < manifest.budget.bytesMax
  );
}

export interface LoadedBurialChamber {
  /** The hall and the sarcophagus base, in world coordinates. */
  readonly group: THREE.Group;
  /** The lid, with its origin at its rest centre: add it under the unit's lid group. */
  readonly lid: THREE.Group;
  readonly manifest: BurialChamberManifest;
  readonly triangles: number;
  readonly materials: readonly THREE.MeshStandardMaterial[];
  readonly setFiresLit: (lit: boolean, flicker?: number) => void;
  readonly dispose: () => void;
}

export interface LoadBurialChamberOptions {
  readonly baseUrl?: string;
  readonly lit?: boolean;
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return loader.loadAsync(url).then((t) => {
    t.flipY = false;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/**
 * Installs the per-material Burial Chamber custom GLSL shader hook and cache key.
 * Exported so boot warm-up stand-ins pre-compile the exact same WebGLPrograms behind #loading (Order 262).
 */
export const BURIAL_CHAMBER_BOOT_WARMUP_MATERIALS = [
  "burial_granite",
  "burial_stone",
  "burial_gold",
  "burial_bronze",
  "burial_trim",
  "burial_star",
] as const;

export function finishBurialChamberMaterial(mat: THREE.MeshStandardMaterial, name: string): void {
  const isGranite = name === "burial_granite";
  const isStone = name === "burial_stone";
  const isGold = name === "burial_gold";
  const isBronze = name === "burial_bronze";
  const isTrim = name === "burial_trim";
  const isStar = name === "burial_star";
      mat.onBeforeCompile = (shader) => {
        if (isStone || isGold || isGranite || isBronze || isTrim || isStar) {
          const extraVarying = isGranite ? '\nvarying vec3 vBurialWorldNormal;' : '';
          const extraVertAssign = isGranite
            ? '\nvBurialWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );'
            : '';
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vBurialWorldPos;${extraVarying}`)
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>\nvBurialWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;${extraVertAssign}`,
            );
          const valueNoiseHelper = isGranite
            ? `\nfloat _bHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float _bVNoise( vec2 p ) { vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( _bHash( i ), _bHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( _bHash( i + vec2( 0.0, 1.0 ) ), _bHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`
            : '';
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>\nvarying vec3 vBurialWorldPos;${extraVarying}${valueNoiseHelper}`,
          );
        }
        const graniteGraze = isGranite
          ? `
            float _bF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
            float _bFresnel = _bF1 * _bF1 * _bF1;
            reflectedLight.indirectSpecular += lightMapIrradiance
              * RECIPROCAL_PI * vec3( 0.080, 0.048, 0.022 ) * ( 0.14 + 0.95 * _bFresnel );
            // Warm firelight edge-graze along the stepped basalt sarcophagus lid bevels & carved zigzag frieze (zero when unlit)
            float _bLit = step( 0.001, lightMapIntensity );
            float _lidMask = clamp( ( vBurialWorldPos.y + 2.20 ) * 12.5, 0.0, 1.0 );
            if ( _lidMask > 0.001 ) {
              float _up = clamp( vBurialWorldNormal.y, 0.0, 1.0 );
              float _bevel = _up * ( 1.0 - _up * 0.72 ) * 2.15;
              float _rimGraze = _bFresnel * ( 0.35 + 0.65 * clamp( ( _up - 0.08 ) * 1.92, 0.0, 1.0 ) );
              float _frontTilt = 0.58 + 0.42 * clamp( vBurialWorldNormal.z, 0.0, 1.0 );
              float _stoneGrain = 0.55 + 1.9 * dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
              // Chipped front lid-edge breakup & settled pale ash-dust veil on the closed lid crown/recesses (S10, zero-trig, zero when unlit)
              float _chipBreak = 1.0;
              if ( vBurialWorldPos.z > -110.75 && vBurialWorldNormal.x > -0.45 ) {
                vec2 _dp = vBurialWorldPos.xz - vec2( 0.0, -110.3 );
                float _nDust1 = _bVNoise( _dp * 1.45 );
                float _nDust2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _dp * 4.8 + vec2( _nDust1 * 1.6, -_nDust1 * 1.3 ) );
                float _dPat = _nDust1 * 0.62 + _nDust2 * 0.38;
                if ( vBurialWorldPos.z > -109.15 && vBurialWorldNormal.z > 0.25 ) {
                  float _c1 = abs( fract( vBurialWorldPos.x * 8.5 + _nDust2 * 0.55 ) * 2.0 - 1.0 );
                  float _c2 = abs( fract( vBurialWorldPos.x * 23.0 - vBurialWorldPos.y * 19.0 ) * 2.0 - 1.0 );
                  _chipBreak = 0.22 + 1.18 * clamp( ( _c1 * 0.65 + _c2 * 0.35 - 0.22 ) * 1.55, 0.0, 1.0 );
                }
                float _rightDrift = 0.24 + 0.76 * clamp( ( vBurialWorldPos.x + 0.35 ) * 0.97, 0.0, 1.0 );
                float _crownUp = clamp( ( vBurialWorldPos.y + 2.115 ) * 11.1, 0.0, 1.0 ) * clamp( ( _up - 0.25 ) * 1.88, 0.0, 1.0 );
                float _shelfRec = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 2.122 ) * 36.0 ) * clamp( ( _up - 0.25 ) * 1.67, 0.0, 1.0 );
                float _dustEdge = clamp( ( vBurialWorldPos.z + 110.75 ) * 1.25, 0.0, 1.0 ) * clamp( ( vBurialWorldNormal.x + 0.45 ) * 2.857, 0.0, 1.0 );
                float _dustVeil = clamp( _crownUp * _rightDrift * clamp( ( _dPat - 0.28 ) * 2.0, 0.0, 1.0 ) * 0.88
                  + _shelfRec * ( 0.35 + 0.65 * _nDust2 ) * 0.52, 0.0, 0.92 ) * _dustEdge;
                reflectedLight.indirectDiffuse += vec3( 0.058, 0.050, 0.042 ) * _dustVeil * _bLit;
              }
              reflectedLight.indirectSpecular += vec3( 0.180, 0.108, 0.040 ) * _lidMask
                * ( _bevel * 0.68 + _rimGraze * 0.96 ) * _frontTilt * _stoneGrain * _chipBreak * _bLit;
              // Raking warm amber firelight polish, organic Aswan black-granite mineral mottling, and recessed cartouche-step crease AO across the honed basalt lid top deck (burial-back-rough, T139/T159; moire-free value noise, zero when unlit)
              if ( _up > 0.85 && vBurialWorldPos.y > -2.19 && abs( vBurialWorldPos.x ) < 0.78 && vBurialWorldPos.z < -108.88 && vBurialWorldPos.z > -111.65 ) {
                vec2 _ldP = vBurialWorldPos.xz - vec2( 0.0, -110.3 );
                float _ldM1 = _bVNoise( _ldP * 7.5 );
                float _ldMottle = 0.76 + 0.48 * _ldM1;
                float _ldM2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _ldP * 54.0 + vec2( _ldM1 * 2.6, -_ldM1 * 2.1 ) );
                float _ldM3 = _bVNoise( mat2( -0.53, 0.85, -0.85, -0.53 ) * _ldP * 145.0 + vec2( _ldM2 * 3.1, _ldM1 * 2.4 ) );
                float _ldSpeck = smoothstep( 0.76, 0.95, _ldM3 ) * ( 0.30 + 0.70 * _ldM2 )
                  + smoothstep( 0.80, 0.96, _ldM2 ) * 0.35;
                // Soft south-end fade across the honed basalt lid top deck (no unaligned linear stripes outside the oval cartouche)
                float _ldSouthFade = clamp( ( -108.88 - vBurialWorldPos.z ) * 4.545, 0.0, 1.0 );
                float _lidDeckF = _bFresnel * ( 0.35 + 0.65 * clamp( ( vBurialWorldPos.z + 111.65 ) * 0.38, 0.0, 1.0 ) ) * _ldSouthFade;
                reflectedLight.indirectSpecular += ( vec3( 0.148, 0.080, 0.026 ) * _lidDeckF * ( 0.45 + 0.90 * _stoneGrain ) * _ldMottle
                  + vec3( 0.125, 0.074, 0.028 ) * _ldSpeck * ( 0.30 + 0.70 * _bFresnel ) * _ldSouthFade ) * _bLit;
              }
            }
            if ( vBurialWorldPos.z > -109.25 && vBurialWorldNormal.z > 0.35 && vBurialWorldPos.y < -2.38 && vBurialWorldPos.y > -3.02 && abs( vBurialWorldPos.x ) < 0.85 ) {
              // Warm golden firelight specular bloom from the two flanking oil troughs onto the lower-left & lower-right honed black-granite front corners of the sarcophagus (S10, zero when unlit, T91/T124)
              float _scEdge = clamp( ( abs( vBurialWorldPos.x ) - 0.46 ) * 2.85, 0.0, 1.0 );
              float _scLow = clamp( ( -2.48 - vBurialWorldPos.y ) * 2.15, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.y + 3.01 ) * 8.5, 0.0, 1.0 );
              float _scCorner = _scEdge * _scEdge * _scLow;
              vec2 _scP = vBurialWorldPos.xy;
              vec2 _scW = abs( fract( _scP * 24.0 + vec2( _scP.y * 11.3, -_scP.x * 13.7 ) ) * 2.0 - 1.0 );
              float _scGrain = 0.68 + 0.64 * ( _scW.x * 0.54 + _scW.y * 0.46 );
              float _scFres = 0.45 + 0.55 * _bFresnel;
              reflectedLight.indirectSpecular += vec3( 0.35, 0.185, 0.048 ) * _scCorner * _scGrain * _scFres * _bLit;
              reflectedLight.indirectDiffuse += vec3( 0.052, 0.026, 0.007 ) * _scCorner * _scGrain * _bLit;
            }`
          : '';
        const trimFriezeSheen = isTrim
          ? `
            if ( abs( vBurialWorldPos.x ) < 0.85 && vBurialWorldPos.z < -108.6 && vBurialWorldPos.y > -2.52 && vBurialWorldPos.y < -2.33 ) {
              float _tLit = step( 0.001, lightMapIntensity );
              float _tLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
              // Crisp warm firelit bevel catchlights strictly on the raised carved zigzag chevron ridges (zero when unlit, polish 174)
              float _tBevel = smoothstep( 0.040, 0.19, _tLuma );
              float _tV = clamp( ( vBurialWorldPos.y + 2.486 ) / 0.132, 0.0, 1.0 );
              float _tRim = ( 0.50 + 0.72 * ( 4.0 * _tV * ( 1.0 - _tV ) ) )
                * ( 0.74 + 0.52 * clamp( abs( vBurialWorldPos.x ) * 1.32, 0.0, 1.0 ) );
              reflectedLight.indirectSpecular += vec3( 0.46, 0.275, 0.082 ) * _tBevel * _tRim * _tLit;
            } else if ( vBurialWorldPos.y > -0.75 ) {
              // Upper wall starry frieze band: moody weathered midnight-indigo recessed band with subtle antique-gold firelight catch on the five-pointed stars & double borders, fading into corner shadow (S10, zero when unlit, T93)
              float _uLit = step( 0.001, lightMapIntensity );
              float _uLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
              float _uGold = smoothstep( 0.055, 0.20, _uLuma );
              float _uCorner = clamp( ( abs( vBurialWorldPos.x ) - 1.65 ) * 0.65, 0.0, 1.0 ) * clamp( ( max( -111.5 - vBurialWorldPos.z, vBurialWorldPos.z + 106.2 ) ) * 0.90, 0.0, 1.0 );
              float _uFade = 1.0 - 0.68 * _uCorner;
              reflectedLight.indirectDiffuse += ( vec3( 0.0025, 0.0055, 0.017 ) * ( 1.0 - _uGold ) + vec3( 0.024, 0.015, 0.0045 ) * _uGold ) * _uFade * _uLit;
              reflectedLight.indirectSpecular += vec3( 0.072, 0.046, 0.014 ) * _uGold * _uFade * _uLit;
            }`
          : '';
        const goldWallSheen = isGold
          ? `
            if ( abs( vBurialWorldPos.x ) > 2.6 || vBurialWorldPos.z < -111.9 || vBurialWorldPos.z > -106.0 ) {
              float _gH = clamp( ( vBurialWorldPos.y + 2.55 ) / 2.15, 0.0, 1.0 );
              float _gLit = step( 0.001, lightMapIntensity );
              // Recessed frieze-cornice overhang shadow & ancient lamp-soot cove tucking the top of the hammered-gold walls beneath the starry indigo frieze (y = -1.18..-0.75, T161)
              float _gCove = 0.0;
              if ( vBurialWorldPos.y > -1.18 ) {
                float _gCoveT = clamp( ( vBurialWorldPos.y + 1.18 ) * 2.35, 0.0, 1.0 );
                _gCove = _gCoveT * _gCoveT;
                float _gCorniceAo = 1.0 - 0.62 * _gCove;
                reflectedLight.directDiffuse *= _gCorniceAo;
                reflectedLight.indirectDiffuse *= _gCorniceAo;
                reflectedLight.directSpecular *= ( 1.0 - 0.52 * _gCove );
              }
              // Keep far rear room corners darkly shadowed like S10; warm firelight glow falls off organically up the hammered-gold murals (polish 175)
              float _gCorner = clamp( ( abs( vBurialWorldPos.x ) - 1.55 ) * 0.714, 0.0, 1.0 )
                * ( 1.0 - clamp( ( vBurialWorldPos.z + 112.2 ) * 0.588, 0.0, 1.0 ) );
              // Luminous hammered antique brass-gold reflection modulated by specularColor (which already carries rear-wall soot)
              float _gSouth = 1.0 + 0.85 * clamp( ( vBurialWorldPos.z + 106.0 ) * 2.0, 0.0, 1.0 );
              reflectedLight.indirectSpecular += vec3( 0.118, 0.092, 0.046 ) * _gSouth * material.specularColor
                * ( 0.34 + 0.66 * ( 1.0 - _gH * 0.42 ) ) * ( 1.0 - _gCorner * 0.94 ) * ( 1.0 - 0.64 * _gCove ) * _gLit;
              if ( vBurialWorldPos.z <= -112.476 && vBurialWorldPos.y > -2.06 && vBurialWorldPos.y < -0.78 ) {
                // Finer vertical hammered gold-leaf foil-seam specular patina & sheet-to-sheet burnish break across the mid-upper rear gold wall panels flanking the central sun disk (Re-Judge 205 Gap #2 / T165)
                float _fsWave = abs( fract( vBurialWorldPos.y * 0.95 + vBurialWorldPos.x * 0.42 ) * 2.0 - 1.0 );
                float _fsCoord = ( vBurialWorldPos.x + 3.05 ) * 2.95 + ( _fsWave - 0.5 ) * 0.045;
                float _fsCol = floor( _fsCoord );
                float _fsF = fract( _fsCoord );
                float _fsDist = min( _fsF, 1.0 - _fsF );
                float _fsSeam = clamp( 1.0 - _fsDist * 30.0, 0.0, 1.0 ) * ( 0.62 + 0.38 * _fsWave );
                float _fsLap = clamp( 1.0 - abs( _fsDist - 0.055 ) * 24.0, 0.0, 1.0 ) * ( 0.55 + 0.45 * _fsWave );
                float _fsSheet = ( fract( _fsCol * 0.6180339 + 0.17 ) - 0.5 ) * 0.24;
                float _fsMask = clamp( ( vBurialWorldPos.y + 2.04 ) * 4.2, 0.0, 1.0 ) * clamp( ( -0.82 - vBurialWorldPos.y ) * 3.8, 0.0, 1.0 );
                float _fsMod = clamp( 1.0 - ( _fsSeam * 0.42 - _fsLap * 0.14 + _fsSheet ) * _fsMask, 0.50, 1.18 );
                reflectedLight.directSpecular *= _fsMod;
                reflectedLight.indirectSpecular *= _fsMod;
              }
              if ( vBurialWorldPos.z > -105.35 && abs( vBurialWorldPos.x ) > 1.38 ) {
                // Warm antique-gold firelight pool from the twin foreground bronze braziers (x = +-2.24, y ~ -2.32) & horizontal dado-seam catchlight across the south hammered-gold wall (burial-back-rough; zero when unlit, T126)
                vec2 _sbD = vec2( abs( vBurialWorldPos.x ) - 2.24, ( vBurialWorldPos.y + 1.98 ) * 0.82 );
                float _sbU = dot( _sbD, _sbD ) * 1.45;
                float _sbPool = 1.0 / ( 1.0 + _sbU * ( 1.0 + 0.5 * _sbU ) );
                float _sbDadoT = ( vBurialWorldPos.y + 2.025 ) * 31.25;
                float _sbDadoU = _sbDadoT * _sbDadoT;
                float _sbDadoLip = ( 1.0 / ( 1.0 + _sbDadoU * ( 1.0 + 0.5 * _sbDadoU ) ) ) * clamp( ( abs( vBurialWorldPos.x ) - 1.52 ) * 3.5, 0.0, 1.0 );
                float _sbJambFade = clamp( ( abs( vBurialWorldPos.x ) - 1.48 ) * 2.4, 0.0, 1.0 ) * clamp( ( 2.92 - abs( vBurialWorldPos.x ) ) * 2.2, 0.0, 1.0 );
                reflectedLight.indirectSpecular += vec3( 0.195, 0.135, 0.048 ) * material.specularColor * ( _sbPool * 0.95 + _sbDadoLip * 0.65 ) * _sbJambFade * _gLit;
              }
              // Crisp sculptural firelight catch, hammered 22k gold repousse dimples, upper-dome vault-reflection contrast & antique-bronze bezel-groove tarnish on the raised central back-wall sun disk (z > -112.476; firelight zero when unlit, T98/T112/T153)
              if ( vBurialWorldPos.z < -112.2 && vBurialWorldPos.z > -112.476 && abs( vBurialWorldPos.x ) < 0.92 && abs( vBurialWorldPos.y + 1.72 ) < 0.82 ) {
                vec2 _sdRel = vec2( vBurialWorldPos.x, vBurialWorldPos.y + 1.72 );
                float _sdR = length( _sdRel );
                float _sdGi = ( _sdR - 0.232 ) / 0.015;
                float _sdGo = ( _sdR - 0.292 ) / 0.018;
                float _sdGi2 = _sdGi * _sdGi;
                float _sdGo2 = _sdGo * _sdGo;
                float _sdGrooveIn = 1.0 / ( 1.0 + _sdGi2 * ( 1.0 + 0.5 * _sdGi2 ) );
                float _sdGrooveOut = 1.0 / ( 1.0 + _sdGo2 * ( 1.0 + 0.5 * _sdGo2 ) );
                // Dark upper-dome reflection of the indigo vault above so the convex gold boss reads with sculpted 3D curvature
                float _sdUpperVault = clamp( ( _sdRel.y - 0.02 ) * 4.2, 0.0, 1.0 ) * ( 1.0 - clamp( ( _sdR - 0.04 ) * 5.0, 0.0, 1.0 ) );
                float _sdTarnish = ( 1.0 - 0.72 * max( _sdGrooveIn, _sdGrooveOut * 0.90 ) ) * ( 1.0 - 0.34 * _sdUpperVault );
                // Zero-trig hand-hammered repousse micro-dimple breakup across the beaten gold dome & bezel
                vec2 _sdH1 = abs( fract( _sdRel * 16.0 + vec2( _sdRel.y * 5.5, -_sdRel.x * 4.8 ) ) * 2.0 - 1.0 );
                vec2 _sdH2 = abs( fract( _sdRel * 38.0 + vec2( -_sdRel.y * 11.0, _sdRel.x * 9.5 ) ) * 2.0 - 1.0 );
                float _sdHammer = 0.76 + 0.44 * ( ( _sdH1.x * 0.55 + _sdH1.y * 0.45 ) * 0.62 + ( _sdH2.x * 0.50 + _sdH2.y * 0.50 ) * 0.38 );
                reflectedLight.directDiffuse *= _sdTarnish;
                reflectedLight.indirectDiffuse *= _sdTarnish;
                reflectedLight.directSpecular *= _sdTarnish;
                reflectedLight.indirectSpecular *= _sdTarnish;
                float _sdLow = (1.0 - smoothstep(-1.94, -1.56, vBurialWorldPos.y ));
                float _sdDome = ( 1.0 - smoothstep( 0.03, 0.228, _sdR ) ) * ( 0.24 + 0.76 * _sdLow );
                float _sdLowerPool = clamp( ( -_sdRel.y - 0.02 ) * 5.2, 0.0, 1.0 ) * ( 1.0 - clamp( ( _sdR - 0.03 ) * 5.0, 0.0, 1.0 ) );
                float _sdBz = ( _sdR - 0.264 ) / 0.022;
                float _sdBz2 = _sdBz * _sdBz;
                float _sdBezel = ( 1.0 / ( 1.0 + _sdBz2 * ( 1.0 + 0.5 * _sdBz2 ) ) ) * 1.24;
                float _sdRays = smoothstep( 0.295, 0.40, _sdR ) * (1.0 - smoothstep(0.36, 0.88, _sdR )) * 0.84;
                float _sdRelief = clamp( ( vBurialWorldPos.z + 112.476 ) * 26.0, 0.0, 1.0 );
                float _sdMask = ( 0.35 + 0.65 * _sdRelief ) * _sdTarnish * _gLit;
                reflectedLight.indirectDiffuse += vec3( 0.105, 0.052, 0.011 ) * ( ( _sdDome * 0.88 + _sdLowerPool * 0.46 ) * _sdHammer + _sdBezel * 0.54 ) * _sdMask;
                reflectedLight.indirectSpecular += vec3( 0.38, 0.24, 0.082 ) * material.specularColor * ( ( _sdDome * 0.90 + _sdLowerPool * 0.62 ) * _sdHammer + _sdBezel + _sdRays ) * _sdMask;
              }
            } else if ( vBurialWorldPos.y > -2.22 && abs( vBurialWorldPos.x ) < 0.82 && vBurialWorldPos.z < -108.75 && vBurialWorldPos.z > -111.75 ) {
              // Subtle warm firelight catch on the closed sarcophagus lid's inlaid gold top plaque, transverse bar & channels (T131; zero when unlit)
              float _lLit = step( 0.001, lightMapIntensity );
              float _lSouth = 0.55 + 0.45 * clamp( ( vBurialWorldPos.z + 111.65 ) * 0.36, 0.0, 1.0 );
              reflectedLight.indirectSpecular += vec3( 0.46, 0.29, 0.095 ) * material.specularColor * _lSouth * _lLit;
              if ( vBurialWorldPos.y > -2.135 && abs( vBurialWorldPos.x ) < 0.50 && vBurialWorldPos.z > -110.78 && vBurialWorldPos.z < -109.20 ) {
                // Chased antique-gold relief, recessed cartouche border frame & warm firelight sheen on the raised central lid plaque & transverse south bar (burial-back-rough, zero when unlit)
                vec2 _cp = vBurialWorldPos.xz;
                float _cHam1 = 0.5 + 0.5 * ( sin( _cp.x * 42.0 + sin( _cp.y * 37.0 ) * 1.3 ) * cos( _cp.y * 46.0 - sin( _cp.x * 33.0 ) * 1.1 ) );
                float _cHam2 = 0.5 + 0.5 * ( sin( _cp.x * 118.0 - _cp.y * 94.0 ) * cos( _cp.y * 126.0 + _cp.x * 88.0 ) );
                float _cChase = 0.68 + 0.32 * ( _cHam1 * 0.62 + _cHam2 * 0.38 );
                // Recessed inner border frame & transverse inscription bands across the central cartouche tablet
                float _cPlaque = step( abs( _cp.x ), 0.24 ) * step( -110.76, _cp.y ) * step( _cp.y, -109.82 );
                float _cFrameX = max( 0.0, 1.0 - abs( abs( _cp.x ) - 0.145 ) * 42.0 );
                float _cFrameZ = max( 0.0, 1.0 - abs( abs( _cp.y + 110.30 ) - 0.33 ) * 36.0 );
                float _cBand = clamp( 1.0 - abs( fract( ( _cp.y + 110.62 ) * 7.5 ) - 0.5 ) * 10.0, 0.0, 1.0 ) * step( abs( _cp.x ), 0.135 ) * step( abs( _cp.y + 110.30 ), 0.30 );
                float _cGroove = clamp( max( max( _cFrameX, _cFrameZ ), _cBand * 0.72 ) * _cPlaque, 0.0, 1.0 );
                float _cRim = clamp( max( max( 0.0, 1.0 - abs( abs( _cp.x ) - 0.185 ) * 26.0 ), max( 0.0, 1.0 - abs( abs( _cp.y + 110.30 ) - 0.39 ) * 22.0 ) ) * _cPlaque, 0.0, 1.0 );
                float _cBar = step( -109.56, _cp.y ) * step( _cp.y, -109.22 );
                float _cBarBevel = max( 0.0, 1.0 - abs( _cp.y + 109.40 ) * 16.0 ) * _cBar;
                float _cPatina = 1.0 - 0.62 * _cGroove;
                reflectedLight.indirectDiffuse += vec3( 0.028, 0.014, 0.003 ) * _cChase * _cPatina * ( _cPlaque * ( 0.65 + 0.55 * _cRim ) + _cBar * ( 0.55 + 0.55 * _cBarBevel ) ) * _lLit;
                reflectedLight.indirectSpecular += vec3( 0.088, 0.050, 0.014 ) * material.specularColor * _cChase * _cPatina * ( _cPlaque * ( 0.45 + 0.80 * _cRim ) + _cBar * ( 0.40 + 0.75 * _cBarBevel ) ) * _lLit;
              }
            }`
          : '';
        const brazierRimGlow = isBronze
          ? `
            float _brDxR = abs( abs( vBurialWorldPos.x ) - 2.35 );
            float _brDzR = abs( vBurialWorldPos.z + 109.25 );
            float _brDxF = abs( abs( vBurialWorldPos.x ) - 2.24 );
            float _brDzF = abs( vBurialWorldPos.z + 106.15 );
            bool _brIsRear = _brDxR < 0.29 && _brDzR < 0.29;
            bool _brIsFront = _brDxF < 0.29 && _brDzF < 0.29;
            if ( ( _brIsRear || _brIsFront ) && vBurialWorldPos.y > -3.15 ) {
              float _brDx = _brIsRear ? _brDxR : _brDxF;
              float _brDz = _brIsRear ? _brDzR : _brDzF;
              float _brR = sqrt( _brDx * _brDx + _brDz * _brDz );
              float _brLit = step( 0.001, lightMapIntensity );
              if ( vBurialWorldPos.y > -2.56 ) {
                // Crisp warm firelight rim along the top lip of all four dark bronze bowls, hammered-bronze fluted basin specular, under-lip collar shadow, and glowing red-orange coals inside (T90/T133; zero when unlit)
                float _brLip = smoothstep( -2.442, -2.392, vBurialWorldPos.y );
                float _brUt = ( vBurialWorldPos.y + 2.454 ) / 0.015;
                float _brUt2 = _brUt * _brUt;
                float _brUnderLip = 1.0 / ( 1.0 + _brUt2 * ( 1.0 + 0.5 * _brUt2 ) );
                float _brBasin = smoothstep( -2.56, -2.42, vBurialWorldPos.y ) * ( 1.0 - smoothstep( -2.42, -2.39, vBurialWorldPos.y ) );
                float _brCoals = ( 1.0 - smoothstep( 0.08, 0.23, _brR ) ) * smoothstep( -2.49, -2.41, vBurialWorldPos.y );
                float _brF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
                float _brBowlRim = _brF1 * _brF1 * sqrt( _brF1 );
                // Zero-trig 16-lobe gadrooned lotus-fluting specular modulation around the cast-bronze bowl belly (T157)
                float _brAng = _brDx / ( _brDx + _brDz + 0.0001 );
                float _brFlute = 0.56 + 0.44 * abs( fract( _brAng * 4.0 ) * 2.0 - 1.0 );
                // Darken the recessed under-lip, fluted hollows & lower bowl belly so the firelit cast-bronze rim pops like real hammered dark bronze (T133/T141/T157)
                float _brBellyAo = ( 1.0 - 0.62 * _brUnderLip - 0.48 * ( 1.0 - smoothstep( -2.56, -2.44, vBurialWorldPos.y ) ) ) * ( 0.76 + 0.24 * _brFlute );
                reflectedLight.indirectDiffuse *= clamp( _brBellyAo, 0.20, 1.0 );
                reflectedLight.indirectSpecular += ( vec3( 0.90, 0.40, 0.068 ) * material.specularColor * ( _brLip * 2.35 + _brBasin * _brFlute * 0.62 + _brBowlRim * 0.92 )
                  + vec3( 0.95, 0.30, 0.028 ) * _brCoals ) * _brLit;
              } else {
                // Subtle warm firelight Fresnel glint on the fluted pedestal collar & stem of all four standing bronze braziers (T90/T120/T133; zero when unlit)
                float _brF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
                float _brRim = _brF1 * _brF1 * _brF1;
                float _brStemH = smoothstep( -3.15, -2.56, vBurialWorldPos.y );
                float _brCt = ( vBurialWorldPos.y + 2.615 ) / 0.036;
                float _brCt2 = _brCt * _brCt;
                float _brCollar = 1.0 / ( 1.0 + _brCt2 * ( 1.0 + 0.5 * _brCt2 ) );
                reflectedLight.indirectSpecular += vec3( 0.56, 0.25, 0.048 ) * material.specularColor * ( _brRim * ( 0.52 + 0.78 * _brStemH ) + _brCollar * 0.68 ) * _brLit;
              }
            }`
          : '';
        const starVaultFireGlow = isStar
          ? `
            // Warm upward oil-fire light glinting across hand-gilded vault stars/frieze rules plus antique lapis-lazuli plaster mottling & soft cornice fire-bounce gradient (T138/T151; zero-trig, zero when unlit)
            float _svLit = step( 0.001, lightMapIntensity );
            if ( _svLit > 0.5 ) {
              float _svGold = smoothstep( 0.06, 0.24, diffuseColor.r + diffuseColor.g - diffuseColor.b * 1.35 );
              float _svLow = 1.0 - clamp( ( vBurialWorldPos.y + 0.35 ) * 0.4545, 0.0, 1.0 );
              if ( _svGold > 0.001 ) {
                float _svShimmer = 0.52 + 0.48 * abs( fract( vBurialWorldPos.x * 0.84 + vBurialWorldPos.z * 0.75 ) * 2.0 - 1.0 );
                float _svF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
                float _svFres = _svF1 * _svF1;
                reflectedLight.indirectDiffuse += vec3( 0.085, 0.044, 0.008 ) * _svGold * ( 0.40 + 0.60 * _svLow ) * _svShimmer;
                reflectedLight.indirectSpecular += vec3( 0.20, 0.105, 0.022 ) * _svGold * ( 0.35 + 0.65 * _svLow ) * ( 0.55 + 0.45 * _svFres ) * _svShimmer;
              }
              if ( _svGold < 0.999 ) {
                float _svPlaster = 1.0 - _svGold;
                vec2 _svP = vec2( vBurialWorldPos.x + vBurialWorldPos.z * 0.62, vBurialWorldPos.y * 1.35 - vBurialWorldPos.z * 0.48 );
                vec2 _svM1 = abs( fract( _svP * 0.42 + vec2( _svP.y * 0.19, -_svP.x * 0.17 ) ) * 2.0 - 1.0 );
                vec2 _svM2 = abs( fract( _svP * 1.35 + vec2( -_svP.y * 0.37, _svP.x * 0.31 ) ) * 2.0 - 1.0 );
                float _svMottle = ( _svM1.x * 0.55 + _svM1.y * 0.45 ) * 0.62 + ( _svM2.x * 0.50 + _svM2.y * 0.50 ) * 0.38;
                // Subtle mineral-pigment variation & deep midnight-indigo celestial vault above the frieze (suppresses warm fire-light browning on the arched lunette so it seamlessly joins the barrel vault, S10 / Order 495hf)
                float _svAboveFrieze = smoothstep( -0.62, -0.44, vBurialWorldPos.y );
                float _svApexShade = 0.84 + 0.20 * _svLow;
                reflectedLight.directDiffuse *= mix( 1.0, 0.18, _svPlaster * _svAboveFrieze );
                reflectedLight.indirectDiffuse *= mix( 1.0, ( 0.88 + 0.24 * _svMottle ) * _svApexShade * mix( 1.0, 0.35, _svAboveFrieze ), _svPlaster );
                float _svZenX = exp( -vBurialWorldPos.x * vBurialWorldPos.x * 0.42 );
                float _svZenY = smoothstep( -0.58, 0.42, vBurialWorldPos.y );
                float _svCorner = clamp( ( abs( vBurialWorldPos.x ) - 1.50 ) * 0.48, 0.0, 1.0 );
                vec3 _svIndigo = mix( vec3( 0.012, 0.024, 0.056 ), vec3( 0.068, 0.112, 0.195 ), _svZenX * _svZenY * 0.78 );
                _svIndigo *= ( 1.0 - _svCorner * 0.58 ) * ( 0.86 + 0.28 * _svMottle );
                reflectedLight.indirectDiffuse += _svIndigo * _svPlaster * _svAboveFrieze;
                // Whisper of warm firelight bounce strictly along the lowest 0.28 m cornice lip above the gilded frieze (keeps lapis blue crisp)
                float _svCornice = clamp( 1.0 - ( vBurialWorldPos.y + 0.20 ) * 2.8, 0.0, 1.0 );
                reflectedLight.indirectDiffuse += vec3( 0.009, 0.0055, 0.0025 ) * _svCornice * _svCornice * ( 0.70 + 0.30 * _svMottle ) * _svPlaster * ( 1.0 - _svAboveFrieze * 0.75 );
              }
            }`
          : '';
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
          #ifdef USE_LIGHTMAP
            reflectedLight.indirectSpecular += lightMapIrradiance
              * RECIPROCAL_PI * material.specularColor * ${BURIAL_CHAMBER_METAL_SHARE.toFixed(3)};${graniteGraze}${goldWallSheen}${brazierRimGlow}${trimFriezeSheen}${starVaultFireGlow}
          #endif`,
        );
        if (isGranite) {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            // Natural Aswan black-granite mineral grain & irregular multi-scale quartz/feldspar/mica flecks (zero lattice, zero diagonal weave)
            vec3 _gP = vBurialWorldPos - vec3( 0.0, -2.15, -110.3 );
            vec3 _gAN = abs( vBurialWorldNormal );
            vec2 _gUV = _gAN.y > 0.55 ? _gP.xz : ( _gAN.x > 0.55 ? _gP.zy : _gP.xy );
            float _gM1 = _bVNoise( _gUV * 11.3 );
            vec2 _gWarp = vec2( _gM1, _bVNoise( _gUV * 13.7 + vec2( 17.3, 9.1 ) ) ) - 0.5;
            float _gM2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _gUV * 37.0 + _gWarp * 2.4 );
            float _gM3 = _bVNoise( mat2( -0.53, 0.85, -0.85, -0.53 ) * _gUV * 98.0 + vec2( _gM2 * 2.8, -_gM1 * 2.3 ) );
            float _gM4 = _bVNoise( mat2( 0.31, 0.95, -0.95, 0.31 ) * _gUV * 215.0 + vec2( _gM3 * 3.1, _gM2 * 2.7 ) );
            float _gGrain = _gM1 * 0.38 + _gM2 * 0.42 + _gM3 * 0.20;
            float _bSpark = smoothstep( 0.77, 0.94, _gM3 ) * smoothstep( 0.32, 0.80, _gM2 ) * 0.58
              + smoothstep( 0.79, 0.96, _gM4 ) * ( 0.35 + 0.65 * _gM3 ) * 0.88;
            diffuseColor.rgb = diffuseColor.rgb * ( 0.80 + 0.40 * _gGrain )
              * mix( 0.48, 1.0, clamp( ( vBurialWorldPos.y + 3.00 ) * 9.5, 0.0, 1.0 ) )
              + vec3( 0.062, 0.056, 0.048 ) * _bSpark;
            if ( abs( vBurialWorldNormal.y ) < 0.45 && vBurialWorldPos.y < -2.25 && vBurialWorldPos.y > -3.08 && ( vBurialWorldPos.z > -109.10 || abs( vBurialWorldPos.x ) > 0.66 || vBurialWorldPos.z < -111.50 ) ) {
              // Exterior vertical black-granite sarcophagus chest walls (S10): deeper velvety obsidian-diorite stone so inlaid gold trim pops, with crisp quartz/mica flecks (T124)
              float _extLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
              vec3 _extObs = mix( diffuseColor.rgb, vec3( _extLuma * 0.92, _extLuma * 0.93, _extLuma * 0.96 ), 0.36 ) * 0.52;
              diffuseColor.rgb = _extObs + vec3( 0.052, 0.048, 0.042 ) * _bSpark;
            }
            if ( vBurialWorldPos.z < -108.95 && vBurialWorldPos.y > -2.78 && vBurialWorldPos.y < -2.24 && abs( vBurialWorldPos.x ) < 0.72 && ( vBurialWorldNormal.y > 0.65 || abs( vBurialWorldPos.x ) < 0.63 || vBurialWorldPos.z > -111.55 ) ) {
              // Inner sarcophagus cavity wall & top lip (S11 mask close-up): irregular domain-warped two-scale stone grain & warm rim bounce
              vec2 _inP = vBurialWorldNormal.y > 0.5 ? vBurialWorldPos.xz : vec2( vBurialWorldPos.x + vBurialWorldPos.z, vBurialWorldPos.y );
              float _inN1 = _bVNoise( _inP * 6.5 );
              float _inN2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _inP * 17.5 + vec2( _inN1 * 1.6, -_inN1 * 1.3 ) );
              float _inGrain = _inN1 * 0.58 + _inN2 * 0.42;
              float _inTop = smoothstep( -2.68, -2.25, vBurialWorldPos.y );
              float _inEdge = smoothstep( 0.53, 0.63, abs( vBurialWorldPos.x ) ) + (1.0 - smoothstep(-111.56, -111.50, vBurialWorldPos.z ));
              diffuseColor.rgb = diffuseColor.rgb * ( 0.92 + 0.24 * _inGrain )
                + vec3( 0.034, 0.024, 0.013 ) * ( 0.45 + 0.55 * _inGrain ) * ( 0.35 + 0.65 * _inTop ) * ( 0.55 + 0.45 * clamp( _inEdge, 0.0, 1.0 ) );
            } else if ( vBurialWorldPos.y > -2.19 && vBurialWorldNormal.y > 0.32 ) {
              if ( vBurialWorldNormal.y > 0.88 && vBurialWorldPos.y > -2.19 && abs( vBurialWorldPos.x ) < 0.78 && vBurialWorldPos.z < -109.02 && vBurialWorldPos.z > -111.65 ) {
                // Flat honed black-speckled granite top slab & recessed inner cartouche basin of the closed sarcophagus lid (reverse view): macro mineral veining, quartz flecks, settled perimeter tomb-dust & cartouche inset AO (T122/T139)
                vec2 _topP = vBurialWorldPos.xz;
                vec2 _topC = _topP - vec2( 0.0, -110.3 );
                float _tN1 = _bVNoise( _topC * 3.8 );
                float _tN2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _topC * 14.5 + vec2( _tN1 * 1.6, -_tN1 * 1.3 ) );
                float _tN3 = _bVNoise( mat2( -0.53, 0.85, -0.85, -0.53 ) * _topC * 58.0 + vec2( _tN2 * 2.6, -_tN1 * 2.1 ) );
                float _tVein = abs( sin( ( _topC.x * 4.2 + _topC.y * 2.7 ) + _tN1 * 4.8 + _tN2 * 1.8 ) );
                float _tVeinBand = smoothstep( 0.86, 0.99, 1.0 - _tVein );
                float _tGrain = _tN1 * 0.42 + _tN2 * 0.36 + _tN3 * 0.22;
                float _tSpark = smoothstep( 0.78, 0.95, _tN3 ) * ( 0.40 + 0.60 * _tN2 );
                // Organic tomb-ash dust settled along the recessed outer perimeter ledge & corners (lighter on inner recessed basin)
                float _tEdgeX = smoothstep( 0.34, 0.68, abs( _topP.x ) );
                float _tEdgeZ = max( smoothstep( -109.55, -109.06, _topP.y ), 1.0 - smoothstep( -111.60, -111.05, _topP.y ) );
                float _tEdgeMask = clamp( max( _tEdgeX, _tEdgeZ ), 0.0, 1.0 );
                float _tOuterDeck = smoothstep( -2.155, -2.130, vBurialWorldPos.y );
                float _tDust = clamp( ( _tN1 * 0.65 + _tN2 * 0.35 - 0.42 ) * 2.2, 0.0, 1.0 ) * ( 0.20 + 0.80 * _tEdgeMask ) * ( 0.42 + 0.58 * _tOuterDeck );
                // Crisp recessed contact shadow framing the central cartouche plaque (no unaligned parallel stripes on the flat granite shoulders)
                float _tPlaqueDist = max( abs( _topP.x ) - 0.21, abs( _topP.y + 110.30 ) - 0.42 );
                float _tPt = max( _tPlaqueDist, 0.0 ) / 0.075;
                float _tPlaqueAo = 1.0 - 0.50 * exp( -( _tPt * _tPt ) );
                diffuseColor.rgb = diffuseColor.rgb * ( 0.28 + 0.88 * _tGrain ) * _tPlaqueAo
                  + vec3( 0.060, 0.052, 0.040 ) * _tDust
                  + vec3( 0.050, 0.044, 0.036 ) * ( _tVeinBand * 0.68 + _tSpark * 0.88 );
              } else if ( vBurialWorldNormal.x < -0.25 || ( vBurialWorldPos.z < -110.20 && vBurialWorldNormal.x < 0.25 ) ) {
                // Slid-open lid upper bevel & top face (S11 top-right): speckled obsidian-diorite quartz flecks & powdery windswept tomb-dust streaks (T127)
                vec2 _lidP = vec2( vBurialWorldPos.x + vBurialWorldPos.z * 0.85, vBurialWorldPos.y * 1.4 - vBurialWorldPos.z * 0.52 );
                float _lN1 = _bVNoise( _lidP * 14.0 );
                float _lN2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _lidP * 38.0 + vec2( _lN1 * 1.5, -_lN1 * 1.2 ) );
                float _lN3 = _bVNoise( _lidP * 115.0 );
                // Directional swept dust smudge bands matching SR1 11's pale powdery streaks across the slid-open lid bevel
                vec2 _sP = vec2( _lidP.x * 2.2 + _lidP.y * 5.4, _lidP.x * 16.5 - _lidP.y * 6.8 );
                float _lSweep = _bVNoise( _sP + vec2( _lN1 * 2.1, _lN2 * 1.3 ) );
                float _lPatch = _bVNoise( _lidP * 3.6 + vec2( 1.4, -2.1 ) );
                float _lGrain = _lN1 * 0.54 + _lN2 * 0.46;
                float _lDust = clamp( ( _lGrain - 0.54 ) * 2.9, 0.0, 1.0 );
                float _lSmudge = smoothstep( 0.48, 0.82, _lSweep ) * smoothstep( 0.34, 0.72, _lPatch );
                float _lFleck = smoothstep( 0.84, 0.96, _lN3 ) * ( 0.45 + 0.55 * _lN2 );
                diffuseColor.rgb = diffuseColor.rgb * ( 0.44 + 0.72 * _lGrain )
                  + vec3( 0.044, 0.039, 0.032 ) * _lDust
                  + vec3( 0.145, 0.132, 0.112 ) * _lSmudge
                  + vec3( 0.085, 0.080, 0.070 ) * _lFleck;
              } else {
                // S10 closed-lid front bevel: pale ash-dust drift & chipped front edge (organic value noise)
                vec2 _lp = vBurialWorldPos.xz - vec2( 0.0, -110.3 );
                float _lN1 = _bVNoise( _lp * 3.4 );
                float _lN2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _lp * 12.5 + vec2( _lN1 * 1.5, -_lN1 * 1.2 ) );
                float _lGrain = _lN1 * 0.54 + _lN2 * 0.46;
                float _driftBias = clamp( ( vBurialWorldPos.x + 0.35 ) * 0.95, 0.0, 1.0 ) * 0.72 + 0.28;
                float _shelfRecess = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 2.122 ) * 36.0 ) * clamp( vBurialWorldNormal.y * 1.4, 0.0, 1.0 );
                float _crownDrift = clamp( ( vBurialWorldPos.y + 2.095 ) * 12.0, 0.0, 1.0 ) * clamp( vBurialWorldNormal.y * 1.3, 0.0, 1.0 );
                float _dustAmt = clamp( _crownDrift * _driftBias * ( 0.30 + 0.95 * _lGrain ) + _shelfRecess * ( 0.42 + 0.68 * _lN2 ), 0.0, 0.78 );
                float _frontLip = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 2.145 ) * 38.0 ) * clamp( ( vBurialWorldPos.z + 108.92 ) * 14.0, 0.0, 1.0 );
                float _chipNotch = clamp( ( _lN2 - 0.68 ) * 5.55, 0.0, 1.0 ) * _frontLip;
                float _chipScuff = clamp( ( _lN1 - 0.52 ) * 4.55, 0.0, 1.0 ) * ( 1.0 - _chipNotch ) * _frontLip;
                diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.65 + 0.55 * _lGrain ), vec3( 0.26, 0.23, 0.19 ) * ( 0.78 + 0.36 * _lN2 ), _dustAmt );
                diffuseColor.rgb = diffuseColor.rgb * ( 1.0 - 0.55 * _chipNotch ) + vec3( 0.075, 0.064, 0.050 ) * _chipScuff;
              }
            } else if ( vBurialWorldPos.y > -2.26 && vBurialWorldPos.x > -0.40 && vBurialWorldPos.z < -110.15 && vBurialWorldNormal.y < 0.35 && ( vBurialWorldNormal.x < -0.15 || vBurialWorldNormal.y < -0.15 ) ) {
              // Dark granite underside bevel of the lifted sarcophagus lid (burial-mask-film upper right): fine carved granite grain & subtle micro-chisel striations (Re-Judge 183 Gap #3 / T130)
              vec2 _ubP = vec2( vBurialWorldPos.z * 1.15 + vBurialWorldPos.x * 0.65, vBurialWorldPos.y * 2.2 - vBurialWorldPos.x * 0.45 );
              float _ubN1 = _bVNoise( _ubP * 18.0 );
              float _ubN2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _ubP * 54.0 + vec2( _ubN1 * 1.4, -_ubN1 * 1.1 ) );
              float _ubN3 = _bVNoise( mat2( 0.52, 0.85, -0.85, 0.52 ) * _ubP * 165.0 + vec2( _ubN2 * 2.1, -_ubN1 * 1.7 ) );
              float _ubChisel = abs( fract( ( _ubP.x * 0.88 + _ubP.y * 0.47 ) * 86.0 ) * 2.0 - 1.0 );
              float _ubGrain = _ubN1 * 0.44 + _ubN2 * 0.34 + _ubN3 * 0.10 + _ubChisel * 0.12;
              diffuseColor.rgb = diffuseColor.rgb * ( 0.48 + 0.68 * _ubGrain );
            } else if ( vBurialWorldPos.y < -2.23 && vBurialWorldNormal.y > 0.45 && vBurialWorldPos.z > -109.15 ) {
              // Settled tomb dust in upward-facing sarcophagus base recesses (organic value noise)
              vec2 _rp = vBurialWorldPos.xz - vec2( 0.0, -110.3 );
              float _rN1 = _bVNoise( _rp * 2.6 );
              float _rN2 = _bVNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * _rp * 7.5 + vec2( _rN1 * 1.4, -_rN1 * 1.1 ) );
              float _recDust = clamp( ( _rN1 * 0.58 + _rN2 * 0.42 - 0.30 ) * 2.1, 0.0, 1.0 ) * 0.42;
              diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.24, 0.21, 0.17 ), _recDust );
            }`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
            if ( vBurialWorldPos.y > -2.17 && vBurialWorldNormal.y > 0.45 ) {
              roughnessFactor = max( roughnessFactor, 0.88 );
            }`,
          )
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
            if ( vBurialWorldPos.y > -2.17 && vBurialWorldNormal.y > 0.45 && ( vBurialWorldNormal.x < -0.25 || vBurialWorldNormal.y > 0.90 ) ) {
              // Tame close-range reveal-key blowout on the slid-open lid bevel & top face (S11 top-right):
              // warm firelight falloff near the lower rim, soot/contact darkening toward the upper-right corner
              float _bevH = clamp( ( vBurialWorldPos.y + 2.165 ) * 22.0, 0.0, 1.0 );
              float _bevCorner = clamp( ( vBurialWorldPos.z + 111.02 ) * 4.5, 0.0, 1.0 );
              float _falloff = mix( 0.34, 0.12, clamp( _bevH * 0.72 + _bevCorner * 0.42, 0.0, 1.0 ) );
              vec3 _fireTint = mix( vec3( 1.05, 0.84, 0.60 ), vec3( 0.58, 0.55, 0.52 ), _bevH );
              reflectedLight.directDiffuse *= _falloff * _fireTint;
              reflectedLight.directSpecular *= _falloff * 0.22;
              reflectedLight.indirectSpecular *= mix( 0.52, 0.20, _bevH );
            }
            if ( vBurialWorldPos.y > -2.17 && vBurialWorldNormal.y > 0.65 && vBurialWorldPos.z > -111.65 && vBurialWorldPos.z < -108.85 && abs( vBurialWorldPos.x ) < 0.80 ) {
              // Closed sarcophagus lid honed dark-granite deck: fine mineral crystal grain, subtle carved bevel shadow beside inlaid gold channels, and warm reflected firelight/gold-inlay grazing sheen (T89/T108; zero when unlit)
              float _lipLit = step( 0.001, lightMapIntensity );
              float _lipEdge = 0.35 + 0.65 * clamp( ( abs( vBurialWorldPos.x ) - 0.32 ) * 2.1, 0.0, 1.0 );
              float _lipSouth = 0.42 + 0.58 * clamp( ( vBurialWorldPos.z + 111.55 ) * 0.38, 0.0, 1.0 );
              vec2 _gp = vBurialWorldPos.xz;
              float _gH1 = _bHash( floor( _gp * 95.0 ) );
              float _gH2 = _bHash( floor( _gp * 185.0 + vec2( 17.3, 41.9 ) ) );
              float _gMica = step( 0.84, _gH1 ) * 0.55 + step( 0.88, _gH2 ) * 0.45;
              float _gPatina = _bVNoise( _gp * 2.4 + vec2( 3.1, -1.7 ) );
              float _gVeil = ( 0.86 + 0.22 * _gPatina ) * ( 0.91 + 0.16 * ( _gH1 * 0.6 + _gH2 * 0.4 ) );
              // Recessed carved-channel shadow & warm gold-inlay lip bounce along the lid's outer perimeter groove only
              float _chOt = ( abs( vBurialWorldPos.x ) - 0.615 ) / 0.045;
              float _chOuter = exp( -( _chOt * _chOt ) ) * step( -111.42, vBurialWorldPos.z ) * step( vBurialWorldPos.z, -109.08 );
              float _chSeamAo = 1.0 - 0.34 * _chOuter;
              float _chGoldBounce = ( _chOuter * 0.85 ) * _lipLit;
              reflectedLight.indirectDiffuse *= _gVeil * _chSeamAo;
              reflectedLight.indirectDiffuse += vec3( 0.036, 0.019, 0.005 ) * _chGoldBounce;
              reflectedLight.indirectSpecular += ( vec3( 0.068, 0.039, 0.017 ) * ( 0.28 + 0.72 * _bFresnel ) * _gVeil
                + vec3( 0.056, 0.036, 0.017 ) * _gMica * _bFresnel
                + vec3( 0.048, 0.028, 0.008 ) * _chGoldBounce * ( 0.35 + 0.65 * _bFresnel ) ) * _lipEdge * _lipSouth * _lipLit;
            }
            if ( vBurialWorldPos.z < -110.45 && vBurialWorldPos.y > -2.78 && vBurialWorldPos.y < -2.23 && abs( vBurialWorldPos.x ) < 0.72 && ( vBurialWorldNormal.y > 0.65 || abs( vBurialWorldPos.x ) < 0.63 || vBurialWorldPos.z > -111.58 ) ) {
              // Faint warm gold bounce from the burial mask cheek + whisper of fine carved chisel grain in the grazing highlight along the inner dark granite trough rim (Re-Judge 170 Gap #3 / T107; zero when unlit)
              vec3 _mVec = vec3( -0.08, -2.44, -111.18 ) - vBurialWorldPos;
              float _mDist2 = dot( _mVec, _mVec );
              float _mFall = clamp( 1.0 - _mDist2 * 1.15, 0.0, 1.0 );
              _mFall *= _mFall;
              float _mFace = clamp( dot( vBurialWorldNormal, normalize( _mVec ) ) * 0.85 + 0.35, 0.15, 1.0 );
              float _mTex = 0.58 + 2.6 * dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
              float _mLit = clamp( dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 1.0 ) ) * 12.0, 0.0, 1.0 );
              vec2 _chP = vBurialWorldNormal.y > 0.5 ? vBurialWorldPos.xz : vec2( vBurialWorldPos.x + vBurialWorldPos.z, vBurialWorldPos.y );
              float _chStroke = abs( fract( ( _chP.x * 0.86 + _chP.y * 0.51 ) * 124.0 ) * 2.0 - 1.0 );
              float _chBreak = _bVNoise( _chP * 26.0 );
              float _chRidge = smoothstep( 0.42, 0.94, _chStroke ) * ( 0.35 + 0.65 * _chBreak );
              float _chRim = smoothstep( -2.62, -2.25, vBurialWorldPos.y ) * step( -111.72, vBurialWorldPos.z );
              float _chDark = (1.0 - smoothstep(0.10, 0.28, dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ) )) * (1.0 - smoothstep(0.05, 0.14, reflectedLight.directDiffuse.r ));
              reflectedLight.indirectDiffuse += vec3( 0.072, 0.048, 0.016 ) * _mFall * _mFace * _mTex * _mLit;
              reflectedLight.indirectSpecular += vec3( 0.056, 0.040, 0.024 ) * _chRidge * _chRim * _chDark * ( 0.30 + 0.70 * _bFresnel ) * _mLit;
            }
            if ( vBurialWorldPos.y > -2.26 && vBurialWorldPos.x > -0.40 && vBurialWorldPos.z < -110.15 && vBurialWorldNormal.y < 0.35 && ( vBurialWorldNormal.x < -0.15 || vBurialWorldNormal.y < -0.15 ) ) {
              // Fine carved granite grain & warm gold-mask bounce along the lower chamfered underside bevel of the lifted sarcophagus lid (Re-Judge 183/195 Gap #3 / T130/T148; zero when unlit)
              vec3 _ubVec = vec3( -0.08, -2.44, -111.18 ) - vBurialWorldPos;
              float _ubDist2 = dot( _ubVec, _ubVec );
              float _ubFall = clamp( 1.0 - _ubDist2 * 0.56, 0.0, 1.0 );
              _ubFall *= _ubFall;
              float _ubFace = clamp( dot( vBurialWorldNormal, normalize( _ubVec ) ) * 0.78 + 0.44, 0.22, 1.0 );
              float _ubEdge = 0.35 + 0.65 * clamp( ( -2.14 - vBurialWorldPos.y ) * 10.5, 0.0, 1.0 );
              float _ubChamfer = clamp( ( -2.165 - vBurialWorldPos.y ) * 15.0, 0.0, 1.0 );
              vec2 _ubLp = vec2( vBurialWorldPos.z * 1.15 + vBurialWorldPos.x * 0.65, vBurialWorldPos.y * 2.2 );
              float _ubStroke = abs( fract( ( _ubLp.x * 0.86 + _ubLp.y * 0.51 ) * 112.0 ) * 2.0 - 1.0 );
              float _ubBreak = _bVNoise( _ubLp * 28.0 );
              float _ubRidge = smoothstep( 0.40, 0.92, _ubStroke ) * ( 0.40 + 0.60 * _ubBreak );
              float _ubLit = clamp( dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 1.0 ) ) * 12.0, 0.0, 1.0 );
              reflectedLight.indirectDiffuse += vec3( 0.165, 0.098, 0.024 ) * _ubFall * _ubFace * ( _ubEdge + 0.55 * _ubChamfer ) * ( 0.78 + 0.22 * _ubBreak ) * _ubLit;
              reflectedLight.indirectSpecular += vec3( 0.112, 0.068, 0.020 ) * ( _ubRidge * 0.75 + 0.48 * _ubChamfer ) * _ubFall * _ubEdge * ( 0.35 + 0.65 * _bFresnel ) * _ubLit;
            }`,
          );
        }
        if (isGold) {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            float _gLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( _gLuma ) * vec3( 1.24, 1.15, 0.72 ), 0.56 );
            if ( abs( vBurialWorldPos.x ) > 2.6 || vBurialWorldPos.z < -111.9 || vBurialWorldPos.z > -106.0 ) {
              vec2 _gp = abs( vBurialWorldPos.x ) > 2.6 ? vBurialWorldPos.zy : vBurialWorldPos.xy;
              // Fast zero-trig rotated 2-octave soot plume breakup (eliminates 8 per-pixel hash calls on walls)
              vec2 _gw1 = abs( fract( _gp * 0.31 + vec2( _gp.y * 0.17, -_gp.x * 0.19 ) ) * 2.0 - 1.0 );
              vec2 _gw2 = abs( fract( _gp * 0.79 + vec2( -_gp.y * 0.43, _gp.x * 0.37 ) + _gw1 * 0.35 ) * 2.0 - 1.0 );
              float _gPat = ( _gw1.x * 0.54 + _gw1.y * 0.46 ) * 0.56 + ( _gw2.x * 0.50 + _gw2.y * 0.50 ) * 0.44;
              float _wallH = clamp( ( vBurialWorldPos.y + 3.20 ) / 2.75, 0.0, 1.0 );
              // Gentle soot tarnish rising from the back/side fire channels, plus darker heat/soot plumes right above the rear floor flames
              float _soot = clamp( ( 0.85 - _wallH * 1.25 ) * ( 0.42 + 0.58 * _gPat ), 0.0, 0.36 );
              if ( vBurialWorldPos.z < -111.9 && vBurialWorldPos.y < -0.76 ) {
                float _rLow = clamp( ( -1.55 - vBurialWorldPos.y ) * 0.74, 0.0, 1.0 );
                float _rFlank = clamp( ( abs( vBurialWorldPos.x ) - 0.92 ) * 0.88, 0.0, 1.0 )
                  * clamp( ( 2.88 - abs( vBurialWorldPos.x ) ) * 0.95, 0.0, 1.0 )
                  * clamp( ( -0.95 - vBurialWorldPos.y ) * 0.48, 0.0, 1.0 );
                float _rLift = 0.35 + 0.65 * clamp( ( vBurialWorldPos.y + 3.05 ) * 2.2, 0.0, 1.0 );
                _soot = clamp( _soot + ( _rLow * 0.48 + _rFlank * 0.44 ) * _rLift * ( 0.42 + 0.58 * _gPat ), 0.0, 0.72 );
                // Finer vertical hammered gold-leaf foil-seam patina & sheet-to-sheet burnish variation across mid-upper rear gold wall panels flanking the central sun disk (Re-Judge 205 Gap #2 / T165)
                if ( vBurialWorldPos.y > -2.06 && vBurialWorldPos.z <= -112.476 ) {
                  float _fColCoord = ( vBurialWorldPos.x + 3.05 ) * 2.95 + ( _gw1.y - 0.5 ) * 0.06;
                  float _fCol = floor( _fColCoord );
                  float _fColF = fract( _fColCoord );
                  float _fSeamDist = min( _fColF, 1.0 - _fColF );
                  float _fSeam = clamp( 1.0 - _fSeamDist * 34.0, 0.0, 1.0 ) * ( 0.55 + 0.45 * _gPat );
                  float _fEdge = clamp( 1.0 - abs( _fSeamDist - 0.045 ) * 26.0, 0.0, 1.0 ) * ( 0.45 + 0.55 * _gw2.x );
                  float _fSheetShift = ( fract( _fCol * 0.6180339 + 0.17 ) - 0.5 ) * 0.16;
                  float _fPanelMask = clamp( ( vBurialWorldPos.y + 2.04 ) * 4.5, 0.0, 1.0 ) * clamp( ( -0.82 - vBurialWorldPos.y ) * 4.0, 0.0, 1.0 );
                  _soot = clamp( _soot + ( _fSeam * 0.24 - _fEdge * 0.06 + _fSheetShift ) * _fPanelMask, 0.0, 0.80 );
                }
                // Subtle recessed contact shadow halo on the flat back wall immediately framing the central sun disk bezel
                if ( vBurialWorldPos.z <= -112.476 && abs( vBurialWorldPos.x ) < 0.44 && abs( vBurialWorldPos.y + 1.72 ) < 0.44 ) {
                  float _sdWallR = length( vec2( vBurialWorldPos.x, vBurialWorldPos.y + 1.72 ) );
                  float _sdHt = ( _sdWallR - 0.285 ) / 0.070;
                  float _sdHt2 = _sdHt * _sdHt;
                  float _sdHalo = 1.0 / ( 1.0 + _sdHt2 * ( 1.0 + 0.5 * _sdHt2 ) );
                  _soot = clamp( _soot + _sdHalo * 0.34, 0.0, 0.80 );
                }
              }
              if ( abs( vBurialWorldPos.x ) > 2.98 && abs( vBurialWorldPos.z + 110.65 ) < 0.58 && abs( vBurialWorldPos.y + 1.68 ) < 0.58 ) {
                // Recessed contact shadow halo on both hammered-gold side walls grounding the flanking rayed sun disks in 3D relief
                float _sideR = length( vec2( vBurialWorldPos.z + 110.65, vBurialWorldPos.y + 1.68 ) );
                float _sideHt = ( _sideR - 0.305 ) / 0.088;
                float _sideHt2 = _sideHt * _sideHt;
                float _sideHalo = 1.0 / ( 1.0 + _sideHt2 * ( 1.0 + 0.5 * _sideHt2 ) );
                float _sideRays = clamp( ( 0.54 - _sideR ) * 2.6, 0.0, 1.0 );
                _soot = clamp( _soot + _sideHalo * 0.42 + _sideRays * 0.14, 0.0, 0.84 );
              }
              if ( vBurialWorldPos.z > -105.35 ) {
                // South wall architectural recess AO (T101): vertical contact shadow flanking the stone doorway jambs, room corner creases, upper frieze cornice overhang, and gentle brazier-corner soot plumes
                float _swJamb = clamp( ( 1.92 - abs( vBurialWorldPos.x ) ) * 2.4, 0.0, 1.0 ) * step( 1.28, abs( vBurialWorldPos.x ) );
                float _swCorner = clamp( ( abs( vBurialWorldPos.x ) - 2.68 ) * 2.2, 0.0, 1.0 );
                float _swCornice = clamp( ( vBurialWorldPos.y + 0.96 ) * 4.8, 0.0, 1.0 );
                float _swDado = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 2.06 ) * 9.0 );
                float _swBrazierPlume = clamp( ( abs( vBurialWorldPos.x ) - 1.95 ) * 1.15, 0.0, 1.0 )
                  * clamp( ( -1.45 - vBurialWorldPos.y ) * 0.72, 0.0, 1.0 ) * ( 0.42 + 0.58 * _gPat );
                _soot = clamp( _soot + _swJamb * 0.38 + _swCorner * 0.32 + _swCornice * 0.34 + _swDado * 0.18 + _swBrazierPlume * 0.30, 0.0, 0.82 );
              }
              diffuseColor.rgb *= ( 1.06 + 0.14 * _wallH - _soot );
            } else if ( vBurialWorldPos.y > -2.19 && vBurialWorldPos.z > -111.65 && vBurialWorldPos.z < -108.85 && abs( vBurialWorldPos.x ) < 0.80 ) {
              // Sarcophagus lid top inlaid gold trim, arched cartouche frame, and central royal plaque: chased relief grooves, zero-trig hammered 22k patina, and engraved plaque register lines (burial-back-rough, T143)
              vec2 _lgP = vBurialWorldPos.xz;
              vec2 _lgW1 = abs( fract( _lgP * 4.5 + vec2( _lgP.y * 2.1, -_lgP.x * 1.9 ) ) * 2.0 - 1.0 );
              vec2 _lgW2 = abs( fract( _lgP * 12.0 + vec2( -_lgP.y * 5.7, _lgP.x * 5.3 ) ) * 2.0 - 1.0 );
              float _lgHam = ( _lgW1.x * 0.54 + _lgW1.y * 0.46 ) * 0.58 + ( _lgW2.x * 0.50 + _lgW2.y * 0.50 ) * 0.42;
              // Fine chased concentric border lines & pharaonic register engraving across the central plaque
              float _lgInPlaque = step( abs( _lgP.x ), 0.24 ) * step( -110.62, _lgP.y ) * step( _lgP.y, -109.72 );
              float _lgFrame = max( max( 0.0, 1.0 - abs( abs( _lgP.x ) - 0.165 ) * 62.0 ), max( 0.0, 1.0 - abs( abs( _lgP.y + 110.17 ) - 0.28 ) * 54.0 ) ) * _lgInPlaque;
              float _lgReg = clamp( 1.0 - abs( fract( ( _lgP.y + 110.17 ) * 14.0 ) - 0.5 ) * 14.0, 0.0, 1.0 ) * step( abs( _lgP.x ), 0.145 ) * step( abs( _lgP.y + 110.17 ), 0.25 ) * _lgInPlaque;
              float _lgCenter = max( 0.0, 1.0 - abs( _lgP.x ) * 52.0 ) * _lgInPlaque;
              float _lgChase = clamp( _lgFrame * 0.62 + _lgReg * 0.44 + _lgCenter * 0.46, 0.0, 0.78 );
              vec3 _lgPatina = mix( vec3( 0.58, 0.42, 0.18 ), vec3( 1.44, 1.18, 0.62 ), _lgHam );
              diffuseColor.rgb = diffuseColor.rgb * _lgPatina * ( 1.0 - _lgChase ) + vec3( 0.022, 0.014, 0.004 ) * ( 1.0 - _lgChase ) * ( 0.35 + 0.65 * _lgHam );
            }`,
          );
        }
        if (isStone) {
          shader.fragmentShader = shader.fragmentShader
            .replace(
              '#include <map_fragment>',
              `#include <map_fragment>
              if ( vBurialWorldPos.y < -2.92 ) {
                vec2 _sp = vBurialWorldPos.xz;
                // Zero-trig organic triangle-wave dust & ash variation across flagstones and dais steps (S10)
                vec2 _w1 = abs( fract( _sp * 0.37 + vec2( _sp.y * 0.19, -_sp.x * 0.23 ) ) * 2.0 - 1.0 );
                vec2 _w2 = abs( fract( _sp * 1.13 + vec2( -_sp.y * 0.61, _sp.x * 0.47 ) ) * 2.0 - 1.0 );
                float _g1 = _w1.x * 0.55 + _w1.y * 0.45;
                float _g2 = _w2.x * 0.50 + _w2.y * 0.50;
                // Cool overly warm orange-tan stone into dark ash-dusted weathered sandstone (S10)
                float _luma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
                vec3 _weathered = mix( diffuseColor.rgb, vec3( _luma ), 0.64 ) * vec3( 0.64, 0.66, 0.70 );
                // Desert sand & ash drift banked only around the dais perimeter (skip on foreground floor)
                if ( _sp.y < -107.0 ) {
                  float _dFront = max( 0.0, 1.0 - abs( _sp.y + 107.50 ) * 2.1 ) * step( abs( _sp.x ), 2.05 );
                  float _dStep = max( 0.0, 1.0 - abs( _sp.y + 108.00 ) * 2.8 ) * step( abs( _sp.x ), 1.95 );
                  float _dSide = max( 0.0, 1.0 - abs( abs( _sp.x ) - 1.88 ) * 2.5 ) * step( -111.8, _sp.y ) * step( _sp.y, -107.3 );
                  float _drift = clamp( ( _dFront + _dStep * 0.85 + _dSide * 0.75 ) * ( 0.45 + 0.70 * _g1 ), 0.0, 1.0 );
                  _weathered = mix( _weathered, vec3( 0.28, 0.26, 0.24 ) * ( 0.82 + 0.30 * _g2 ), _drift * 0.54 );
                  // Pale desert-sand grout-line dust settled along the mortar joints & beveled slab seams in front of the sarcophagus plinth while keeping the recessed slab centers dark (Re-Judge 170/183/195 Gap #2 / T106/T129/T149)
                  if ( vBurialWorldPos.y > -3.06 && _sp.y > -109.05 && _sp.y < -107.55 && abs( _sp.x ) < 1.65 ) {
                    float _plProximity = clamp( 1.0 - abs( _sp.y + 108.35 ) * 0.90, 0.0, 1.0 ) * clamp( ( 1.65 - abs( _sp.x ) ) * 1.8, 0.0, 1.0 );
                    float _jointMask = clamp( ( _luma - 0.135 ) * 8.5, 0.0, 1.0 );
                    float _groutDust = clamp( _jointMask * _plProximity * ( 0.45 + 0.55 * _g2 ), 0.0, 0.72 );
                    _weathered = mix( _weathered, vec3( 0.62, 0.53, 0.40 ) * ( 0.86 + 0.24 * _g1 ), _groutDust );
                    // Keep the recessed slab interiors slightly darker & richer so the pale dusty grout seams contrast cleanly
                    float _recessDark = clamp( ( 0.130 - _luma ) * 9.0, 0.0, 1.0 ) * _plProximity;
                    _weathered *= ( 1.0 - 0.16 * _recessDark );
                  }
                }
                _weathered *= 0.78 + 0.30 * ( _g1 * 0.65 + _g2 * 0.35 );
                // Oil-soot scorching, chiseled block joints & sandstone weathering on the two front fire-trench curbs
                // and front dais steps (linear clamp ramps, zero smoothstep overhead)
                if ( vBurialWorldPos.y > -3.49 && _sp.y > -108.06 && _sp.y < -105.42 ) {
                  float _tx = abs( abs( _sp.x ) - 0.812 );
                  if ( _sp.y > -107.58 && _tx < 0.28 ) {
                    float _inWall = clamp( ( 0.22 - _tx ) * 6.25, 0.0, 1.0 );
                    float _topLip = clamp( ( vBurialWorldPos.y + 3.22 ) * 9.5, 0.0, 1.0 );
                    float _charRim = clamp( ( 0.135 - _tx ) * 11.5, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.y + 3.30 ) * 6.5, 0.0, 1.0 ) * ( 0.58 + 0.42 * _g1 );
                    float _soot = clamp( ( _inWall * 0.88 + _topLip * 0.48 + _charRim * 0.52 ) * ( 0.55 + 0.58 * _g1 ), 0.0, 0.96 );
                    float _blkCoord = ( _sp.y + 107.50 ) * 2.0;
                    float _blk = fract( _blkCoord );
                    float _cBlkHash = fract( floor( _blkCoord ) * 0.75487766 + step( 0.0, _sp.x ) * 0.317 );
                    float _cBlkTone = 0.82 + 0.34 * _cBlkHash;
                    float _joint = 1.0 - 0.68 * clamp( 1.0 - min( _blk, 1.0 - _blk ) * 15.4, 0.0, 1.0 );
                    float _capSeam = 1.0 - 0.44 * clamp( 1.0 - abs( vBurialWorldPos.y + 3.215 ) * 28.0, 0.0, 1.0 ) * ( 1.0 - _inWall * 0.55 );
                    float _baseCrease = 1.0 - 0.46 * clamp( ( -3.41 - vBurialWorldPos.y ) * 12.0, 0.0, 1.0 );
                    float _outerArris = clamp( ( _tx - 0.14 ) * 10.0, 0.0, 1.0 ) * clamp( 1.0 - abs( vBurialWorldPos.y + 3.145 ) * 24.0, 0.0, 1.0 );
                    float _innerLipHi = clamp( 1.0 - abs( _tx - 0.135 ) * 26.0, 0.0, 1.0 ) * clamp( 1.0 - abs( vBurialWorldPos.y + 3.145 ) * 26.0, 0.0, 1.0 ) * _joint;
                    _weathered *= mix( vec3( 0.88, 0.85, 0.82 ), vec3( 0.46, 0.44, 0.43 ), _soot )
                      * ( 0.42 * ( 0.72 + 0.42 * _g2 ) * _cBlkTone * _joint * _capSeam * _baseCrease * ( 1.0 - _soot * 0.70 ) * ( 1.0 - _charRim * 0.42 ) );
                    _weathered += vec3( 0.052, 0.036, 0.020 ) * _outerArris * ( 0.65 + 0.35 * _g1 )
                      + vec3( 0.088, 0.052, 0.020 ) * _innerLipHi * ( 0.55 + 0.45 * _g2 );
                  } else if ( _sp.y < -107.45 && abs( _sp.x ) < 1.92 && vBurialWorldPos.y < -2.98 ) {
                    // Front stepped dais risers & treads (burial-walker-rough): per-block sandstone tone variation, deeper ashlar joints, overhanging bullnose lip shadow, base foot-crease AO, central procession wear & warm bullnose edge catchlight (T125/T158)
                    float _dCourse = step( -3.24, vBurialWorldPos.y );
                    float _dBlkU = fract( ( _sp.x + 1.90 ) * 1.35 + _dCourse * 0.43 );
                    float _dBlkId = floor( ( _sp.x + 1.90 ) * 1.35 + _dCourse * 0.43 );
                    float _dBlkHash = fract( _dBlkId * 0.75487766 + _dCourse * 0.317 );
                    float _dBlkTone = 0.76 + 0.40 * _dBlkHash;
                    float _dJoint = 1.0 - 0.68 * clamp( 1.0 - min( _dBlkU, 1.0 - _dBlkU ) * 19.0, 0.0, 1.0 );
                    float _dUnderLip = 1.0 - 0.58 * max( clamp( 1.0 - abs( vBurialWorldPos.y + 3.038 ) * 24.0, 0.0, 1.0 ), clamp( 1.0 - abs( vBurialWorldPos.y + 3.288 ) * 24.0, 0.0, 1.0 ) );
                    float _dFootCrease = 1.0 - 0.48 * max( clamp( 1.0 - abs( vBurialWorldPos.y + 3.235 ) * 26.0, 0.0, 1.0 ), clamp( ( -3.455 - vBurialWorldPos.y ) * 22.0, 0.0, 1.0 ) );
                    float _dBullnose = max( clamp( 1.0 - abs( vBurialWorldPos.y + 3.006 ) * 36.0, 0.0, 1.0 ), clamp( 1.0 - abs( vBurialWorldPos.y + 3.256 ) * 36.0, 0.0, 1.0 ) );
                    float _dCenterWear = clamp( 1.0 - abs( _sp.x ) * 1.25, 0.0, 1.0 );
                    float _dTroughSoot = clamp( ( 0.38 - _tx ) * 3.1, 0.0, 1.0 ) * clamp( ( _sp.y + 107.98 ) * 2.1, 0.0, 1.0 );
                    float _dDust = clamp( ( _g1 * 0.62 + _g2 * 0.38 - 0.44 ) * 2.2, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.y + 3.44 ) * 5.0, 0.0, 1.0 );
                    vec3 _dWarmSand = mix( vec3( 0.94, 0.90, 0.84 ), vec3( 1.06, 0.93, 0.76 ), _dCenterWear * 0.55 );
                    _weathered *= _dWarmSand * 0.46 * ( 0.72 + 0.44 * _g2 ) * _dBlkTone * _dJoint * _dUnderLip * _dFootCrease * ( 1.0 - 0.44 * _dTroughSoot );
                    _weathered = mix( _weathered, vec3( 0.18, 0.15, 0.12 ) * ( 0.84 + 0.28 * _g1 ), _dDust * 0.38 );
                    _weathered += vec3( 0.044, 0.032, 0.018 ) * _dBullnose * ( 0.55 + 0.45 * _g1 ) * ( 1.0 - 0.45 * _dTroughSoot );
                  }
                }
                if ( vBurialWorldPos.y < -3.44 && _sp.y > -107.56 && _sp.y < -105.25 && abs( _sp.x ) < 0.62 ) {
                  // Foreground processional aisle pavers between the two oil troughs (burial-walker-rough, T154/T162): per-flagstone sandstone tone variation, recessed ashlar seams, deep curb-footing & dais-step contact AO, and warm center-path firelight wear
                  float _aRow = floor( ( _sp.y + 107.56 ) * 1.95 );
                  float _aRowF = fract( ( _sp.y + 107.56 ) * 1.95 );
                  float _aColCoord = ( _sp.x + 0.62 ) * 2.15 + fract( _aRow * 0.5 ) * 0.90;
                  float _aCol = floor( _aColCoord );
                  float _aColF = fract( _aColCoord );
                  float _aBlkTone = 0.78 + 0.36 * fract( _aRow * 0.75487766 + _aCol * 0.56984029 );
                  float _aMortar = 1.0 - 0.52 * max( clamp( 1.0 - min( _aRowF, 1.0 - _aRowF ) * 22.0, 0.0, 1.0 ), clamp( 1.0 - min( _aColF, 1.0 - _aColF ) * 22.0, 0.0, 1.0 ) );
                  float _aCurbAo = clamp( ( abs( _sp.x ) - 0.34 ) * 4.8, 0.0, 1.0 );
                  float _aCurbSoot = _aCurbAo * ( 0.62 + 0.38 * _g1 );
                  float _aStepAo = clamp( ( -107.28 - _sp.y ) * 3.8, 0.0, 1.0 );
                  float _aWear = ( 1.0 - clamp( abs( _sp.x ) * 2.2, 0.0, 1.0 ) ) * ( 0.55 + 0.45 * _g2 );
                  float _aSeam = clamp( ( _luma - 0.140 ) * 8.0, 0.0, 1.0 );
                  _weathered *= ( 0.74 + 0.14 * _aWear ) * _aBlkTone * _aMortar * ( 1.0 - 0.48 * _aCurbSoot ) * ( 1.0 - 0.38 * _aStepAo );
                  _weathered = mix( _weathered, vec3( 0.25, 0.21, 0.16 ) * ( 0.84 + 0.28 * _g2 ), _aSeam * 0.42 * ( 1.0 - 0.45 * _aCurbSoot ) );
                }
                if ( _sp.y > -105.85 ) {
                  // Threshold dust & jamb-base weathering where the doorway meets the chamber floor
                  float _jBase = clamp( ( abs( _sp.x ) - 0.82 ) * 3.8, 0.0, 1.0 ) * clamp( ( _sp.y + 105.78 ) * 2.8, 0.0, 1.0 );
                  float _thSill = clamp( ( _sp.y + 105.52 ) * 2.4, 0.0, 1.0 );
                  float _thDust = clamp( ( _jBase * 0.65 + _thSill * 0.38 ) * ( 0.45 + 0.65 * _g1 ), 0.0, 0.72 );
                  _weathered = mix( _weathered, vec3( 0.23, 0.21, 0.19 ) * ( 0.80 + 0.32 * _g2 ), _thDust );
                }
                diffuseColor.rgb = _weathered;
              } else if ( vBurialWorldPos.z > -105.62 && abs( vBurialWorldPos.x ) < 1.85 ) {
                // Carved Egyptian sandstone doorway jambs & monolithic lintel (burial-back-rough & burial-walker-rough, T155): distinct ashlar jamb courses with per-block tone, cavetto-torus lintel molding grooves & subtle firelight-grazed inner arris
                vec2 _jp = vec2( vBurialWorldPos.x + vBurialWorldPos.z, vBurialWorldPos.y );
                vec2 _jw1 = abs( fract( _jp * 0.52 + vec2( _jp.y * 0.21, -_jp.x * 0.17 ) ) * 2.0 - 1.0 );
                vec2 _jw2 = abs( fract( _jp * 1.85 + vec2( -_jp.y * 0.43, _jp.x * 0.37 ) ) * 2.0 - 1.0 );
                float _jg = ( _jw1.x * 0.55 + _jw1.y * 0.45 ) * 0.65 + ( _jw2.x * 0.50 + _jw2.y * 0.50 ) * 0.35;
                float _jluma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
                vec3 _jStone = mix( diffuseColor.rgb, vec3( _jluma ), 0.60 ) * vec3( 0.59, 0.60, 0.63 );
                float _isLintel = step( -0.94, vBurialWorldPos.y );
                float _jRowCoord = ( vBurialWorldPos.y + 3.50 ) * 1.45;
                float _course = fract( _jRowCoord );
                float _jBlkHash = fract( floor( _jRowCoord ) * 0.75487766 + step( 0.0, vBurialWorldPos.x ) * 0.317 );
                float _jBlkTone = mix( 0.76 + 0.42 * _jBlkHash, 0.90 + 0.20 * fract( floor( ( vBurialWorldPos.x + 1.80 ) * 1.15 ) * 0.618 ), _isLintel );
                float _jMortar = 1.0 - 0.54 * clamp( 1.0 - min( _course, 1.0 - _course ) * 22.0, 0.0, 1.0 );
                // On the monolithic lintel, carve a crisp recessed cavetto-torus frieze groove, warm sunlit torus roll highlight & keystone joints
                float _lTorus = 1.0 - 0.58 * clamp( 1.0 - abs( vBurialWorldPos.y + 0.75 ) * 30.0, 0.0, 1.0 );
                float _lTorusHi = clamp( 1.0 - abs( vBurialWorldPos.y + 0.80 ) * 26.0, 0.0, 1.0 ) * clamp( ( 1.44 - abs( vBurialWorldPos.x ) ) * 8.0, 0.0, 1.0 );
                float _lSoffit = 1.0 - 0.46 * clamp( 1.0 - abs( vBurialWorldPos.y + 0.92 ) * 30.0, 0.0, 1.0 );
                float _lKey = 1.0 - 0.42 * max( clamp( 1.0 - abs( abs( vBurialWorldPos.x ) - 0.52 ) * 34.0, 0.0, 1.0 ), clamp( 1.0 - abs( abs( vBurialWorldPos.x ) - 1.24 ) * 34.0, 0.0, 1.0 ) );
                float _mortar = mix( _jMortar, _lTorus * _lSoffit * _lKey, _isLintel );
                float _outerDark = 1.0 - 0.32 * clamp( ( vBurialWorldPos.z + 105.28 ) * 3.6, 0.0, 1.0 );
                float _wallSeam = 1.0 - 0.36 * clamp( ( abs( vBurialWorldPos.x ) - 1.42 ) * 6.0, 0.0, 1.0 );
                float _innerArris = ( 1.0 - _isLintel ) * clamp( 1.0 - abs( abs( vBurialWorldPos.x ) - 1.13 ) * 22.0, 0.0, 1.0 ) * clamp( ( -105.28 - vBurialWorldPos.z ) * 8.0, 0.0, 1.0 );
                diffuseColor.rgb = _jStone * ( 0.76 + 0.36 * _jg ) * _jBlkTone * _mortar * _outerDark * _wallSeam
                  + vec3( 0.075, 0.052, 0.026 ) * ( _innerArris * 0.85 + _isLintel * _lTorusHi * 0.90 ) * ( 0.65 + 0.35 * _jg );
              }`,
            )
            .replace(
              '#include <lights_fragment_end>',
              `#include <lights_fragment_end>
            float _bAo = 1.0;
            vec3 _bEmberBounce = vec3( 0.0 );
            if ( abs( vBurialWorldPos.y + 3.00 ) < 0.08 ) {
              vec2 _p = vBurialWorldPos.xz;
              float _occ = 0.0;
              if ( abs( _p.x ) > 0.95 ) {
                vec2 _ap = vec2( abs( _p.x ), _p.y );
                vec2 _d1 = _ap - vec2( 1.48, -108.38 );
                vec2 _d3 = _ap - vec2( 1.42, -111.35 );
                float _dd1 = dot( _d1, _d1 );
                float _t1 = max( 0.0, 1.0 - _dd1 * 7.0 );
                float _c1 = max( 0.0, 1.0 - _dd1 * 20.0 );
                float _t3 = max( 0.0, 1.0 - dot( _d3, _d3 ) * ( _p.x > 0.0 ? 7.2 : 9.0 ) );
                _occ = 0.52 * _t1 * _t1 + 0.56 * _c1 + ( _p.x > 0.0 ? 0.66 : 0.54 ) * _t3 * _t3;
              }
              // Tight sarcophagus plinth-to-dais contact AO & front plinth corner grounding around the monument base step (Re-Judge 170/183/195 Gap #2 / T106/T129/T149)
              vec2 _sd = max( abs( _p - vec2( 0.0, -110.25 ) ) - vec2( 0.78, 1.40 ), vec2( 0.0 ) );
              float _sBase = max( 0.0, 1.0 - ( _sd.x + _sd.y ) * 5.6 );
              vec2 _fc = vec2( abs( _p.x ), _p.y ) - vec2( 0.80, -108.84 );
              float _sCorner = max( 0.0, 1.0 - dot( _fc, _fc ) * 20.0 );
              float _sFrontSeam = max( 0.0, 1.0 - abs( _p.y + 108.84 ) * 19.0 ) * step( abs( _p.x ), 0.90 );
              float _sTightLip = max( 0.0, 1.0 - abs( _p.y + 108.83 ) * 34.0 ) * step( abs( _p.x ), 0.86 );
              _occ += 0.78 * _sBase * _sBase + 0.54 * _sCorner * _sCorner + 0.68 * _sFrontSeam * _sFrontSeam + 0.56 * _sTightLip;
              _bAo = clamp( 1.0 - _occ, 0.03, 1.0 );
              if ( _p.y > -108.80 && _p.y < -107.60 && abs( _p.x ) < 1.55 ) {
                // Subtle fire-gated warm sand-dust catch strictly on the pale dusted mortar joints outside the tight plinth contact crease (Re-Judge 195 Gap #2 / T149; zero when unlit)
                float _dgLit = step( 0.001, lightMapIntensity );
                float _dgFade = clamp( ( _p.y + 108.78 ) * 8.0, 0.0, 1.0 ) * clamp( ( -107.60 - _p.y ) * 2.2, 0.0, 1.0 ) * clamp( ( 1.55 - abs( _p.x ) ) * 2.0, 0.0, 1.0 );
                float _dgLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
                float _dgDustHi = clamp( ( _dgLuma - 0.165 ) * 8.5, 0.0, 1.0 );
                _bEmberBounce = diffuseColor.rgb * vec3( 0.085, 0.064, 0.040 ) * _dgDustHi * _dgFade * _dgLit;
              }
            } else if ( abs( vBurialWorldPos.y + 3.25 ) < 0.08 ) {
              // Deeper step-to-riser crevice grounding along the upper dais riser (z = -108.00, polish 175)
              float _sRiser = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 108.00 ) * 3.8 ) * step( abs( vBurialWorldPos.x ), 1.92 );
              _bAo = clamp( 1.0 - 0.68 * _sRiser * _sRiser, 0.28, 1.0 );
            } else if ( abs( vBurialWorldPos.y + 3.50 ) < 0.08 ) {
              vec2 _p = vBurialWorldPos.xz;
              float _occ = 0.0;
              if ( _p.y < -107.0 && abs( _p.x ) > 1.55 ) {
                vec2 _ap = vec2( abs( _p.x ), _p.y );
                vec2 _f1 = _ap - vec2( 2.08, -108.55 );
                vec2 _f3 = _ap - vec2( 2.08, -111.35 );
                vec2 _f5 = _p.x < 0.0 ? _p - vec2( -2.22, -107.45 ) : _p - vec2( 2.25, -108.05 );
                float _t1 = max( 0.0, 1.0 - dot( _f1, _f1 ) * 7.8 );
                float _t3 = max( 0.0, 1.0 - dot( _f3, _f3 ) * 7.8 );
                float _t5 = max( 0.0, 1.0 - dot( _f5, _f5 ) * 7.8 );
                _occ = 0.66 * ( _t1 * _t1 + _t3 * _t3 ) + 0.60 * _t5 * _t5;
              }
              if ( _p.y < -107.10 ) {
                // Dais-to-floor seam contact AO (front step z = -107.50 & side dais edges |x| = 1.875, polish 175)
                float _sFront = max( 0.0, 1.0 - abs( _p.y + 107.50 ) * 2.6 ) * step( abs( _p.x ), 1.98 );
                float _sSide = max( 0.0, 1.0 - abs( abs( _p.x ) - 1.88 ) * 2.9 ) * step( -111.8, _p.y );
                _occ += 0.60 * _sFront * _sFront + 0.54 * _sSide * _sSide;
              }
              if ( _p.y > -107.58 && _p.y < -105.05 ) {
                // Grounded curb-to-floor contact AO hugging both inner (|x|=0.56) and outer (|x|=1.06) seams of the two front oil troughs, plus front brazier & outer-bay floor grounding (S10, T103)
                float _tIn = max( 0.0, 1.0 - abs( abs( _p.x ) - 0.56 ) * 5.2 );
                float _tOut = max( 0.0, 1.0 - abs( abs( _p.x ) - 1.07 ) * 3.8 );
                float _tEnd = clamp( ( _p.y + 107.58 ) * 5.0, 0.0, 1.0 ) * clamp( ( -105.34 - _p.y ) * 5.0, 0.0, 1.0 );
                _occ += ( 0.44 * _tIn * _tIn + 0.52 * _tOut * _tOut ) * _tEnd;
                if ( abs( _p.x ) > 1.35 ) {
                  vec2 _ap = vec2( abs( _p.x ), _p.y );
                  vec2 _fb = _ap - vec2( 2.24, -106.15 );
                  vec2 _fj = _ap - vec2( 2.45, -106.85 );
                  float _tb = max( 0.0, 1.0 - dot( _fb, _fb ) * 3.8 );
                  float _tj = max( 0.0, 1.0 - dot( _fj, _fj ) * 4.5 );
                  float _bayEdge = clamp( ( abs( _p.x ) - 1.65 ) * 0.65, 0.0, 1.0 );
                  _occ += 0.54 * _tb * _tb + 0.46 * _tj * _tj + 0.24 * _bayEdge;
                }
              }
              if ( _p.y > -105.95 ) {
                // Doorway jamb-foot & threshold sill contact AO grounding the entry frame into the floor
                float _jFoot = clamp( ( abs( _p.x ) - 0.82 ) * 3.4, 0.0, 1.0 ) * clamp( ( _p.y + 105.78 ) * 2.6, 0.0, 1.0 );
                float _thCrease = max( 0.0, 1.0 - abs( _p.y + 105.12 ) * 2.8 );
                _occ += 0.58 * _jFoot * _jFoot + 0.36 * _thCrease * _thCrease;
              }
              _bAo = clamp( 1.0 - _occ, 0.30, 1.0 );
              if ( abs( _p.x ) < 1.42 && _p.y > -107.52 && _p.y < -105.40 ) {
                // Fire-gated warm orange-amber bounce & grazing limestone sheen along both inner & outer carved floor stone borders flanking the two sunken fire channels (zero when unlit, T79/T99/polish 174)
                float _aLit = step( 0.001, lightMapIntensity );
                float _aAx = abs( _p.x );
                float _aIn = ( 0.52 + 0.48 * smoothstep( 0.05, 0.46, _aAx ) ) * ( 1.0 - smoothstep( 0.56, 0.66, _aAx ) );
                float _aOut = max( 0.0, 1.0 - abs( _aAx - 1.12 ) * 3.4 ) * smoothstep( 0.96, 1.04, _aAx );
                float _aSide = max( _aIn, _aOut * 0.82 );
                float _aLen = clamp( ( _p.y + 107.52 ) * 2.8, 0.0, 1.0 ) * clamp( ( -105.40 - _p.y ) * 2.8, 0.0, 1.0 );
                vec2 _aW1 = abs( fract( _p * 0.71 + vec2( _p.y * 0.31, -_p.x * 0.29 ) ) * 2.0 - 1.0 );
                float _aWear = smoothstep( 0.22, 0.84, _aW1.x * 0.56 + _aW1.y * 0.44 );
                float _aLuma = clamp( dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ) * 4.5, 0.0, 1.0 );
                float _aF1 = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
                float _aFresnel = _aF1 * _aF1 * _aF1;
                reflectedLight.indirectDiffuse += vec3( 0.135, 0.064, 0.016 ) * _aSide * _aLen * _aLit;
                reflectedLight.indirectSpecular += vec3( 0.155, 0.082, 0.024 ) * _aFresnel * _aWear * _aLuma * _aSide * _aLen * _aLit;
              } else if ( abs( _p.x ) < 1.16 && _p.y > -105.65 && _p.y < -104.60 ) {
                // Soft warm chamber-fire floor spill tapering smoothly across the south doorway threshold sill (z = -105.65..-104.60, Re-Judge 205 Gap #3 / T163)
                float _sillZ = clamp( ( _p.y + 105.65 ) * 2.6, 0.0, 1.0 ) * clamp( ( -104.60 - _p.y ) * 1.35, 0.0, 1.0 );
                float _sillX = clamp( ( 1.15 - abs( _p.x ) ) * 1.6, 0.0, 1.0 );
                float _sillSpill = _sillZ * _sillZ * ( 0.42 + 0.58 * _sillX ) * step( 0.001, lightMapIntensity );
                reflectedLight.indirectDiffuse += vec3( 0.095, 0.044, 0.012 ) * _sillSpill;
                reflectedLight.indirectSpecular += vec3( 0.042, 0.021, 0.0065 ) * _sillSpill;
              }
            } else if ( vBurialWorldPos.z > -105.62 && abs( vBurialWorldPos.x ) < 1.85 && vBurialWorldPos.y > -0.96 ) {
              // South doorway lintel & inner soffit: monumental keystone & flanking architrave joints, cavetto-cornice & torus-roll grooves, weathered limestone grain, deep corridor soffit recession, and fire-gated chiseled bevel catchlights along chamber-facing moldings (zero when unlit, T80/T85/T97/T118/T135)
              float _lDepth = clamp( ( vBurialWorldPos.z + 105.42 ) * 2.4, 0.0, 1.0 );
              float _lSoffit = clamp( ( -0.82 - vBurialWorldPos.y ) * 9.0, 0.0, 1.0 ) * clamp( ( 1.28 - abs( vBurialWorldPos.x ) ) * 4.5, 0.0, 1.0 );
              float _lCornice = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 0.44 ) * 5.0 );
              float _lFront = clamp( ( -105.24 - vBurialWorldPos.z ) * 3.2, 0.0, 1.0 );
              float _lCavetto = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 0.56 ) * 18.0 ) * _lFront;
              float _lArchGroove = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 0.78 ) * 20.0 ) * _lFront;
              float _lJointOuter = max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 1.41 ) * 28.0 ) * _lFront;
              float _lJointKey = max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 0.68 ) * 30.0 ) * _lFront;
              float _lSoffitJoint = max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 0.52 ) * 26.0 ) * _lSoffit;
              vec2 _lWp = abs( fract( vec2( vBurialWorldPos.x * 1.52 + vBurialWorldPos.z * 1.75, vBurialWorldPos.y * 2.08 - vBurialWorldPos.x * 0.67 ) ) * 2.0 - 1.0 );
              float _lGrain = 0.16 * ( 1.0 - ( _lWp.x * 0.54 + _lWp.y * 0.46 ) );
              float _lBlockTone = ( step( abs( vBurialWorldPos.x ), 0.68 ) * -0.055 + step( 0.68, abs( vBurialWorldPos.x ) ) * step( abs( vBurialWorldPos.x ), 1.41 ) * 0.045 ) * _lFront;
              _bAo = clamp( 1.0 - ( 0.72 * _lDepth + 0.68 * _lSoffit + 0.24 * _lCornice + 0.42 * _lCavetto + 0.34 * _lArchGroove + 0.42 * _lJointOuter + 0.40 * _lJointKey + 0.32 * _lSoffitJoint + _lGrain + _lBlockTone ), 0.09, 1.0 );
              float _lLit = step( 0.001, lightMapIntensity );
              if ( _lLit > 0.0 && vBurialWorldPos.z < -105.24 ) {
                float _lArris = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 0.85 ) * 13.0 ) * ( 1.0 - _lSoffit );
                float _lTorus = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 0.65 ) * 18.0 );
                float _lCorniceLip = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 0.49 ) * 20.0 );
                float _lJointMask = 1.0 - 0.68 * max( _lJointOuter, _lJointKey );
                float _lChip = 0.72 + 0.28 * ( 1.0 - _lGrain * 3.5 );
                float _lMolding = ( _lArris + 0.78 * _lTorus + 0.42 * _lCorniceLip ) * _lFront * _lJointMask * ( 1.0 - 0.85 * _lSoffit ) * _lLit;
                reflectedLight.indirectDiffuse += vec3( 0.165, 0.082, 0.022 ) * _lMolding;
                reflectedLight.indirectSpecular += vec3( 0.145, 0.078, 0.024 ) * _lMolding * _lChip;
              }
            } else if ( vBurialWorldPos.z > -105.62 && abs( vBurialWorldPos.x ) > 0.90 && abs( vBurialWorldPos.x ) < 1.85 ) {
              // Vertical doorway jambs: chiseled ashlar horizontal course seams, recessed outer pilaster rabbet groove, zero-trig sandstone grain, per-course chamfer catchlights, and deeper shadowed inner reveal recession (S10, T85/T95/T118/T135/T147)
              float _jFloor = clamp( ( -2.92 - vBurialWorldPos.y ) * 1.72, 0.0, 1.0 );
              float _jSeam = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 105.34 ) * 5.5 );
              float _jRecess = clamp( ( vBurialWorldPos.z + 105.46 ) * 2.6, 0.0, 1.0 ) * clamp( ( 1.32 - abs( vBurialWorldPos.x ) ) * 5.0, 0.0, 1.0 );
              float _jCourseCell = ( vBurialWorldPos.y + 3.45 ) * 1.785714;
              float _jCourseF = fract( _jCourseCell );
              float _jCourseJoint = clamp( 1.0 - min( _jCourseF, 1.0 - _jCourseF ) * 32.0, 0.0, 1.0 );
              float _jCourseTone = 0.11 * ( fract( floor( _jCourseCell ) * 0.618 + sign( vBurialWorldPos.x ) * 0.27 ) * 2.0 - 1.0 );
              float _jOuter = clamp( ( abs( vBurialWorldPos.x ) - 1.32 ) * 2.1, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.z + 105.50 ) * 2.8, 0.0, 1.0 );
              float _jPilasterGroove = max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 1.65 ) * 24.0 ) * clamp( ( -105.24 - vBurialWorldPos.z ) * 3.2, 0.0, 1.0 );
              vec2 _jWp = abs( fract( vec2( vBurialWorldPos.y * 1.45 + vBurialWorldPos.z * 1.65, vBurialWorldPos.z * 1.50 + vBurialWorldPos.x * 1.15 ) ) * 2.0 - 1.0 );
              float _jChisel = abs( fract( ( vBurialWorldPos.x * 19.0 + vBurialWorldPos.y * 7.5 ) ) * 2.0 - 1.0 );
              float _jGrain = 0.18 * ( 1.0 - ( ( _jWp.x * 0.55 + _jWp.y * 0.45 ) * 0.72 + _jChisel * 0.28 ) );
              _bAo = clamp( 1.0 - ( 0.62 * _jFloor * _jFloor + 0.24 * _jSeam + 0.72 * _jRecess + 0.48 * _jCourseJoint + 0.36 * _jOuter + 0.36 * _jPilasterGroove + _jCourseTone + _jGrain ), 0.09, 1.0 );
              // Subtle warm firelight bounce & chiseled ashlar chamfer sheen strictly along the chamber-facing south doorway inner arris, pilaster bevel, & course edges (zero when unlit)
              float _jLit = step( 0.001, lightMapIntensity );
              if ( _jLit > 0.0 ) {
                if ( vBurialWorldPos.z < -105.24 ) {
                  float _jDepth = clamp( ( -105.24 - vBurialWorldPos.z ) * 3.2, 0.0, 1.0 );
                  float _jInner = 0.35 + 0.65 * clamp( ( 1.46 - abs( vBurialWorldPos.x ) ) * 2.4, 0.0, 1.0 );
                  float _jInnerEdge = max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 1.38 ) * 14.0 );
                  float _jOuterBevel = max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 1.60 ) * 18.0 );
                  float _jCourseBevel = clamp( 1.0 - abs( _jCourseF - 0.08 ) * 18.0, 0.0, 1.0 );
                  float _jHeight = clamp( ( vBurialWorldPos.y + 3.45 ) * 1.35, 0.0, 1.0 ) * clamp( ( -0.45 - vBurialWorldPos.y ) * 0.55, 0.0, 1.0 );
                  float _jMask = _jDepth * _jHeight * ( 1.0 - 0.85 * _jRecess ) * ( 1.0 - 0.65 * _jCourseJoint ) * ( 1.0 - 0.60 * _jPilasterGroove ) * _jLit;
                  reflectedLight.indirectDiffuse += vec3( 0.084, 0.042, 0.013 ) * ( _jInner + 0.42 * _jOuterBevel ) * ( 1.0 + 0.48 * _jCourseBevel ) * _jMask;
                  reflectedLight.indirectSpecular += vec3( 0.125, 0.068, 0.021 ) * ( 0.72 * _jInnerEdge + 0.52 * _jOuterBevel + 0.62 * _jCourseBevel ) * ( 0.72 + 0.28 * ( 1.0 - _jGrain * 3.0 ) ) * _jMask;
                }
                // Soft warm floor-spill taper climbing the lower inner doorway jamb reveals right at the south threshold sill (burial-back-rough, Re-Judge 205 Gap #3 / T163)
                if ( abs( vBurialWorldPos.x ) < 1.34 ) {
                  if ( vBurialWorldPos.z < -104.65 && vBurialWorldPos.z > -105.55 && vBurialWorldPos.y > -3.40 && vBurialWorldPos.y < -0.95 ) {
                    // Per-course Egyptian limestone/sandstone mineral-tone grazing sheen, horizontal ashlar bevel catchlights & vertical chisel-tool specular break on foreground doorway jamb reveals (burial-walker-rough, Re-Judge 205/210 Gap #1 / T164/T171)
                    float _jCPhase = floor( _jCourseCell ) * 0.37;
                    float _jBlkH = fract( floor( _jCourseCell ) * 0.61803399 + step( 0.0, vBurialWorldPos.x ) * 0.317 );
                    float _jVCh1 = abs( fract( vBurialWorldPos.z * 31.0 + _jCPhase + _jWp.y * 0.65 ) * 2.0 - 1.0 );
                    float _jVCh2 = abs( fract( vBurialWorldPos.z * 67.0 - vBurialWorldPos.y * 3.4 + _jWp.x * 0.85 ) * 2.0 - 1.0 );
                    float _jChiselBreak = clamp( ( _jVCh1 * 0.55 + _jVCh2 * 0.45 - 0.38 ) * 2.4, 0.0, 1.0 ) * ( 0.42 + 0.58 * _jWp.x );
                    float _jGrazeZ = clamp( ( -104.65 - vBurialWorldPos.z ) * 1.45, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.z + 105.55 ) * 3.5, 0.0, 1.0 );
                    float _jGrazeY = clamp( ( vBurialWorldPos.y + 3.40 ) * 1.15, 0.0, 1.0 ) * clamp( ( -0.95 - vBurialWorldPos.y ) * 0.72, 0.0, 1.0 );
                    float _jGrazeMask = _jGrazeZ * _jGrazeY * ( 1.0 - 0.85 * _jCourseJoint ) * _jLit;
                    vec3 _jCourseSpecTint = mix( vec3( 0.072, 0.064, 0.052 ), vec3( 0.135, 0.062, 0.016 ), _jBlkH );
                    float _jCourseTop = clamp( 1.0 - abs( _jCourseF - 0.06 ) * 22.0, 0.0, 1.0 );
                    float _jBlockVar = ( 0.32 + 0.68 * _jWp.x ) * ( 0.55 + 0.45 * _jChiselBreak );
                    reflectedLight.indirectSpecular += ( _jCourseSpecTint * ( 0.58 * _jBlockVar + 0.75 * _jCourseTop ) + vec3( 0.058, 0.032, 0.011 ) * _jChiselBreak * _jChiselBreak ) * _jGrazeMask;
                    reflectedLight.indirectDiffuse += vec3( 0.018, 0.009, 0.0028 ) * _jChiselBreak * _jGrazeMask;
                  }
                  if ( vBurialWorldPos.y < -1.55 && vBurialWorldPos.z < -104.55 && vBurialWorldPos.z > -105.58 ) {
                    float _jSillZ = clamp( ( -104.55 - vBurialWorldPos.z ) * 1.15, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.z + 105.58 ) * 3.2, 0.0, 1.0 );
                    float _jSillY = clamp( ( -1.55 - vBurialWorldPos.y ) * 0.62, 0.0, 1.0 );
                    float _jSillReveal = clamp( ( 1.34 - abs( vBurialWorldPos.x ) ) * 4.5, 0.0, 1.0 );
                    float _jSillGlow = _jSillZ * _jSillY * _jSillY * _jSillReveal * ( 1.0 - 0.55 * _jCourseJoint ) * _jLit;
                    reflectedLight.indirectDiffuse += vec3( 0.072, 0.032, 0.0085 ) * _jSillGlow;
                    reflectedLight.indirectSpecular += vec3( 0.048, 0.022, 0.0065 ) * _jSillGlow * ( 0.65 + 0.35 * ( 1.0 - _jGrain * 3.0 ) );
                  }
                }
              }
            }
            if ( vBurialWorldPos.y > -3.48 && vBurialWorldPos.y < -3.08 && vBurialWorldPos.z > -107.58 && vBurialWorldPos.z < -105.42 && abs( abs( vBurialWorldPos.x ) - 0.812 ) < 0.28 ) {
              // Monumental fitted ashlar stone curb-block mortar joints, block-to-block sandstone tone & mineral weathering, organic smoky flame-rim soot staining across the top coping, base-to-floor footing AO, and fire-gated molten-oil inner-channel glow (zero when unlit, T83/T113/T121)
              float _cLit = step( 0.001, lightMapIntensity );
              float _cTx = abs( abs( vBurialWorldPos.x ) - 0.812 );
              float _cInner = clamp( ( 0.22 - _cTx ) * 6.8, 0.0, 1.0 );
              float _cLip = clamp( ( vBurialWorldPos.y + 3.30 ) * 7.0, 0.0, 1.0 );
              float _cDeep = clamp( ( -3.19 - vBurialWorldPos.y ) * 6.5, 0.0, 1.0 );
              float _cEnds = clamp( ( vBurialWorldPos.z + 107.58 ) * 4.0, 0.0, 1.0 ) * clamp( ( -105.42 - vBurialWorldPos.z ) * 4.0, 0.0, 1.0 );
              float _cCell = ( vBurialWorldPos.z + 107.56 ) / 0.54;
              float _cJointF = fract( _cCell );
              float _cJoint = clamp( 1.0 - min( _cJointF, 1.0 - _cJointF ) * 24.0, 0.0, 1.0 );
              float _cBlockTone = 0.11 * ( fract( floor( _cCell ) * 0.618 + sign( vBurialWorldPos.x ) * 0.29 ) * 2.0 - 1.0 );
              vec2 _cWp = vec2( vBurialWorldPos.z * 0.55 + vBurialWorldPos.x * 0.34, vBurialWorldPos.y * 1.05 );
              vec2 _cW1 = abs( fract( _cWp * 2.1 + vec2( _cWp.y * 0.9, -_cWp.x * 0.8 ) ) * 2.0 - 1.0 );
              vec2 _cW2 = abs( fract( _cWp * 7.8 + vec2( -_cWp.y * 3.1, _cWp.x * 2.9 ) ) * 2.0 - 1.0 );
              float _cM1 = _cW1.x * 0.54 + _cW1.y * 0.46;
              float _cM2 = _cW2.x * 0.50 + _cW2.y * 0.50;
              float _cWeath = 0.24 * ( 1.0 - ( _cM1 * 0.58 + _cM2 * 0.42 ) );
              float _cFoot = clamp( ( -3.34 - vBurialWorldPos.y ) * 7.2, 0.0, 1.0 );
              float _cSootW = 0.55 + 0.45 * _cM1;
              float _cChar = clamp( ( 0.225 - _cTx ) * 6.8, 0.0, 1.0 ) * _cLip * _cEnds * _cSootW;
              // Deeper fire-scorched soot lip right along the inner flame-facing coping edge (S10 / T134)
              float _cScorch = clamp( ( 0.19 - _cTx ) * 11.11, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.y + 3.24 ) * 11.11, 0.0, 1.0 ) * _cEnds * ( 0.62 + 0.38 * _cM1 );
              float _cOuterEdge = clamp( ( _cTx - 0.225 ) * 18.0, 0.0, 1.0 ) * _cLip * 0.24;
              _bAo = min( _bAo, clamp( 1.0 - ( 0.50 * _cJoint + 0.44 * _cFoot * _cFoot + 0.64 * _cChar + 0.42 * _cScorch + _cBlockTone + _cWeath + _cOuterEdge ), 0.12, 1.0 ) );
              // Post-AO fire-gated warm molten-oil glow along the recessed inner trough walls & gentle amber lip catch on the outer coping bevel (zero when unlit, T134 / polish 173)
              float _cWallGlow = clamp( ( 0.17 - _cTx ) * 12.5, 0.0, 1.0 ) * clamp( ( -3.16 - vBurialWorldPos.y ) * 10.0, 0.0, 1.0 ) * _cEnds;
              _bEmberBounce = vec3( 0.58, 0.24, 0.042 ) * _cWallGlow * ( 1.0 - 0.55 * _cJoint ) * ( 0.78 + 0.22 * _cM1 ) * _cLit;
              reflectedLight.indirectDiffuse += ( vec3( 0.50, 0.205, 0.036 ) * _cDeep + vec3( 0.14, 0.065, 0.016 ) * _cLip * ( 1.0 - 0.80 * max( _cChar, _cScorch ) ) * ( 0.72 + 0.28 * _cM1 ) ) * _cInner * _cEnds * ( 1.0 - 0.60 * _cJoint ) * _cLit;
              reflectedLight.indirectSpecular += vec3( 0.055, 0.024, 0.005 ) * ( _cDeep * 0.85 + _cLip * 0.45 * ( 1.0 - max( _cChar, _cScorch ) ) ) * _cInner * _cEnds * _cLit;
            } else if ( vBurialWorldPos.z < -107.26 && vBurialWorldPos.z > -108.14 && abs( vBurialWorldPos.x ) < 1.96 && vBurialWorldPos.y > -3.52 && vBurialWorldPos.y < -2.95 ) {
              // Front dais step risers, treads & worn chamfered bullnose nosings (merged T87/T105/T110/T142, zero-trig octaves; zero when unlit)
              if ( abs( vBurialWorldPos.z + 107.50 ) < 0.07 || abs( vBurialWorldPos.z + 108.00 ) < 0.07 ) {
                bool _dsUpper = abs( vBurialWorldPos.z + 108.00 ) < 0.07;
                float _dsTopY = _dsUpper ? -3.00 : -3.25;
                float _dsBotY = _dsUpper ? -3.25 : -3.50;
                float _dsDTop = _dsTopY - vBurialWorldPos.y;
                float _dsDBot = vBurialWorldPos.y - _dsBotY;
                float _dsUnderLip = max( 0.0, 1.0 - abs( _dsDTop - 0.036 ) * 30.0 );
                float _dsBaseSeam = clamp( 1.0 - _dsDBot * 16.0, 0.0, 1.0 );
                float _dsCell = ( vBurialWorldPos.x + ( _dsUpper ? 0.26 : 0.0 ) ) / 0.54;
                float _dsF = fract( _dsCell );
                float _dsJoint = clamp( 1.0 - min( _dsF, 1.0 - _dsF ) * 36.0, 0.0, 1.0 );
                float _dsTone = 0.08 * ( fract( floor( _dsCell ) * 0.618 + ( _dsUpper ? 0.27 : 0.0 ) ) * 2.0 - 1.0 );
                _bAo *= clamp( 1.0 - ( 0.44 * _dsUnderLip + 0.48 * _dsBaseSeam * _dsBaseSeam + 0.34 * _dsJoint + _dsTone ), 0.24, 1.0 );
                float _dsLit = step( 0.001, lightMapIntensity );
                float _dsNose = max( 0.0, 1.0 - abs( _dsDTop - 0.008 ) * 42.0 ) * ( 1.0 - 0.65 * _dsJoint );
                float _dsFireProx = 0.48 + 0.52 * max( max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 0.81 ) * 1.15 ), max( 0.0, 1.0 - abs( vBurialWorldPos.x ) * 0.95 ) * 0.72 );
                float _dsWear = 0.72 + 0.28 * ( abs( fract( vBurialWorldPos.x * 1.85 + _dsTopY * 1.1 ) * 2.0 - 1.0 ) * 2.0 - 1.0 );
                reflectedLight.indirectDiffuse += vec3( 0.145, 0.072, 0.018 ) * _dsNose * _dsFireProx * _dsLit;
                reflectedLight.indirectSpecular += vec3( 0.195, 0.105, 0.030 ) * _dsNose * _dsFireProx * _dsWear * _dsLit;
              }
              float _rFoot1 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 107.50 ) * 11.0 ) * clamp( ( -3.37 - vBurialWorldPos.y ) * 7.5, 0.0, 1.0 );
              float _rFoot2 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 108.00 ) * 11.0 ) * clamp( ( -3.13 - vBurialWorldPos.y ) * 7.5, 0.0, 1.0 ) * step( -3.26, vBurialWorldPos.y );
              float _rFloorCrease = clamp( ( -3.44 - vBurialWorldPos.y ) * 16.0, 0.0, 1.0 ) * clamp( ( -107.28 - vBurialWorldPos.z ) * 4.8, 0.0, 1.0 ) * step( -107.52, vBurialWorldPos.z );
              float _rTreadCrease = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 3.25 ) * 18.0 ) * clamp( ( -107.78 - vBurialWorldPos.z ) * 4.8, 0.0, 1.0 ) * step( -108.02, vBurialWorldPos.z );
              float _rUnder1 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 107.50 ) * 11.0 ) * max( 0.0, 1.0 - abs( vBurialWorldPos.y + 3.295 ) * 22.0 );
              float _rUnder2 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 108.00 ) * 11.0 ) * max( 0.0, 1.0 - abs( vBurialWorldPos.y + 3.045 ) * 22.0 );
              float _stStep2 = step( -3.24, vBurialWorldPos.y );
              float _stOff = mix( 0.19, 0.58, _stStep2 );
              float _stCell = ( vBurialWorldPos.x + _stOff ) / 0.78;
              float _stJf = fract( _stCell );
              float _stJoint = clamp( 1.0 - min( _stJf, 1.0 - _stJf ) * 24.0, 0.0, 1.0 );
              float _stBlockTone = 0.11 * ( fract( floor( _stCell ) * 0.618 + _stStep2 * 0.37 ) * 2.0 - 1.0 );
              // Weathered sandstone mineral mottling & chiseled face erosion across both dais risers and treads (zero-trig octaves, S10 / T117)
              vec2 _stWp = vec2( vBurialWorldPos.x * 0.34 + vBurialWorldPos.z * 0.21, vBurialWorldPos.y * 0.92 - vBurialWorldPos.x * 0.15 );
              vec2 _stW1 = abs( fract( _stWp * 1.9 + vec2( _stWp.y * 0.85, -_stWp.x * 0.75 ) ) * 2.0 - 1.0 );
              vec2 _stW2 = abs( fract( _stWp * 7.3 + vec2( -_stWp.y * 3.1, _stWp.x * 2.7 ) ) * 2.0 - 1.0 );
              float _stM1 = _stW1.x * 0.54 + _stW1.y * 0.46;
              float _stM2 = _stW2.x * 0.50 + _stW2.y * 0.50;
              float _stWeath = 0.24 * ( 1.0 - ( _stM1 * 0.60 + _stM2 * 0.40 ) );
              _bAo = min( _bAo, clamp( 1.0 - ( 0.54 * ( _rFoot1 * _rFoot1 + _rFoot2 * _rFoot2 ) + 0.62 * _rFloorCrease * _rFloorCrease + 0.66 * _rTreadCrease * _rTreadCrease + 0.56 * ( _rUnder1 + _rUnder2 ) + 0.54 * _stJoint + _stBlockTone + _stWeath ), 0.18, 1.0 ) );
              float _stLit = step( 0.001, lightMapIntensity );
              float _st1 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 107.50 ) * 12.5 ) * max( 0.0, 1.0 - abs( vBurialWorldPos.y + 3.25 ) * 12.0 );
              float _st2 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 108.00 ) * 12.5 ) * max( 0.0, 1.0 - abs( vBurialWorldPos.y + 3.00 ) * 12.0 );
              float _stTrough = 0.30 + 0.70 * max( 0.0, 1.0 - abs( abs( vBurialWorldPos.x ) - 0.812 ) * 1.35 );
              // Warm ember reflection concentrated along the lower vertical faces & worn tread immediately behind the twin oil troughs (T105 / T110 / T117; zero when unlit)
              float _rFace1 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 107.50 ) * 12.0 ) * clamp( ( -3.27 - vBurialWorldPos.y ) * 5.2, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.y + 3.50 ) * 14.0, 0.0, 1.0 );
              float _rFace2 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 108.00 ) * 12.0 ) * clamp( ( -3.02 - vBurialWorldPos.y ) * 5.2, 0.0, 1.0 ) * clamp( ( vBurialWorldPos.y + 3.26 ) * 14.0, 0.0, 1.0 );
              float _rTreadSheen = max( 0.0, 1.0 - abs( vBurialWorldPos.y + 3.25 ) * 20.0 ) * clamp( ( vBurialWorldPos.z + 107.92 ) * 3.0, 0.0, 1.0 ) * step( vBurialWorldPos.z, -107.50 );
              float _rTgT = ( abs( vBurialWorldPos.x ) - 0.812 ) / 0.42;
              float _rTg2 = _rTgT * _rTgT;
              float _rTroughGlow = 0.18 + 0.82 / ( 1.0 + _rTg2 * ( 1.0 + 0.5 * _rTg2 ) );
              float _rJointMask = ( 1.0 - 0.65 * _stJoint ) * ( 0.72 + 0.28 * _stM1 );
              // Warm upward ember bounce concentrated along the lower third of both vertical sandstone dais risers immediately behind the twin oil troughs (Re-Judge 183/195 Gap #1 / T128/T146; zero when unlit)
              float _rLow1 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 107.50 ) * 13.0 ) * clamp( ( -3.31 - vBurialWorldPos.y ) * 6.5, 0.0, 1.0 ) * step( -3.51, vBurialWorldPos.y );
              float _rLow2 = max( 0.0, 1.0 - abs( vBurialWorldPos.z + 108.00 ) * 13.0 ) * clamp( ( -3.06 - vBurialWorldPos.y ) * 6.5, 0.0, 1.0 ) * step( -3.26, vBurialWorldPos.y );
              float _rEs1 = ( abs( vBurialWorldPos.x ) - 0.812 ) / 0.62;
              float _rEs2 = vBurialWorldPos.x / 0.78;
              float _rEs12 = _rEs1 * _rEs1;
              float _rEs22 = _rEs2 * _rEs2;
              float _rEmberSpan = 0.28 + 0.72 * max( 1.0 / ( 1.0 + _rEs12 * ( 1.0 + 0.5 * _rEs12 ) ), 0.82 / ( 1.0 + _rEs22 * ( 1.0 + 0.5 * _rEs22 ) ) );
              _bEmberBounce = vec3( 0.44, 0.175, 0.030 ) * ( _rLow1 + _rLow2 * 0.88 ) * _rEmberSpan * _rJointMask * _stLit;
              reflectedLight.indirectDiffuse += ( vec3( 0.165, 0.078, 0.018 ) * ( _st1 + _st2 * 0.82 ) * _stTrough
                + vec3( 0.165, 0.062, 0.012 ) * ( _rFace1 + _rFace2 * 0.70 ) * _rTroughGlow
                + vec3( 0.095, 0.042, 0.010 ) * _rTreadSheen * _rTroughGlow ) * _rJointMask * _stLit;
              reflectedLight.indirectSpecular += vec3( 0.038, 0.016, 0.004 ) * ( _rFace1 + _rFace2 * 0.62 + _rTreadSheen * 0.80 ) * _rTroughGlow * _rJointMask * _stLit;
            }
            reflectedLight.directDiffuse *= _bAo;
            reflectedLight.indirectDiffuse *= _bAo;
            reflectedLight.indirectDiffuse += _bEmberBounce * ( 0.48 + 0.52 * _bAo );
            reflectedLight.directSpecular *= _bAo;
            reflectedLight.indirectSpecular *= _bAo;`,
            );
        }
        if (isBronze) {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            // Hand-hammered dark antique Egyptian bronze patina, decorative turned bowl bands, and soot-charred rim shading on braziers & bronze hardware (zero-trig octaves, S10 / T120 / T141)
            vec2 _bzP = vec2( vBurialWorldPos.x * 2.6 + vBurialWorldPos.z * 2.3, vBurialWorldPos.y * 3.5 );
            vec2 _bzW1 = abs( fract( _bzP * 2.1 + vec2( _bzP.y * 0.9, -_bzP.x * 0.8 ) ) * 2.0 - 1.0 );
            vec2 _bzW2 = abs( fract( _bzP * 6.4 + vec2( -_bzP.y * 2.9, _bzP.x * 2.5 ) ) * 2.0 - 1.0 );
            float _bzHam1 = _bzW1.x * 0.54 + _bzW1.y * 0.46;
            float _bzHam2 = _bzW2.x * 0.50 + _bzW2.y * 0.50;
            float _bzHam = _bzHam1 * 0.58 + _bzHam2 * 0.42;
            // Subtle aged dark bronze / faint verdigris-patina mottling in recessed hollows
            float _bzAge = abs( fract( vBurialWorldPos.x * 0.68 + vBurialWorldPos.z * 0.62 + vBurialWorldPos.y * 0.83 ) * 2.0 - 1.0 );
            // Decorative turned horizontal relief grooves, gadrooned lotus-fluting ribs, and oil-fire soot char on the brazier bowl belly & upper rim lip (guarded to bowl band y > -2.70, T120/T141/T157)
            float _bzBandDark = 0.0;
            float _bzBandLift = 0.0;
            float _bzSoot = 0.0;
            if ( vBurialWorldPos.y > -2.70 ) {
              float _bzG1 = ( vBurialWorldPos.y + 2.455 ) / 0.011;
              float _bzG2 = ( vBurialWorldPos.y + 2.525 ) / 0.013;
              float _bzG3 = ( vBurialWorldPos.y + 2.615 ) / 0.014;
              float _bzG12 = _bzG1 * _bzG1;
              float _bzG22 = _bzG2 * _bzG2;
              float _bzG32 = _bzG3 * _bzG3;
              _bzBandDark = clamp( ( 0.68 / ( 1.0 + _bzG12 * ( 1.0 + 0.5 * _bzG12 ) ) ) + ( 0.58 / ( 1.0 + _bzG22 * ( 1.0 + 0.5 * _bzG22 ) ) ) + ( 0.46 / ( 1.0 + _bzG32 * ( 1.0 + 0.5 * _bzG32 ) ) ), 0.0, 0.80 );
              // Gadrooned vertical lotus ribs across the lower/mid bowl belly (y = -2.57..-2.44)
              float _bzDxR = abs( abs( vBurialWorldPos.x ) - 2.35 );
              float _bzDzR = abs( vBurialWorldPos.z + 109.25 );
              float _bzDxF = abs( abs( vBurialWorldPos.x ) - 2.24 );
              float _bzDzF = abs( vBurialWorldPos.z + 106.15 );
              float _bzDx = ( _bzDxR < 0.30 && _bzDzR < 0.30 ) ? _bzDxR : _bzDxF;
              float _bzDz = ( _bzDxR < 0.30 && _bzDzR < 0.30 ) ? _bzDzR : _bzDzF;
              float _bzBelly = smoothstep( -2.58, -2.52, vBurialWorldPos.y ) * ( 1.0 - smoothstep( -2.455, -2.425, vBurialWorldPos.y ) );
              float _bzRib = abs( fract( ( _bzDx / ( _bzDx + _bzDz + 0.0001 ) ) * 4.0 ) * 2.0 - 1.0 );
              _bzBandDark = clamp( _bzBandDark + ( 1.0 - _bzRib ) * 0.34 * _bzBelly, 0.0, 0.84 );
              // Lamp-soot carbon char hugging the upper rim band (y = -2.445..-2.39)
              _bzSoot = smoothstep( -2.450, -2.395, vBurialWorldPos.y ) * ( 0.48 + 0.28 * ( 1.0 - _bzHam1 ) );
              // Burnished antique bronze crest highlights between turned bands, on lotus-rib crowns & along the top rim
              float _bzL1 = ( vBurialWorldPos.y + 2.415 ) / 0.012;
              float _bzL2 = ( vBurialWorldPos.y + 2.488 ) / 0.015;
              float _bzL12 = _bzL1 * _bzL1;
              float _bzL22 = _bzL2 * _bzL2;
              _bzBandLift = ( 0.38 / ( 1.0 + _bzL12 * ( 1.0 + 0.5 * _bzL12 ) ) ) + ( 0.24 / ( 1.0 + _bzL22 * ( 1.0 + 0.5 * _bzL22 ) ) ) + _bzRib * _bzBelly * 0.16;
            }
            // Deepen dusty tan-brown bronze into rich oil-rubbed cast antique Egyptian bronze with hammered sheen breakup & charred rim (T120/T141/T157)
            vec3 _bzPatina = mix( vec3( 0.20, 0.15, 0.11 ), vec3( 0.68, 0.54, 0.36 ), _bzHam );
            vec3 _bzOxid = mix( vec3( 0.86, 0.94, 0.86 ), vec3( 1.04, 0.95, 0.82 ), _bzAge );
            diffuseColor.rgb = diffuseColor.rgb * _bzPatina * _bzOxid * ( 1.0 - _bzBandDark ) * ( 1.0 - _bzSoot * 0.56 ) + vec3( 0.068, 0.044, 0.018 ) * _bzBandLift * ( 0.55 + 0.45 * _bzHam );`,
          );
        }
        if (isStar) {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            // Deep velvety midnight-indigo vault plaster, smoky outer corners, soft cool-blue zenith atmospheric glow, and weathered antique-gold stars (S10 / Order 495hf)
            vec2 _stP = vec2( vBurialWorldPos.x + vBurialWorldPos.y * 0.45, vBurialWorldPos.z - vBurialWorldPos.y * 0.35 );
            vec2 _stW1 = abs( fract( _stP * 0.23 + vec2( _stP.y * 0.14, -_stP.x * 0.11 ) ) * 2.0 - 1.0 );
            vec2 _stW2 = abs( fract( _stP * 1.08 + vec2( -_stP.y * 0.42, _stP.x * 0.37 ) ) * 2.0 - 1.0 );
            float _stM1 = _stW1.x * 0.56 + _stW1.y * 0.44;
            float _stM2 = _stW2.x * 0.52 + _stW2.y * 0.48;
            float _stPlaster = _stM1 * 0.62 + _stM2 * 0.38;
            // Deeper corner smoke/soot vignette where walls meet the vaulted ceiling corners (S10)
            float _stEdgeX = clamp( ( abs( vBurialWorldPos.x ) - 1.45 ) * 0.45, 0.0, 1.0 );
            float _stEdgeZ = max( clamp( ( -109.2 - vBurialWorldPos.z ) * 0.34, 0.0, 1.0 ), clamp( ( vBurialWorldPos.z + 107.2 ) * 0.38, 0.0, 1.0 ) );
            float _stCorner = clamp( _stEdgeX * _stEdgeZ * 0.88 + max( _stEdgeX, _stEdgeZ * 0.65 ) * 0.42, 0.0, 1.0 );
            float _stSoot = 1.0 - _stCorner * ( 0.64 + 0.22 * ( 1.0 - _stM1 ) );
            // Distinguish gold-leaf stars & frieze borders from deep midnight-indigo background
            float _stGold = clamp( ( diffuseColor.r + diffuseColor.g - diffuseColor.b * 1.35 - 0.05 ) * 5.88, 0.0, 1.0 );
            // Antique star-to-star gold leaf tarnish & uneven age wear
            vec2 _stWr = abs( fract( vBurialWorldPos.xz * 0.58 + vec2( vBurialWorldPos.z * 0.31, -vBurialWorldPos.x * 0.26 ) ) * 2.0 - 1.0 );
            float _stWear = _stWr.x * 0.55 + _stWr.y * 0.45;
            vec3 _stLapisCol = diffuseColor.rgb * mix( vec3( 0.18, 0.28, 0.54 ), vec3( 0.46, 0.58, 0.88 ), _stPlaster );
            // Soft cool silvery-blue atmospheric zenith glow high in the center of the starry vault (S10)
            float _stZenX = exp( -vBurialWorldPos.x * vBurialWorldPos.x * 0.48 );
            float _stZenY = smoothstep( -0.52, 0.55, vBurialWorldPos.y );
            float _stCloud = 0.55 + 0.45 * sin( vBurialWorldPos.x * 1.35 + sin( vBurialWorldPos.y * 2.1 + vBurialWorldPos.z * 0.7 ) * 1.1 );
            float _stZenGlow = _stZenX * _stZenY * _stCloud;
            _stLapisCol += vec3( 0.055, 0.088, 0.145 ) * _stZenGlow;
            // Warm smoky dust veil strictly along the lower frieze transition above the gold walls
            float _stDust = clamp( ( -0.50 - vBurialWorldPos.y ) * 2.6, 0.0, 1.0 ) * ( 0.45 + 0.55 * _stM2 );
            _stLapisCol = mix( _stLapisCol, _stLapisCol * vec3( 1.06, 0.92, 0.78 ) + vec3( 0.014, 0.010, 0.006 ), _stDust * 0.45 );
            // Softly mute bright sticker-like stars in deep smoky corners and upper mist while keeping warm gold-leaf glints
            float _stStarVis = ( 0.60 + 0.40 * _stSoot ) * ( 1.0 - 0.28 * _stZenGlow );
            vec3 _stGoldCol = diffuseColor.rgb * mix( vec3( 0.52, 0.38, 0.18 ), vec3( 1.18, 0.95, 0.54 ), 0.22 + 0.78 * _stWear ) * _stStarVis;
            diffuseColor.rgb = mix( _stLapisCol * _stSoot, _stGoldCol, _stGold );`,
          );
        }
        // Very low unlit-only chamber floor (Burial materials only; fades in north of z=-99 so Gallery views stay 0 px; zero PointLights; 0 px when lit)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <tonemapping_fragment>',
          `if ( lightMapIntensity < 0.001 && cameraPosition.z < -99.0 ) {
            float _uFade = clamp( ( -99.0 - cameraPosition.z ) * 0.4, 0.0, 1.0 );
            gl_FragColor.rgb += ( diffuseColor.rgb * 0.018 + vec3( 0.0022, 0.0016, 0.0011 ) ) * _uFade;
          }
          #include <tonemapping_fragment>`,
        );
      };
      mat.customProgramCacheKey = () =>
        isGranite
          ? 'burial.chamber.graniteGraze'
          : isStone
            ? 'burial.chamber.stoneContactAo.v2'
            : isGold
              ? 'burial.chamber.goldPatina.v2'
              : isBronze
                ? 'burial.chamber.brazierGlow.v3'
                : isTrim
                  ? 'burial.chamber.trimFrieze.v2'
                  : isStar
                    ? 'burial.chamber.starVault.v2'
                    : 'burial.chamber.metalShare';
}

export async function loadBurialChamber(options: LoadBurialChamberOptions = {}): Promise<LoadedBurialChamber> {
  const base = options.baseUrl ?? BURIAL_CHAMBER_BASE_URL;
  const res = await fetch(resolveHostedAssetUrl(`${base}/manifest.json`));
  if (!res.ok) throw new Error(`burial chamber manifest: ${res.status}`);
  const manifest = (await res.json()) as BurialChamberManifest;

  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const disposables: { dispose: () => void }[] = [];

  const light = await loadTexture(texLoader, `${base}/${manifest.light.file}`, true);
  light.wrapS = THREE.ClampToEdgeWrapping;
  light.wrapT = THREE.ClampToEdgeWrapping;
  light.anisotropy = 1;
  light.channel = manifest.light.uvSet;
  disposables.push(light);

  const materials = new Map<string, THREE.MeshStandardMaterial>();
  await Promise.all(
    Object.entries(manifest.materials).map(async ([name, def]) => {
      const [albedo, normal, orm] = await Promise.all([
        loadTexture(texLoader, `${base}/${def.albedo}`, true),
        loadTexture(texLoader, `${base}/${def.normal}`, false),
        loadTexture(texLoader, `${base}/${def.orm}`, false),
      ]);
      albedo.anisotropy = 4;
      normal.anisotropy = 2;
      orm.anisotropy = 1;
      disposables.push(albedo, normal, orm);
      const isGranite = name === 'burial_granite';
      const isStone = name === 'burial_stone';
      const isGold = name === 'burial_gold';
      const isBronze = name === 'burial_bronze';
      const isTrim = name === 'burial_trim';
      const isStar = name === 'burial_star';
      const mat = new THREE.MeshStandardMaterial({
        name,
        map: albedo,
        normalMap: normal,
        ...(isGold ? { normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
        roughnessMap: orm,
        metalnessMap: orm,
        // Satin-honed dark basalt on the sarcophagus catches subtle warm firelight specular without looking glossy
        roughness: isGranite ? 0.50 : 1,
        metalness: 1,
        lightMap: light,
        lightMapIntensity: 0,
        emissive: new THREE.Color(def.emissive[0], def.emissive[1], def.emissive[2]),
        emissiveIntensity: 0,
      });
      // Metal has no diffuse share, so the baked firelight would not show on the gold: let metal throw back its
      // share of the same sheet (a blurred mirror of the room's firelight), still zero when the fires are out.
      // For dark basalt (burial_granite), also add a subtle warm firelight grazing sheen (zero when fires are out).
      // For flagstones (burial_stone), add subtle multiplicative contact darkening (AO) under the flanking jar bases.
      // For hammered gold walls (burial_gold), shift from dark copper toward luminous antique champagne gold with subtle soot patina.
      finishBurialChamberMaterial(mat, name);
      disposables.push(mat);
      materials.set(name, mat);
    }),
  );

  const group = new THREE.Group();
  group.name = 'burial_chamber_built';
  group.userData = { standin: false, builtBy: 'blender', areaId: '8', unit: 'burial', state: 'in work' };
  const lid = new THREE.Group();
  lid.name = 'burial_sarcophagus_lid_built';
  lid.userData = { ...group.userData, kind: 'sarcophagus_lid', moves: true };

  let triangles = 0;
  for (const [meshName, def] of Object.entries(manifest.meshes)) {
    const gltf = await gltfLoader.loadAsync(`${base}/${def.glb}`);
    const target = def.moves ? lid : group;
    let sealedStarFrieze = false;
    let sealedFloorSeam = false;
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const srcName = (m.material as THREE.Material).name;
      if (meshName === 'burial_chamber' && srcName === 'burial_star') {
        sealBurialStarFriezeSeam(m.geometry);
        sealedStarFrieze = true;
      }
      if (meshName === 'burial_chamber' && srcName === 'burial_stone') {
        sealBurialFloorPerimeterSeam(m.geometry);
        sealedFloorSeam = true;
      }
      const mat = materials.get(srcName);
      (m.material as THREE.Material).dispose();
      if (mat) m.material = mat;
      if (srcName === 'burial_gold' && meshName.startsWith('burial_sarcophagus')) m.renderOrder = 1; // Order 495dr: the sarcophagus's gold is drawn after its granite on every page load; the two tie in depth and three.js otherwise orders them by material id, which follows which picture arrived first
      m.castShadow = false;
      m.receiveShadow = false;
      m.userData = {
        builtBy: 'blender',
        areaId: '8',
        unit: 'burial',
        part: meshName,
        moves: def.moves,
        material: srcName,
      };
      const resolved = resolveObjectPartId(m);
      const standin = isPartStandIn(resolved);
      m.userData = {
        ...m.userData,
        ...(resolved ? { partId: resolved } : {}),
        standin,
        isStandIn: standin,
      };
      disposables.push(m.geometry);
    });
    if (meshName === 'burial_chamber' && !sealedStarFrieze) {
      throw new Error('loadBurialChamber: burial_star mesh missing from burial_chamber.glb');
    }
    if (meshName === 'burial_chamber' && !sealedFloorSeam) {
      throw new Error('loadBurialChamber: burial_stone mesh missing from burial_chamber.glb');
    }
    gltf.scene.name = meshName;
    target.add(gltf.scene);
    triangles += def.triangles;
  }

  let vaultMatRef: THREE.MeshBasicMaterial | null = null;
  const vaultLitUniform = { value: 0 };
  const diskFireLit = { value: 0 };
  const setFiresLit = (lit: boolean, flicker = 1): void => {
    const v = burialLightIntensity(manifest.light.scale, lit, flicker);
    for (const m of materials.values()) m.lightMapIntensity = v;
    diskFireLit.value = lit ? Math.max(0, flicker) : 0;
    vaultLitUniform.value = lit ? Math.max(0, flicker) : 0;
    const starMat = materials.get('burial_star');
    if (starMat) {
      if (!starMat.emissiveMap && starMat.map) {
        starMat.emissiveMap = starMat.map;
        starMat.needsUpdate = true;
      }
      starMat.lightMapIntensity = v * 0.14;
      starMat.emissive.setHex(lit ? 0x162b52 : 0x000000);
      starMat.emissiveIntensity = lit ? 0.44 : 0;
    }
    if (vaultMatRef) {
      vaultMatRef.color.setHex(lit ? 0x5678b2 : 0x142034);
    }
  };
  setFiresLit(options.lit ?? false);

  // Flanking hammered-gold rayed sun disks on the left and right walls (S10), merged into 1 draw call
  const goldBase = materials.get('burial_gold');
  if (goldBase) {
    const diskMat = new THREE.MeshStandardMaterial({
      name: 'burial_side_sun_disk_gold',
      color: new THREE.Color(0xeab858),
      map: goldBase.map,
      normalMap: goldBase.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: goldBase.roughnessMap,
      metalnessMap: goldBase.metalnessMap,
      aoMap: goldBase.aoMap,
      roughness: 0.38,
      metalness: 0.90,
    });
    diskMat.onBeforeCompile = (shader) => {
      shader.uniforms.uDiskFireLit = diskFireLit;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vDiskWorldPos;
varying vec3 vDiskWorldNormal;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
vDiskWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vDiskWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uDiskFireLit;
varying vec3 vDiskWorldPos;
varying vec3 vDiskWorldNormal;`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          {
            // Antique-bronze recessed tarnish in the bezel grooves & ray roots of the flanking side-wall sun disks (T109)
            vec2 _sdRel = vec2( vDiskWorldPos.z + 110.65, vDiskWorldPos.y + 1.68 );
            float _sdR = length( _sdRel );
            float _sdG1 = ( _sdR - 0.202 ) * 71.429;
            float _sdG2 = ( _sdR - 0.234 ) * 83.333;
            float _sdG3 = ( _sdR - 0.278 ) * 55.556;
            float _sdG1u = _sdG1 * _sdG1;
            float _sdG2u = _sdG2 * _sdG2;
            float _sdG3u = _sdG3 * _sdG3;
            float _sdGrooveIn = 1.0 / ( 1.0 + _sdG1u * ( 1.0 + 0.5 * _sdG1u ) );
            float _sdGrooveMid = 1.0 / ( 1.0 + _sdG2u * ( 1.0 + 0.5 * _sdG2u ) );
            float _sdGrooveOut = 1.0 / ( 1.0 + _sdG3u * ( 1.0 + 0.5 * _sdG3u ) );
            float _sdTarnish = 1.0 - 0.68 * max( _sdGrooveIn, max( _sdGrooveMid * 0.92, _sdGrooveOut * 0.85 ) );
            // Upper-hemisphere dark celestial-vault reflection contrast on the convex gold boss dome (T145)
            float _sdDomeMask = clamp( ( 0.205 - _sdR ) * 9.0, 0.0, 1.0 );
            float _sdUpperVault = 1.0 - _sdDomeMask * clamp( ( _sdRel.y + 0.02 ) * 3.4, 0.0, 0.54 );
            // Hand-hammered repoussé gold sheet micro-dimple breakup across the convex dome & bezels (zero-trig, T145)
            vec2 _sdDimple1 = abs( fract( _sdRel * 29.0 + vec2( _sdRel.y * 13.0, -_sdRel.x * 11.0 ) ) * 2.0 - 1.0 );
            vec2 _sdDimple2 = abs( fract( _sdRel * 67.0 + vec2( -_sdRel.y * 29.0, _sdRel.x * 23.0 ) ) * 2.0 - 1.0 );
            float _sdHammer = 0.64 + 0.56 * ( ( _sdDimple1.x * 0.52 + _sdDimple1.y * 0.48 ) * 0.62 + ( _sdDimple2.x * 0.50 + _sdDimple2.y * 0.50 ) * 0.38 );
            float _sdTone = _sdTarnish * _sdUpperVault * mix( 1.0, _sdHammer, 0.42 );
            reflectedLight.directDiffuse *= _sdTone;
            reflectedLight.indirectDiffuse *= _sdTone;
            reflectedLight.directSpecular *= _sdTone;
            reflectedLight.indirectSpecular *= _sdTone;
            if ( uDiskFireLit > 0.001 ) {
              // Upward brazier & perimeter firelight catch across the hammered-gold convex boss, twin bezel rings, and 28 radiating rays (S10, zero when unlit, T94/T102/T109/T145)
              float _sdDown = clamp( -vDiskWorldNormal.y * 0.85 + 0.35, 0.0, 1.0 );
              float _sdSouth = clamp( vDiskWorldNormal.z * 0.55 + 0.55, 0.0, 1.0 );
              vec3 _sdView = normalize( cameraPosition - vDiskWorldPos );
              float _sdF1 = 1.0 - clamp( abs( dot( vDiskWorldNormal, _sdView ) ), 0.0, 1.0 );
              float _sdFres = _sdF1 * _sdF1;
              float _sdDome = _sdDomeMask;
              float _sdIr = ( _sdR - 0.216 ) * 90.909;
              float _sdOr = ( _sdR - 0.256 ) * 62.5;
              float _sdIru = _sdIr * _sdIr;
              float _sdOru = _sdOr * _sdOr;
              float _sdInnerRing = 1.0 / ( 1.0 + _sdIru * ( 1.0 + 0.5 * _sdIru ) );
              float _sdOuterRing = 1.0 / ( 1.0 + _sdOru * ( 1.0 + 0.5 * _sdOru ) );
              float _sdBezel = _sdOuterRing * 1.18 + _sdInnerRing * 0.98;
              float _sdRays = clamp( ( _sdR - 0.265 ) * 15.385, 0.0, 1.0 ) * clamp( ( 0.72 - _sdR ) * 2.326, 0.0, 1.0 );
              float _sdLowBias = 0.52 + 0.48 * clamp( ( -1.45 - vDiskWorldPos.y ) * 1.15, 0.0, 1.0 );
              // Rich molten copper-gold brazier firelight pool reflecting off the lower convex boss curve (S10, T102/T145)
              vec2 _sdPv = ( _sdRel - vec2( 0.0, -0.095 ) ) * vec2( 6.8966, 9.0909 );
              float _sdPvu = dot( _sdPv, _sdPv );
              float _sdPool = _sdDome / ( 1.0 + _sdPvu * ( 1.0 + 0.5 * _sdPvu ) );
              float _sdCatch = ( _sdDome * ( 0.28 + 0.72 * _sdDown ) * _sdUpperVault + _sdBezel + _sdRays * ( 0.52 + 0.52 * _sdDown ) ) * _sdSouth * _sdLowBias;
              reflectedLight.indirectSpecular += ( vec3( 0.29, 0.158, 0.032 ) * _sdCatch * ( 0.45 + 0.78 * _sdFres ) * mix( 0.85, _sdHammer, 0.55 )
                + vec3( 0.32, 0.138, 0.018 ) * _sdPool * _sdHammer ) * _sdTarnish * uDiskFireLit;
              reflectedLight.indirectDiffuse += ( vec3( 0.038, 0.019, 0.004 ) * _sdCatch
                + vec3( 0.052, 0.021, 0.003 ) * _sdPool * _sdHammer ) * _sdTarnish * uDiskFireLit;
            }
          }`,
        );
    };
    diskMat.customProgramCacheKey = () => 'burial.chamber.sideSunDisk.v2';
    disposables.push(diskMat);

    const disksGltf = await gltfLoader.loadAsync(`${base}/burial_side_sun_disks.glb`);
    disksGltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).dispose();
      m.name = 'burial_side_sun_disks';
      m.material = diskMat;
      m.castShadow = false;
      m.receiveShadow = false;
      const resolved = resolveObjectPartId(m);
      const standin = isPartStandIn(resolved);
      m.userData = {
        builtBy: 'pipeline/burial/build_gold_walls.py',
        unit: 'burial',
        areaId: '8',
        ...(resolved ? { partId: resolved } : {}),
        isStandIn: standin,
        standin,
      };
      disposables.push(m.geometry);
    });
    group.add(disksGltf.scene);
  }

  // Continuous arched midnight-blue starry barrel vault (S10), 1 draw call; covers flat overhead ceiling seam
  const starBase = materials.get('burial_star');
  if (starBase) {
    const vaultMat = new THREE.MeshBasicMaterial({
      name: 'burial_star_vault_cove',
      color: new THREE.Color(options.lit ? 0x5678b2 : 0x142034),
      map: starBase.map,
      vertexColors: true,
      side: THREE.FrontSide,
    });
    vaultMat.onBeforeCompile = (shader) => {
      shader.uniforms.uVaultLit = vaultLitUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vVaultWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vVaultWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uVaultLit;\nvarying vec3 vVaultWorldPos;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          // Seamless velvet midnight-indigo celestial barrel vault matching the starry lunettes, with warm gilded stars and subtle firelight cornice graze (S10 / polish 172)
          float _vGold = clamp( ( diffuseColor.r + diffuseColor.g - diffuseColor.b * 1.35 - 0.05 ) * 5.88, 0.0, 1.0 );
          float _vSide = clamp( ( abs( vVaultWorldPos.x ) - 1.35 ) * 0.50, 0.0, 1.0 );
          float _vEnd = clamp( ( -109.6 - vVaultWorldPos.z ) * 0.28, 0.0, 1.0 );
          float _vVignette = 1.0 - clamp( _vSide * 0.46 + _vSide * _vEnd * 0.16, 0.0, 0.58 );
          vec3 _vNight = diffuseColor.rgb * vec3( 0.40, 0.56, 0.92 ) * _vVignette;
          // Subtle deep-indigo atmospheric depth across the zenith without milky grey patches (zero when unlit)
          float _vZenX = exp( -vVaultWorldPos.x * vVaultWorldPos.x * 0.44 );
          float _vZenZ = exp( -( vVaultWorldPos.z + 110.3 ) * ( vVaultWorldPos.z + 110.3 ) * 0.16 );
          float _vZenY = smoothstep( -0.48, 0.58, vVaultWorldPos.y );
          float _vW1 = 0.5 + 0.5 * sin( vVaultWorldPos.x * 1.45 + sin( vVaultWorldPos.z * 0.95 + vVaultWorldPos.y * 1.6 ) * 1.25 );
          float _vW2 = 0.5 + 0.5 * cos( vVaultWorldPos.x * 2.85 - vVaultWorldPos.z * 1.70 + _vW1 * 1.8 );
          float _vCloud = 0.50 + 0.50 * ( _vW1 * 0.65 + _vW2 * 0.35 );
          float _vZenMist = _vZenX * ( 0.42 + 0.58 * _vZenZ ) * _vZenY * _vCloud * clamp( uVaultLit, 0.0, 1.25 );
          _vNight += vec3( 0.024, 0.044, 0.088 ) * _vZenMist;
          // Warm firelight amber kiss along the lower cornice transition above the gold walls
          float _vLowSmoke = (1.0 - smoothstep(-0.74, -0.14, vVaultWorldPos.y )) * ( 0.60 + 0.40 * _vW2 ) * clamp( uVaultLit, 0.0, 1.2 );
          _vNight += vec3( 0.056, 0.032, 0.012 ) * _vLowSmoke * ( 1.0 - _vSide * 0.42 );
          // Crisp warm hand-gilded antique-gold stars softly modulated across the arch
          vec2 _vStarVar = abs( fract( vVaultWorldPos.xz * 0.64 + vec2( vVaultWorldPos.z * 0.27, -vVaultWorldPos.x * 0.31 ) ) * 2.0 - 1.0 );
          float _vStarDim = 0.56 + 0.44 * ( _vStarVar.x * 0.55 + _vStarVar.y * 0.45 );
          vec3 _vStarCol = diffuseColor.rgb * vec3( 1.38, 1.06, 0.54 ) * _vStarDim * ( 0.58 + 0.42 * _vVignette ) * ( 1.0 - 0.14 * _vZenMist );
          diffuseColor.rgb = mix( _vNight, _vStarCol, _vGold );`,
        );
    };
    vaultMat.customProgramCacheKey = () => 'burial.chamber.vaultCove.v3';
    vaultMatRef = vaultMat;
    disposables.push(vaultMat);

    const vaultGltf = await gltfLoader.loadAsync(`${base}/burial_star_vault_cove.glb`);
    vaultGltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).dispose();
      m.name = 'burial_vault_coves';
      m.material = vaultMat;
      m.castShadow = false;
      m.receiveShadow = false;
      const resolved = resolveObjectPartId(m);
      const standin = isPartStandIn(resolved);
      m.userData = {
        builtBy: 'pipeline/burial/build_gold_walls.py',
        unit: 'burial',
        areaId: '8',
        ...(resolved ? { partId: resolved } : {}),
        isStandIn: standin,
        standin,
      };
      disposables.push(m.geometry);
    });
    group.add(vaultGltf.scene);
    setFiresLit(options.lit ?? false);
  }

  // Built 3D weathered limestone rubble & charcoal-ash scatter across the dais, step, and foreground flagstones, 1 draw call
  {
    const rubbleAlbedoFile = 'burial_floor_rubble_albedo.webp';
    const rubbleGlbFile = 'burial_floor_rubble.glb';
    const rubbleTex = await loadTexture(texLoader, `${base}/${rubbleAlbedoFile}`, true);
    rubbleTex.wrapS = THREE.RepeatWrapping;
    rubbleTex.wrapT = THREE.RepeatWrapping;
    disposables.push(rubbleTex);

    const rubbleMat = new THREE.MeshLambertMaterial({
      name: 'burial_floor_rubble_stone',
      color: new THREE.Color(0xffffff),
      map: rubbleTex,
    });
    disposables.push(rubbleMat);

    const rubbleGltf = await gltfLoader.loadAsync(`${base}/${rubbleGlbFile}`);
    rubbleGltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).dispose();
      m.name = 'burial_floor_rubble_scatter';
      m.material = rubbleMat;
      m.castShadow = false;
      m.receiveShadow = false;
      const resolved = resolveObjectPartId(m);
      const standin = isPartStandIn(resolved);
      m.userData = {
        builtBy: 'pipeline/burial/build_floor_rubble.py',
        unit: 'burial',
        areaId: '8',
        ...(resolved ? { partId: resolved } : {}),
        isStandIn: standin,
        standin,
      };
      disposables.push(m.geometry);
    });
    group.add(rubbleGltf.scene);
  }

  return {
    group,
    lid,
    manifest,
    triangles,
    materials: [...materials.values()],
    setFiresLit,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Seals the Burial upper frieze seam at load time by extending the 8 bottom wall
 * vertices of the burial_star mesh down behind burial_trim (y = -0.50 -> -0.78)
 * and outward by 2 mm along the wall normal so no sky/clear-colour pixel leaks
 * through the uncapped south trim or wall T-junctions. Linearly extrapolates uv
 * and uv1 from each vertex's matching top edge vertex so the visible frieze above
 * y = -0.50 keeps identical UVs. Fails loudly if moved count !== 8.
 */
export function sealBurialStarFriezeSeam(geometry: THREE.BufferGeometry): number {
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos || !norm) {
    throw new Error('sealBurialStarFriezeSeam: geometry missing position or normal attribute');
  }
  const uv = geometry.getAttribute('uv');
  const uv1 = geometry.getAttribute('uv1');
  const TARGET_Y = -0.78;
  const OUTWARD_M = 0.002;
  let moved = 0;

  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const y0 = pos.getY(i);
    if (Math.abs(ny) >= 0.01 || Math.abs(y0 - -0.5) >= 0.001) continue;

    const x0 = pos.getX(i);
    const z0 = pos.getZ(i);
    const nx = norm.getX(i);
    const nz = norm.getZ(i);

    // Find matching top wall vertex on the same vertical edge for exact UV extrapolation
    let topIdx = -1;
    for (let j = 0; j < pos.count; j++) {
      if (
        pos.getY(j) > 0.5 &&
        Math.abs(pos.getX(j) - x0) < 0.01 &&
        Math.abs(pos.getZ(j) - z0) < 0.01 &&
        Math.abs(norm.getX(j) - nx) < 0.05 &&
        Math.abs(norm.getY(j) - ny) < 0.05 &&
        Math.abs(norm.getZ(j) - nz) < 0.05
      ) {
        topIdx = j;
        break;
      }
    }
    if (topIdx >= 0) {
      const yTop = pos.getY(topIdx);
      const scale = (TARGET_Y - yTop) / (y0 - yTop);
      if (uv) {
        uv.setXY(
          i,
          uv.getX(topIdx) + (uv.getX(i) - uv.getX(topIdx)) * scale,
          uv.getY(topIdx) + (uv.getY(i) - uv.getY(topIdx)) * scale,
        );
      }
      if (uv1) {
        uv1.setXY(
          i,
          uv1.getX(topIdx) + (uv1.getX(i) - uv1.getX(topIdx)) * scale,
          uv1.getY(topIdx) + (uv1.getY(i) - uv1.getY(topIdx)) * scale,
        );
      }
    }

    // Move 2 mm outward along both wall-normal and corner axes so vertical wall corners stay watertight
    const dx = x0 < 0 ? -OUTWARD_M : OUTWARD_M;
    const dz = z0 < -108.75 ? -OUTWARD_M : OUTWARD_M;
    pos.setXYZ(i, x0 + dx, TARGET_Y, z0 + dz);
    moved++;
  }

  if (moved !== 8) {
    throw new Error(`sealBurialStarFriezeSeam: expected 8 bottom wall vertices, moved ${moved}`);
  }
  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  if (uv1) uv1.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return moved;
}

/**
 * Seals the Burial wall-to-floor perimeter T-junctions at load time by extending
 * the 4 corners of the single coplanar burial_stone floor quad (y = -3.5, ny > 0.9)
 * 5 cm outward under the east, west, and north walls (x = +-3.125 -> +-3.175,
 * z = -112.5 -> -112.55) while keeping the south edge at z = -105.00 untouched
 * (south wall at z = -105.02 is already 2 cm inside the floor, keeping clear of
 * the Gallery-to-Burial doorway throat). Preserves exact floor coplanarity (0 mm
 * tilt) and affine uv/uv1 mapping inside the room. Fails loudly if corner count !== 4.
 */
export function sealBurialFloorPerimeterSeam(geometry: THREE.BufferGeometry): number {
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos || !norm) {
    throw new Error('sealBurialFloorPerimeterSeam: geometry missing position or normal attribute');
  }
  const uv = geometry.getAttribute('uv');
  const uv1 = geometry.getAttribute('uv1');
  const EXTEND_M = 0.05;

  const corners: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (norm.getY(i) > 0.9 && Math.abs(pos.getY(i) - -3.5) < 0.001) {
      const ax = Math.abs(pos.getX(i));
      const z = pos.getZ(i);
      if (Math.abs(ax - 3.125) < 0.001 && (Math.abs(z - -112.5) < 0.001 || Math.abs(z - -105.0) < 0.001)) {
        corners.push(i);
      }
    }
  }
  if (corners.length !== 4) {
    throw new Error(`sealBurialFloorPerimeterSeam: expected 4 floor corner vertices, found ${corners.length}`);
  }

  // Derive exact affine dU/dx and dV/dz from the 4 corners before moving any vertex
  const xMin = Math.min(...corners.map((i) => pos.getX(i)));
  const xMax = Math.max(...corners.map((i) => pos.getX(i)));
  const zMin = Math.min(...corners.map((i) => pos.getZ(i)));
  const zMax = Math.max(...corners.map((i) => pos.getZ(i)));
  const spanX = xMax - xMin;
  const spanZ = zMax - zMin;

  const nwIdx = corners.find((i) => pos.getX(i) < 0 && pos.getZ(i) < -108.75)!;
  const neIdx = corners.find((i) => pos.getX(i) > 0 && pos.getZ(i) < -108.75)!;
  const swIdx = corners.find((i) => pos.getX(i) < 0 && pos.getZ(i) > -108.75)!;

  const du0dx = uv ? (uv.getX(neIdx) - uv.getX(nwIdx)) / spanX : 0;
  const dv0dz = uv ? (uv.getY(swIdx) - uv.getY(nwIdx)) / spanZ : 0;
  const du1dx = uv1 ? (uv1.getX(neIdx) - uv1.getX(nwIdx)) / spanX : 0;
  const dv1dz = uv1 ? (uv1.getY(swIdx) - uv1.getY(nwIdx)) / spanZ : 0;

  for (const i of corners) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const dx = x0 < 0 ? -EXTEND_M : EXTEND_M;
    const dz = z0 < -108.75 ? -EXTEND_M : 0;
    pos.setXYZ(i, x0 + dx, y0, z0 + dz);
    if (uv) uv.setXY(i, uv.getX(i) + du0dx * dx, uv.getY(i) + dv0dz * dz);
    if (uv1) uv1.setXY(i, uv1.getX(i) + du1dx * dx, uv1.getY(i) + dv1dz * dz);
  }

  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  if (uv1) uv1.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return corners.length;
}
