// Localized Side Treasury (Area 4a) shell material occlusion & dust shading (R10).
// Applied ONLY to the Side Treasury's own `treasury_baked_pbr` material via `onBeforeCompile`:
// zero extra textures, zero extra draw calls, zero extra triangles, zero extra lights,
// zero global lighting changes, and zero effect on Hall of Pillars or any other room.

import * as THREE from 'three';

export interface TreasuryShellArtOptions {
  /** Trial A: dark-to-light transition & recessed rear-east corner occlusion across carved stone walls & ceiling. */
  readonly rearCornerOcclusion: boolean;
  /** Trial B: dusted buff flagstones/sand-heap desaturation + physically grounded vessel/chest contact AO (no black decals). */
  readonly dustedFloorAndContact: boolean;
}

/**
 * Installs localized world-space material occlusion and dusty stone/sand response on the
 * Side Treasury's baked PBR material (`treasury.glb` ONLY).
 */
export function applyTreasuryShellArt(
  material: THREE.MeshStandardMaterial,
  options: TreasuryShellArtOptions,
): void {
  if (!options.rearCornerOcclusion && !options.dustedFloorAndContact) return;

  const enableA = options.rearCornerOcclusion ? 1.0 : 0.0;
  const enableB = options.dustedFloorAndContact ? 1.0 : 0.0;

  material.customProgramCacheKey = () =>
    `treasury_shell_art_a${enableA}_b${enableB}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uEnableRearOcclusion = { value: enableA };
    shader.uniforms.uEnableDustContact = { value: enableB };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTreasuryWorldPos;
varying vec3 vTreasuryWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 tWp = modelMatrix * vec4( transformed, 1.0 );
vTreasuryWorldPos = tWp.xyz;
vTreasuryWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uEnableRearOcclusion;
uniform float uEnableDustContact;
varying vec3 vTreasuryWorldPos;
varying vec3 vTreasuryWorldNormal;

float tBoxContactAO( vec2 p, vec2 c, vec2 halfExt, float radius, float strength ) {
  vec2 d = max( abs( p - c ) - halfExt, vec2( 0.0 ) );
  float dist = length( d );
  float t = smoothstep( 0.0, radius, dist );
  return mix( 1.0 - strength, 1.0, t );
}

float tCircleContactAO( vec2 p, vec2 c, float innerR, float outerR, float strength ) {
  float dist = length( p - c );
  float t = smoothstep( innerR, outerR, dist );
  return mix( 1.0 - strength, 1.0, t );
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec3 wp = vTreasuryWorldPos;
  vec3 wn = normalize( vTreasuryWorldNormal );
  // Restrict strictly to Side Treasury interior (x >= 5.55), never affecting doorway exterior/Hall.
  float inRoom = smoothstep( 5.50, 5.75, wp.x );

  if ( uEnableRearOcclusion > 0.5 && inRoom > 0.001 ) {
    // Wall & ceiling mask (excludes flat upward floor flagstones and low floor props)
    float isWall = 1.0 - smoothstep( 0.50, 0.80, abs( wn.y ) );
    float isCeil = smoothstep( -0.45, -0.75, wn.y );
    float isEastWall = smoothstep( 11.15, 11.55, wp.x ) * smoothstep( -0.45, -0.80, wn.x );
    float isNorthWall = smoothstep( -41.95, -42.20, wp.z ) * smoothstep( 0.45, 0.80, wn.z );

    // Progressive dark-to-light transition from foreground doorway (x~6.0) into rear-east recess (x~11.6)
    float depthX = smoothstep( 7.0, 11.55, wp.x );
    // Extra corner pocket shadow in rear-north-east corner behind fallen figure & chests (S05)
    float rearCorner = smoothstep( 8.6, 11.55, wp.x ) * smoothstep( -38.6, -42.1, wp.z );
    // Upper-wall & ceiling falloff (ceiling and upper frieze recede deeper into shadow like S05)
    float upperFade = smoothstep( -2.55, -1.05, wp.y );

    float wallOcc = 1.0;
    // Left/north carved wall: crisp readable relief near doorway, deepening smoothly toward the rear corner
    wallOcc *= mix( 1.0, 0.30, isNorthWall * smoothstep( 7.4, 11.45, wp.x ) );
    // Rear east wall behind chests: deep atmospheric shadow while retaining subtle relief for walker's eye
    wallOcc *= mix( 1.0, 0.22, isEastWall * ( 0.65 + 0.35 * upperFade ) );
    // General rear-corner recess + upper frieze occlusion
    wallOcc *= mix( 1.0, 0.36, isWall * depthX * ( 0.45 + 0.55 * upperFade ) );
    wallOcc *= mix( 1.0, 0.48, isWall * rearCorner );
    // Ceiling recedes deeply toward rear half
    wallOcc *= mix( 1.0, 0.24, isCeil * smoothstep( 6.6, 11.2, wp.x ) );
    // Floor-to-wall & ceiling-to-wall crevice occlusion
    float floorCrevice = 1.0 - smoothstep( 0.0, 0.32, wp.y - (-3.50) );
    float ceilCrevice = 1.0 - smoothstep( 0.0, 0.38, (-0.90) - wp.y );
    wallOcc *= mix( 1.0, 0.66, isWall * floorCrevice );
    wallOcc *= mix( 1.0, 0.58, isWall * ceilCrevice );

    // Slightly cool/desaturate overly saturated orange baked wall tint toward S05 weathered sandstone
    float wallSurface = clamp( isWall + isCeil, 0.0, 1.0 );
    float luma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
    vec3 mutedStone = mix( diffuseColor.rgb, vec3( luma ) * vec3( 0.98, 0.94, 0.87 ), 0.34 * wallSurface );
    diffuseColor.rgb = mix( diffuseColor.rgb, mutedStone * mix( 1.0, wallOcc, 0.88 ), inRoom * wallSurface );
  }

  if ( uEnableDustContact > 0.5 && inRoom > 0.001 ) {
    // Upward-facing floor flagstones & drifted sand heap (y < -2.98)
    float isFloorLike = smoothstep( 0.55, 0.85, wn.y ) * ( 1.0 - smoothstep( -3.04, -2.92, wp.y ) );
    // Left-side sand heap under gold bowls & ewers (TREASURY_GOLD_HEAP around [7.232, -3.3, -41.35])
    float heapDist = length( ( wp.xz - vec2( 7.232, -41.35 ) ) / vec2( 1.15, 0.90 ) );
    float isSandHeap = ( 1.0 - smoothstep( 0.72, 1.15, heapDist ) ) * ( 1.0 - smoothstep( -3.02, -2.85, wp.y ) );

    // Mute bright yellow floor/heap toward S05 dusty buff limestone & ash-taupe sand drift
    float lumaF = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
    vec3 dustyFloor = mix( diffuseColor.rgb, vec3( lumaF ) * vec3( 0.94, 0.89, 0.80 ), 0.48 ) * vec3( 0.74, 0.71, 0.68 );
    vec3 dustyHeap = mix( diffuseColor.rgb, vec3( lumaF ) * vec3( 0.88, 0.85, 0.80 ), 0.68 ) * vec3( 0.56, 0.55, 0.54 );

    // Progressive floor falloff into rear-east shadow behind chests
    float floorRearOcc = mix( 1.0, 0.34, smoothstep( 8.6, 11.55, wp.x ) );
    // Subtle north & east wall baseboard bounce occlusion on floor
    float edgeOcc = mix( 0.68, 1.0, smoothstep( 0.0, 0.45, wp.z - (-42.25) ) )
                  * mix( 0.62, 1.0, smoothstep( 0.0, 0.50, 11.60 - wp.x ) )
                  * mix( 0.74, 1.0, smoothstep( 0.0, 0.40, (-37.25) - wp.z ) );

    // Physically grounded hemisphere contact occlusion around vessels, chests, wheel, statue & pedestal (no black decals)
    float contactAO = 1.0;
    // 3 clay offering jars (TREASURY_AMPHORAE)
    contactAO *= tCircleContactAO( wp.xz, vec2( 8.894, -38.575 ), 0.14, 0.46, 0.54 );
    contactAO *= tCircleContactAO( wp.xz, vec2( 9.394, -38.025 ), 0.14, 0.46, 0.54 );
    contactAO *= tCircleContactAO( wp.xz, vec2( 9.994, -37.875 ), 0.14, 0.46, 0.54 );
    // Gold bowl/ewer cluster contact pockets on the sand heap
    contactAO *= tCircleContactAO( wp.xz, vec2( 6.85, -41.15 ), 0.10, 0.42, 0.46 );
    contactAO *= tCircleContactAO( wp.xz, vec2( 7.38, -41.42 ), 0.12, 0.48, 0.48 );
    contactAO *= tCircleContactAO( wp.xz, vec2( 7.62, -41.05 ), 0.10, 0.38, 0.42 );
    contactAO *= tCircleContactAO( wp.xz, vec2( 6.45, -41.55 ), 0.12, 0.42, 0.44 );
    // Bronze wheel & fallen royal figure floor contact
    contactAO *= tCircleContactAO( wp.xz, vec2( 8.832, -41.95 ), 0.12, 0.45, 0.48 );
    contactAO *= tCircleContactAO( wp.xz, vec2( 9.224, -41.80 ), 0.14, 0.48, 0.46 );
    // Pedestal & chest stack footprints
    contactAO *= tBoxContactAO( wp.xz, vec2( 7.45, -38.15 ), vec2( 0.34, 0.34 ), 0.32, 0.48 );
    contactAO *= tBoxContactAO( wp.xz, vec2( 9.499, -40.188 ), vec2( 0.28, 0.52 ), 0.34, 0.52 );
    contactAO *= tBoxContactAO( wp.xz, vec2( 9.513, -39.183 ), vec2( 0.28, 0.42 ), 0.34, 0.52 );
    contactAO *= tBoxContactAO( wp.xz, vec2( 10.65, -39.85 ), vec2( 0.58, 1.10 ), 0.42, 0.56 );

    vec3 targetFloor = mix( dustyFloor, dustyHeap, isSandHeap );
    float floorMask = clamp( max( isFloorLike, isSandHeap * 0.85 ), 0.0, 1.0 );
    diffuseColor.rgb = mix( diffuseColor.rgb, targetFloor * floorRearOcc * edgeOcc * contactAO, inRoom * floorMask );
  }
}`,
      );
  };

  material.needsUpdate = true;
}
