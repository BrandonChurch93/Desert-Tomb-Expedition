// Node-only transport. Decode the actual GLBs with the production parser. No renderer or image is opened.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
export function holdModelIO(THREE, GLTFLoader, project) {
  const pending = new Map(), originalGLB = GLTFLoader.prototype.loadAsync, originalTexture = THREE.TextureLoader.prototype.load;
  const priorWindow = globalThis.window;
  globalThis.window = priorWindow ?? {};
  GLTFLoader.prototype.loadAsync = function (url) {
    assert(!pending.has(url), 'duplicate GLB request: '+url);
    return new Promise((resolve, reject) => pending.set(url, async () => {
      try {
        assert(url.startsWith('/assets/') && !url.includes('..'));
        const bytes = fs.readFileSync(path.join(project, 'public', url.slice(1)));
        const gltf = await this.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset+bytes.byteLength), '');
        resolve(gltf);
      } catch (e) { reject(e); throw e; }
    }));
  };
  THREE.TextureLoader.prototype.load = function (_url, onLoad) {
    // The test checks geometry/pose, not image decoding, PBR appearance or actual pixels.
    const tex = new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);
    queueMicrotask(() => onLoad(tex)); return tex;
  };
  return {
    async release(url) { const go = pending.get(url); assert.ok(go, 'request not pending: '+url); pending.delete(url); await go(); },
    done() { assert.equal(pending.size,0); },
    restore() { GLTFLoader.prototype.loadAsync=originalGLB; THREE.TextureLoader.prototype.load=originalTexture;
      if(priorWindow === undefined) delete globalThis.window; else globalThis.window=priorWindow; },
  };
}
export async function packFromProject(source, project, req, extra={}) {
  const {pathToFileURL} = await import('node:url');
  const external = {name:'one-three',setup(b){
    b.onResolve({filter:/^(three($|\/)|three-mesh-bvh$)/},a=>({external:true,path:pathToFileURL(
      a.path==='three'?req.resolve('three').replace(/three\.cjs$/,'three.module.js'):
      a.path==='three-mesh-bvh'?req.resolve('three-mesh-bvh/src/index.js'):req.resolve(a.path)
    ).href}));
  }};
  const built=await req('esbuild').build({stdin:{contents:source,resolveDir:project,loader:'ts'},platform:'node',target:'node20',
    format:'esm',bundle:true,write:false,loader:{'.woff2':'dataurl'},logLevel:'silent',...extra,plugins:[external,...(extra.plugins??[])]});
  return import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'));
}
