/**
 * Exterior night canyon-mouth framing cliffs and low moonlit mist wisps
 * for Escape exterior views (SR4 13a Front Falls & SR4 13b Last View).
 *
 * Mounted directly on the ancestor `THREE.Scene` by
 * `EscapeNightAtmosphereController` ONLY while escape is active and
 * `progress >= ESCAPE_NIGHT_THRESHOLD` (0.85), and removed cleanly when
 * daylight is restored so earlier scenes stay byte-identical.
 *
 * Geometry is placed strictly outside the player walking corridor:
 * - Slot-canyon walls flanking `escape.s13a` (`|x| >= 3.2 m`, `z in [0.5, 16]`)
 *   seal the left/right sky gaps beside the tomb facade and frame the
 *   collapsing colossi in moonlit stratified sandstone.
 * - Canyon-mouth framing rock cliffs flanking `escape.s13b` (`cam [1.15, 0.45, 23.64]`
 *   looking toward `[7.06, 0.55, 31.71]`) frame the left/right edges of the
 *   exiting view while keeping the entire camp tent, lamp table, dunes, and
 *   starry sky open in both the reference camera and the walking view.
 * - Soft low-lying cool moonlit dust/mist wisps drift over the sand floor in
 *   front of the collapsed doorway (`s13a`) and across the canyon exit (`s13b`).
 */

import * as THREE from 'three';
import { fillRowsBudgeted } from '../../core/deferUpload';

/**
 * Installs the s13a moonlit sandstone shader hook (`escape-s13a-rock-sandstone-v4`).
 * Exported so boot warm-up stand-ins share the exact same `WebGLProgram` cache key (Order 262).
 */
export function finishEscapeS13aRock(rockMat: THREE.MeshLambertMaterial): void {
  rockMat.customProgramCacheKey = () => 'escape-s13a-rock-sandstone-v4';
  rockMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRkWp;
varying float vRkLowMask;
varying float vRkBaseDust;
varying float vRkCliffRim;
varying float vRkBoulderRim;
varying float vRkLeftSep;
varying float vRkLeftFill;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
  vRkWp = wp;
  // Isolate low foreground court boulders (y < 0.35) without altering tall slot-canyon cliffs
  float lowMask = 1.0 - smoothstep(-0.25, 0.35, wp.y);
  vRkLowMask = lowMask;
  // Whisper of wind-blown moonlit sand/dust settling along foreground boulder bases (y ≈ -1.20)
  float driftWave = 0.68 + 0.32 * sin(wp.x * 2.6 + wp.z * 1.9 + 0.5);
  float baseHeight = 1.0 - smoothstep(-1.20, -0.82, wp.y);
  float baseFacing = smoothstep(-0.22, 0.62, wn.y);
  vRkBaseDust = clamp(baseHeight * (0.48 + 0.52 * baseFacing) * lowMask * driftWave * 0.56, 0.0, 0.58);
  // Subtle cool silvery-blue moonlit grazing rim along the jagged vertical ribs of the flanking
  // slot-canyon walls (SR4 13a Front Falls Take 2)
  float cliffMask = smoothstep(-0.15, 0.55, wp.y);
  vec3 viewDir = normalize(cameraPosition - wp);
  float ndv = 1.0 - max(0.0, dot(wn, viewDir));
  float rim = ndv * ndv * ndv;
  float moonGrazing = smoothstep(-0.10, 0.72, wn.y) * 0.45 + rim * 0.85;
  float heightFade = smoothstep(-0.5, 4.0, wp.y);
  vRkCliffRim = clamp(moonGrazing * heightFade * cliffMask, 0.0, 1.0);
  // Re-Judge 211 Gap 1: crisp textured moonlit silhouette rim & rock-rib separation on the
  // shadowed left canyon wall (wp.x < -2.2) where it frames the tomb facade shoulder
  float leftWall = (1.0 - smoothstep(-3.0, -1.8, wp.x)) * cliffMask;
  float leftEdgeRim = pow(clamp(ndv, 0.0, 1.0), 3.4) * smoothstep(-0.15, 0.68, wn.x) * smoothstep(-0.4, 1.6, wp.y);
  float shoulderZone = 1.0 - smoothstep(9.5, 13.8, wp.z);
  vRkLeftSep = clamp(leftWall * leftEdgeRim * (0.30 + 0.85 * shoulderZone), 0.0, 1.0);
  float leftRibFace = smoothstep(0.10, 0.82, wn.x) * (0.35 + 0.65 * smoothstep(-0.08, 0.64, wn.y)) * smoothstep(-0.4, 1.8, wp.y);
  vRkLeftFill = clamp(leftWall * leftRibFace * (0.25 + 0.70 * shoulderZone), 0.0, 1.0);
  // Subtle moonlit upper-shoulder catchlight on foreground court boulders so their crests tie into the moonlit rubble
  vRkBoulderRim = clamp(smoothstep(0.26, 0.86, wn.y) * smoothstep(-1.12, -0.58, wp.y) * (0.55 + 0.45 * rim) * lowMask, 0.0, 1.0);
  // Recessed jammed doorway collapse blocks (|x|<1.15, z<1.15, y>0.15): add moonlit indirect sandstone fill
  // so wedged blocks tie cleanly into the moonlit facade and guardians instead of reading dark charcoal
  float sealZone = (1.0 - smoothstep(0.85, 1.25, abs(wp.x))) * (1.0 - smoothstep(0.85, 1.30, wp.z)) * smoothstep(0.05, 0.45, wp.y);
  float sealFace = 0.45 + 0.55 * smoothstep(-0.15, 0.85, wn.z * 0.65 + wn.y * 0.55);
  vRkBoulderRim = clamp(vRkBoulderRim + sealZone * sealFace * 1.15, 0.0, 1.35);
}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRkWp;
varying float vRkLowMask;
varying float vRkBaseDust;
varying float vRkCliffRim;
varying float vRkBoulderRim;
varying float vRkLeftSep;
varying float vRkLeftFill;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float leftStrata = 0.66 + 0.34 * sin(vRkWp.y * 5.2 + sin(vRkWp.z * 2.1) * 1.4) * (0.72 + 0.28 * cos(vRkWp.z * 3.4 - vRkWp.y * 1.8));
float leftTexMask = smoothstep(0.10, 0.44, dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));
vec3 leftSepGlow = (vec3(0.072, 0.098, 0.158) * vRkLeftSep + vec3(0.022, 0.031, 0.052) * vRkLeftFill)
  * leftStrata * (0.25 + 1.05 * leftTexMask);
totalEmissiveRadiance += vec3(0.036, 0.052, 0.090) * vRkCliffRim
  + vec3(0.045, 0.060, 0.096) * vRkBoulderRim
  + leftSepGlow;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  if (vRkLowMask > 0.01) {
    // Crisp world-space fractured sandstone bedding + fine mineral grain on s13a foreground boulders
    float bedPhase = vRkWp.y * 24.0 + sin(vRkWp.x * 5.2 + vRkWp.z * 4.7) * 1.4;
    float bedding = sin(bedPhase) * 0.5 + sin(bedPhase * 2.3 + 0.8) * 0.3;
    float fracture = abs(sin(vRkWp.x * 9.5 + vRkWp.y * 6.2 - vRkWp.z * 8.1));
    float crackLine = 1.0 - smoothstep(0.0, 0.085, fracture);
    float microGrain = sin(vRkWp.x * 38.0 + vRkWp.z * 33.0) * cos(vRkWp.y * 41.0 - vRkWp.x * 27.0);
    float grainMod = 1.0 + (bedding * 0.13 + microGrain * 0.10 - crackLine * 0.19) * vRkLowMask;
    // Slight warm-sandstone mineral undertone under cool moonlight so boulders read as fractured sandstone, not smooth gray-slate
    vec3 sandstoneTint = mix(vec3(1.0), vec3(1.04, 1.00, 0.94), vRkLowMask * 0.55);
    diffuseColor.rgb *= sandstoneTint * clamp(grainMod, 0.62, 1.24);
    // Whisper of blown moonlit sand/dust grounding the boulder bases into the wind-rippled court sand
    vec3 blownDustCol = vec3(0.30, 0.33, 0.40);
    diffuseColor.rgb = mix(diffuseColor.rgb, blownDustCol, vRkBaseDust);
  }
}`,
      );
  };
}

/**
 * Installs the s13b canyon-mouth moonlit rock shader hook (`escape-mouth-rock-bounce-v20`).
 * Exported so boot warm-up stand-ins share the exact same `WebGLProgram` cache key (Order 262).
 */
export function finishEscapeMouthRock(mouthRockMat: THREE.MeshLambertMaterial): void {
  mouthRockMat.customProgramCacheKey = () => 'escape-mouth-rock-bounce-v20';
  mouthRockMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aMouthWing;
varying vec3 vMrTint;
varying float vMrSandDust;
varying vec3 vMrEmisScale;
varying vec3 vMrEmisAdd;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
{
  // Hide the s13b framing cliff monoliths once the camera is on the camp side of
  // the canyon mouth (localZ > 12.5 in s13bPivot space, e.g., inside Dig Camp
  // looking back out the canyon mouth), while keeping escape.s13b (localZ=0) and
  // the canyon-exit walk pixel-identical.
  float camLocalZ = (cameraPosition.x - 1.147) * 0.5908 + (cameraPosition.z - 23.638) * 0.8068;
  if (aMouthWing > 0.5 && camLocalZ > 12.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
  float lowRockMask = 1.0 - smoothstep(0.15, 1.15, wp.y);
  float cliffMask = 1.0 - lowRockMask;
  float strataArg = wp.y * 5.2 + sin(wp.x * 0.55 + wp.z * 0.45) * 1.1;
  float strata = 1.0 + (sin(strataArg) * 0.15 + sin(strataArg * 2.15 + 0.7) * 0.08) * cliffMask;

  // Deep nocturnal umber-slate sandstone in shadowed flanks transitioning to cool moonlit indigo-silver on upward facets
  float moonShift = smoothstep(0.18, 0.85, wn.y);
  vec3 tint = mix(vec3(0.58, 0.54, 0.58), vec3(0.62, 0.72, 0.90), moonShift * (0.64 + 0.24 * lowRockMask));
  float baseCrease = smoothstep(-1.22, -0.78, wp.y);
  // Deepen foreground bottom-left rock & flanking silhouettes so the lit camp & Milky Way pop (SR4 13b)
  float fgRockDepth = mix(0.84, 0.62, lowRockMask);
  vMrTint = mix(vec3(0.68, 0.70, 0.78), tint, 0.48 + 0.52 * lowRockMask) * mix(0.46, 1.0, baseCrease) * fgRockDepth * strata;
  // Subtle wind-blown moonlit sand drift strictly at the sand-floor contact base
  // so foreground boulders keep crisp textured sandstone relief at 1.5 m instead of grey clay wash
  float driftWave = 0.72 + 0.28 * sin(wp.x * 2.1 + wp.z * 1.7);
  float baseSand = (1.0 - smoothstep(-1.20, -1.04, wp.y)) * smoothstep(0.08, 0.68, wn.y) * lowRockMask * 0.20 * driftWave;
  float shelfSand = 0.0;
  vMrSandDust = clamp(baseSand, 0.0, 0.24);

  // Hoist smooth geometric bounce/rim/sky-fill lighting to vertex shader (200x fewer ALU ops on software renderer)
  float coolNdotL = clamp(dot(wn, vec3(0.7618, 0.3408, -0.5513)) * 0.72 + 0.28, 0.0, 1.0);
  vec3 coolBounce = vec3(0.16, 0.22, 0.34) * coolNdotL;

  float skyHeight = smoothstep(-0.9, 5.8, wp.y);
  float skyFacing = clamp(wn.y * 0.55 + 0.55, 0.18, 1.0);
  vec3 skyFactor = vec3(0.12, 0.17, 0.28) * (0.35 + 0.65 * skyHeight) * skyFacing * cliffMask;

  vec3 viewDir = normalize(cameraPosition - wp);
  float ndv = 1.0 - max(0.0, dot(wn, viewDir));
  float edgeFresnel = ndv * ndv * ndv;
  float rimFresnel = pow(clamp(ndv, 0.0, 1.0), 2.25);
  float upperLedge = smoothstep(0.06, 0.72, wn.y);
  float rimHeight = smoothstep(-0.35, 3.6, wp.y);
  float cliffRimMask = clamp(edgeFresnel * 0.78 + upperLedge * 0.55, 0.0, 1.0) * (0.35 + 0.65 * rimHeight);
  // Refined silvery-blue moonlight rim tracing the exterior canyon mouth silhouette & foreground rock crests (SR4 13b)
  float cliffSilhouetteRim = pow(clamp(ndv, 0.0, 1.0), 1.85) * smoothstep(-1.1, 0.4, wp.y) * cliffMask;
  float framingCliffEdge = rimFresnel * (0.48 + 0.52 * smoothstep(-0.22, 0.68, wn.y)) * smoothstep(-0.95, 1.2, wp.y) * cliffMask;
  float framingBoulderEdge = rimFresnel * smoothstep(0.12, 0.78, wn.y) * smoothstep(-1.18, -0.78, wp.y) * lowRockMask;
  vec3 cliffMoonRim = vec3(0.20, 0.27, 0.44) * cliffRimMask * cliffMask
    + vec3(0.32, 0.46, 0.68) * cliffSilhouetteRim
    + vec3(0.22, 0.32, 0.50) * framingCliffEdge
    + vec3(0.05, 0.08, 0.13) * framingBoulderEdge;

  // Cool moonlit bounce along the far-right canyon wall's lower stepped limestone strata
  // (mouthRightGeo sits at world x ≈ 1..5.5 vs mouthLeftGeo at x ≈ 10..14; both inward and camera-facing
  // facets on the right cliff have wn.z < 0)
  float rightWallSide = 1.0 - smoothstep(5.8, 8.2, wp.x);
  float rightWallFace = smoothstep(-0.08, 0.68, -wn.z) * (1.0 - smoothstep(0.45, 0.85, wn.y)) * rightWallSide;
  float rightLowerBand = smoothstep(-1.26, -0.78, wp.y) * (1.0 - smoothstep(2.6, 5.4, wp.y));
  float rightStrataRidge = 0.30 + 0.70 * smoothstep(-0.28, 0.72, sin(strataArg) * 0.72 + sin(strataArg * 2.15 + 0.7) * 0.35);
  float rightWallRim = rightWallFace * rightLowerBand * clamp(edgeFresnel * 0.85 + upperLedge * 0.55 + 0.38, 0.0, 1.0) * rightStrataRidge;
  vec3 rightWallCoolRim = vec3(0.135, 0.188, 0.310) * rightWallRim + vec3(0.030, 0.044, 0.076) * rightWallFace * rightLowerBand * (0.40 + 0.60 * rightStrataRidge);
  vec3 rightWallFill = vec3(0.15, 0.20, 0.32) * rightWallFace * rightLowerBand * (0.58 + 0.42 * rightStrataRidge);

  // Matching restrained moonlit sand-bounce on the far-left canyon cliff lower base (mouthLeftGeo at x ≈ 8.5..14)
  // so its base behind the foreground boulder reads as stepped nocturnal sandstone rather than a pitch-black band
  float leftWallSide = smoothstep(7.5, 9.4, wp.x);
  float leftWallFace = smoothstep(-0.10, 0.65, dot(wn, viewDir)) * (1.0 - smoothstep(0.42, 0.82, wn.y)) * leftWallSide;
  float leftLowerBand = smoothstep(-1.35, -0.82, wp.y) * (1.0 - smoothstep(0.6, 2.2, wp.y));
  float leftWallRim = leftWallFace * leftLowerBand * clamp(edgeFresnel * 0.72 + upperLedge * 0.45 + 0.42, 0.0, 1.0) * rightStrataRidge;
  vec3 leftWallCoolRim = vec3(0.110, 0.148, 0.245) * leftWallRim + vec3(0.038, 0.052, 0.088) * leftWallFace * leftLowerBand * (0.45 + 0.55 * rightStrataRidge);
  vec3 leftWallFill = vec3(0.16, 0.21, 0.34) * leftWallFace * leftLowerBand * (0.55 + 0.45 * rightStrataRidge);

  float mrDot = clamp(dot(wn, vec3(0.2804, 0.8211, 0.5007)), 0.0, 1.0);
  vec3 chippedCatch = vec3(0.22, 0.29, 0.44) * (mrDot * mrDot) * lowRockMask;
  // Route moonlit upper-shoulder catchlight through diffuse rock texture so crevices stay deep
  float lowBoulderRim = smoothstep(0.16, 0.80, wn.y) * smoothstep(-1.21, -0.96, wp.y) * (0.45 + 0.55 * edgeFresnel) * lowRockMask;
  vec3 lowBoulderMoonCatch = vec3(0.032, 0.044, 0.068) * lowBoulderRim;

  vec3 toLamp = vec3(13.8, 0.55, 51.0) - wp;
  float lampDist = length(toLamp);
  float warmNdotL = max(0.0, dot(wn, toLamp / max(lampDist, 0.001)));
  float lowMask = 1.0 - smoothstep(-0.4, 3.2, wp.y);
  float warmAtten = clamp(1.0 - lampDist / 48.0, 0.0, 1.0);
  vec3 warmBounce = vec3(0.34, 0.185, 0.068) * warmNdotL * lowMask * warmAtten;
  vec3 fgLampRim = vec3(0.115, 0.062, 0.018) * (warmNdotL * warmNdotL) * (0.45 + 0.55 * edgeFresnel) * lowRockMask * warmAtten;

  float sideFace = 1.0 - smoothstep(0.35, 0.82, wn.y);
  vec3 sandstoneWarmth = vec3(0.075, 0.044, 0.020) * sideFace * lowRockMask;
  // Subtle warm golden-amber sandstone bounce on the inward-facing canyon-mouth cliff strata
  // from the foreground torch/mask & expedition camp lantern (SR4 13b)
  vec3 cliffSandstoneWarmth = vec3(0.155, 0.088, 0.036) * sideFace * cliffMask * (0.45 + 0.55 * warmNdotL) * smoothstep(-1.1, 0.2, wp.y);
  vec3 fgWarmTorchKiss = vec3(0.085, 0.046, 0.014) * sideFace * (0.35 + 0.65 * rimFresnel) * (1.0 - smoothstep(-0.35, 1.35, wp.y)) * smoothstep(-1.25, -0.55, wp.y) * cliffMask;

  vMrEmisScale = coolBounce + skyFactor * 0.65 + chippedCatch + warmBounce + sandstoneWarmth + cliffSandstoneWarmth + rightWallFill + leftWallFill;
  vMrEmisAdd = skyFactor * vec3(0.06, 0.075, 0.11) + cliffMoonRim + rightWallCoolRim + leftWallCoolRim + lowBoulderMoonCatch + fgLampRim + fgWarmTorchKiss + vec3(0.018, 0.022, 0.032) * shelfSand;
}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMrTint;
varying float vMrSandDust;
varying vec3 vMrEmisScale;
varying vec3 vMrEmisAdd;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  diffuseColor.rgb = mix(diffuseColor.rgb * vMrTint, vec3(0.22, 0.25, 0.31), vMrSandDust);
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  float crackMask = clamp((diffuseColor.g - 0.072) * 3.15, 0.0, 1.0);
  float crevice = 0.24 + 0.84 * crackMask;
  totalEmissiveRadiance += (diffuseColor.rgb * vMrEmisScale + vMrEmisAdd) * crevice;
}`,
      );
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes position-welded, area-weighted smooth vertex normals for indexed or
 * non-indexed geometries so BoxGeometry seam edges and sculpted cliff faces
 * shade smoothly without hard polygon creases or flat triangular facets.
 */
