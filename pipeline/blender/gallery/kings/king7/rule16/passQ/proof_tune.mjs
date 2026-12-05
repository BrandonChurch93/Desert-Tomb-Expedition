import { createHash } from 'node:crypto';
const before = await import('./proof/before.mjs');
const after = await import('./proof/after.mjs');
const slots = [undefined, ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [`left_${n}`, `right_${n}`])];
const template = 'A\n#include <metalnessmap_fragment>\nB\n#include <lights_fragment_end>\nC\n#include <opaque_fragment>\nD\n';
function run(mod, slot) {
  const material = { type: 'MeshStandardMaterial', userData: {}, onBeforeCompile() {}, needsUpdate: false };
  const tune = mod.kingTuneForSlot(slot);
  mod.applyKingSatinGold(material, tune);
  const shader = { fragmentShader: template, uniforms: {} };
  material.onBeforeCompile(shader, null);
  return { key: material.customProgramCacheKey(), text: createHash('sha256').update(shader.fragmentShader).digest('hex'), uniforms: JSON.stringify(shader.uniforms), tune: JSON.stringify(tune) };
}
let equal = 0, differ = 0;
for (const slot of slots) {
  const b = run(before, slot), a = run(after, slot);
  const same = b.key === a.key && b.text === a.text && b.uniforms === a.uniforms && b.tune === a.tune;
  if (slot === 'right_1') { console.log(`right_1 (King 7, the ruled slot): key before ${b.key} | after ${a.key}`); continue; }
  if (same) equal++; else { differ++; console.log(`DIFFERS ${slot}: ${b.key} | ${a.key}`); }
  console.log(`${String(slot).padEnd(9)} ${same ? 'equal' : 'DIFFERS'}  key ${a.key}  shader sha256 ${a.text.slice(0, 16)}`);
}
console.log(`PROOF against ${process.argv[2]}: ${equal} slots equal (key, tune, shader text, uniforms), ${differ} differ; right_1 left out`);
process.exit(differ ? 1 : 0);
