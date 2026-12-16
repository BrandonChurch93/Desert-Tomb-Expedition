// The sampler (kit/05-ARCHITECTURE.md, Determinism; kit/04-LOOK.md, 8. Samples).
// rough: one sample. preview and film: their samples a frame, jittered over pixel, lens and shutter,
// accumulated in linear light, with the grade applied once after.
// One path for every tier and mode: WebGL2 core, plus one extension, EXT_color_buffer_float
// (the linear-light targets are RGBA16F for a sample and RGBA32F for the sum). npm run caps proves it by drawing.
// Where that extension is missing the page still draws: the targets fall back to what the browser can draw into
// (pickTargets below). With the extension present nothing differs from before.
import * as THREE from 'three';
import { toUnit, hashInts, hashString } from './random';
import { byteSheetsWhereFloatIsRefused } from './byteSheets';

export const EXTENSIONS_USED = ['EXT_color_buffer_float'] as const;

/** What the linear-light targets are made of: `float` is the full path, the others are fallbacks. */
export type TargetKind = 'float' | 'half-float' | 'bytes';

/**
 * The targets a browser can draw into, best first. `has` answers whether an extension is there.
 * float: RGBA16F for a sample and RGBA32F for the sum (EXT_color_buffer_float), as always.
 * half-float: RGBA16F for both (EXT_color_buffer_half_float); the sum keeps less of its small steps.
 * bytes: 8 bits for both, which every WebGL2 browser draws into; light above 1 is cut off (see storedWithCurve for the dark tones).
 */
export function pickTargets(has: (name: string) => boolean): { kind: TargetKind; sample: THREE.TextureDataType; sum: THREE.TextureDataType } {
  if (has('EXT_color_buffer_float')) return { kind: 'float', sample: THREE.HalfFloatType, sum: THREE.FloatType };
  if (has('EXT_color_buffer_half_float')) return { kind: 'half-float', sample: THREE.HalfFloatType, sum: THREE.HalfFloatType };
  return { kind: 'bytes', sample: THREE.UnsignedByteType, sum: THREE.UnsignedByteType };
}

/**
 * Whether the linear-light targets are stored with the sRGB curve (SRGB8_ALPHA8 instead of RGBA8): bytes only.
 * The browser then applies the curve as it writes and takes it off as it reads, so the shaders still add and grade
 * in linear light, but the 256 steps lie where the eye needs them: about 13 times finer in the dark tones, where
 * plain linear bytes show as bands and blocks. Float and half-float targets are never touched.
 */
export function storedWithCurve(kind: TargetKind): boolean {
  return kind === 'bytes';
}

export interface SampleJitter {
  index: number;
  count: number;
  /** Sub-pixel offset, in pixels, each from -0.5 to 0.5. */
  pixel: [number, number];
  /** A point on the lens, each from -1 to 1 inside the unit disc. */
  lens: [number, number];
  /** Where in the open shutter this sample falls, from 0 to 1. */
  shutter: number;
}

/** Radical inverse in a base: the Halton points, exact for these small counts. */
function halton(i: number, base: number): number {
  let f = 1, r = 0, n = i;
  while (n > 0) { f /= base; r += f * (n % base); n = Math.floor(n / base); }
  return r;
}

/**
 * The jitter of each sample of a frame. One sample sits at the pixel's centre, the lens's centre and the shutter's
 * opening, so the rough tier is the plain picture. The pattern is the same in every frame (a seeded turn of the
 * Halton points), so a still view does not crawl from frame to frame.
 */
export function jitterTable(seed: number, count: number): SampleJitter[] {
  const out: SampleJitter[] = [];
  if (count <= 1) return [{ index: 0, count: 1, pixel: [0, 0], lens: [0, 0], shutter: 0 }];
  const s = hashString('sampler');
  const rot = [toUnit(hashInts(seed, s, 1)), toUnit(hashInts(seed, s, 2)), toUnit(hashInts(seed, s, 3)), toUnit(hashInts(seed, s, 4))];
  const wrap = (v: number) => v - Math.floor(v);
  for (let i = 0; i < count; i++) {
    const px = wrap(halton(i + 1, 2) + rot[0]) - 0.5;
    const py = wrap(halton(i + 1, 3) + rot[1]) - 0.5;
    // lens: a point of the unit disc from two more dimensions (the square mapped to the disc)
    const a = wrap(halton(i + 1, 5) + rot[2]);
    const b = wrap(halton(i + 1, 7) + rot[3]);
    const r = Math.sqrt(a), th = 2 * Math.PI * b;
    // shutter: stratified, one sample in each equal part of the open time, in a seeded order
    const order = hashInts(seed, s, 5) % count;
    const shutter = (((i + order) % count) + wrap(halton(i + 1, 11) + rot[0])) / count;
    out.push({ index: i, count, pixel: [px, py], lens: [r * Math.cos(th), r * Math.sin(th)], shutter });
  }
  return out;
}

const VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const ACCUM = /* glsl */ `
precision highp float;
uniform sampler2D uSum; uniform sampler2D uSample; uniform float uWeight; uniform float uFirst;
in vec2 vUv; out vec4 outColor;
void main() {
  vec3 s = max(texture(uSample, vUv).rgb, vec3(0.0));
  vec3 prev = uFirst > 0.5 ? vec3(0.0) : texture(uSum, vUv).rgb;
  outColor = vec4(prev + s * uWeight, 1.0);
}`;