function applyWeldedSmoothNormals(geo: THREE.BufferGeometry): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const vertCount = pos.count;
  const keyToBucket = new Map<string, number>();
  const vertBucket = new Int32Array(vertCount);
  const nxAcc: number[] = [];
  const nyAcc: number[] = [];
  const nzAcc: number[] = [];

  for (let i = 0; i < vertCount; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    let b = keyToBucket.get(key);
    if (b === undefined) {
      b = nxAcc.length;
      keyToBucket.set(key, b);
      nxAcc.push(0);
      nyAcc.push(0);
      nzAcc.push(0);
    }
    vertBucket[i] = b;
  }

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const index = geo.index;
  const triCount = index ? index.count : vertCount;
  for (let t = 0; t + 2 < triCount; t += 3) {
    const ia = index ? index.getX(t) : t;
    const ib = index ? index.getX(t + 1) : t + 1;
    const ic = index ? index.getX(t + 2) : t + 2;
    v0.fromBufferAttribute(pos, ia);
    v1.fromBufferAttribute(pos, ib);
    v2.fromBufferAttribute(pos, ic);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    fn.crossVectors(e1, e2);
    const ba = vertBucket[ia]!;
    const bb = vertBucket[ib]!;
    const bc = vertBucket[ic]!;
    nxAcc[ba] = nxAcc[ba]! + fn.x;
    nyAcc[ba] = nyAcc[ba]! + fn.y;
    nzAcc[ba] = nzAcc[ba]! + fn.z;
    nxAcc[bb] = nxAcc[bb]! + fn.x;
    nyAcc[bb] = nyAcc[bb]! + fn.y;
    nzAcc[bb] = nzAcc[bb]! + fn.z;
    nxAcc[bc] = nxAcc[bc]! + fn.x;
    nyAcc[bc] = nyAcc[bc]! + fn.y;
    nzAcc[bc] = nzAcc[bc]! + fn.z;
  }

  const normals = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    const b = vertBucket[i]!;
    const nx = nxAcc[b]!;
    const ny = nyAcc[b]!;
    const nz = nzAcc[b]!;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i * 3] = nx / len;
    normals[i * 3 + 1] = ny / len;
    normals[i * 3 + 2] = nz / len;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
}

/**
 * Builds an organically sculpted sandstone cliff block with stratified horizontal
 * ledges and craggy rock relief facing inward toward the canyon aisle.
 */
function buildSculptedCliffGeometry(
  width: number,
  height: number,
  depth: number,
  inwardSignX: number, // +1 if cliff is on -X side (inward face is +X), -1 if on +X side
  seed: number,
  segX = 2,
  segY = 14,
  segZ = 8,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, segX, segY, segZ);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const rand = mulberry32(seed);
  const phaseA = rand() * Math.PI * 2;
  const phaseB = rand() * Math.PI * 2;
  const phaseC = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx0 = norm.getX(i);

    const ny = (y + height * 0.5) / height; // 0 bottom .. 1 top
    const nz = z / (depth * 0.5); // -1 .. +1
    const isInward = inwardSignX > 0 ? x > width * 0.15 : x < -width * 0.15;

    if (isInward) {
      // Stratified horizontal desert sandstone ledges + craggy eroded rock ribs
      const strata =
        Math.sin(y * 1.55 + phaseA) * 0.22 +
        Math.sin(y * 3.9 + z * 0.32 + phaseB) * 0.11 +
        Math.cos(y * 7.2 - z * 0.55 + phaseC) * 0.045;
      const crag =
        Math.cos(z * 0.68 + y * 0.38 + phaseA) * 0.26 +
        Math.sin(z * 1.55 - y * 0.88 + phaseB) * 0.12;
      // Natural overhang near the upper cliff brow + wider talus foot at bottom
      const profile =
        Math.pow(1 - ny, 2.1) * 0.42 +
        Math.pow(ny, 2.4) * 0.28;
      // Gently round the front/back silhouette corners so cliff edges never look blocky
      const cornerRound = Math.max(0, Math.abs(nz) - 0.72) / 0.28;
      const endTaper = 1 - 0.14 * nz * nz;
      x += inwardSignX * ((strata + crag + profile) * endTaper - cornerRound * cornerRound * 0.14);
    } else {
      x += -inwardSignX * Math.sin(y * 1.2 + z * 0.5 + phaseA) * 0.14;
    }

    if (ny > 0.92) {
      y += Math.sin(z * 0.9 + phaseA) * 0.40 + Math.cos(x * 1.3 + phaseB) * 0.18;
    }

    pos.setXYZ(i, x, y, z);

    // World-scale horizontal-strata UVs eliminate vertical texture stretching on tall cliffs
    const uCoord = Math.abs(nx0) > 0.5 ? z * 0.22 : x * 0.22;
    const vCoord = y * 0.22;
    uv.setXY(i, uCoord, vCoord);
  }

  applyWeldedSmoothNormals(geo);
  return geo;
}

/**
 * Builds a naturally weathered, smoothly shaded stratified sandstone boulder
 * with eroded cleavage planes, sedimentary bedding ribs, and welded smooth
 * vertex normals (eliminating low-poly triangular facets in s13a and s13b).
 */
export function buildAngularBoulderGeometry(
  sx: number,
  sy: number,
  sz: number,
  seed: number,
  detail = 2,
  chipped = false,
  // Order 495ea (c): `faceted` breaks the boulder along flat faces and keeps those faces crisp, so it reads as
  // split rock and not as a smooth lump. Off by default: every other caller gets the shape it had.
  faceted = false,
): THREE.BufferGeometry {
  // Subdivided icosahedron base gives organic weathered-sandstone curvature without sharp poly facets
  const base = new THREE.IcosahedronGeometry(0.60, detail);
  const pos = base.attributes.position as THREE.BufferAttribute;
  const rand = mulberry32(seed);

  // 5 weathered cleavage planes (softly beveled rather than knife-cut)
  const planes: Array<{ nx: number; ny: number; nz: number; d: number }> = [
    {
      nx: (rand() - 0.5) * 0.36,
      ny: 0.92,
      nz: (rand() - 0.5) * 0.36,
      d: 0.37 + rand() * 0.08,
    },
  ];
  for (let p = 0; p < 4; p++) {
    const theta = (p * Math.PI * 0.5) + (rand() - 0.5) * 0.7;
    const ny = 0.08 + rand() * 0.52;
    const r = Math.sqrt(Math.max(0.01, 1 - ny * ny));
    planes.push({
      nx: Math.cos(theta) * r,
      ny,
      nz: Math.sin(theta) * r,
      d: 0.36 + rand() * 0.10,
    });
  }

  const phaseA = rand() * Math.PI * 2;
  const phaseB = rand() * Math.PI * 2;
  const phaseC = rand() * Math.PI * 2;

  // Order 495ea (c): the break faces of a faceted boulder. They are drawn from the same seed AFTER the three
  // phases, so a boulder that is not faceted reads exactly the numbers it read before.
  const breakFaces: Array<{ nx: number; ny: number; nz: number; d: number }> = [];
  if (faceted) {
    for (let p = 0; p < 7; p++) {
      const u = p === 0 ? 0.50 + rand() * 0.35 : rand() * 1.5 - 0.5;
      const theta = rand() * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - u * u));
      breakFaces.push({ nx: Math.cos(theta) * r, ny: u, nz: Math.sin(theta) * r, d: 0.30 + rand() * 0.14 });
    }
  }
  const wobble = faceted ? 0.30 : 1;
  const onFace = new Uint8Array(faceted ? pos.count : 0);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Erode against rock fracture planes so boulders have angular weathered faces
    // and terraced sandstone shelves without looking like smooth blobs or low-poly origami
    for (const pl of planes) {
      const proj = x * pl.nx + y * pl.ny + z * pl.nz;
      if (proj > pl.d) {
        const excess = (proj - pl.d) * 0.86;
        x -= pl.nx * excess;
        y -= pl.ny * excess;
        z -= pl.nz * excess;
      }
    }
    // A faceted boulder is then split flat along its break faces: every point beyond a face is laid onto it.
    // `onFace` remembers the last face a point was laid onto (0 = none).
    for (let fi = 0; fi < breakFaces.length; fi++) {
      const pl = breakFaces[fi];
      const proj = x * pl.nx + y * pl.ny + z * pl.nz;
      if (proj > pl.d) {
        const excess = proj - pl.d;
        x -= pl.nx * excess;
        y -= pl.ny * excess;
        z -= pl.nz * excess;
        onFace[i] = fi + 1;
      }
    }

    // Terraced sedimentary bedding ledges + wind-carved sandstone ribs & crags
    const strataStep =
      (Math.sin(y * 13.5 + phaseA) * 0.058 +
      Math.cos(x * 6.2 - z * 5.8 + phaseB) * 0.048 +
      Math.sin((x - z) * 9.5 + y * 5.2 + phaseC) * 0.032) * wobble;
    x *= 1 + strataStep;
    z *= 1 + strataStep;
    y += (Math.sin(x * 7.2 + z * 6.4 + phaseC) * 0.028 + Math.cos(x * 13.0 - z * 11.5 + phaseA) * 0.014) * wobble;

    if (chipped) {
      // Smooth wind-carved sandstone ribs & weathered shoulder relief (no stair-step kinks)
      const rimMask = Math.max(0, Math.min(1, 1.0 - Math.abs(y - 0.14) / 0.30));
      const chipWave =
        Math.sin(x * 11.5 - z * 9.0 + phaseB) * Math.cos(z * 12.5 + x * 8.5 + phaseA);
      const spallNotch = chipWave > 0.25 ? -(chipWave - 0.25) * 0.065 * rimMask : 0;
      const beddingWave =
        Math.sin((y + 0.5) * 14.0 + x * 2.4 + phaseA) * 0.028 +
        Math.cos((y + 0.5) * 7.5 - z * 2.1 + phaseB) * 0.022;
      x *= 1 + spallNotch + beddingWave;
      z *= 1 + spallNotch + beddingWave;
      y += spallNotch * 0.35 + Math.sin(x * 13.0 + z * 11.5 + phaseC) * 0.010;
    }

    // Flatten underside so boulder seats solidly into the sand
    if (y < -0.26) y = -0.26 + (y + 0.26) * 0.15;

    pos.setXYZ(i, x * sx, y * sy, z * sz);
  }

  // Weld vertices by quantized position to compute smooth, facet-free sandstone normals
  const vertCount = pos.count;
  const keyToBucket = new Map<string, number>();
  const vertBucket = new Int32Array(vertCount);
  const nxAcc: number[] = [];
  const nyAcc: number[] = [];
  const nzAcc: number[] = [];

  for (let i = 0; i < vertCount; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    let b = keyToBucket.get(key);
    if (b === undefined) {
      b = nxAcc.length;
      keyToBucket.set(key, b);
      nxAcc.push(0);
      nyAcc.push(0);
      nzAcc.push(0);
    }
    vertBucket[i] = b;
  }

  const index = base.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(vertCount / 3);
  const faceNormals = new Float32Array(faceted ? vertCount * 3 : 0);
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    v0.fromBufferAttribute(pos, i0);
    v1.fromBufferAttribute(pos, i1);
    v2.fromBufferAttribute(pos, i2);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    fn.crossVectors(e1, e2);
    for (const idx of [i0, i1, i2]) {
      const b = vertBucket[idx];
      nxAcc[b] += fn.x;
      nyAcc[b] += fn.y;
      nzAcc[b] += fn.z;
    }
    if (faceted && !index && onFace[i0] !== 0 && onFace[i0] === onFace[i1] && onFace[i0] === onFace[i2]) {
      // A triangle that lies wholly on one break face keeps that face's own facing, so the face stays flat and
      // its edge crisp; every other triangle keeps the smooth facing.
      const fl = fn.length() || 1;
      for (const idx of [i0, i1, i2]) {
        faceNormals[idx * 3] = fn.x / fl;
        faceNormals[idx * 3 + 1] = fn.y / fl;
        faceNormals[idx * 3 + 2] = fn.z / fl;
      }
    }
  }

  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  for (let i = 0; i < vertCount; i++) {
    const b = vertBucket[i];
    const len = Math.hypot(nxAcc[b], nyAcc[b], nzAcc[b]) || 1;
    normals[i * 3] = nxAcc[b] / len;
    normals[i * 3 + 1] = nyAcc[b] / len;
    normals[i * 3 + 2] = nzAcc[b] / len;
    if (faceted && !index && (faceNormals[i * 3] !== 0 || faceNormals[i * 3 + 1] !== 0 || faceNormals[i * 3 + 2] !== 0)) {
      const mx = normals[i * 3] * 0.12 + faceNormals[i * 3] * 0.88;
      const my = normals[i * 3 + 1] * 0.12 + faceNormals[i * 3 + 1] * 0.88;
      const mz = normals[i * 3 + 2] * 0.12 + faceNormals[i * 3 + 2] * 0.88;
      const ml = Math.hypot(mx, my, mz) || 1;
      normals[i * 3] = mx / ml;
      normals[i * 3 + 1] = my / ml;
      normals[i * 3 + 2] = mz / ml;
    }
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (chipped) {
      // Triplanar-style continuous UV at crisp sandstone scale so close-up boulders hold grain at 1.5 m
      const upWeight = Math.abs(normals[i * 3 + 1]);
      uvs[i * 2] = (px * 1.15 + pz * 0.58) * (1.0 - 0.12 * upWeight);
      uvs[i * 2 + 1] = py * 1.15 + (pz * 0.96 - px * 0.44) * upWeight;
    } else {
      uvs[i * 2] = (px + pz) * 0.45;
      uvs[i * 2 + 1] = py * 0.52;
    }
  }

  base.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  base.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (!base.getIndex()) {
    const indices = new Uint32Array(vertCount);
    for (let i = 0; i < vertCount; i++) indices[i] = i;
    base.setIndex(new THREE.BufferAttribute(indices, 1));
  }
  return base;
}

