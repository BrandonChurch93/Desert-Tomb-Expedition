// probe26.mjs --name k1_r26p [--tier film] [--verts a,b,c,...]: round 26, ONE independent trial on the shared architecture as it stands after the merge of main.
// Opens the built page as every helper does (same server, same Chromium flags, capture mode, scene blockout), with one thing added BEFORE the page loads:
// a listener on three.js's own __THREE_DEVTOOLS__ 'observe' event, so the scene and the renderer the page itself made can be read. Nothing of the page is changed,
// no shared file is written, no bake is made. Then the engine's OWN close view of King 1 ('gallery.king1.close') is drawn at film tier and kept, and by code:
//   which object(s) named bay1_king_left1 are in the drawn scene, their meshes, whether each is visible up to the root, its geometry (counts, sha256 of the position bytes),
//   what other meshes stand inside King 1's own volume (a stand-in or an older mesh drawn with him would show here),
//   the ONE material the page put on those meshes: type, name, numbers, each map's size / colour space / source address, userData.kingSatin, userData.kingTune, the program key,
//   the loaded maps' own pixels (sha256 of each whole sheet as the page holds it) and their values at given vertices' UVs (eye and skin points, picked from the glb on disk by probe26.py).
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist, ensureBuilt } from '../../../tools/lib/serve.mjs';
import { loadConfig } from '../../../tools/lib/config.mjs';
import { codeHash, checkDisk, writeJson, OUT } from '../../../tools/lib/record.mjs';
import { writePng, args, nowS } from '../../../tools/lib/session.mjs';
const a = args(); const tier = a.tier || 'film';
const picks = JSON.parse(readFileSync(join(OUT, 'king1', 'r24', 'picks26.json'), 'utf8')).picks;
const config = loadConfig({ quiet: true }); checkDisk(config, 0);
const code = codeHash(); const rebuilt = ensureBuilt(code, { quiet: true });
const server = await serveDist({ ensureFresh: false, code });
const b = await launch({ width: 1280, height: 720 });
const off = [];
b.page.on('request', (r) => { if (!r.url().startsWith(server.url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) off.push(r.url()); });
await b.page.addInitScript(() => {
  const t = new EventTarget(); window.__K1_SEEN__ = [];
  t.addEventListener('observe', (e) => { window.__K1_SEEN__.push(e.detail); });
  window.__THREE_DEVTOOLS__ = t;
});
try {
  await b.page.goto(`${server.url}?mode=capture&tier=${tier}&scene=blockout`);
  await b.page.evaluate(() => window.__DTE__.ready);
  const call = (n, ...aa) => b.page.evaluate(([n_, a_]) => window.__DTE__[n_](...a_), [n, aa]);
  await call('setFormat', 2720, 1530);
  const t0 = nowS();
  const st = await call('still', 'gallery.king1.close');
  const chunk = 6 * 1024 * 1024; let from = 0, length = Infinity, w = 0, h = 0; const parts = [];
  while (from < length) { const r = await b.page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  const file = join(OUT, 'stills', `${a.name}_close.png`);
  const png = writePng(file, { width: w, height: h, data: Buffer.concat(parts) });
  const info = await call('info');
  const dump = await b.page.evaluate(async (picks) => {
    const hex = async (buf) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf))).map((x) => x.toString(16).padStart(2, '0')).join('');
    const seen = window.__K1_SEEN__;
    const scenes = seen.filter((o) => o && o.isScene), renderers = seen.filter((o) => o && o.isWebGLRenderer);
    const out = { seen: seen.length, scenes: scenes.length, renderers: renderers.length, kings: [], othersInVolume: [], materials: [], programs: [] };
    const shownToRoot = (o) => { let v = true; for (let p = o; p; p = p.parent) v = v && p.visible; return v; };
    const rootOf = (o) => { let p = o; while (p.parent) p = p.parent; return p; };
    const mats = new Map();
    const BOX = { x: [-4.25, -3.20], y: [-2.85, 0.75], z: [-76.05, -74.75] };
    for (const sc of scenes) {
      const kingMeshes = new Set();
      const kings = []; sc.traverse((o) => { if (o.name === 'bay1_king_left1') kings.push(o); });
      for (const k of kings) {
        const row = { name: k.name, uuid: k.uuid, sceneUuid: sc.uuid, sceneChildren: sc.children.length, shownToRoot: shownToRoot(k), rootIsScene: rootOf(k) === sc, parentChain: [], meshes: [] };
        for (let p = k.parent; p; p = p.parent) row.parentChain.push(`${p.type}:${p.name || '-'}:${p.visible ? 'shown' : 'HIDDEN'}`);
        const ms = []; k.traverse((o) => { if (o.isMesh) ms.push(o); });
        for (const m of ms) {
          kingMeshes.add(m); m.updateWorldMatrix(true, false);
          const g = m.geometry, pos = g.attributes.position;
          const arr = pos.isInterleavedBufferAttribute ? null : pos.array;
          const bytes = arr ? arr.buffer.slice(arr.byteOffset, arr.byteOffset + pos.count * 3 * 4) : null;
          g.computeBoundingBox();
          const mat = m.material; if (!mats.has(mat.uuid)) mats.set(mat.uuid, mat);
          row.meshes.push({ name: m.name, shownToRoot: shownToRoot(m), frustumCulled: m.frustumCulled, castShadow: m.castShadow, receiveShadow: m.receiveShadow, layersMask: m.layers.mask, renderOrder: m.renderOrder,
            matrixWorldIsIdentity: m.matrixWorld.elements.every((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-9),
            attributes: Object.fromEntries(Object.entries(g.attributes).map(([n, at]) => [n, `${at.count} x ${at.itemSize} ${at.array ? at.array.constructor.name : 'interleaved'}`])),
            indexCount: g.index ? g.index.count : null, positionSha256: bytes ? await hex(bytes) : null,
            box: { min: g.boundingBox.min.toArray().map((v) => +v.toFixed(4)), max: g.boundingBox.max.toArray().map((v) => +v.toFixed(4)) },
            userData: m.userData, materialUuid: mat.uuid, hasOnBeforeRenderOfItsOwn: m.onBeforeRender !== Object.getPrototypeOf(m).onBeforeRender });
        }
        // values at picked vertices, read through the loaded geometry's own uv
        row.picks = {};
        const first = ms[0];
        if (first && first.geometry.attributes.uv) {
          const uv = first.geometry.attributes.uv, pos = first.geometry.attributes.position;
          for (const [name, vi] of Object.entries(picks)) row.picks[name] = { vertex: vi, position: [pos.getX(vi), pos.getY(vi), pos.getZ(vi)], uv: [uv.getX(vi), uv.getY(vi)] };
        }
        out.kings.push(row);
      }
      if (kings.length) sc.traverse((o) => {
        if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return;
        if (kingMeshes.has(o) || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        o.updateWorldMatrix(true, false);
        const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        if (o.isInstancedMesh) return;
        const inside = bb.min.x >= BOX.x[0] && bb.max.x <= BOX.x[1] && bb.min.y >= BOX.y[0] && bb.max.y <= BOX.y[1] && bb.min.z >= BOX.z[0] && bb.max.z <= BOX.z[1];
        if (inside) out.othersInVolume.push({ type: o.type, name: o.name, parent: o.parent ? o.parent.name : null, shownToRoot: shownToRoot(o), partId: o.userData && o.userData.partId, standin: o.userData && o.userData.standin,
          box: { min: bb.min.toArray().map((v) => +v.toFixed(3)), max: bb.max.toArray().map((v) => +v.toFixed(3)) }, material: o.material && (o.material.name || o.material.type) });
      });
    }
    const cv = new OffscreenCanvas(1, 1); 
    for (const mat of mats.values()) {
      const row = { uuid: mat.uuid, name: mat.name, type: mat.type, color: mat.color ? mat.color.getHexString() : null, roughness: mat.roughness, metalness: mat.metalness, aoMapIntensity: mat.aoMapIntensity, envMapIntensity: mat.envMapIntensity,
        normalScale: mat.normalScale ? mat.normalScale.toArray() : null, transparent: mat.transparent, side: mat.side, toneMapped: mat.toneMapped, hasEnvMap: !!mat.envMap, hasLightMap: !!mat.lightMap, hasEmissiveMap: !!mat.emissiveMap,
        emissive: mat.emissive ? mat.emissive.getHexString() : null, defines: mat.defines || null, userDataKeys: Object.keys(mat.userData || {}), kingSatin: mat.userData.kingSatin ?? null, kingTune: mat.userData.kingTune ?? null,
        programCacheKey: typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : null, version: mat.version, maps: {}, sameTextureFor: {} };
      const names = ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap'];
      for (const n of names) {
        const t = mat[n]; if (!t) { row.maps[n] = null; continue; }
        const im = t.image;
        const r = { textureUuid: t.uuid, sourceUuid: t.source ? t.source.uuid : null, colorSpace: t.colorSpace, flipY: t.flipY, channel: t.channel, wrapS: t.wrapS, minFilter: t.minFilter, magFilter: t.magFilter, anisotropy: t.anisotropy, generateMipmaps: t.generateMipmaps,
          imageKind: im ? im.constructor.name : null, width: im ? im.width : null, height: im ? im.height : null, src: im && (im.currentSrc || im.src) ? String(im.currentSrc || im.src).replace(location.origin, '') : null };
        row.maps[n] = r;
      }
      row.sameTextureFor = { 'aoMap = roughnessMap = metalnessMap': !!(mat.aoMap && mat.aoMap === mat.roughnessMap && mat.aoMap === mat.metalnessMap) };
      // the loaded sheets' own pixels
      row.sheets = {};
      for (const n of ['map', 'normalMap', 'roughnessMap']) {
        const t = mat[n]; if (!t || !t.image) continue; const im = t.image;
        cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' });
        cx.globalCompositeOperation = 'copy'; cx.drawImage(im, 0, 0);
        const data = cx.getImageData(0, 0, im.width, im.height).data;
        const s = { rgbaSha256: await hex(data.buffer), at: {} };
        for (const k of out.kings) for (const [name, p] of Object.entries(k.picks || {})) {
          const col = Math.min(im.width - 1, Math.max(0, Math.round(p.uv[0] * im.width - 0.5))), rw = Math.min(im.height - 1, Math.max(0, Math.round((t.flipY ? 1 - p.uv[1] : p.uv[1]) * im.height - 0.5)));
          const i = (rw * im.width + col) * 4; s.at[name] = { col, row: rw, rgb: [data[i], data[i + 1], data[i + 2]] };
        }
        row.sheets[n] = s;
      }
      out.materials.push(row);
    }
    for (const r of renderers) for (const p of (r.info.programs || [])) if (String(p.cacheKey).includes('king_gold')) out.programs.push({ name: p.name, usedTimes: p.usedTimes, cacheKeyLength: String(p.cacheKey).length, kingPart: (String(p.cacheKey).match(/[A-Za-z]*_king_gold_v3_[^,]*/) || [null])[0] });
    out.rendererInfo = renderers.map((r) => ({ programs: r.info.programs ? r.info.programs.length : null, geometries: r.info.memory.geometries, textures: r.info.memory.textures, toneMapping: r.toneMapping, toneMappingExposure: r.toneMappingExposure, outputColorSpace: r.outputColorSpace }));
    return out;
  }, picks);
  const rec = { what: 'out/work/king1/probe26.mjs', view: 'gallery.king1.close', tier, codeHash: code, rebuilt, offOriginRequests: off, still: st, seconds: +(nowS() - t0).toFixed(1), file: png.path, bytes: png.bytes, fileSha256: png.fileSha256, engineInfo: info, dump };
  writeJson(file.replace(/\.png$/, '.json'), rec);
  console.log(file, png.fileSha256, JSON.stringify({ scenes: dump.scenes, renderers: dump.renderers, kings: dump.kings.length, meshes: dump.kings.map((k) => k.meshes.length), others: dump.othersInVolume.length, materials: dump.materials.length, programs: dump.programs.length }));
} finally { await b.browser.close(); await server.close(); }
