import * as THREE from 'three';
import { ESCAPE_SAND_CONES } from './spec';

// On the return from burial: a swept ridge, a bank across the wind, then a
// low shelf. The direction is in the gallery's horizontal X/Z plane.
const profiles = [
  { angle: -0.28, stretch: 1.22, narrow: .37, lean: -.28, rise: .68, round: 1.15, tilt: .23, widen: .12 },
  { angle:  1.18, stretch:  .42, narrow: .12, lean:  .13, rise: .93, round: 2.05, tilt: -.14, widen: .80 },
  // The low shelf still catches the stream. Offset the shoulders, not the lip
  // directly under the vent: a far-off apex disappears into the moving sheet.
  { angle:  0.63, stretch:  .86, narrow: .26, lean: .035, rise: .58, round: 2.35, tilt: .16, widen: .56 },
];

/** A room-space edit of the three disconnected indoor piles. Keep the doorway
 * drift, collision, vent axes, perimeter, and the existing two growth poses. */
export function shapeGalleryDrifts(g: THREE.BufferGeometry): void {
  if (g.hasAttribute('galleryDrift')) return;
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const pins = ESCAPE_SAND_CONES.map(s => ({
    x: s.centre[0], z: s.centre[2], floor: s.centre[1] - s.size[1] / 2, height: 0,
  }));
  const which = new Int8Array(p.count).fill(-1), mask = new Float32Array(p.count);
  // Source thickness stays attached to each grain throughout both growth poses.
  const depth = new Float32Array(p.count);
  const originalNormals = n && new Float32Array(3 * p.count);
  for (let i = 0; i < p.count; i++) {
    const k = pins.findIndex(a => Math.abs(p.getZ(i) - a.z) < 1.8 && Math.abs(p.getX(i) - a.x) < 1.8);
    which[i] = k;
    if (k >= 0) pins[k].height = Math.max(pins[k].height, p.getY(i) - pins[k].floor);
    else if (originalNormals) originalNormals.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3);
  }
  for (let i = 0; i < p.count; i++) {
    const k = which[i]; if (k < 0) continue;
    const a = pins[k], x = p.getX(i) - a.x, z = p.getZ(i) - a.z;
    const h = THREE.MathUtils.clamp((p.getY(i) - a.floor) / (a.height || 1), 0, 1);
    const shoulder = 4 * h * (1 - h), direction = k === 1 ? -1 : 1;
    mask[i] = 1; depth[i] = h;
    if (h === 0) continue; // Preserve the actual paving intersection, including X/Z.
    // Retain the earlier foot exactly up to the last depth at which the
    // grain shader can expose paving. Deform only the solid body above it.
    const eased = h * h * (3 - 2 * h);
    const t = Math.min(h / 0.93, 1);
    const section = 0.94 * t*t*t*(t*(6*t-15)+10) + 0.06 * eased;
    const footX = x*(1 + .34*shoulder + .78*h*h) + direction*a.height*.19*eased;
    const footZ = z*(1 - .10*shoulder + .12*h*h) + a.height*eased*(k === 2 ? -.14 : .11);
    const body = THREE.MathUtils.smoothstep(h, .22, .54), s = profiles[k];
    const cs = Math.cos(s.angle), sn = Math.sin(s.angle);
    const u = cs*x + sn*z, v = -sn*x + cs*z;
    // The authored top is a fan ending at one vertex. Fan its first two
    // rings out and ease their vertical slope to zero, not into a flat disc.
    // Spread the shelf's deposited shoulder below its narrower lip, and let
    // the lee side fall away earlier. Neither end of the section moves.
    // Finish below the first crest ring. Moving its highest vertex would
    // alter the shared height normalisation and lift grains at the toe.
    const flank = k === 2 ? THREE.MathUtils.smoothstep(h, .22, .44)
      * (1 - THREE.MathUtils.smoothstep(h, .47, .78)) : 0;
    const upperWidth = 1 + s.widen * THREE.MathUtils.smoothstep(h, .29, .91) + .22*flank;
    const long = u*(1+s.stretch*h)*upperWidth + a.height*s.lean*eased;
    // Curve the ridge sideways along its length without shifting the vent
    // or imposing a common level summit on the last ring of vertices.
    const wide = v*(1-s.narrow*h)*upperWidth + s.lean*u*h*.42;
    const dune = 1 - Math.pow(1-h, s.round);
    const r = u/a.height, q = v/a.height;
    const lee = .035 * shoulder * Math.sin(4.4*r + 2*q + k) * Math.cos(2.9*q - .5*k);
    const crown = s.rise * (dune * (1 + s.tilt*r + .08*q) + lee)
      * (1 - flank*(.25 + .08*Math.tanh(3*r)));
    // Roll the upper slip face into the swept ridge. Keep its authored high
    // point and horizontal shape; retain some fall across the ring so it
    // catches a moving light as a slope, not as the lid of a flat cylinder.
    const roll = k === 0 && h < 1 ? .60 * THREE.MathUtils.smoothstep(h, .64, .80) : 0;
    const rolledCrown = THREE.MathUtils.lerp(crown, s.rise, roll);
    const mix = THREE.MathUtils.lerp;
    p.setXYZ(i, a.x + mix(footX, cs*long-sn*wide, body),
      a.floor + a.height * mix(section, rolledCrown, body),
      a.z + mix(footZ, sn*long+cs*wide, body));
  }
  p.needsUpdate = true;
  if (mask.some(Boolean)) {
    g.computeVertexNormals();
    const normal = g.getAttribute('normal');
    if (originalNormals) for (let i = 0; i < p.count; i++) {
      if (which[i] === -1) normal.setXYZ(i, originalNormals[3*i], originalNormals[3*i+1], originalNormals[3*i+2]);
    }
    normal.needsUpdate = true;
    g.computeBoundingBox(); g.computeBoundingSphere();
  }
  g.setAttribute('galleryDrift', new THREE.Float32BufferAttribute(mask, 1));
  g.setAttribute('galleryDepth', new THREE.Float32BufferAttribute(depth, 1));
}