/** Deterministic 2D tileable value noise helper for crisp procedural sandstone. */
function makeTileableNoise(gridSize: number, seed: number): (u: number, v: number) => number {
  const rand = mulberry32(seed);
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  return (u: number, v: number): number => {
    const x = ((u % 1) + 1) % 1 * gridSize;
    const y = ((v % 1) + 1) % 1 * gridSize;
    const x0 = Math.floor(x) % gridSize;
    const y0 = Math.floor(y) % gridSize;
    const x1 = (x0 + 1) % gridSize;
    const y1 = (y0 + 1) % gridSize;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = grid[y0 * gridSize + x0];
    const n10 = grid[y0 * gridSize + x1];
    const n01 = grid[y1 * gridSize + x0];
    const n11 = grid[y1 * gridSize + x1];
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  };
}

/**
 * Generates a high-resolution (512x512) continuous multi-octave weathered
 * desert sandstone texture with domain-warped sedimentary strata, fine mineral
 * grain, and natural shadow crevices — zero blocky fillRect artifacts, and
 * warm-neutral sandstone albedo so cool moonlight shades it naturally without
 * turning it flat saturated blue.
 */
function createCanyonRockTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const nMacro = makeTileableNoise(4, (seed ^ 0x5555) >>> 0);
  const nLow = makeTileableNoise(8, (seed ^ 0x1111) >>> 0);
  const nMid = makeTileableNoise(24, (seed ^ 0x2222) >>> 0);
  const nHigh = makeTileableNoise(64, (seed ^ 0x3333) >>> 0);
  const nFine = makeTileableNoise(128, (seed ^ 0x4444) >>> 0);

  // Unequal-thickness sedimentary sandstone beds (monolithic thick slabs mixed
  // with occasional thin fractured shale partings — zero periodic sine striping).
  const beds: ReadonlyArray<{ start: number; end: number; tone: number; seamDepth: number }> = [
    { start: 0.00, end: 0.26, tone: 0.06, seamDepth: 0.18 },
    { start: 0.26, end: 0.34, tone: -0.08, seamDepth: 0.14 },
    { start: 0.34, end: 0.53, tone: 0.02, seamDepth: 0.20 },
    { start: 0.53, end: 0.60, tone: -0.06, seamDepth: 0.12 },
    { start: 0.60, end: 0.84, tone: 0.05, seamDepth: 0.17 },
    { start: 0.84, end: 1.00, tone: -0.03, seamDepth: 0.15 },
  ];

  const sampleIrregularBed = (svRaw: number): { tone: number; seam: number } => {
    const sv = ((svRaw % 1) + 1) % 1;
    for (let i = 0; i < beds.length; i++) {
      const b = beds[i];
      if (sv >= b.start && sv < b.end) {
        const span = b.end - b.start;
        const local = (sv - b.start) / span;
        // Softly blend tone near bed transitions so slabs feel weathered, not striped
        const nextB = beds[(i + 1) % beds.length];
        const prevB = beds[(i + beds.length - 1) % beds.length];
        let tone = b.tone;
        if (local < 0.12) {
          const t = local / 0.12;
          tone = prevB.tone * (1 - t) * 0.5 + b.tone * (0.5 + 0.5 * t);
        } else if (local > 0.88) {
          const t = (1 - local) / 0.12;
          tone = nextB.tone * (1 - t) * 0.5 + b.tone * (0.5 + 0.5 * t);
        }
        // Localized bedding seam at top/bottom boundary of the slab + crisp moonlit upper-ledge lip
        const distTop = sv - b.start;
        const distBot = b.end - sv;
        const distEdge = Math.min(distTop, distBot);
        const seam = distEdge < 0.015 ? Math.pow(1 - distEdge / 0.015, 1.7) * b.seamDepth * 1.15 : 0;
        const lipHighlight = distTop >= 0.015 && distTop < 0.036 ? Math.pow(1 - (distTop - 0.015) / 0.021, 1.5) * 0.075 : 0;
        return { tone: tone + lipHighlight, seam };
      }
    }
    return { tone: 0, seam: 0 };
  };

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.4, 1.0);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;

  fillRowsBudgeted(
    size,
    (py) => {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;

        // Broad, gentle geological dip (low frequency so beds never squiggle evenly)
        const macroWarp = (nMacro(u, v) - 0.5) * 0.045 + (nLow(u, v) - 0.5) * 0.018;
        const bed = sampleIrregularBed(v + macroWarp);

        // Modulate bedding seam horizontally so dark lines break up and pinch out naturally
        const seamMask = Math.max(0.15, Math.min(1.0, nMacro(u * 1.5, v * 0.5) * 1.25 - 0.12));
        const crevice = bed.seam * seamMask;

        // Large-scale fractured rock-mass forms (broad blocky tonal planes across cliff)
        const macroMass = (nMacro(u, v) - 0.5) * 0.24 + (nLow(u, v) - 0.5) * 0.14;
        const midBlock = (nMid(u * 0.75, v * 0.75) - 0.5) * 0.09;

        // Irregular vertical joint fractures & angled cleavages cutting across beds
        const jointWarp = (nLow(u, v) - 0.5) * 0.08;
        const crackN = Math.abs(nLow(u * 1.5 + jointWarp, v * 0.35) - 0.5) * 2.0;
        const verticalCrack = crackN < 0.055 ? (1 - crackN / 0.055) * 0.20 : 0;
        const crossN = Math.abs(nMid(u * 1.2 + v * 0.4, v * 0.8) - 0.5) * 2.0;
        const crossCrack = crossN < 0.045 ? (1 - crossN / 0.045) * 0.12 : 0;

        // Fine mineral sandstone grain
        const grain = (nHigh(u, v) - 0.5) * 0.12 + (nFine(u, v) - 0.5) * 0.09;

        // Combined rock value (0.22..0.76) in warm-neutral weathered sandstone
        const lum = Math.max(
          0.22,
          Math.min(0.76, 0.48 + bed.tone + macroMass + midBlock + grain - crevice - verticalCrack - crossCrack),
        );

        // Subtle warm-ochre / dusty taupe rock palette (neutral enough that cool
        // moonlight turns it slate-sandstone instead of saturated neon blue)
        const r = Math.round(lum * 224);
        const g = Math.round(lum * 212);
        const b = Math.round(lum * 198);

        const idx = (py * size + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    },
    () => {
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  );
  return tex;
}

/**
 * Generates a rich, billowing moonlit dust/mist cloud texture with zero hard edges.
 */
function createMistWispTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Multi-octave wispy collapse dust veil with clear torn pockets and
  // warm sandstone-dust base transitioning to cool silver-blue moonlit tendrils.
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const hash = (ix: number, iy: number): number => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const vnoise = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const e = hash(ix + 1, iy + 1);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + e * ux) * uy;
  };

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  fillRowsBudgeted(
    size,
    (py) => {
      const v = py / (size - 1); // 0 = top, 1 = bottom
      for (let px = 0; px < size; px++) {
        const u = px / (size - 1);
        // Soft arched silhouette: taller near center, feathered low at flanks & edges
        const dx = (u - 0.5) / 0.46;
        const archCenter = 0.62 - Math.sin(u * Math.PI) * 0.12;
        const dy = (v - archCenter) / 0.36;
        const r2 = dx * dx + dy * dy;
        const env = r2 >= 1 ? 0 : Math.pow(1 - r2, 1.65);

        // Wind-sheared multi-octave wisps with clear gaps so mist never reads as a uniform grey slab
        const shearU = u * 5.2 + v * 1.1;
        const shearV = v * 4.4 - u * 0.6;
        const n1 = vnoise(shearU, shearV);
        const n2 = vnoise(shearU * 2.3 + 7.1, shearV * 2.4 + 3.7);
        const n3 = vnoise(shearU * 4.8 + 13.4, shearV * 4.6 + 9.2);
        const fbm = n1 * 0.54 + n2 * 0.30 + n3 * 0.16;
        // Carve wispy tendrils and translucent pockets
        const wisp = Math.max(0, Math.min(1, (fbm - 0.32) / 0.52));
        const alpha = env * (0.28 + 0.72 * wisp * wisp);

        // Subtle color stratification: warm dusty limestone near lower mound base (v -> 1),
        // cool moonlit silver-blue in upper airy tendrils (v -> 0)
        const warmMix = Math.max(0, Math.min(1, (v - 0.35) * 1.35)) * (0.55 + 0.45 * n2);
        const rCol = Math.round(146 + warmMix * 52 + wisp * 18);
        const gCol = Math.round(160 + warmMix * 36 + wisp * 16);
        const bCol = Math.round(186 + warmMix * 4 + wisp * 14);

        const idx = (py * size + px) * 4;
        d[idx] = Math.min(255, rCol);
        d[idx + 1] = Math.min(255, gCol);
        d[idx + 2] = Math.min(255, bCol);
        d[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    },
    () => {
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  );
  return tex;
}

/**
 * Generates a faint, low-contrast, dithered sand-impact dust halo texture for
 * the point where the vertical golden sand column strikes the central sand cone
 * in escape.s13a. Zero hard card edges (strict 0 alpha before quad border) and
 * triangular dither to prevent 8-bit banding against the dark tomb breach.
 */
function createSandImpactHaloTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const d = img.data;
  const hash = (ix: number, iy: number): number => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const vnoise = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const e = hash(ix + 1, iy + 1);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + e * ux) * uy;
  };
  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;

  fillRowsBudgeted(
    size,
    (py) => {
      const v = py / (size - 1);
      for (let px = 0; px < size; px++) {
        const u = px / (size - 1);
        // Elliptical Gaussian-like envelope that reaches strict 0 inside the quad border
        const dx = (u - 0.50) / 0.45;
        const dy = (v - 0.58) / 0.38;
        const r2 = dx * dx + dy * dy;
        const env = r2 >= 1 ? 0 : Math.pow(1 - r2, 2.35);

        // Gentle sideways-sheared multi-octave fine dust wisps
        const su = u * 5.8 + v * 1.4;
        const sv = v * 4.6 - u * 0.5;
        const n1 = vnoise(su, sv);
        const n2 = vnoise(su * 2.1 + 5.3, sv * 2.2 + 2.9);
        const n3 = vnoise(su * 4.4 + 11.7, sv * 4.3 + 8.1);
        const n4 = vnoise(su * 8.9 + 19.1, sv * 8.7 + 14.3);
        const fbm = n1 * 0.48 + n2 * 0.28 + n3 * 0.16 + n4 * 0.08;
        const wisp = 0.42 + 0.58 * smoothstep(0.24, 0.78, fbm);

        // Subtle denser sand-kickup core right at impact point, fading into cool air
        const du = u - 0.50;
        const dv = v - 0.60;
        const core = Math.exp(-(du * du * 14.0 + dv * dv * 20.0));
        const rawAlpha = env * (0.62 * wisp + 0.38 * core);

        // Cool moonlit limestone-dust plume with a subtle pale dusty-stone core (SR4 13a; no yellow bloom)
        const coreLift = Math.min(1, core * 0.75 + (1 - Math.min(1, Math.sqrt(r2))) * 0.20);
        const rBase = 136 + coreLift * 22 + (wisp - 0.5) * 10;
        const gBase = 148 + coreLift * 20 + (wisp - 0.5) * 9;
        const bBase = 168 + coreLift * 14 + (wisp - 0.5) * 8;

        // Zero-mean triangular dither to eliminate 8-bit banding against dark breach
        const tri = (hash(px * 3 + 17, py * 3 + 29) + hash(px * 3 + 71, py * 3 + 43) - 1.0) * 0.75;
        const idx = (py * size + px) * 4;
        d[idx] = Math.max(0, Math.min(255, Math.round(rBase + tri)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(gBase + tri)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round(bBase + tri)));
        d[idx + 3] = env <= 0 ? 0 : Math.max(0, Math.min(255, Math.round(rawAlpha * 255 + tri * 0.6)));
      }
    },
    () => {
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  );
  return tex;
}

/**
 * Generates a wispy, wind-streaked organic low desert dust texture with
 * multi-scale value-noise breakup so s13b ground mist never reads as smooth
 * horizontal gradient ribbons.
 */
function createNightGroundDustTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const hash = (ix: number, iy: number): number => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const vNoise = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  fillRowsBudgeted(
    h,
    (py) => {
      const v = py / (h - 1); // 0 top .. 1 bottom
      // Soft vertical envelope: fades to 0 near top and bottom edges, asymmetric wind curl
      const vEnv = Math.sin(Math.pow(v, 0.85) * Math.PI);
      for (let px = 0; px < w; px++) {
        const u = px / (w - 1);
        const uEnv = Math.sin(u * Math.PI);
        // Anisotropic wind-sheared multi-octave noise (wispy diagonal tendrils + fine grit)
        const shear = u * 5.2 + v * 2.1;
        const n1 = vNoise(shear, v * 4.8);
        const n2 = vNoise(u * 11.5 - v * 3.2 + 7.1, v * 9.5 + 3.4);
        const n3 = vNoise(u * 24.0 + v * 5.0 + 19.3, v * 18.0 + 11.7);
        const wisp = n1 * 0.50 + n2 * 0.32 + n3 * 0.18;
        // Carve gaps so dust breaks into organic tufts rather than a continuous band
        const carved = Math.max(0, Math.min(1, (wisp - 0.34) / 0.56));
        const alpha = Math.pow(carved, 1.35) * Math.pow(uEnv, 1.15) * Math.pow(vEnv, 1.25);

        const idx = (py * w + px) * 4;
        const shade = Math.round(168 + n2 * 36);
        data[idx] = Math.min(255, shade - 8);
        data[idx + 1] = Math.min(255, shade + 2);
        data[idx + 2] = Math.min(255, shade + 22);
        data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    },
    () => {
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  );
  return tex;
}

/**
 * Generates a soft feathered elliptical radial-alpha mask texture tinted by
 * vertex colors on the merged ground decal mesh (deep indigo contact shadows
 * under the tent, crates, and foreground rocks + warm amber oil-lamp ground
 * spill across the camp sand in s13b; 0 extra draw calls or textures).
 */
function createCampMoonShadowTexture(): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.06,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  );
  g.addColorStop(0, 'rgba(255, 255, 255, 0.80)');
  g.addColorStop(0.50, 'rgba(255, 255, 255, 0.44)');
  g.addColorStop(0.80, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle rippled moonlit desert-sand texture for the canyon-exit
 * floor apron (`escape_canyon_exit_sand_bridge`) so it blends seamlessly with
 * the canyon court floor and camp sand under moonlight.
 */
function createNightSandFloorTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const d = img.data;
  const TAU = Math.PI * 2;
  const nWarp = makeTileableNoise(4, (seed ^ 0x2419) >>> 0);
  const nDrift = makeTileableNoise(6, (seed ^ 0x8b73) >>> 0);
  const nFine = makeTileableNoise(24, (seed ^ 0x55a1) >>> 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 7);
  tex.colorSpace = THREE.SRGBColorSpace;

  // Sinuous, wind-sculpted moonlit desert sand ripples (tileable in both U and V,
  // zero ruler-straight horizontal stripes, soft crest highlights & shadowed troughs)
  fillRowsBudgeted(
    size,
    (py) => {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;
        // Smooth tileable domain warp so ripple crests curve & branch naturally like wind-blown sand
        const warp =
          Math.sin(u * TAU * 1.0 + v * TAU * 1.0 + 0.4) * 0.14 +
          Math.cos(u * TAU * 2.0 - v * TAU * 1.0 + 1.1) * 0.08 +
          (nWarp(u, v) - 0.5) * 0.22;
        const phase = (v * 6.0 + warp) * TAU;
        // Asymmetric wind-ripple profile (sharper moonlit crest, broader shadowed trough)
        const primary = Math.sin(phase) * 0.65 + Math.sin(phase * 2.0 - 0.45) * 0.22;
        // Secondary cross-swell & wind-drift variation so no uniform repeating pattern
        const drift = (nDrift(u, v) - 0.5) * 0.55;
        const fine = (nFine(u, v) - 0.5) * 0.24;

        // Natural low-contrast wind-sculpted desert sand ripples with a subtle cool starlit
        // crest sheen across the upper windward lips (Re-Judge 202 Gap 3)
        const lum = Math.max(44, Math.min(71, 55 + primary * 6.8 + drift * 7.0 + fine * 5.0));
        const crestPos = Math.max(0, primary);
        const crestBoost = crestPos * 3.0 + Math.pow(crestPos, 1.8) * 5.8;
        const idx = (py * size + px) * 4;
        d[idx] = Math.round(Math.max(0, Math.min(255, lum + 1 + crestBoost * 0.56)));
        d[idx + 1] = Math.round(Math.max(0, Math.min(255, lum + 1 + crestBoost * 0.76)));
        d[idx + 2] = Math.round(Math.max(0, Math.min(255, lum + 3 + crestBoost * 1.12)));
        d[idx + 3] = 255;
      }
    },
    () => {
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  );
  return tex;
}

