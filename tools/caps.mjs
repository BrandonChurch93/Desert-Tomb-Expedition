// npm run caps: the graphics limits of this machine and browser, and which extensions are there.
import { launch } from './lib/browser.mjs';
import { baseRecord, writeJson, OUT } from './lib/record.mjs';
import { join } from 'node:path';

const { browser, page, chromiumInfo } = await launch({ width: 640, height: 360 });
let caps;
try {
  await page.goto('about:blank');
  caps = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return { webgl2: false, webgl1: !!document.createElement('canvas').getContext('webgl') };
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const P = (n) => gl.getParameter(n);
    const limits = {
      MAX_TEXTURE_SIZE: P(gl.MAX_TEXTURE_SIZE),
      MAX_CUBE_MAP_TEXTURE_SIZE: P(gl.MAX_CUBE_MAP_TEXTURE_SIZE),
      MAX_3D_TEXTURE_SIZE: P(gl.MAX_3D_TEXTURE_SIZE),
      MAX_ARRAY_TEXTURE_LAYERS: P(gl.MAX_ARRAY_TEXTURE_LAYERS),
      MAX_RENDERBUFFER_SIZE: P(gl.MAX_RENDERBUFFER_SIZE),
      MAX_VIEWPORT_DIMS: Array.from(P(gl.MAX_VIEWPORT_DIMS)),
      MAX_TEXTURE_IMAGE_UNITS: P(gl.MAX_TEXTURE_IMAGE_UNITS),
      MAX_COMBINED_TEXTURE_IMAGE_UNITS: P(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),
      MAX_VERTEX_TEXTURE_IMAGE_UNITS: P(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS),
      MAX_VERTEX_ATTRIBS: P(gl.MAX_VERTEX_ATTRIBS),
      MAX_VERTEX_UNIFORM_VECTORS: P(gl.MAX_VERTEX_UNIFORM_VECTORS),
      MAX_FRAGMENT_UNIFORM_VECTORS: P(gl.MAX_FRAGMENT_UNIFORM_VECTORS),
      MAX_VARYING_VECTORS: P(gl.MAX_VARYING_VECTORS),
      MAX_DRAW_BUFFERS: P(gl.MAX_DRAW_BUFFERS),
      MAX_COLOR_ATTACHMENTS: P(gl.MAX_COLOR_ATTACHMENTS),
      MAX_SAMPLES: P(gl.MAX_SAMPLES),
      MAX_UNIFORM_BUFFER_BINDINGS: P(gl.MAX_UNIFORM_BUFFER_BINDINGS),
      MAX_ELEMENTS_VERTICES: P(gl.MAX_ELEMENTS_VERTICES),
      MAX_ELEMENTS_INDICES: P(gl.MAX_ELEMENTS_INDICES),
      ALIASED_LINE_WIDTH_RANGE: Array.from(P(gl.ALIASED_LINE_WIDTH_RANGE)),
      ALIASED_POINT_SIZE_RANGE: Array.from(P(gl.ALIASED_POINT_SIZE_RANGE)),
    };
    const prec = (shader, type) => { const p = gl.getShaderPrecisionFormat(shader, type); return p ? [p.rangeMin, p.rangeMax, p.precision] : null; };
    // Proof by use, not by name: can a float colour target be drawn to and read back?
    const proveTarget = (internal, format, type) => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, 4, 4, 0, format, type, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      let readBack = null;
      if (ok) { gl.clearColor(0.25, 1.5, 3.0, 1.0); gl.clear(gl.COLOR_BUFFER_BIT); const px = new Float32Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); readBack = Array.from(px); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tex);
      return { complete: ok, readBack, error: gl.getError() };
    };
    const supported = gl.getSupportedExtensions() || [];
    const cbf = gl.getExtension('EXT_color_buffer_float');
    const proofs = {
      EXT_color_buffer_float: { present: !!cbf, RGBA16F: cbf ? proveTarget(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT) : null, RGBA32F: cbf ? proveTarget(gl.RGBA32F, gl.RGBA, gl.FLOAT) : null },
    };
    return {
      webgl2: true,
      version: P(gl.VERSION),
      shadingLanguageVersion: P(gl.SHADING_LANGUAGE_VERSION),
      vendor: P(gl.VENDOR),
      renderer: P(gl.RENDERER),
      unmaskedVendor: dbg ? P(dbg.UNMASKED_VENDOR_WEBGL) : null,
      unmaskedRenderer: dbg ? P(dbg.UNMASKED_RENDERER_WEBGL) : null,
      contextAttributes: gl.getContextAttributes(),
      limits,
      precision: {
        fragmentHighFloat: prec(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT), fragmentMediumFloat: prec(gl.FRAGMENT_SHADER, gl.MEDIUM_FLOAT),
        vertexHighFloat: prec(gl.VERTEX_SHADER, gl.HIGH_FLOAT), fragmentHighInt: prec(gl.FRAGMENT_SHADER, gl.HIGH_INT),
      },
      extensions: supported.slice().sort(),
      proofs,
      userAgent: navigator.userAgent,
      hardwareConcurrency: navigator.hardwareConcurrency,
      xr: 'xr' in navigator,
    };
  });
} finally {
  await browser.close();
}
const software = /swiftshader|llvmpipe|software/i.test(`${caps.unmaskedRenderer} ${caps.renderer}`);
const report = { ...baseRecord({ what: 'npm run caps', format: 'none', tier: 'none' }), browser: chromiumInfo, software, caps };
const file = join(OUT, 'caps', 'caps.json');
writeJson(file, report);
console.log(`WebGL2: ${caps.webgl2 ? 'yes' : 'NO'}`);
console.log(`renderer: ${caps.unmaskedRenderer || caps.renderer}`);
console.log(`browser: ${chromiumInfo.version} (playwright cache revision ${chromiumInfo.revision}, ${chromiumInfo.kind})`);
console.log(`executable: ${chromiumInfo.executablePath}`);
console.log(`software drawing: ${software ? 'yes' : 'no'}`);
if (caps.webgl2) {
  console.log(`MAX_TEXTURE_SIZE ${caps.limits.MAX_TEXTURE_SIZE}, MAX_CUBE_MAP_TEXTURE_SIZE ${caps.limits.MAX_CUBE_MAP_TEXTURE_SIZE}, MAX_TEXTURE_IMAGE_UNITS ${caps.limits.MAX_TEXTURE_IMAGE_UNITS}, MAX_SAMPLES ${caps.limits.MAX_SAMPLES}`);
  console.log(`extensions (${caps.extensions.length}): ${caps.extensions.join(', ')}`);
  console.log(`EXT_color_buffer_float proved by drawing: ${JSON.stringify(caps.proofs.EXT_color_buffer_float)}`);
}
console.log(`written: ${file}`);
if (!caps.webgl2) { console.error('BLOCKER: no WebGL2 context in this browser.'); process.exit(1); }