// The grade: exposure, one tone curve, then the sRGB transfer. Applied once, after the samples are summed.
// The look's own numbers will come from config/look.json (quality team, Phase 3); until then these are the scaffold's.
const GRADE = /* glsl */ `
precision highp float;
uniform sampler2D uSum; uniform float uExposure; uniform float uCurve;
in vec2 vUv; out vec4 outColor;
vec3 curve(vec3 x) { // a filmic curve (Narkowicz fit), plain arithmetic only
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
void main() {
  vec3 c = texture(uSum, vUv).rgb;
  c = uCurve > 0.5 ? curve(c * uExposure) : clamp(c, 0.0, 1.0);
  outColor = vec4(srgb(c), 1.0);
}`;

const COPY = /* glsl */ `
precision highp float;
uniform sampler2D uSum; in vec2 vUv; out vec4 outColor;
void main() { outColor = vec4(texture(uSum, vUv).rgb, 1.0); }`;

export class Sampler {
  readonly renderer: THREE.WebGLRenderer;
  width = 0; height = 0;
  private sample!: THREE.WebGLRenderTarget;
  private sumA!: THREE.WebGLRenderTarget;
  private sumB!: THREE.WebGLRenderTarget;
  private out!: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private accum: THREE.RawShaderMaterial; private grade: THREE.RawShaderMaterial; private copy: THREE.RawShaderMaterial;
  pixels: Uint8Array = new Uint8Array(0);
  exposure = 1;
  /** What the targets are made of in this browser (see pickTargets). */
  readonly targets: ReturnType<typeof pickTargets>;

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    const gl = renderer.getContext();
    this.targets = pickTargets((name) => Boolean(gl.getExtension(name)));
    if (this.targets.kind === 'bytes') byteSheetsWhereFloatIsRefused(renderer);
    if (this.targets.kind !== 'float') console.warn(`[sampler] this browser has no EXT_color_buffer_float: drawing into ${this.targets.kind} targets instead of float ones; the picture is coarser.`);
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.accum = mk(ACCUM, { uSum: { value: null }, uSample: { value: null }, uWeight: { value: 1 }, uFirst: { value: 1 } });
    this.grade = mk(GRADE, { uSum: { value: null }, uExposure: { value: 1 }, uCurve: { value: 1 } });
    this.copy = mk(COPY, { uSum: { value: null } });
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(tri, this.accum);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  setSize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    for (const t of [this.sample, this.sumA, this.sumB, this.out]) if (t) t.dispose();
    const base = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, samples: 0, stencilBuffer: false } as const;
    this.sample = new THREE.WebGLRenderTarget(width, height, { ...base, type: this.targets.sample, format: THREE.RGBAFormat, depthBuffer: true });
    this.sumA = new THREE.WebGLRenderTarget(width, height, { ...base, type: this.targets.sum, format: THREE.RGBAFormat, depthBuffer: false });
    this.sumB = new THREE.WebGLRenderTarget(width, height, { ...base, type: this.targets.sum, format: THREE.RGBAFormat, depthBuffer: false });
    this.out = new THREE.WebGLRenderTarget(width, height, { ...base, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false });
    if (storedWithCurve(this.targets.kind)) for (const t of [this.sample, this.sumA, this.sumB]) t.texture.colorSpace = THREE.SRGBColorSpace;
    this.width = width; this.height = height;
    this.pixels = new Uint8Array(width * height * 4);
  }

  private pass(material: THREE.RawShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  /**
   * Draws one frame: `count` samples, each drawn by `drawSample` into the given linear-light target, summed with equal
   * weight, then graded once. `curve` false writes the sum as it is (for the flat diagnostic views).
   * Leaves the picture in `pixels` (RGBA, 8 bits, top row first) and on the canvas.
   */
  draw(jitters: SampleJitter[], drawSample: (j: SampleJitter, target: THREE.WebGLRenderTarget) => void, curve: boolean, read = true): Uint8Array {
    const r = this.renderer;
    const autoClear = r.autoClear; r.autoClear = true;
    let sum = this.sumA, other = this.sumB;
    for (let i = 0; i < jitters.length; i++) {
      drawSample(jitters[i], this.sample);
      this.accum.uniforms.uSum.value = other.texture;
      this.accum.uniforms.uSample.value = this.sample.texture;
      this.accum.uniforms.uWeight.value = 1 / jitters.length;
      this.accum.uniforms.uFirst.value = i === 0 ? 1 : 0;
      this.pass(this.accum, sum);
      const t = sum; sum = other; other = t;
    }
    // `other` now holds the sum
    this.grade.uniforms.uSum.value = other.texture;
    this.grade.uniforms.uExposure.value = this.exposure;
    this.grade.uniforms.uCurve.value = curve ? 1 : 0;
    this.pass(this.grade, this.out);
    if (read) {
      const w = this.width, h = this.height;
      const raw = new Uint8Array(w * h * 4);
      r.readRenderTargetPixels(this.out, 0, 0, w, h, raw);
      const row = w * 4;
      for (let y = 0; y < h; y++) this.pixels.set(raw.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    }
    // show it
    this.copy.uniforms.uSum.value = this.out.texture;
    this.pass(this.copy, null);
    r.setRenderTarget(null);
    r.autoClear = autoClear;
    return this.pixels;
  }
}