/**
 * Generates an RGBA wind-rippled moonlit sand spill texture for `s13bSpillGeo`
 * with a broad organic alpha feather along the camp-facing front and open flanks
 * so the canyon exit floor dissolves seamlessly into `camp_sand_ground` at night
 * without a hard Z-intersection boundary or exposed ribbed side-wedge (D9b).
 */
function createNightSandSpillTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const d = img.data;
  const TAU = Math.PI * 2;
  const nWarp = makeTileableNoise(4, (seed ^ 0x2419) >>> 0);
  const nDrift = makeTileableNoise(6, (seed ^ 0x8b73) >>> 0);
  const nFine = makeTileableNoise(24, (seed ^ 0x55a1) >>> 0);
  const nEdge = makeTileableNoise(5, (seed ^ 0x7c31) >>> 0);
  const smooth01 = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;

  fillRowsBudgeted(
    size,
    (py) => {
      const tv = py / size; // 0 -> lz = -5.5, 1 -> lz = +22.5
      const lz = -5.5 + tv * 28.0;
      for (let px = 0; px < size; px++) {
        const tu = px / size; // 0 -> lx = -8.0, 1 -> lx = +8.0
        const lx = -8.0 + tu * 16.0;

        // World-scaled sinuous sand ripples matching s13bApronGeo frequency
        const ru = (lx * 0.028 + Math.sin(lz * 0.24) * 0.018) * 12.0;
        const rv = (lz * 0.046 + lx * 0.010 + Math.sin(lx * 0.45 + lz * 0.18) * 0.020) * 7.0;
        const wu = ((ru % 1) + 1) % 1;
        const wv = ((rv % 1) + 1) % 1;

        const warp =
          Math.sin(wu * TAU * 1.0 + wv * TAU * 1.0 + 0.4) * 0.14 +
          Math.cos(wu * TAU * 2.0 - wv * TAU * 1.0 + 1.1) * 0.08 +
          (nWarp(wu, wv) - 0.5) * 0.22;
        const phase = (wv * 6.0 + warp) * TAU;
        const primary = Math.sin(phase) * 0.65 + Math.sin(phase * 2.0 - 0.45) * 0.22;
        const drift = (nDrift(wu, wv) - 0.5) * 0.55;
        const fine = (nFine(wu, wv) - 0.5) * 0.24;

        const lum = Math.max(32, Math.min(58, 43 + primary * 5.2 + drift * 5.5 + fine * 3.8));
        const crestPos = Math.max(0, primary);
        const crestBoost = crestPos * 1.8 + Math.pow(crestPos, 1.8) * 3.2;

        // Broad organic alpha feather:
        // - Full opacity inside the bent canyon floor (lz <= 5.2, wz <= 28.0 m) so
        //   front_canyon_court_ground never pokes through in walk-out approach frames
        // - Smooth organic wind-swept dissolve across lz = 5.0..10.5 and |lx| = 1.3..3.5
        //   strictly inside the flat y = -1.20 valley of camp_sand_dunes.glb so rising
        //   flank dunes (y > -1.145 at |lx| >= 3.8) never slice a diagonal Z-buffer seam
        //   across the night sand path (Ruling 538cc #1).
        const edgeNoise = (nEdge(tu, tv) - 0.5) * 1.4;
        const contourWarp =
          Math.sin(lx * 0.46 + 0.4) * 0.95 +
          Math.cos(lx * 0.92 - 0.5) * 0.50 +
          edgeNoise;
        const frontAlpha = 1.0 - smooth01(5.0 + contourWarp * 0.45, 10.4 + contourWarp * 0.65, lz);
        const backAlpha = smooth01(-5.4, -3.2, lz);
        const flankOpenMask = smooth01(2.2, 5.4, lz);
        const leftAlpha =
          (1.0 - smooth01(2.8, 3.65, lx)) *
          (1.0 - smooth01(1.2 + edgeNoise * 0.35, 3.25 + edgeNoise * 0.35, lx) * flankOpenMask);
        const rightAlpha =
          (1.0 - smooth01(2.8, 3.65, -lx)) *
          (1.0 - smooth01(1.2 + edgeNoise * 0.35, 3.25 + edgeNoise * 0.35, -lx) * flankOpenMask);
        const alpha = Math.max(0, Math.min(1, frontAlpha * backAlpha * leftAlpha * rightAlpha));

        const idx = (py * size + px) * 4;
        d[idx] = Math.round(Math.max(0, Math.min(255, lum + 1 + crestBoost * 0.56)));
        d[idx + 1] = Math.round(Math.max(0, Math.min(255, lum + 1 + crestBoost * 0.76)));
        d[idx + 2] = Math.round(Math.max(0, Math.min(255, lum + 4 + crestBoost * 1.12)));
        d[idx + 3] = Math.round(alpha * 255);
      }
    },
    () => {
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  );
  return tex;
}

export interface ExteriorNightFramingBundle {
  group: THREE.Group;
  doorwaySealMesh: THREE.Mesh;
  doorwayCollapseRubble: THREE.InstancedMesh;
  doorwayCollapseDustGroup: THREE.Group;
  setDoorwayCollapseProgress: (progress: number, eyeZ?: number | null) => void;
  isDoorwaySealLatched: () => boolean;
  update: (t: number) => void;
  dispose: () => void;
}

/**
 * Merges an array of indexed BufferGeometries (with position, normal, uv) into
 * a single BufferGeometry to minimize draw calls on SwiftShader.
 */
function mergeIndexedGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of parts) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of parts) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    positions.set(pos.array as Float32Array, vOffset * 3);
    normals.set(norm.array as Float32Array, vOffset * 3);
    uvs.set(uv.array as Float32Array, vOffset * 2);
    if (g.index) {
      const idx = g.index.array;
      for (let k = 0; k < idx.length; k++) {
        indices[iOffset + k] = idx[k] + vOffset;
      }
      iOffset += idx.length;
    } else {
      for (let k = 0; k < pos.count; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += pos.count;
    }
    vOffset += pos.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Builds the dark canyon framing cliffs and low moonlit mist wisps for
 * `escape.s13a` and `escape.s13b`.
 */
export function createExteriorNightFraming(seed = 1): ExteriorNightFramingBundle {
  const group = new THREE.Group();
  group.name = 'escape_exterior_night_framing';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const rockTex = createCanyonRockTexture((seed ^ 0x51a3c9) >>> 0);
  if (rockTex) textures.push(rockTex);

  const rockMat = new THREE.MeshLambertMaterial({
    name: 'escape_night_s13a_rock_mat',
    color: 0xc4bcb0,
    vertexColors: true,
    ...(rockTex ? { map: rockTex } : {}),
  });
  finishEscapeS13aRock(rockMat);
  materials.push(rockMat);

  // Separate material for s13b canyon-mouth cliffs & low foreground boulders with
  // warm-to-cool moonlit sandstone shading, chipped-edge catchlights, sand-contact
  // grounding, and directional canyon-bounce fill (0 extra draw calls/textures).
  const mouthRockMat = new THREE.MeshLambertMaterial({
    name: 'escape_night_mouth_rock_mat',
    color: 0x9a9496,
    emissive: new THREE.Color(0x000000),
    vertexColors: true,
    ...(rockTex ? { map: rockTex } : {}),
  });
  finishEscapeMouthRock(mouthRockMat);
  materials.push(mouthRockMat);

  /**
   * Computes deterministic vertex-color sand-contact grounding AO, weathered
   * sandstone patina variation, and subtle cool moonlit ridge catchlights on
   * merged cliff+boulder geometry (0 extra draw calls, 0 extra textures).
   */
  const applyRockGroundingVertexColors = (geo: THREE.BufferGeometry): void => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    const n = geo.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const py = p.getY(i);
      const pz = p.getZ(i);
      const ny = n ? n.getY(i) : 0;

      // Grounding ambient occlusion where cliffs and foreground boulders meet the sand floor (y ≈ -1.20)
      const groundT = Math.max(0, Math.min(1, (py - -1.22) / 0.72));
      const groundAO = 0.40 + 0.60 * (groundT * groundT * (3 - 2 * groundT));

      // Subtle multi-frequency weathered rock patina so large boulders never read plain/uniform
      const patina =
        0.92 +
        Math.sin(px * 1.35 + pz * 1.15 + py * 0.9) * 0.08 +
        Math.cos(px * 3.1 - py * 2.4 + pz * 2.7) * 0.05;

      // Crisp cool moonlit stratified rock relief along the lower flanking canyon wall bases
      // in s13a (especially beside the right-hand fallen slab; Re-Judge 202 Gap 2)
      const isS13aLowerCliff = Math.abs(px) > 2.55 && pz < 15.5 && py > -1.16 && py < 2.6;
      let strataLift = 0;
      let strataCool = 0;
      if (isS13aLowerCliff) {
        const dipY = py + pz * 0.065 + Math.sin(pz * 0.45) * 0.14;
        const bedWave = Math.sin(dipY * 5.8) * 0.5 + 0.5;
        const sharpLedge = Math.pow(bedWave, 2.2);
        const microBed = Math.sin(dipY * 14.5 + px * 0.9) * 0.5 + 0.5;
        const baseBand = Math.max(0, Math.min(1, (py - -1.16) / 0.40)) * Math.max(0, Math.min(1, (2.6 - py) / 1.4));
        const faceMask = Math.max(0, Math.min(1, (Math.abs(n ? n.getX(i) : 0) + 0.28) / 1.1));
        const strataDelta = (sharpLedge * 0.26 + microBed * 0.08 - 0.11) * baseBand * faceMask;
        strataLift = strataDelta;
        strataCool = Math.max(0, sharpLedge * baseBand * faceMask) * 0.16;
      }

      // Subtle cool moonlit catchlight on upward-facing boulder shoulders and cliff ledges
      const rimT = Math.max(0, Math.min(1, (ny - 0.25) / 0.65));
      const rim = rimT * rimT * 0.16;

      // Low foreground cobbles & talus stones at the s13b canyon exit (pz > 16, py < -0.78)
      // catch soft dusty moonlight across both upper shoulders and grazing flanks so the
      // scattered sand-path pebbles read as weathered desert sandstone instead of dark coal
      // chips, without double-brightening s13a court limestone chips (Trials 123 & 125).
      const lowCobbleMask =
        pz > 16.0
          ? Math.max(0, Math.min(1, (-0.78 - py) / 0.30)) *
            Math.max(0, Math.min(1, (ny + 0.18) / 0.78))
          : 0;
      const cobbleDust = lowCobbleMask * 0.38;

      // Fractured sandstone bedding & cool moonlit ridge cleavage on close-up s13b canyon-mouth talus boulders
      const isMouthBoulder = pz > 16.0 && py > -1.10 && py < 0.15;
      let boulderRelief = 0;
      let boulderCool = 0;
      if (isMouthBoulder) {
        const bHeight = Math.max(0, Math.min(1, (py - -1.10) / 0.24)) * Math.max(0, Math.min(1, (0.15 - py) / 0.25));
        const bCleave = Math.sin(px * 4.8 + py * 10.5 + pz * 3.9) * 0.5 + 0.5;
        const bMicro = Math.cos(px * 9.4 - pz * 7.6 + py * 15.0) * 0.5 + 0.5;
        const bRidge = Math.pow(bCleave, 2.0) * Math.max(0, Math.min(1, (ny + 0.12) / 0.85));
        boulderRelief = ((bCleave - 0.48) * 0.24 + (bMicro - 0.5) * 0.12) * bHeight;
        boulderCool = bRidge * bHeight * 0.14;
      }

      const base = Math.max(0.24, Math.min(1.14, groundAO * patina + cobbleDust + strataLift + boulderRelief));
      colors[i * 3] = Math.min(1.18, base * (1.0 + rim * 0.75) + cobbleDust * 0.14 + strataCool * 0.45 + boulderCool * 0.55);
      colors[i * 3 + 1] = Math.min(1.18, base * (1.0 + rim * 0.95) + cobbleDust * 0.10 + strataCool * 0.68 + boulderCool * 0.76);
      colors[i * 3 + 2] = Math.min(1.24, base * (1.0 + rim * 1.25) + cobbleDust * 0.09 + strataCool * 1.00 + boulderCool * 1.05);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  };

  // -------------------------------------------------------------------------
  // 1. Slot-canyon cliffs framing escape.s13a (seals left & right sky gaps
  //    beside the tomb facade while staying strictly behind front_slot_canyon_walls
  //    so no floating grey slab pokes into the court look-back, Ruling 538cc #3).
  //    Merged into a single mesh to save 3 draw calls on escape.s13a.
  // -------------------------------------------------------------------------
  const s13aCliffSpecs: Array<[number, number, number, number, number, number, number, number, number]> = [
    [5.2, 13.5, 16.5, +1, (seed ^ 101) >>> 0, -7.65, 4.4, 8.0, 0.08],
    [5.2, 13.5, 16.5, -1, (seed ^ 202) >>> 0, 7.55, 4.4, 7.6, -0.06],
    [3.4, 11.0, 7.2, +1, (seed ^ 303) >>> 0, -6.25, 3.2, 13.6, -0.14],
    [3.4, 11.0, 7.2, -1, (seed ^ 404) >>> 0, 6.25, 3.2, 13.6, 0.14],
  ];
  const s13aCliffParts: THREE.BufferGeometry[] = [];
  for (const [w, h, d, signX, s, px, py, pz, ry] of s13aCliffSpecs) {
    const g = buildSculptedCliffGeometry(w, h, d, signX, s, 1, 10, 6);
    g.rotateY(ry);
    g.translate(px, py, pz);
    s13aCliffParts.push(g);
  }
  // Angular fractured stratified sandstone boulders seating over the smooth
  // foreground court rocks in s13a (merged into the same cliff mesh: 0 added draw calls).
  const s13aBoulderSpecs: Array<[number, number, number, number, number, number, number, number]> = [
    [1.36, 0.84, 1.12, -2.60, -0.90, 9.00, 0.35, (seed ^ 701) >>> 0],
    [0.78, 0.48, 0.66, -1.90, -1.03, 7.40, -0.48, (seed ^ 702) >>> 0],
    [1.48, 0.88, 1.24, -0.90, -0.86, 11.20, 0.82, (seed ^ 703) >>> 0],
    [0.64, 0.38, 0.54, -0.92, -1.06, 10.55, -0.22, (seed ^ 704) >>> 0],
    [0.82, 0.50, 0.68, 0.90, -1.02, 10.80, 1.15, (seed ^ 705) >>> 0],
    [0.94, 0.56, 0.78, 2.00, -0.98, 9.40, -0.74, (seed ^ 706) >>> 0],
  ];
  for (const [sx, sy, sz, px, py, pz, ry, s] of s13aBoulderSpecs) {
    // Order 495ea (c): split rock with crisp break faces, not smooth lumps.
    const b = buildAngularBoulderGeometry(sx, sy, sz, s, 2, false, true);
    b.rotateY(ry);
    b.translate(px, py, pz);
    s13aCliffParts.push(b);
  }
  // Scatter fractured limestone chips & cobbles around the s13a foreground boulder feet
  // on the flat slate-blue court slab (merged into s13aCliffsMerged: 0 extra draw calls).
  {
    const chipRand = mulberry32((seed ^ 0x51a7c) >>> 0);
    for (let bi = 0; bi < s13aBoulderSpecs.length; bi++) {
      const [bsx, , bsz, bpx, , bpz] = s13aBoulderSpecs[bi];
      const chipCount = bi === 0 || bi === 2 ? 6 : 4;
      for (let ci = 0; ci < chipCount; ci++) {
        const ang = (ci / chipCount) * Math.PI * 2 + (chipRand() - 0.5) * 0.75;
        const rad = Math.max(bsx, bsz) * (0.48 + chipRand() * 0.42);
        const cx = bpx + Math.cos(ang) * rad;
        const cz = bpz + Math.sin(ang) * rad;
        if (cx < -3.05 || cx > 3.05 || cz < 6.4 || cz > 12.2) continue;
        const csx = 0.14 + chipRand() * 0.22;
        const csy = 0.055 + chipRand() * 0.085;
        const csz = 0.12 + chipRand() * 0.20;
        const chip = new THREE.IcosahedronGeometry(0.5, 0);
        const cp = chip.attributes.position as THREE.BufferAttribute;
        for (let vi = 0; vi < cp.count; vi++) {
          let vx = cp.getX(vi) * csx;
          let vy = cp.getY(vi) * csy;
          let vz = cp.getZ(vi) * csz;
          // Flatten underside so each limestone chip seats flush on the court slab (y = -1.20)
          if (vy < 0) vy *= 0.35;
          const jitter = 0.85 + chipRand() * 0.30;
          vx *= jitter;
          vz *= jitter;
          cp.setXYZ(vi, vx, vy, vz);
        }
        chip.computeVertexNormals();
        chip.rotateY(chipRand() * Math.PI * 2);
        chip.translate(cx, -1.165 + csy * 0.18, cz);
        s13aCliffParts.push(chip);
      }
    }
  }
  const s13aCliffsMerged = mergeIndexedGeometries(s13aCliffParts);
  for (const g of s13aCliffParts) g.dispose();
  applyRockGroundingVertexColors(s13aCliffsMerged);
  geometries.push(s13aCliffsMerged);
  const s13aCliffsMesh = new THREE.Mesh(s13aCliffsMerged, rockMat);
  s13aCliffsMesh.name = 'escape_night_canyon_s13a_cliffs';
  s13aCliffsMesh.renderOrder = -10;
  group.add(s13aCliffsMesh);

  // -------------------------------------------------------------------------
  // 1b. Narrow 3D collapsed-rubble and piled-sand doorway seal (Trial 192)
  //     Fits strictly INSIDE Tomb Front's 1.20 m x 3.20 m doorway aperture
  //     (x in [-0.64, +0.64], y in [-0.08, 3.24], z in [-0.02, 0.54]) so
  //     Tomb Front's outer carved pilasters, star frieze, and both seated
  //     colossi sunburst crowns stay 100% unclipped while closing behind the
  //     player once they pass the doorway at night (no intact door, no open
  //     torch-lit Entry Ramp corridor visible on look-back).
  // -------------------------------------------------------------------------
  const doorwaySealParts: THREE.BufferGeometry[] = [];
  const doorwaySealColors: number[] = [];
  const pushSealPart = (
    partGeo: THREE.BufferGeometry,
    baseR: number,
    baseG: number,
    baseB: number,
    topHighlight: number,
    depthDarken: number,
  ): void => {
    const pos = partGeo.attributes.position as THREE.BufferAttribute;
    const nrm = partGeo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = nrm ? nrm.getY(i) : 0;
      const nz = nrm ? nrm.getZ(i) : 1;
      // Moonlight catches upward/outward-facing edges; deeper recessed cracks stay dark
      const depthFactor = Math.max(0.45, Math.min(1.15, 0.55 + z * depthDarken));
      const bevelBoost = Math.max(0, ny) * topHighlight + Math.max(0, nz) * 0.14;
      const heightShade = 0.82 + 0.18 * Math.max(0, Math.min(1, y / 3.2));
      const r = Math.max(0.08, Math.min(1.0, (baseR * depthFactor + bevelBoost) * heightShade));
      const g = Math.max(0.09, Math.min(1.0, (baseG * depthFactor + bevelBoost * 1.03) * heightShade));
      const b = Math.max(0.11, Math.min(1.0, (baseB * depthFactor + bevelBoost * 1.12) * heightShade));
      doorwaySealColors.push(r, g, b);
    }
    doorwaySealParts.push(partGeo);
  };

  // (a) Deep recessed shadow backing plug strictly inside the 1.20 x 3.20 doorway slot
  //     (blocks any bright crack or Entry Ramp torch glow from leaking between rubble stones,
  //      and sits just in front of the threshold door plane at z = 0.34 while remaining >0.70 m
  //      behind the seated guardian colossi at z = 1.05)
  const backPlug = new THREE.BoxGeometry(1.26, 3.26, 0.06, 2, 4, 1);
  backPlug.translate(0.0, 1.58, 0.34);
  pushSealPart(backPlug, 0.22, 0.24, 0.30, 0.03, 0.45);

  // (b) Steep piled moonlit sand-and-scree mound banked up inside the lower doorway
  //     (joins smoothly with the outer spilling doorway heap while staying behind colossi)
  const sandChute = new THREE.BoxGeometry(1.26, 1.72, 0.50, 8, 6, 4);
  {
    const sp = sandChute.attributes.position as THREE.BufferAttribute;
    const sandRand = mulberry32((seed ^ 9101) >>> 0);
    for (let i = 0; i < sp.count; i++) {
      let x = sp.getX(i);
      let y = sp.getY(i);
      let z = sp.getZ(i);
      const ny01 = (y + 0.86) / 1.72; // 0 at base, 1 at top crest
      const nxAbs = Math.abs(x) / 0.63;
      // Slope forward toward the court at the base, tapering back into the jammed rubble above
      const forwardSlope = (1 - ny01) * 0.24 * (1 - 0.32 * nxAbs * nxAbs);
      if (z > 0) {
        z += forwardSlope;
        // Subtle wind-scoured scree ripples
        z += Math.sin(x * 7.5 + y * 5.2) * 0.028 + (sandRand() - 0.5) * 0.018;
      }
      // Crown slightly higher in the center where sand pours down between jammed blocks
      if (ny01 > 0.5) {
        y += (1 - nxAbs * nxAbs) * 0.16 * (ny01 - 0.5) * 2;
      }
      sp.setXYZ(i, x, y, z);
    }
    sandChute.computeVertexNormals();
  }
  sandChute.translate(0.0, 0.78, 0.36);
  pushSealPart(sandChute, 0.64, 0.66, 0.72, 0.22, 1.05);

  // (c) Jammed fractured limestone lintel beams and angular collapsed rubble blocks
  //     wedged diagonally across the doorway aperture (real 3D relief & shadow crevices)
  const jammedBlockSpecs: Array<
    [number, number, number, number, number, number, number, number, number, number]
  > = [
    // [w, h, d, cx, cy, cz, rotX, rotY, rotZ, subSeed]
    // Upper choked ceiling lintel slabs wedged under the y = 3.20 soffit
    [0.82, 0.42, 0.36, -0.22, 2.98, 0.36, 0.12, 0.14, -0.18, 9201],
    [0.74, 0.44, 0.34, 0.28, 2.86, 0.40, -0.08, -0.16, 0.24, 9202],
    [0.54, 0.34, 0.30, 0.02, 3.12, 0.34, 0.06, 0.08, 0.09, 9203],
    // Mid-upper diagonal wedged fracture beams
    [0.92, 0.38, 0.34, 0.10, 2.48, 0.42, 0.10, -0.12, -0.32, 9204],
    [0.68, 0.46, 0.36, -0.30, 2.34, 0.38, -0.14, 0.18, 0.22, 9205],
    [0.62, 0.42, 0.34, 0.32, 2.04, 0.44, 0.08, -0.15, -0.16, 9206],
    // Mid-height jammed masonry chunks
    [0.78, 0.48, 0.38, -0.14, 1.84, 0.46, -0.10, 0.10, 0.28, 9207],
    [0.56, 0.40, 0.36, 0.34, 1.56, 0.48, 0.14, -0.18, -0.22, 9208],
    [0.64, 0.44, 0.38, -0.26, 1.32, 0.48, -0.08, 0.12, -0.14, 9209],
    // Lower foreground wedged boulders half-buried in the piled doorway sand
    [0.58, 0.42, 0.36, 0.18, 1.06, 0.50, 0.16, -0.14, 0.20, 9210],
    [0.54, 0.38, 0.34, -0.32, 0.72, 0.52, -0.12, 0.22, 0.15, 9211],
    [0.60, 0.36, 0.34, 0.24, 0.48, 0.54, 0.10, -0.20, -0.18, 9212],
  ];
  for (const [bw, bh, bd, cx, cy, cz, rx, ry, rz, bSeed] of jammedBlockSpecs) {
    const blk = new THREE.BoxGeometry(bw, bh, bd, 3, 2, 2);
    const bp = blk.attributes.position as THREE.BufferAttribute;
    const br = mulberry32((seed ^ bSeed) >>> 0);
    for (let i = 0; i < bp.count; i++) {
      let x = bp.getX(i);
      let y = bp.getY(i);
      let z = bp.getZ(i);
      // Chisel corners slightly into rough fractured limestone blocks
      const radial = Math.sqrt(
        (x / (bw * 0.5)) ** 2 + (y / (bh * 0.5)) ** 2 + (z / (bd * 0.5)) ** 2,
      );
      const bevel = radial > 1.15 ? 0.90 : 1.0;
      x = x * bevel + (br() - 0.5) * 0.045;
      y = y * bevel + (br() - 0.5) * 0.038;
      z = z * bevel + (br() - 0.5) * 0.042;
      bp.setXYZ(i, x, y, z);
    }
    blk.rotateX(rx);
    blk.rotateY(ry);
    blk.rotateZ(rz);
    blk.translate(cx, cy, cz);
    // Clamp strictly inside doorway slot width & height so outer carved pilasters/lintel never clip
    for (let i = 0; i < bp.count; i++) {
      bp.setX(i, Math.max(-0.63, Math.min(0.63, bp.getX(i))));
      bp.setY(i, Math.max(-0.06, Math.min(3.22, bp.getY(i))));
      bp.setZ(i, Math.max(0.18, Math.min(0.64, bp.getZ(i))));
    }
    blk.computeVertexNormals();
    const shadeVar = 0.88 + (bSeed % 5) * 0.05;
    pushSealPart(blk, 0.78 * shadeVar, 0.80 * shadeVar, 0.86 * shadeVar, 0.24, 1.15);
  }

  const doorwaySealGeo = mergeIndexedGeometries(doorwaySealParts);
  for (const g of doorwaySealParts) g.dispose();
  doorwaySealGeo.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(doorwaySealColors), 3),
  );
  geometries.push(doorwaySealGeo);
  const doorwaySealMesh = new THREE.Mesh(doorwaySealGeo, rockMat);
  doorwaySealMesh.name = 'escape_night_doorway_collapse_seal';
  doorwaySealMesh.visible = false;
  doorwaySealMesh.renderOrder = -8;
  group.add(doorwaySealMesh);

  // Short visible doorway collapse event (falling limestone rubble blocks + billowing dust)
  // driven monotonically by escapeProgress (0.60 -> 0.85 latch, dust fades 0.85 -> 0.96).
  const collapseBlockGeo = new THREE.BoxGeometry(0.42, 0.30, 0.34, 2, 2, 2);
  {
    const bp = collapseBlockGeo.attributes.position as THREE.BufferAttribute;
    const br = mulberry32((seed ^ 0x9412a) >>> 0);
    const cols = new Float32Array(bp.count * 3);
    for (let i = 0; i < bp.count; i++) {
      bp.setXYZ(
        i,
        bp.getX(i) * (0.88 + br() * 0.24),
        bp.getY(i) * (0.88 + br() * 0.24),
        bp.getZ(i) * (0.88 + br() * 0.24),
      );
      cols[i * 3] = 0.56;
      cols[i * 3 + 1] = 0.58;
      cols[i * 3 + 2] = 0.64;
    }
    collapseBlockGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    collapseBlockGeo.computeVertexNormals();
  }
  geometries.push(collapseBlockGeo);
  const COLLAPSE_RUBBLE_COUNT = 12;
  const doorwayCollapseRubble = new THREE.InstancedMesh(
    collapseBlockGeo,
    rockMat,
    COLLAPSE_RUBBLE_COUNT,
  );
  doorwayCollapseRubble.name = 'escape_night_doorway_collapse_rubble';
  doorwayCollapseRubble.visible = false;
  doorwayCollapseRubble.frustumCulled = false;
  const rubbleRand = mulberry32((seed ^ 0x9412b) >>> 0);
  const rubbleSpecs = Array.from({ length: COLLAPSE_RUBBLE_COUNT }, (_, idx) => ({
    x0: -0.52 + (idx / (COLLAPSE_RUBBLE_COUNT - 1)) * 1.04 + (rubbleRand() - 0.5) * 0.14,
    y0: 3.05 + rubbleRand() * 0.95,
    z0: 0.42 + rubbleRand() * 0.38,
    vx: (rubbleRand() - 0.5) * 0.45,
    vz: 0.55 + rubbleRand() * 0.75,
    rx0: rubbleRand() * Math.PI * 2,
    ry0: rubbleRand() * Math.PI * 2,
    rz0: rubbleRand() * Math.PI * 2,
    spinX: (rubbleRand() - 0.5) * 7.5,
    spinY: (rubbleRand() - 0.5) * 6.0,
    spinZ: (rubbleRand() - 0.5) * 7.5,
    scale: 0.68 + rubbleRand() * 0.58,
    delay: (idx % 4) * 0.08,
  }));
  const collapseTmpPos = new THREE.Vector3();
  const collapseTmpEuler = new THREE.Euler();
  const collapseTmpQuat = new THREE.Quaternion();
  const collapseTmpScale = new THREE.Vector3();
  const collapseTmpMat = new THREE.Matrix4();
  group.add(doorwayCollapseRubble);

  const doorwayCollapseDustGroup = new THREE.Group();
  doorwayCollapseDustGroup.name = 'escape_night_doorway_collapse_dust';
  doorwayCollapseDustGroup.visible = false;
  const collapseDustTex = createSandImpactHaloTexture((seed ^ 0x9412c) >>> 0);
  if (collapseDustTex) textures.push(collapseDustTex);
  const collapseDustMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_collapse_dust_mat',
    ...(collapseDustTex ? { map: collapseDustTex } : { color: 0xbcc4d2 }),
    color: 0xc2cad6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  materials.push(collapseDustMat);
  const collapseDustGeo = new THREE.PlaneGeometry(2.2, 1.8);
  geometries.push(collapseDustGeo);
  const dustPuffSpecs: Array<{ x0: number; y0: number; z0: number; vx: number; vy: number; vz: number; s0: number; s1: number; rotY: number }> = [
    { x0: -0.45, y0: 0.85, z0: 0.65, vx: -0.85, vy: 0.65, vz: 1.35, s0: 0.55, s1: 1.75, rotY: 0.25 },
    { x0: 0.45, y0: 0.90, z0: 0.68, vx: 0.85, vy: 0.70, vz: 1.30, s0: 0.55, s1: 1.80, rotY: -0.25 },
    { x0: 0.0, y0: 1.35, z0: 0.58, vx: 0.05, vy: 0.95, vz: 1.55, s0: 0.65, s1: 2.05, rotY: 0.04 },
    { x0: -0.22, y0: 0.45, z0: 0.85, vx: -0.55, vy: 0.35, vz: 1.65, s0: 0.60, s1: 1.90, rotY: 0.14 },
    { x0: 0.24, y0: 0.48, z0: 0.88, vx: 0.58, vy: 0.38, vz: 1.60, s0: 0.60, s1: 1.90, rotY: -0.14 },
    { x0: 0.0, y0: 2.05, z0: 0.52, vx: -0.10, vy: 0.75, vz: 1.10, s0: 0.50, s1: 1.65, rotY: -0.06 },
  ];
  const dustPuffMeshes = dustPuffSpecs.map((spec, idx) => {
    const m = new THREE.Mesh(collapseDustGeo, collapseDustMat);
    m.name = `escape_night_doorway_collapse_dust_${idx}`;
    m.position.set(spec.x0, spec.y0, spec.z0);
    m.rotation.y = spec.rotY;
    m.renderOrder = 2;
    doorwayCollapseDustGroup.add(m);
    return m;
  });
  group.add(doorwayCollapseDustGroup);

  const COLLAPSE_START = 0.60;
  const COLLAPSE_LATCH = 0.85;
  const DUST_END = 0.96;
  let doorwaySealLatched = false;

  const setDoorwayCollapseProgress = (rawProgress: number, eyeZ?: number | null): void => {
    const p = Math.max(0, Math.min(1, Number.isFinite(rawProgress) ? rawProgress : 0));
    const eyeInsideOrCrossingDoorway =
      eyeZ !== null && eyeZ !== undefined && Number.isFinite(eyeZ) && eyeZ < 2.0;
    if (p <= 0 || eyeInsideOrCrossingDoorway) {
      doorwaySealLatched = false;
    }
    if (eyeInsideOrCrossingDoorway || (p < COLLAPSE_START && !doorwaySealLatched)) {
      doorwaySealMesh.visible = false;
      doorwaySealMesh.position.y = 0;
      doorwayCollapseRubble.visible = false;
      doorwayCollapseDustGroup.visible = false;
      collapseDustMat.opacity = 0;
      return;
    }

    if (p < COLLAPSE_LATCH && !doorwaySealLatched) {
      const u = (p - COLLAPSE_START) / (COLLAPSE_LATCH - COLLAPSE_START);
      const dropEase = u * u;
      doorwaySealMesh.visible = true;
      doorwaySealMesh.position.y = (1 - dropEase) * 2.55;

      doorwayCollapseRubble.visible = true;
      for (let i = 0; i < COLLAPSE_RUBBLE_COUNT; i++) {
        const sp = rubbleSpecs[i];
        const lu = Math.max(0, Math.min(1, (u - sp.delay) / Math.max(0.15, 1 - sp.delay)));
        const y = Math.max(0.12, sp.y0 - lu * lu * (sp.y0 - 0.12));
        collapseTmpPos.set(sp.x0 + sp.vx * lu, y, sp.z0 + sp.vz * lu);
        collapseTmpEuler.set(
          sp.rx0 + sp.spinX * lu,
          sp.ry0 + sp.spinY * lu,
          sp.rz0 + sp.spinZ * lu,
        );
        collapseTmpQuat.setFromEuler(collapseTmpEuler);
        collapseTmpScale.setScalar(sp.scale);
        collapseTmpMat.compose(collapseTmpPos, collapseTmpQuat, collapseTmpScale);
        doorwayCollapseRubble.setMatrixAt(i, collapseTmpMat);
      }
      doorwayCollapseRubble.instanceMatrix.needsUpdate = true;

      const dustU = Math.max(0, Math.min(1, (p - 0.64) / (COLLAPSE_LATCH - 0.64)));
      doorwayCollapseDustGroup.visible = dustU > 0.01;
      collapseDustMat.opacity = 0.56 * Math.sin(dustU * Math.PI * 0.5);
      for (let i = 0; i < dustPuffSpecs.length; i++) {
        const sp = dustPuffSpecs[i];
        const m = dustPuffMeshes[i];
        m.position.set(
          sp.x0 + sp.vx * dustU * 0.72,
          sp.y0 + sp.vy * dustU * 0.72,
          sp.z0 + sp.vz * dustU * 0.72,
        );
        m.scale.setScalar(sp.s0 + (sp.s1 - sp.s0) * dustU * 0.72);
      }
      return;
    }

    // Latched shut (progress >= 0.85, matching blockout.ts collider latch threshold).
    // Monotonic latch ensures this never re-opens when walking back until reset (p === 0).
    doorwaySealLatched = true;
    doorwaySealMesh.visible = true;
    doorwaySealMesh.position.y = 0;
    doorwayCollapseRubble.visible = false;

    if (p >= COLLAPSE_LATCH && p < DUST_END) {
      const fadeU = Math.max(0, Math.min(1, (p - COLLAPSE_LATCH) / (DUST_END - COLLAPSE_LATCH)));
      const remain = 1 - fadeU;
      doorwayCollapseDustGroup.visible = remain > 0.02;
      collapseDustMat.opacity = 0.56 * remain * remain;
      const expand = 0.72 + 0.28 * fadeU;
      for (let i = 0; i < dustPuffSpecs.length; i++) {
        const sp = dustPuffSpecs[i];
        const m = dustPuffMeshes[i];
        m.position.set(
          sp.x0 + sp.vx * expand,
          sp.y0 + sp.vy * expand,
          sp.z0 + sp.vz * expand,
        );
        m.scale.setScalar(sp.s0 + (sp.s1 - sp.s0) * expand);
      }
    } else {
      doorwayCollapseDustGroup.visible = false;
      collapseDustMat.opacity = 0;
    }
  };

  // -------------------------------------------------------------------------
  // 2. Canyon-mouth framing cliffs for escape.s13b
  //    Wide enough that the entire tent, crates, table, oil lamp, dunes, and
  //    starry sky remain unobstructed in both s13b and s13b.walk.
  // -------------------------------------------------------------------------
  const s13bYaw = Math.atan2(7.055 - 1.147, 31.706 - 23.638); // ~0.632 rad
  const s13bPivot = new THREE.Group();
  s13bPivot.name = 'escape_night_canyon_s13b_mouth';
  s13bPivot.position.set(1.147, 0.0, 23.638);
  s13bPivot.rotation.y = s13bYaw;

  // In s13bPivot local space: +Z is forward toward camp, +X is camera-left, -X is camera-right
  // Keep a wide >= 7.2 m clear corridor so the canyon-exit player walk stays open
  // while both cliffs cleanly frame the outer ~18% edges of escape.s13b.
  // Merged with cleaved angular canyon-mouth foreground boulders into one mesh (-1 draw call on s13b).
  const s13bCliffParts: THREE.BufferGeometry[] = [];
  const mouthLeftGeo = buildSculptedCliffGeometry(3.0, 8.2, 4.6, -1, (seed ^ 505) >>> 0, 4, 28, 16);
  mouthLeftGeo.rotateY(-0.20);
  mouthLeftGeo.translate(5.45, 2.2, 10.6);
  mouthLeftGeo.rotateY(s13bYaw);
  mouthLeftGeo.translate(1.147, 0.0, 23.638);
  s13bCliffParts.push(mouthLeftGeo);

  const mouthRightGeo = buildSculptedCliffGeometry(3.0, 8.2, 4.6, +1, (seed ^ 606) >>> 0, 4, 28, 16);
  // Carve deeper sedimentary bedding ledges and vertical fracture crevices on the
  // right canyon wall's inward face so grazing bounced fill catches crisp 3D rock relief.
  {
    const rp = mouthRightGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) {
      let x = rp.getX(i);
      const y = rp.getY(i);
      const z = rp.getZ(i);
      if (x > 0.35) {
        const nz = z / 2.3;
        const endMask = Math.max(0, 1 - 0.35 * nz * nz);
        const shelf =
          Math.sin(y * 2.15 + 0.9) * 0.16 +
          Math.sin(y * 4.8 - z * 0.55 + 1.7) * 0.09;
        // Sharp vertical-diagonal rock fracture grooves
        const crackWave = Math.abs(Math.sin(z * 1.35 + y * 0.28 + 0.6));
        const crack = Math.pow(1 - crackWave, 4.0) * -0.22;
        x += (shelf + crack) * endMask;
        rp.setX(i, x);
      }
    }
    applyWeldedSmoothNormals(mouthRightGeo);
  }
  mouthRightGeo.rotateY(0.20);
  mouthRightGeo.translate(-5.45, 2.2, 10.6);
  mouthRightGeo.rotateY(s13bYaw);
  mouthRightGeo.translate(1.147, 0.0, 23.638);
  s13bCliffParts.push(mouthRightGeo);

  // Cleaved angular moonlit sandstone boulders seating over the smooth camp talus
  // boulders at the canyon-mouth exit (bottom-left & right foreground in s13b / canyon-out walk).
  // Coordinates measured directly from camp_canyon_cliffs_hero low foreground clusters.
  const s13bBoulderSpecs: Array<[number, number, number, number, number, number, number, number]> = [
    [3.15, 1.56, 2.70, 6.38, -0.86, 28.12, 0.38, (seed ^ 801) >>> 0],
    [1.08, 0.58, 0.94, 5.22, -1.04, 28.88, 0.72, (seed ^ 802) >>> 0],
    [2.45, 1.38, 2.30, 7.95, -0.84, 28.05, -0.45, (seed ^ 803) >>> 0],
    [2.75, 1.78, 2.40, 10.02, -0.74, 26.05, -0.58, (seed ^ 804) >>> 0],
    [2.60, 1.68, 2.90, 1.98, -0.76, 32.80, 0.95, (seed ^ 805) >>> 0],
  ];
  for (let bi = 0; bi < s13bBoulderSpecs.length; bi++) {
    const [sx, sy, sz, px, py, pz, ry, s] = s13bBoulderSpecs[bi];
    // Foreground hero boulder [0] keeps detail=2 (320 tris, welded smooth normals + normalMap);
    // smaller flanking boulders use detail=1 (80 tris) to save ~2,880 triangles on escape.s13b.
    const detail = bi === 0 ? 2 : 1;
    const b = buildAngularBoulderGeometry(sx, sy, sz, s, detail, true);
    b.rotateY(ry);
    b.translate(px, py, pz);
    s13bCliffParts.push(b);
  }
  // Scatter weathered sandstone spalls & smooth-shaded desert cobbles around the visible s13b
  // foreground boulder feet and canyon-mouth sand contact (merged: 0 extra draw calls).
  {
    const buildWeatheredCobble = (
      csx: number,
      csy: number,
      csz: number,
      rand: () => number,
    ): THREE.BufferGeometry => {
      const geo = new THREE.IcosahedronGeometry(0.5, 1);
      const cp = geo.attributes.position as THREE.BufferAttribute;
      const phA = rand() * Math.PI * 2;
      const phB = rand() * Math.PI * 2;
      for (let vi = 0; vi < cp.count; vi++) {
        let vx = cp.getX(vi);
        let vy = cp.getY(vi);
        let vz = cp.getZ(vi);
        // Smooth organic sandstone rounding + gentle directional erosion (no sharp D20 facets)
        const wave = 1.0 + Math.sin(vx * 5.2 + phA) * 0.14 + Math.cos(vz * 4.8 - vy * 3.5 + phB) * 0.11;
        vx *= csx * wave;
        vy *= csy * (0.94 + Math.sin((vx + vz) * 4.0 + phB) * 0.08);
        vz *= csz * wave;
        if (vy < 0) vy *= 0.34;
        cp.setXYZ(vi, vx, vy, vz);
      }
      // Position-welded area-weighted smooth normals so cobbles shade as weathered stone, not D20 dice
      const vertCount = cp.count;
      const keyToBucket = new Map<string, number>();
      const vertBucket = new Int32Array(vertCount);
      const nxAcc: number[] = [];
      const nyAcc: number[] = [];
      const nzAcc: number[] = [];
      for (let i = 0; i < vertCount; i++) {
        const key = `${Math.round(cp.getX(i) * 1000)},${Math.round(cp.getY(i) * 1000)},${Math.round(cp.getZ(i) * 1000)}`;
        let b = keyToBucket.get(key);
        if (b === undefined) {
          b = nxAcc.length;
          keyToBucket.set(key, b);
          nxAcc.push(0);
          nyAcc.push(0);
          nzAcc.push(0);
        }
        vertBucket[i] = b;
      }
      const v0 = new THREE.Vector3();
      const v1 = new THREE.Vector3();
      const v2 = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const fn = new THREE.Vector3();
      for (let t = 0; t < vertCount; t += 3) {
        v0.fromBufferAttribute(cp, t);
        v1.fromBufferAttribute(cp, t + 1);
        v2.fromBufferAttribute(cp, t + 2);
        e1.subVectors(v1, v0);
        e2.subVectors(v2, v0);
        fn.crossVectors(e1, e2);
        for (let k = 0; k < 3; k++) {
          const b = vertBucket[t + k];
          nxAcc[b] += fn.x;
          nyAcc[b] += fn.y;
          nzAcc[b] += fn.z;
        }
      }
      const norms = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      for (let i = 0; i < vertCount; i++) {
        const b = vertBucket[i];
        const len = Math.hypot(nxAcc[b], nyAcc[b], nzAcc[b]) || 1;
        norms[i * 3] = nxAcc[b] / len;
        norms[i * 3 + 1] = nyAcc[b] / len;
        norms[i * 3 + 2] = nzAcc[b] / len;
        uvs[i * 2] = (cp.getX(i) + cp.getZ(i)) * 1.4;
        uvs[i * 2 + 1] = (cp.getY(i) + cp.getZ(i) * 0.6) * 1.4;
      }
      geo.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      return geo;
    };

    const spallRand = mulberry32((seed ^ 0x83b1d) >>> 0);
    const spallAnchors: Array<[number, number, number, number]> = [
      // [centerX, centerZ, minR, maxR] around foreground boulders [0], [1], and right foot
      [6.38, 28.12, 1.48, 2.55],
      [5.22, 28.88, 0.58, 1.38],
      [3.85, 31.40, 0.35, 1.45],
    ];
    for (let ai = 0; ai < spallAnchors.length; ai++) {
      const [ax, az, rMin, rMax] = spallAnchors[ai];
      const count = ai === 0 ? 6 : 3;
      for (let ci = 0; ci < count; ci++) {
        const ang = (ci / count) * Math.PI * 2 + (spallRand() - 0.5) * 0.65;
        const rad = rMin + spallRand() * (rMax - rMin);
        const cx = ax + Math.cos(ang) * rad;
        const cz = az + Math.sin(ang) * rad;
        const csx = 0.16 + spallRand() * 0.28;
        const csy = 0.065 + spallRand() * 0.11;
        const csz = 0.14 + spallRand() * 0.25;
        const chip = buildWeatheredCobble(csx, csy, csz, spallRand);
        chip.rotateY(spallRand() * Math.PI * 2);
        chip.translate(cx, -1.175 + csy * 0.16, cz);
        s13bCliffParts.push(chip);
      }
    }

    // Threshold talus rubble & fractured sandstone cobbles spilling out from the
    // right canyon-mouth cliff foot across the night exit threshold (SR4 13b;
    // merged into s13bCliffsMerged: 0 extra draw calls).
    const rightTalusSpecs: Array<[number, number, number, number, number, number, number]> = [
      // [sx, sy, sz, lx, ly, lz, ry] in s13bPivot local space (-X = right cliff, +Z = out toward camp)
      [1.15, 0.56, 0.92, -3.18, -0.98, 11.35, 0.48],
      [0.78, 0.36, 0.66, -2.55, -1.06, 12.65, -0.62],
      [0.92, 0.44, 0.74, -3.45, -1.02, 14.10, 1.15],
      [0.54, 0.24, 0.46, -1.62, -1.10, 11.85, -0.35],
    ];
    for (let ti = 0; ti < rightTalusSpecs.length; ti++) {
      const [sx, sy, sz, lx, ly, lz, ry] = rightTalusSpecs[ti];
      // Detail 2 gives the close-up walking-view canyon-mouth talus boulders crisp
      // weathered sandstone cleavage shelves instead of smooth low-poly domes (Trial 118).
      const tb = buildAngularBoulderGeometry(sx, sy, sz, (seed ^ (0x9201 + ti * 37)) >>> 0, 2, true);
      tb.rotateY(ry);
      tb.translate(lx, ly, lz);
      tb.rotateY(s13bYaw);
      tb.translate(1.147, 0.0, 23.638);
      s13bCliffParts.push(tb);
    }

    const rubbleRand = mulberry32((seed ^ 0x4e71a) >>> 0);
    for (let ri = 0; ri < 14; ri++) {
      // Fan smooth-shaded weathered sandstone cobbles across the threshold from right foot toward center-left
      const t = ri / 13;
      const lx = -3.05 + t * 4.45 + (rubbleRand() - 0.5) * 1.15;
      const lz = 9.4 + rubbleRand() * 9.8;
      const csx = 0.14 + rubbleRand() * 0.28;
      const csy = 0.06 + rubbleRand() * 0.11;
      const csz = 0.12 + rubbleRand() * 0.24;
      const cobble = buildWeatheredCobble(csx, csy, csz, rubbleRand);
      cobble.rotateY(rubbleRand() * Math.PI * 2);
      cobble.translate(lx, -1.135 + csy * 0.22, lz);
      cobble.rotateY(s13bYaw);
      cobble.translate(1.147, 0.0, 23.638);
      s13bCliffParts.push(cobble);
    }
  }
  const mouthWingVertCount =
    s13bCliffParts[0].attributes.position.count + s13bCliffParts[1].attributes.position.count;
  const s13bCliffsMerged = mergeIndexedGeometries(s13bCliffParts);
  for (const g of s13bCliffParts) g.dispose();
  {
    const totalVerts = s13bCliffsMerged.attributes.position.count;
    const wingFlags = new Float32Array(totalVerts);
    wingFlags.fill(1.0, 0, mouthWingVertCount);
    s13bCliffsMerged.setAttribute('aMouthWing', new THREE.BufferAttribute(wingFlags, 1));
  }
  applyRockGroundingVertexColors(s13bCliffsMerged);
  geometries.push(s13bCliffsMerged);
  const s13bCliffsMesh = new THREE.Mesh(s13bCliffsMerged, mouthRockMat);
  s13bCliffsMesh.name = 'escape_night_canyon_s13b_cliffs';
  s13bCliffsMesh.renderOrder = -10;
  group.add(s13bCliffsMesh);

  group.add(s13bPivot);

  // -------------------------------------------------------------------------
  // 3. Billowing moonlit collapse dust mist for s13a & low ground mist for s13b
  // -------------------------------------------------------------------------
  const mistTex = createMistWispTexture((seed ^ 0x77b13) >>> 0);
  if (mistTex) textures.push(mistTex);

  const mistMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_mist_s13a_mat',
    color: 0xd2e0f4,
    ...(mistTex ? { map: mistTex } : { color: 0xb8c8dc }),
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materials.push(mistMat);

  // Four wide, floor-hugging moonlit ground-mist ribbons rolling ON TOP of the sand court
  // from both colossi feet & rubble apron across the mid-court ripples while staying
  // cleanly behind the foreground boulders and inside the canyon walls (Order 495gv Cand 4; 1 draw call).
  const s13aMistPositions: Array<[number, number, number, number, number, number]> = [
    [-1.75, 0.22, 4.4, 1.08, 0.68, 0.08],
    [1.75, 0.18, 4.8, 1.06, 0.64, -0.08],
    [-0.25, -0.08, 7.2, 1.24, 0.56, 0.04],
    [0.30, -0.22, 9.2, 1.18, 0.48, -0.05],
  ];
  const s13aMistParts: THREE.BufferGeometry[] = [];
  for (const [x, y, z, sx, sy, rotY] of s13aMistPositions) {
    const g = new THREE.PlaneGeometry(5.6, 2.0);
    g.scale(sx, sy, 1);
    g.rotateY(rotY);
    g.translate(x, y, z);
    s13aMistParts.push(g);
  }
  const s13aMistMerged = mergeIndexedGeometries(s13aMistParts);
  for (const g of s13aMistParts) g.dispose();
  geometries.push(s13aMistMerged);
  const s13aMistMesh = new THREE.Mesh(s13aMistMerged, mistMat);
  s13aMistMesh.name = 'escape_night_mist_s13a';
  group.add(s13aMistMesh);

  // Layered floor-hugging moonlit limestone-dust apron rolling across the sand court
  // between the rubble base, colossi shins, and mid-court ripples (Order 495gv Cand 4; 1 draw call).
  const impactHaloTex = createSandImpactHaloTexture((seed ^ 0x5c3a7) >>> 0);
  if (impactHaloTex) textures.push(impactHaloTex);
  const impactHaloMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_impact_halo_s13a_mat',
    color: 0xc4d4ea,
    ...(impactHaloTex ? { map: impactHaloTex } : { color: 0xb0c0d6 }),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materials.push(impactHaloMat);

  const impactHaloSpecs: Array<[number, number, number, number, number, number]> = [
    [-1.70, 0.08, 5.2, 4.8, 1.22, 0.07],
    [0.05, -0.14, 7.8, 5.8, 1.08, -0.02],
    [1.70, 0.04, 5.6, 4.6, 1.18, -0.09],
  ];
  const impactHaloParts: THREE.BufferGeometry[] = [];
  for (const [hx, hy, hz, hw, hh, hRotY] of impactHaloSpecs) {
    const g = new THREE.PlaneGeometry(hw, hh);
    g.rotateY(hRotY);
    g.translate(hx, hy, hz);
    impactHaloParts.push(g);
  }
  const impactHaloMerged = mergeIndexedGeometries(impactHaloParts);
  for (const g of impactHaloParts) g.dispose();
  geometries.push(impactHaloMerged);
  const impactHaloMesh = new THREE.Mesh(impactHaloMerged, impactHaloMat);
  impactHaloMesh.name = 'escape_night_sand_impact_mist_s13a';
  impactHaloMesh.renderOrder = 1;
  group.add(impactHaloMesh);

  // Wispy wind-broken cool silver-blue ground dust drifting across the canyon mouth
  // and camp desert floor in s13b (dedicated organic noise texture, 1 draw call).
  const s13bDustTex = createNightGroundDustTexture((seed ^ 0x44f91) >>> 0);
  if (s13bDustTex) textures.push(s13bDustTex);

  const s13bMistMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_mist_s13b_mat',
    color: 0xa4bede,
    vertexColors: true,
    ...(s13bDustTex ? { map: s13bDustTex } : {}),
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  materials.push(s13bMistMat);

  // Asymmetric, broken, wind-swept moonlit mist drifts hugging the foreground sand floor
  // plus a soft distant horizon mist veil separating the camp tent from the mesa bases (SR4 13b; Trial 117).
  // Vertex-color attenuation keeps the close-up foreground wisps gossamer in the walking view
  // while preserving full valley-mist depth behind the camp tent (Trial 150; 0 extra draw calls).
  const s13bMistSpecs: Array<[number, number, number, number, number, number, number]> = [
    [1.25, -1.04, 8.4, 1.48, 0.28, Math.PI + 0.18, 0.78],
    [-1.30, -1.02, 12.8, 1.54, 0.27, Math.PI - 0.14, 0.80],
    [0.55, -0.96, 19.0, 1.72, 0.32, Math.PI + 0.08, 0.84],
    [0.0, 0.48, 42.0, 5.8, 1.45, Math.PI, 1.00],
  ];
  const s13bMistParts: THREE.BufferGeometry[] = [];
  const s13bMistWeights: number[] = [];
  for (const [lx, ly, lz, sx, sy, rotY, weight] of s13bMistSpecs) {
    const g = new THREE.PlaneGeometry(5.2, 2.2);
    g.scale(sx, sy, 1);
    g.rotateY(rotY);
    g.translate(lx, ly, lz);
    s13bMistParts.push(g);
    s13bMistWeights.push(weight);
  }
  const s13bMistMerged = mergeIndexedGeometries(s13bMistParts);
  const mistVertColors = new Float32Array(s13bMistMerged.attributes.position.count * 4);
  let mvOff = 0;
  for (let p = 0; p < s13bMistParts.length; p++) {
    const count = s13bMistParts[p].attributes.position.count;
    const w = s13bMistWeights[p];
    for (let k = 0; k < count; k++) {
      mistVertColors[(mvOff + k) * 4] = 1.0;
      mistVertColors[(mvOff + k) * 4 + 1] = 1.0;
      mistVertColors[(mvOff + k) * 4 + 2] = 1.0;
      mistVertColors[(mvOff + k) * 4 + 3] = w;
    }
    mvOff += count;
    s13bMistParts[p].dispose();
  }
  s13bMistMerged.setAttribute('color', new THREE.BufferAttribute(mistVertColors, 4));
  geometries.push(s13bMistMerged);
  const s13bMistMesh = new THREE.Mesh(s13bMistMerged, s13bMistMat);
  s13bMistMesh.name = 'escape_night_mist_s13b_0';
  s13bPivot.add(s13bMistMesh);

  // Soft moon-shadow grounding decals (tent base, crates, s13b foreground boulders,
  // canyon-mouth feet, and s13a mound/boulders) + warm amber oil-lamp ground spill
  // merged into ONE draw call via vertex colors (0 extra draw calls or textures).
  const campShadowTex = createCampMoonShadowTexture();
  if (campShadowTex) textures.push(campShadowTex);
  const campShadowMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_camp_shadow_mat',
    color: 0xffffff,
    vertexColors: true,
    ...(campShadowTex ? { map: campShadowTex } : { color: 0x080f1e }),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  campShadowMat.customProgramCacheKey = () => 'escape-camp-shadow-mouth-cull-v1';
  campShadowMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aMouthWing;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
{
  float camLocalZ = (cameraPosition.x - 1.147) * 0.5908 + (cameraPosition.z - 23.638) * 0.8068;
  if (aMouthWing > 0.5 && camLocalZ > 12.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`,
      );
  };
  materials.push(campShadowMat);

  const shadowParts: THREE.BufferGeometry[] = [];
  const shadowColorVecs: Array<[number, number, number]> = [];
  const shadowMouthWingFlags: boolean[] = [];
  const pushDecal = (
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY: number,
    rgb: [number, number, number],
    isMouthWing = false,
  ): void => {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    if (rotY !== 0) g.rotateY(rotY);
    g.translate(x, y, z);
    shadowParts.push(g);
    shadowColorVecs.push(rgb);
    shadowMouthWingFlags.push(isMouthWing);
  };

  const shadowInk: [number, number, number] = [0.024, 0.042, 0.086];
  const deepContactInk: [number, number, number] = [0.014, 0.026, 0.056];

  // Tent tight base contact + softer cast moon shadow (CAMP_TENT [17.497, -1.20, 52.397])
  pushDecal(4.6, 4.0, 17.55, -1.168, 52.45, (10 * Math.PI) / 180, deepContactInk);
  pushDecal(6.8, 5.8, 18.25, -1.170, 53.05, (10 * Math.PI) / 180, shadowInk);
  // Adjacent closed crates contact + cast moon shadow ([20.021, -1.20, 51.375])
  pushDecal(3.2, 2.4, 20.28, -1.168, 51.62, (35 * Math.PI) / 180, deepContactInk);

  // Warm amber oil-lamp ground spill across the camp sand around CAMP_MAP_TABLE / CAMP_OIL_LAMP
  // ([24.36, -0.325, 52.154]) reaching toward the crates and tent (SR4 13b; 0 extra draw calls)
  pushDecal(13.5, 10.5, 21.2, -1.168, 52.32, 0.12, [0.22, 0.105, 0.032]);
  pushDecal(9.4, 7.8, 22.8, -1.166, 52.25, 0.14, [0.56, 0.28, 0.082]);
  pushDecal(4.8, 4.0, 24.2, -1.163, 52.18, 0.14, [1.14, 0.64, 0.20]);

  // s13b foreground boulders & canyon-mouth cliff base grounding shadows (y = -1.16)
  pushDecal(5.0, 4.2, 6.45, -1.162, 28.25, 0.38, deepContactInk);
  pushDecal(2.5, 2.1, 5.25, -1.162, 28.95, 0.72, deepContactInk);
  pushDecal(4.0, 3.4, 8.05, -1.162, 28.15, -0.45, shadowInk);
  pushDecal(4.2, 3.4, 10.10, -1.162, 26.15, -0.58, shadowInk);
  pushDecal(4.2, 4.0, 2.05, -1.162, 32.85, 0.95, shadowInk);
  // Left & right canyon-mouth cliff base aprons in world space
  const cosYaw = Math.cos(s13bYaw);
  const sinYaw = Math.sin(s13bYaw);
  const leftFootX = 1.147 + 5.45 * cosYaw + 10.6 * sinYaw;
  const leftFootZ = 23.638 - 5.45 * sinYaw + 10.6 * cosYaw;
  const rightFootX = 1.147 - 5.45 * cosYaw + 10.6 * sinYaw;
  const rightFootZ = 23.638 + 5.45 * sinYaw + 10.6 * cosYaw;
  pushDecal(5.6, 6.2, leftFootX, -1.162, leftFootZ, s13bYaw - 0.20, deepContactInk, true);
  pushDecal(5.6, 6.2, rightFootX, -1.162, rightFootZ, s13bYaw + 0.20, deepContactInk, true);
  // Contact-shadow aprons under the 4 right canyon-mouth threshold talus boulders
  // so they seat solidly into the moonlit rippled exit sand in both the walking view and s13b (Trial 112)
  const rightTalusShadowSpecs: Array<[number, number, number, number, number]> = [
    [1.15, 0.92, -3.18, 11.35, 0.48],
    [0.78, 0.66, -2.55, 12.65, -0.62],
    [0.92, 0.74, -3.45, 14.10, 1.15],
    [0.54, 0.46, -1.62, 11.85, -0.35],
  ];
  for (const [sx, sz, lx, lz, ry] of rightTalusShadowSpecs) {
    const wx = 1.147 + lx * cosYaw + lz * sinYaw;
    const wz = 23.638 - lx * sinYaw + lz * cosYaw;
    pushDecal(sx * 1.95, sz * 1.95, wx, -1.162, wz, s13bYaw + ry, deepContactInk);
  }

  // s13a doorway sand mound & per-boulder foreground contact shadows (soft moonlit grounding on rippled sand bed)
  pushDecal(5.8, 4.6, -0.20, -1.14, 4.75, 0, shadowInk);
  pushDecal(4.0, 3.0, 1.85, -1.14, 6.55, -0.18, shadowInk);
  pushDecal(2.6, 2.1, -2.52, -1.062, 9.10, 0.35, deepContactInk);
  pushDecal(1.6, 1.4, -1.86, -1.062, 7.50, -0.48, deepContactInk);
  pushDecal(2.9, 2.4, -0.84, -1.062, 11.28, 0.82, deepContactInk);
  pushDecal(1.5, 1.2, -0.88, -1.062, 10.62, -0.22, deepContactInk);
  pushDecal(1.9, 1.55, 0.94, -1.062, 10.88, 1.15, deepContactInk);
  pushDecal(2.1, 1.7, 2.04, -1.062, 9.52, -0.74, deepContactInk);

  const campShadowMerged = mergeIndexedGeometries(shadowParts);
  const shadowVertColors = new Float32Array(campShadowMerged.attributes.position.count * 3);
  const shadowWingAttr = new Float32Array(campShadowMerged.attributes.position.count);
  let svOff = 0;
  for (let p = 0; p < shadowParts.length; p++) {
    const count = shadowParts[p].attributes.position.count;
    const [r, g, b] = shadowColorVecs[p];
    const wingVal = shadowMouthWingFlags[p] ? 1.0 : 0.0;
    for (let k = 0; k < count; k++) {
      shadowVertColors[(svOff + k) * 3] = r;
      shadowVertColors[(svOff + k) * 3 + 1] = g;
      shadowVertColors[(svOff + k) * 3 + 2] = b;
      shadowWingAttr[svOff + k] = wingVal;
    }
    svOff += count;
    shadowParts[p].dispose();
  }
  campShadowMerged.setAttribute('color', new THREE.BufferAttribute(shadowVertColors, 3));
  campShadowMerged.setAttribute('aMouthWing', new THREE.BufferAttribute(shadowWingAttr, 1));
  geometries.push(campShadowMerged);
  const campShadowMesh = new THREE.Mesh(campShadowMerged, campShadowMat);
  campShadowMesh.name = 'escape_night_camp_moon_shadow';
  campShadowMesh.renderOrder = 2;
  group.add(campShadowMesh);

  // -------------------------------------------------------------------------
  // 4. Canyon-exit moonlit sand floor apron (Fix C: seals the foreground sky
  //    gap between the bent canyon floor slab and camp_sand_ground without
  //    editing Tomb Front files; sits 1.5 cm below y = -1.20 so no z-fighting)
  //    + merged s13a sculpted wind-rippled moonlit canyon-court sand bed
  //    (eliminates the sharp straight brown-vs-slate seam at z = 10.0 in s13a;
  //    0 extra draw calls, 0 extra textures, s13b vertex colors stay [1,1,1]).
  // -------------------------------------------------------------------------
  const sandFloorTex = createNightSandFloorTexture((seed ^ 0x91e4f) >>> 0);
  if (sandFloorTex) textures.push(sandFloorTex);

  const sandFloorMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_sand_floor_s13b_mat',
    color: 0xffffff,
    vertexColors: true,
    fog: true,
    ...(sandFloorTex ? { map: sandFloorTex } : { color: 0x333840 }),
  });
  materials.push(sandFloorMat);

  const s13bApronGeo = new THREE.PlaneGeometry(38, 22.5, 24, 17);
  s13bApronGeo.rotateX(-Math.PI / 2);
  s13bApronGeo.translate(8.0, 0.0, 28.25);
  const apronPos = s13bApronGeo.attributes.position as THREE.BufferAttribute;
  const s13bApronColors = new Float32Array(apronPos.count * 3);
  for (let i = 0; i < apronPos.count; i++) {
    const wx = apronPos.getX(i);
    const wz = apronPos.getZ(i);
    // Keep y = -1.215 inside the canyon mouth (wz <= 30.5) to seal the floor gap,
    // then organically tuck down to y = -1.52 across wz = 30.5..39.5 (and outer |x|)
    // so the apron settles smoothly under camp_sand_ground with zero straight line seam.
    const wave = Math.sin(wx * 0.34 + 0.6) * 1.45 + Math.cos(wx * 0.19 - 0.8) * 1.15;
    const zT = Math.max(0, Math.min(1, (wz - (30.0 + wave)) / 7.5));
    const zFade = zT * zT * (3 - 2 * zT);
    const xDist = Math.max(0, Math.abs(wx - 7.5) - 11.0);
    const xT = Math.max(0, Math.min(1, xDist / 7.5));
    const xFade = xT * xT * (3 - 2 * xT);
    const dropMask = Math.max(zFade, xFade);
    apronPos.setY(i, -1.215 - 0.34 * dropMask);
    // Gently cool and settle the outer apron rim into the moonlit camp dune floor
    const rimShade = 1.0 - 0.18 * dropMask;
    s13bApronColors[i * 3] = rimShade * (1.0 - 0.06 * dropMask);
    s13bApronColors[i * 3 + 1] = rimShade * (1.0 - 0.04 * dropMask);
    s13bApronColors[i * 3 + 2] = rimShade * (1.0 + 0.04 * dropMask);
  }
  s13bApronGeo.computeVertexNormals();

  // Extend the sculpted moonlit sand court seamlessly from the foreground (z = 18.0,
  // overlapping s13bApronGeo at z = 17.0..18.0 and tapering flush to y = -1.215 m; Ruling 538ie)
  // all the way up to the base of the collapsed doorway sand mound (z = 2.2) so no
  // flat pale-grey mid-court floor band or z = 17.4..17.5 m step interrupts the floor.
  const s13aSandGeo = new THREE.PlaneGeometry(9.2, 15.8, 18, 26);
  s13aSandGeo.rotateX(-Math.PI / 2);
  s13aSandGeo.translate(0.0, 0.0, 10.1);
  const s13aPos = s13aSandGeo.attributes.position as THREE.BufferAttribute;
  const s13aUv = s13aSandGeo.attributes.uv as THREE.BufferAttribute;
  const s13aColors = new Float32Array(s13aPos.count * 3);

  const smoothstep01 = (edge0: number, edge1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < s13aPos.count; i++) {
    const wx = s13aPos.getX(i);
    const wz = s13aPos.getZ(i);

    // Follow the underlying front court's tilted sandDriftMain ramp (centre z=3.837,
    // tilt +10.62°, rightRise +0.14m) from z ≈ 7.2 up to z ≈ 2.2 so the wind-rippled
    // moonlit sand drapes seamlessly over the pale-grey ramp into the doorway mound.
    const rightRise = Math.max(0, (wx + 1.0) / 4.5) * 0.14;
    const driftTopY = -0.595 - (wz - 3.874) * 0.1875 + rightRise + 0.068;
    const driftMask = (1.0 - smoothstep01(6.5, 7.6, wz)) * (1.0 - smoothstep01(3.2, 4.2, Math.abs(wx)));
    const slopeBaseY = Math.max(-1.080, -1.080 * (1.0 - driftMask) + driftTopY * driftMask);

    // Organic wavy rear taper tucking cleanly beneath the collapsed doorway mound (z ≈ 2.2..3.0)
    const waveEdge = Math.sin(wx * 1.15) * 0.24 + Math.cos(wx * 2.25 + 0.6) * 0.12;
    const frontFade = smoothstep01(2.15 + waveEdge, 3.05 + waveEdge, wz);

    // Broad wind-swept desert swells + curved transverse sand ripples (SR4 13a)
    const swell =
      Math.sin(wx * 0.58 + wz * 0.24) * 0.026 +
      Math.cos(wx * 0.34 - wz * 0.38 + 0.85) * 0.020;
    const ripplePhase =
      wz * 7.2 +
      Math.sin(wx * 0.82 + wz * 0.30) * 1.65 +
      Math.cos(wx * 1.55 - wz * 0.22) * 0.48;
    const ripple =
      Math.sin(ripplePhase) * 0.013 + Math.sin(ripplePhase * 2.0 + 0.6) * 0.003;
    // Slight sand banking against the left/right slot-canyon cliff bases
    const wallBank = Math.pow(Math.max(0, (Math.abs(wx) - 2.1) / 2.3), 1.8) * 0.22;

    // Deeper wind-drifted sand skirts banking up against the lower edges of the right
    // mid-ground squared rubble blocks (ESCAPE_COURT_BOULDERS [2.2, 6.5] & [2.6, 9.0])
    const cos20 = Math.cos(20 * Math.PI / 180);
    const sin20 = Math.sin(20 * Math.PI / 180);
    const r1dx = (wx - 2.2) * cos20 - (wz - 6.5) * sin20;
    const r1dz = (wx - 2.2) * sin20 + (wz - 6.5) * cos20;
    const r1Dist = Math.hypot(r1dx / 1.55, r1dz / 1.08);
    const r1Skirt = Math.pow(1.0 - smoothstep01(0.58, 1.58, r1Dist), 1.65) * 0.34;
    const r2Dist = Math.hypot((wx - 2.6) / 1.30, (wz - 9.0) / 0.88);
    const r2Skirt = Math.pow(1.0 - smoothstep01(0.56, 1.54, r2Dist), 1.65) * 0.26;
    const rubbleSkirt = Math.max(r1Skirt, r2Skirt);

    // Organic southern taper across z = 14.8..17.8 m (Ruling 538ie): smoothly lowers
    // s13aSandGeo from y = -1.080 m down to y = -1.215 m to meet s13bApronGeo flush
    // (0.00 m height step, 0.00 m horizontal gap) and tuck organically beneath Front's
    // y = -1.20 m canyon court ground along a natural wavy drift contour.
    const southWave = Math.sin(wx * 1.35 + 0.4) * 0.35 + Math.cos(wx * 2.1 - 0.5) * 0.18;
    const southTaper = smoothstep01(14.8 + southWave, 17.6 + southWave, wz);
    const sculptedY =
      (slopeBaseY - 0.18) * (1 - frontFade) +
      (slopeBaseY + (swell + ripple + wallBank) * (1 - southTaper) + rubbleSkirt) * frontFade;
    const wy = sculptedY * (1 - southTaper) + -1.215 * southTaper;
    s13aPos.setY(i, wy);
    // Gently warped world-scaled UVs so wind ripples sweep organically around boulders & walls
    s13aUv.setXY(
      i,
      wx * 0.062 + Math.sin(wz * 0.26) * 0.028,
      wz * 0.084 + Math.sin(wx * 0.52 + wz * 0.16) * 0.036,
    );

    // Moonlit crest/trough shading across the ripples, gently matching neutral moonlit sand
    // toward the southern taper so no brightness or chroma step appears across z = 14.8..17.8 m.
    const rippleSlope = Math.cos(ripplePhase); // -1 trough .. +1 crest
    const crestT = rippleSlope * 0.5 + 0.5;
    let r = (0.54 + 0.44 * crestT) * (1 - southTaper * 0.65) + 0.92 * (southTaper * 0.65);
    let g = (0.63 + 0.42 * crestT) * (1 - southTaper * 0.65) + 0.94 * (southTaper * 0.65);
    let b = (0.78 + 0.42 * crestT) * (1 - southTaper * 0.65) + 0.98 * (southTaper * 0.65);

    // Cool moonlight pool in mid-court, deeper canyon shadow near flanking walls & foreground
    const wallShadow = 1.0 - 0.52 * smoothstep01(1.9, 4.1, Math.abs(wx));
    const nearDim = 1.0 - 0.18 * smoothstep01(12.8, 16.8, wz) * (1 - southTaper);
    const courtPool = 0.92 + 0.16 * (1.0 - smoothstep01(5.2, 11.8, wz));
    let shade = wallShadow * nearDim * courtPool;

    // Soft moonlit catch on the sloped windward shoulder of the drifted-sand skirts
    // with a crisp contact-shadow tuck right where the sand meets the squared block faces
    const r1Tuck = 0.62 + 0.38 * smoothstep01(0.68, 1.02, r1Dist);
    const r2Tuck = 0.66 + 0.34 * smoothstep01(0.66, 1.00, r2Dist);
    const skirtRimBoost = 1.0 + Math.min(0.24, rubbleSkirt * 0.85);
    shade *= Math.min(r1Tuck, r2Tuck) * skirtRimBoost;

    // Grounded boulder-foot contact AO pockets around each s13a foreground boulder
    for (let bi = 0; bi < s13aBoulderSpecs.length; bi++) {
      const [bsx, , bsz, bpx, , bpz] = s13aBoulderSpecs[bi];
      const dx = (wx - bpx) / (bsx * 0.72);
      const dz = (wz - bpz) / (bsz * 0.72);
      const d = Math.hypot(dx, dz);
      shade *= 0.48 + 0.52 * smoothstep01(0.55, 1.38, d);
    }

    r *= shade;
    g *= shade;
    b *= shade;
    s13aColors[i * 3] = Math.min(1.25, r);
    s13aColors[i * 3 + 1] = Math.min(1.25, g);
    s13aColors[i * 3 + 2] = Math.min(1.30, b);
  }
  s13aSandGeo.computeVertexNormals();

  // Wind-rippled moonlit sand spill emerging from inside the bent canyon mouth through
  // the s13b threshold toward the camp. Uses an RGBA alpha-feathered CanvasTexture
  // (stock MeshBasicMaterial, 0 new shaders) and stays gently above camp_sand_ground
  // so it dissolves organically into the moonlit camp dunes without a hard Z-cut or
  // exposed ribbed side-wedge (D9b).
  const sandSpillTex = createNightSandSpillTexture((seed ^ 0x91e4f) >>> 0);
  if (sandSpillTex) textures.push(sandSpillTex);
  const sandSpillMat = new THREE.MeshBasicMaterial({
    name: 'escape_night_sand_spill_s13b_mat',
    color: 0xffffff,
    vertexColors: true,
    fog: true,
    transparent: true,
    depthWrite: false,
    ...(sandSpillTex ? { map: sandSpillTex } : { color: 0x333840 }),
  });
  materials.push(sandSpillMat);

  const s13bSpillGeo = new THREE.PlaneGeometry(16.0, 28.0, 24, 32);
  s13bSpillGeo.rotateX(-Math.PI / 2);
  s13bSpillGeo.translate(0.0, 0.0, 8.5);
  const spPos = s13bSpillGeo.attributes.position as THREE.BufferAttribute;
  const spUv = s13bSpillGeo.attributes.uv as THREE.BufferAttribute;
  const s13bSpillColors = new Float32Array(spPos.count * 3);
  for (let i = 0; i < spPos.count; i++) {
    const lx = spPos.getX(i);
    const lz = spPos.getZ(i);
    const swell =
      Math.sin(lx * 0.52 + lz * 0.26) * 0.014 +
      Math.cos(lx * 0.36 - lz * 0.40 + 0.6) * 0.010;
    // Slight sand banking near right & left canyon-mouth cliff feet
    const footBank =
      Math.pow(Math.max(0, (Math.abs(lx) - 2.4) / 3.0), 1.6) *
      0.06 *
      smoothstep01(4.0, 10.5, lz) *
      (1 - smoothstep01(12.5, 18.0, lz));
    // Stay gently above camp_sand_ground (-1.200) across the alpha-feathered zone
    // so the alpha channel handles 100% of the transition with zero Z-buffer cut.
    const wy = -1.145 + swell + footBank;
    spPos.setY(i, wy);
    spUv.setXY(i, (lx + 8.0) / 16.0, (lz + 5.5) / 28.0);

    // Smooth moonlit canyon-to-camp tonal transition (no Nyquist-aliased vertex ribs).
    const leftMouthOpen = lx > 0 ? 1.0 - smoothstep01(7.5, 12.5, lz) : 1.0;
    const cliffShade = 1.0 - 0.22 * smoothstep01(2.4, 5.2, Math.abs(lx)) * leftMouthOpen;
    const campBlend = smoothstep01(6.5, 16.0, lz);
    const openRim = Math.max(
      smoothstep01(8.0, 16.5, lz),
      smoothstep01(1.8, 5.4, lx) * smoothstep01(6.0, 12.0, lz),
    );
    const rimR = 1.0 - 0.04 * openRim;
    const rimG = 1.0 - 0.09 * openRim;
    const rimB = 1.0 - 0.19 * openRim;
    const shade = cliffShade * (0.94 + 0.08 * campBlend);
    s13bSpillColors[i * 3] = Math.min(1.12, (0.94 + 0.06 * campBlend) * shade * rimR);
    s13bSpillColors[i * 3 + 1] = Math.min(1.12, (0.94 + 0.03 * campBlend) * shade * rimG);
    s13bSpillColors[i * 3 + 2] = Math.min(1.15, 0.96 * shade * rimB);
  }
  s13bSpillGeo.setAttribute('color', new THREE.BufferAttribute(s13bSpillColors, 3));
  s13bSpillGeo.rotateY(s13bYaw);
  s13bSpillGeo.translate(1.147, 0.0, 23.638);
  s13bSpillGeo.computeVertexNormals();
  geometries.push(s13bSpillGeo);

  const sandFloorGeo = mergeIndexedGeometries([s13bApronGeo, s13aSandGeo]);
  const s13bVertCount = s13bApronGeo.attributes.position.count;
  const sandFloorColors = new Float32Array(sandFloorGeo.attributes.position.count * 3);
  sandFloorColors.set(s13bApronColors, 0);
  sandFloorColors.set(s13aColors, s13bVertCount * 3);
  sandFloorGeo.setAttribute('color', new THREE.BufferAttribute(sandFloorColors, 3));
  s13bApronGeo.dispose();
  s13aSandGeo.dispose();
  geometries.push(sandFloorGeo);

  const sandFloorMesh = new THREE.Mesh(sandFloorGeo, sandFloorMat);
  sandFloorMesh.name = 'escape_canyon_exit_sand_bridge';
  sandFloorMesh.renderOrder = -15;
  const sandSpillMesh = new THREE.Mesh(s13bSpillGeo, sandSpillMat);
  // Name includes 'mist' so nightSky.ts preserves transparent=true while scaling opacity by blend.
  sandSpillMesh.name = 'escape_canyon_exit_sand_spill_mist';
  sandSpillMesh.renderOrder = -14;
  sandFloorMesh.add(sandSpillMesh);
  group.add(sandFloorMesh);

  // Tag every exterior night framing mesh with its built Escape row so the stand-in flag pass
  // recognizes them as built night-escape geometry/FX rather than unmapped stand-ins (Roll call 538ra).
  const collapseStoneNames = new Set([
    'escape_night_canyon_s13a_cliffs',
    'escape_night_canyon_s13b_cliffs',
    'escape_night_doorway_collapse_seal',
    'escape_night_doorway_collapse_rubble',
  ]);
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const partId = collapseStoneNames.has(obj.name)
        ? 'escape.falling-ceiling-pieces'
        : 'escape.sand-streams';
      obj.userData = {
        ...obj.userData,
        unit: 'escape',
        areaId: '9',
        partId,
        isStandIn: false,
        standin: false,
      };
    }
  });

  return {
    group,
    doorwaySealMesh,
    doorwayCollapseRubble,
    doorwayCollapseDustGroup,
    setDoorwayCollapseProgress,
    isDoorwaySealLatched: () => doorwaySealLatched,
    update: (t: number) => {
      // Slow sideways drift of the sand-column impact dust halo
      impactHaloMesh.position.x = Math.sin(t * 0.24) * 0.22;
      impactHaloMesh.position.y = Math.sin(t * 0.33 + 0.8) * 0.03;
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
