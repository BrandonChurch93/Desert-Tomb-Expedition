#!/usr/bin/env node
/**
 * Ruling 538mh item 3: the stand-in rows of the Blade Bridge room, read from the built page.
 *
 * Opens the built page (rough tier, seed 7), reads `meshInventory()` at the start (fires out) and in the
 * staged view `bridge.test` (basin and far bowls lit), and asks `standinsInView()` from the staged view and
 * from four eyes in the room. No picture is saved or opened.
 *
 * Exit 1 if a mesh of `bridge.shaft` or of `bridge.ledges-at-the-two-ends-of-the-bridge` is drawn with the
 * stand-in flag on. The dust motes are printed, not judged (they have no row in parts/PARTS.json).
 *
 *   node tools/bridge-standin-rows.mjs
 */
import { openSession } from './lib/session.mjs';

const PARTS = ['bridge.shaft', 'bridge.ledges-at-the-two-ends-of-the-bridge'];
const EYES = {
  'near ledge, looking to the far door': [[0, -1.85, -55], [0, -1.85, -64]],
  'far ledge, looking back': [[0, -1.85, -64], [0, -1.85, -55]],
  'mid bridge, looking down': [[0, -1.85, -59.75], [0.5, -12, -59.5]],
  'mid bridge, looking up': [[0, -1.85, -59.75], [0.5, 4, -59.5]],
};

const s = await openSession({ mode: 'capture', tier: 'rough', seed: 7, width: 640, height: 360, quiet: true });
let bad = 0;
try {
  const rows = async (label) => {
    const all = await s.call('meshInventory');
    const mine = all.filter((r) => r.unit === 'bridge' && (PARTS.includes(r.resolvedPartId) || r.rawLabel === 'bridge_dust_motes'));
    for (const r of mine) {
      console.log(`${label} | ${r.rawLabel} | meshes ${r.meshCount} | drawn ${r.visibleCount} | flagged ${r.standInCount} | flagged and drawn ${r.visibleStandInCount}`);
      if (PARTS.includes(r.resolvedPartId) && r.visibleStandInCount > 0) bad += 1;
    }
  };
  const inView = async (label) => {
    const v = await s.call('standinsInView');
    const mine = v.parts.filter((p) => p.unit === 'bridge');
    console.log(`${label} | flagged meshes of the unit "bridge" in view: ${mine.length === 0 ? 'none' : mine.map((p) => `${p.part} x${p.meshes}`).join(', ')}`);
    bad += mine.filter((p) => PARTS.includes(p.part)).length;
  };
  await rows('start, fires out');
  await s.call('still', 'bridge.test');
  await rows('bridge.test, fires lit');
  await inView('bridge.test, its own eye');
  for (const [name, [pos, look]] of Object.entries(EYES)) {
    await s.call('setCamera', pos, look, 60);
    await s.call('draw');
    await inView(`bridge.test, ${name}`);
  }
  console.log(bad === 0 ? 'RESULT: no mesh of the shaft or of the ledges is drawn with the stand-in flag on' : `RESULT: ${bad} finding(s): a mesh of the shaft or of the ledges is drawn with the stand-in flag on`);
} finally {
  await s.close();
}
process.exit(bad === 0 ? 0 : 1);