/** Matte sand with fine, distance-filtered grains instead of radial atlas stripes.
 * No added draw or texture. All original map paths remain in use outdoors. */
export function finishGalleryDrifts(m: THREE.MeshStandardMaterial): void {
  const floodYUniform = { value: -3.5 };
  m.userData.galleryDriftFloodY = floodYUniform;
  m.customProgramCacheKey = () => 'escape-interior-drift-v12';
  m.onBeforeCompile = (s) => {
    s.uniforms.uEscapeFloodY = floodYUniform;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float galleryDrift;
attribute float galleryDepth;
varying float vGalleryDrift;
varying float vDriftDepth;
varying vec3 vDriftPoint;`).replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
vGalleryDrift = galleryDrift;
vDriftDepth = galleryDepth;
vDriftPoint = transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uEscapeFloodY;
varying float vGalleryDrift;
varying float vDriftDepth;
varying vec3 vDriftPoint;
float grainHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
}
float driftNoise(vec2 p) {
  vec2 cell=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(grainHash(cell),grainHash(cell+vec2(1.,0.)),f.x),
             mix(grainHash(cell+vec2(0.,1.)),grainHash(cell+1.),f.x),f.y);
}
// Interpolate adjacent slices of a solid noise field: the grit no longer
// stretches into vertical scratches on faces nearly perpendicular to paving.
float mineral(vec3 p) {
  float z=floor(p.z), f=fract(p.z); f=f*f*(3.-2.*f);
  vec2 offset=vec2(19.,37.);
  return mix(driftNoise(p.xy+mod(z,251.)*offset),
             driftNoise(p.xy+mod(z+1.,251.)*offset),f);
}
float visibleBand(vec3 p) {
  vec3 w=fwidth(p);
  return 1.-smoothstep(.4,1.35,max(max(w.x,w.y),w.z));
}`).replace('#include <map_fragment>', `#include <map_fragment>
float driftSlipHeight = 0.;
if (vGalleryDrift > .5) {
  // An opaque grain or the actual underlying surface, never a painted floor
  // colour. Stable in mound coordinates: no clock or screen-space noise.
  if (vDriftDepth < .22) {
    vec2 foot = vDriftPoint.xz;
    float edgeVariation = driftNoise(foot * vec2(13., 19.));
    float cover = smoothstep(.006, mix(.11,.22,edgeVariation), vDriftDepth);
    if (cover <= 0. || grainHash(floor(foot * 220.)) > cover) discard;
  }
  vec2 surface = vDriftPoint.xz + vec2(.31,.19)*vDriftPoint.y;
  vec3 deposit = vDriftPoint - vec3(0.,-3.5,-90.);
  vec3 coarseP = deposit*72., fineP = deposit*213.;
  float grit = (mineral(coarseP)-.5)*visibleBand(coarseP);
  float fine = (mineral(fineP)-.5)*visibleBand(fineP);
  float slow = driftNoise(surface * 3.4);
  // Short, interrupted slip faces. Warp the footprint of the wind streaks
  // instead of drawing parallel contours around every pile.
  vec2 bed = vec2(dot(surface,vec2(.89,.46)),dot(surface,vec2(-.46,.89)));
  vec2 deposits = bed * vec2(5.2,24.) + vec2(2.3*slow,3.8*driftNoise(bed*4.3));
  float slip = driftNoise(deposits);
  float windRipple = 0.5 + 0.5 * sin(bed.y * 11.5 + slow * 3.6 + slip * 1.4);
  float exposure = smoothstep(.18,.51,vDriftDepth);
  float skirtRelief = mix(.48, 1.0, exposure);
  driftSlipHeight = skirtRelief * (.0075*windRipple + .0055*slip + .0044*grit + .0014*fine);
  // Match the warm golden-ochre rising sand flood albedo and soften the contact
  // skirt where the mound emerges through the moving sand sheet (Ruling 538ch A1).
  float aboveFlood = vDriftPoint.y - uEscapeFloodY;
  if (uEscapeFloodY > -3.45 && aboveFlood < .24) {
    vec2 seamP = vDriftPoint.xz;
    float seamVar = driftNoise(seamP * vec2(9., 14.));
    float seamCover = smoothstep(.01, mix(.10, .24, seamVar), aboveFlood);
    if (seamCover <= 0. || grainHash(floor(seamP * 220.)) > seamCover) discard;
  }
  float floodTrough = mix(.78, 1.0, smoothstep(0.0, .38, max(0.0, aboveFlood)));
  vec3 bedColor = mix(vec3(.175, .092, .035), vec3(.275, .154, .064), slow * .55 + windRipple * .45);
  float quartzGlint = smoothstep(.88, .99, grainHash(floor(surface * 42.))) * (.45 + .55 * windRipple);
  diffuseColor.rgb = bedColor * floodTrough * (1. + .20*fine + skirtRelief*(.26*(windRipple-.5) + .18*(slip-.5) + .38*grit))
    + vec3(.055, .036, .014) * quartzGlint;
} else {
  // Exterior s13a doorway sand mound: 3-noise fast path with soft gravity-flow ripples,
  // mineral grit relief, and darker rubble-to-sand + court-floor contact shadows.
  vec2 extSurf = vDriftPoint.xz + vec2(.24, .18) * vDriftPoint.y;
  float moundVar = driftNoise(extSurf * 1.45);
  vec2 extBed = vec2(dot(extSurf, vec2(.96, .28)), dot(extSurf, vec2(-.28, .96)));
  float extSlip = driftNoise(extBed * vec2(2.6, 8.2) + vec2(2.6 * moundVar, 3.1 * moundVar));
  float extGrit = (driftNoise(extSurf * 44.) - .5) * visibleBand(vDriftPoint * 44.);
  float extSlopeMask = smoothstep(-.78, -.22, vDriftPoint.y);
  driftSlipHeight = extSlopeMask * (.0064 * extSlip + .0046 * extGrit);

  // Rubble-to-sand contact shadows where doorway masonry blocks seat into the mound
  float dR0 = length((vDriftPoint.xz - vec2(-.85, 2.25)) * vec2(.95, 1.35));
  float dR1 = length((vDriftPoint.xz - vec2( .10, 2.10)) * vec2(.85, 1.35));
  float dR2 = length((vDriftPoint.xz - vec2(1.05, 2.15)) * vec2(.85, 1.30));
  float dR3 = length((vDriftPoint.xz - vec2(1.85, 2.40)) * vec2(.95, 1.25));
  float dR4 = length((vDriftPoint.xz - vec2(-1.25, 2.65)) * vec2(1.05, 1.30));
  float rubbleDist = min(min(dR0, dR1), min(min(dR2, dR3), dR4));
  float rubbleAO = mix(.36, 1., smoothstep(.28, 1.32, rubbleDist));
  // Back-of-mound doorway shadow pocket behind the rubble ridge
  float backPocket = mix(.60, 1., smoothstep(1.55, 2.85, vDriftPoint.z));
  // Grounded perimeter toe shadow where the sand skirt meets the moonlit stone court
  float toeNoise = (moundVar - .5) * .14;
  float toeBlend = mix(.38, 1., smoothstep(-.95 + toeNoise, .22, vDriftPoint.y));

  // Warm-neutral weathered desert-sandstone albedo so cool moonlight shades it into
  // natural taupe-silver dune sand matching the surrounding s13a rippled court
  // without harsh diagonal corduroy stripes or cobalt saturation (SR4 13a)
  float baseLum = dot(diffuseColor.rgb, vec3(.299, .587, .114));
  float softTex = mix(.78, baseLum, .42);
  vec3 moonSand = mix(vec3(.26, .225, .185), vec3(.39, .34, .285), moundVar * .55 + extSlip * .45);
  vec3 contactTint = mix(vec3(.84, .85, .88), vec3(1.), rubbleAO * toeBlend);
  float grainMod = 1. + extSlopeMask * (.24 * (extSlip - .5) + .42 * extGrit);
  diffuseColor.rgb = vec3(softTex) * moonSand * contactTint * rubbleAO * backPocket * toeBlend * grainMod;
}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = vGalleryDrift > .5 ? .97 : .96;`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = 0.;`)
    .replace('#include <normal_fragment_maps>', `vec3 driftNormal = normal;
#include <normal_fragment_maps>
{
  // Scalar relief in metres, in camera space. Applies fine slip-face & grit
  // bump to both interior gallery drifts and the exterior s13a sand mound.
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 across = cross(dy,driftNormal), along = cross(driftNormal,dx);
  float area = dot(dx,across);
  vec3 slope = dFdx(driftSlipHeight)*across + dFdy(driftSlipHeight)*along;
  normal = normalize(max(abs(area),1e-12)*driftNormal - sign(area)*slope);
}`)
    .replace('#include <aomap_fragment>', `if (vGalleryDrift < .5) {
#include <aomap_fragment>
}`);
  };
  m.needsUpdate = true;
}
