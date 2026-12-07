import * as THREE from 'three';
import { ESCAPE_SAND_CONES } from './spec';

/** A room-space edit of the three disconnected indoor piles. Keep the doorway
 * drift, collision, vent axes, perimeter, and the existing two growth poses. */
export function shapeGalleryDrifts(g: THREE.BufferGeometry): void {
  if (g.hasAttribute('galleryDrift')) return;
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const pins = ESCAPE_SAND_CONES.map(s => ({
    x: s.centre[0], z: s.centre[2], floor: s.centre[1] - s.size[1] / 2, height: 0,
  }));
  const which = new Int8Array(p.count).fill(-1), mask = new Float32Array(p.count);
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
    // Wind-packed shoulder, shorter lee slope and a rounded, displaced crest.
    // The deformation vanishes at the rim; do not scale the whole room mesh.
    const eased = h * h * (3 - 2 * h);
    p.setXYZ(i, a.x + x * (1 + 0.38 * shoulder) + direction * a.height * (0.22 * h + 0.12 * shoulder),
      a.floor + a.height * (0.14 * h + 0.86 * eased),
      a.z + z * (1 - 0.08 * shoulder) + a.height * h * (k === 2 ? -0.14 : 0.11));
    mask[i] = 1;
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
}

/** Matte sand with fine, distance-filtered grains instead of radial atlas stripes.
 * No added draw or texture. All original map paths remain in use outdoors. */
export function finishGalleryDrifts(m: THREE.MeshStandardMaterial): void {
  m.customProgramCacheKey = () => 'escape-interior-drift-v1';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float galleryDrift;
varying float vGalleryDrift;
varying vec3 vDriftPoint;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vGalleryDrift = galleryDrift;
vDriftPoint = position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vGalleryDrift;
varying vec3 vDriftPoint;
float grainHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
}
float driftNoise(vec2 p) {
  vec2 cell=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(grainHash(cell),grainHash(cell+vec2(1.,0.)),f.x),
             mix(grainHash(cell+vec2(0.,1.)),grainHash(cell+1.),f.x),f.y);
}`).replace('#include <map_fragment>', `#include <map_fragment>
if (vGalleryDrift > .5) {
  vec2 surface = vDriftPoint.xz + vec2(.31,.19)*vDriftPoint.y;
  vec2 grain = surface * 285.;
  float filterGrain = 1. - smoothstep(.35,1.6,max(fwidth(grain.x),fwidth(grain.y)));
  float slow = driftNoise(surface * 3.4);
  float fine = (driftNoise(grain)-.5)*filterGrain;
  float wind = sin(surface.y*26. + surface.x*8. + 5.*slow);
  diffuseColor.rgb = mix(vec3(.42,.278,.139),vec3(.56,.391,.213),slow)
    * (1. + .16*fine + .018*wind);
}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if (vGalleryDrift > .5) roughnessFactor = .97;`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
if (vGalleryDrift > .5) metalnessFactor = 0.;`)
    .replace('#include <normal_fragment_maps>', `vec3 driftNormal = normal;
#include <normal_fragment_maps>
if (vGalleryDrift > .5) normal = driftNormal;`)
    .replace('#include <aomap_fragment>', `if (vGalleryDrift < .5) {
#include <aomap_fragment>
}`);
  };
  m.needsUpdate = true;
}
