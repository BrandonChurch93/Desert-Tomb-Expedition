import {scorpion, renderer} from '../gallery-contact-status216/gallery.js';
import {resolveScorpionPartName, scorpionSurfaceForPart} from '../../../src/creatures/scorpionLoader';

// The comparison borrows the loaded textures and geometry. No replacement light,
// camera, hand, extra scene instance or change to creature time between the draws.
const parts = window.ready.then(async () => {
  const hero = await scorpion.heroReady;
  if (!hero) throw Error('Detailed scorpion did not load');
  const claws = [], body = [];
  scorpion.root.traverse(mesh => {
    if (!mesh.isMesh || mesh.userData.heroAsset !== 'blender_scorpion_r1') return;
    const isClaw = scorpionSurfaceForPart(resolveScorpionPartName(mesh.name)) === 'claw';
    if (mesh.material !== (isClaw ? hero.clawMaterial : hero.material)) throw Error(mesh.name);
    (isClaw ? claws : body).push(mesh);
  });
  if (claws.length !== 8 || claws.length + body.length !== hero.swappedMeshes)
    throw Error('Claws or body missing');
  return {hero, claws, body};
});
const sheet = document.createElement('canvas');
const ctx = sheet.getContext('2d');
window.clawPair = async (stage, full) => {
  const {hero, claws, body} = await parts;
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const sw = full ? w : 640, sh = full ? h : 360;
  if (sheet.width !== 2*sw || sheet.height !== sh) { sheet.width = 2*sw; sheet.height = sh; }
  const read = () => {
    const px = new Uint8Array(w*h*4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  let a, b, before, after;
  try {
    for (const mesh of claws) mesh.material = hero.material;
    ({jpeg: a, ...before} = await window.frame(stage, true, 'carried'));
    ctx.drawImage(renderer.domElement, 0, 0, sw, sh);
    a = full ? read() : null;
    for (const mesh of claws) mesh.material = hero.clawMaterial;
    ({jpeg: b, ...after} = await window.frame(stage, true, 'carried'));
    ctx.drawImage(renderer.domElement, sw, 0, sw, sh);
    b = full ? read() : null;
  } finally { for (const mesh of claws) mesh.material = hero.clawMaterial; }
  if (JSON.stringify(before) !== JSON.stringify(after)) throw Error('Unmatched scene: ' + stage);
  if (!after.restored || !after.rightHandVisible || after.rightGrip !== 'prybar' ||
      after.lights.join() !== 'phase3_carried_torch_light' || !(after.torchIntensity > 0) ||
      Object.keys(after.jointMatrices).length !== hero.swappedMeshes ||
      !body.every(mesh => mesh.material === hero.material)) throw Error('Invalid control at ' + stage);
  let pixels = null;
  if (full) {
    let changed = 0, oldHot = 0, newHot = 0, oldLuma = 0, newLuma = 0;
    for (let i=0; i<a.length; i+=4) {
      if (a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2]) continue;
      const y = p => .2126*p[i] + .7152*p[i+1] + .0722*p[i+2];
      changed++; oldHot += Number(a[i]>=245); newHot += Number(b[i]>=245);
      oldLuma += y(a); newLuma += y(b);
    }
    pixels = {changed, total:w*h, oldHot, newHot,
      oldMean:changed ? oldLuma/changed : null, newMean:changed ? newLuma/changed : null};
  }
  const {jointMatrices, ...compact} = after;
  return {state:full ? after : compact, pixels, claws:claws.map(m=>m.name),
    jpeg:sheet.toDataURL('image/jpeg', full ? .95 : .90)};
};
