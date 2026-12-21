// Job 5 probe: every mesh under the Key Room root with its stand-in flag, what is drawn on it, and whether it shows.
import { launch } from '../../../tools/lib/browser.mjs';
const url = process.argv[2] || 'http://127.0.0.1:5199/';
const b = await launch({ width: 640, height: 360 });
const page = b.page;
try {
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto(url);
    try { await page.waitForFunction(() => window.__DTE__ && window.__ENG__ && window.__DTE__.state && window.__DTE__.state(), undefined, { timeout: 90000 }); break; } catch (e) { console.log('retry load', String(e).slice(0, 80)); }
  }
  await page.waitForTimeout(3000);
  const run = (label) => page.evaluate((label) => {
    const eng = window.__ENG__, d = window.__DTE__;
    const inv = d.meshInventory();
    const room = eng.scene.getObjectByName('area_6_keyroom');
    const shows = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const texKind = (t) => !t ? null : (t.isDataTexture ? 'Data' : t.isCanvasTexture ? 'Canvas' : t.isCompressedTexture ? 'Compressed' : 'Image') + ':' + (t.image ? (t.image.width || 0) + 'x' + (t.image.height || 0) : 'noimg');
    const meshes = [];
    room.traverse((o) => {
      if (!(o.isMesh || o.isSprite || o.isPoints)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      meshes.push({ name: o.name, parent: o.parent && o.parent.name, part: o.userData.partId || o.userData.part || null, unit: o.userData.unit || null, standin: o.userData.isStandIn === true, shows: shows(o), geo: o.geometry && o.geometry.type, uv: !!(o.geometry && o.geometry.getAttribute && o.geometry.getAttribute('uv')), kind: o.isInstancedMesh ? 'Instanced' : o.isSkinnedMesh ? 'Skinned' : o.isSprite ? 'Sprite' : o.isPoints ? 'Points' : 'Mesh', mats: mats.map((m) => m ? m.type + '[' + ['map', 'normalMap', 'roughnessMap', 'emissiveMap'].map((s) => texKind(m[s])).filter(Boolean).join(',') + ']' : 'none') });
    });
    const st = d.state();
    return { label, walker: [st.walker.x, st.walker.z], defer: d.deferredLoadStatus().map((s) => s.id + ':' + (s.ready ? 'ready' : s.triggered ? 'loading' : '-')).join(' '), rows: inv.filter((r) => r.unit === 'keyroom' || r.parentName === 'area_6_keyroom' || (r.resolvedPartId || '').startsWith('keyroom.')), world: inv.filter((r) => r.isStandIn || r.visibleStandInCount > 0).map((r) => [r.unit, r.resolvedPartId, r.rawLabel, r.meshCount, r.visibleCount, r.standInCount, r.visibleStandInCount, r.isStandIn]), worldRows: inv.length, meshes };
  }, label);
  // into the room, for the inspection only (not a hand-play proof)
  await page.evaluate(async () => { const eng = window.__ENG__; const w = eng.walkSim.state.walker; w.x = 0.4; w.z = -67.2; w.y = -3.5; w.eyeY = w.y + eng.config.walk.eyeHeightM; w.yaw = 0.6; eng.walkSim.state.areaId = '6'; eng.blockout.ensureUnitsForZ(-67.2); });
  for (let i = 0; i < 90; i++) { await page.waitForTimeout(2000); const s = await page.evaluate(() => window.__DTE__.deferredLoadStatus().filter((s) => s.triggered && !s.ready).map((s) => s.id).join(',')); if (!s) break; if (i % 10 === 0) console.log('loading', s); }
  await page.waitForTimeout(4000);
  const a = await run('in the room, loads done');
  console.log(JSON.stringify(a));
  // the lit state (inspection only): both Key Room wall torches lit by state edit, then the room's own sync and 3 s of the page's loop
  await page.evaluate(() => { const eng = window.__ENG__; eng.walkSim.state.mechanisms.keyRoomWallTorchesLit = [true, true]; eng.syncBlockoutVisuals(); });
  await page.waitForTimeout(3000);
  const lit = await run('in the room, both wall torches lit');
  console.log('LIT ' + JSON.stringify(lit));
  const extra = await page.evaluate(() => {
    const eng = window.__ENG__; const room = eng.scene.getObjectByName('area_6_keyroom'); room.updateMatrixWorld(true);
    const out = {};
    const T = eng.scene.constructor; // not used
    for (const n of ['keyroom_door_entry', 'keyroom_door_exit', 'keyroom_bronze_key', 'keyroom_pedestal_mechanism', 'keyroom_pedestal_stone']) {
      const o = room.getObjectByName(n); if (!o) { out[n] = null; continue; }
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const pos = o.geometry.getAttribute('position');
      let box = null;
      if (pos && pos.count > 0) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); box = [bb.min.toArray().map((v) => +v.toFixed(4)), bb.max.toArray().map((v) => +v.toFixed(4))]; }
      out[n] = { matType: m.type, colorWrite: m.colorWrite, depthWrite: m.depthWrite, transparent: m.transparent, opacity: m.opacity, matVisible: m.visible, verts: pos ? pos.count : 0, box, children: o.children.map((c) => c.name), shows: (() => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; })() };
    }
    return out;
  });
  console.log('EXTRA ' + JSON.stringify(extra));
  console.log('ERRORS', b.consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 6).join(' // '));
} finally { await b.browser.close(); }
