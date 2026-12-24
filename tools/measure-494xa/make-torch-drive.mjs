#!/usr/bin/env node
// Job 494xa (measure only): writes tools/emulator-full-playthrough-494tc-walltorches.generated.mjs, which is the
// repository's headset drive (tools/emulator-full-playthrough-494tc.mjs, unchanged) with ONE block added: in the
// Gallery the wearer walks to each of the 16 wall torches and presses with the free hand at it, so the carried torch
// lights it (before the scorpion comes out, and the rest after the fight). The generated file is not committed.
// Usage: node tools/measure-494xa/make-torch-drive.mjs   (then run the generated file as the 494tc drive is run)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..');
let src = readFileSync(join(TOOLS, 'emulator-full-playthrough-494tc.mjs'), 'utf8');
const put = (find, add, before) => { if (!src.includes(find)) throw new Error('marker not found: ' + find); src = src.replace(find, before ? add + find : find + add); };
const HELPER = `
    // ---- 494xa: the wall-torch pass (added by tools/measure-494xa/make-torch-drive.mjs) ----
    const TORCH_Z_494XA = [-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85];
    const torchLog494xa = [];
    const lightWallTorches494xa = async () => {
      for (let i = 0; i < TORCH_Z_494XA.length; i++) for (const side of [-1, 1]) {
        let q = await state();
        if (q.m.scorpionEmerged && !q.m.scorpionDefeated) return;
        const idx = (side < 0 ? 0 : 8) + i;
        if (q.m.galleryTorchesLit[idx]) continue;
        await go([side * 2.5, TORCH_Z_494XA[i]], { stop: 0.3, maxS: 15 });
        q = await state();
        if (q.m.scorpionEmerged && !q.m.scorpionDefeated) return;
        const x = await reach('right', [side * 3.4, -1.5, TORCH_Z_494XA[i]]);
        const act = await emptyHandUse('right');
        await upright();
        await e.step(30, 4);
        q = await state();
        torchLog494xa.push({ idx, lit: q.m.galleryTorchesLit[idx] === true, far: f3(x.far), act: act.map((a) => a.action).join('+'), litCount: q.m.galleryTorchesLit.filter(Boolean).length });
      }
    };
    await lightWallTorches494xa();
`;
put("    await go([-1.2, -85.0], { stop: 0.35, run: true });\n    await go([0, -95.2], { stop: 0.35, run: true });\n    s = await state();\n    let strikes = 0;", HELPER, true);
put("    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');\n", `    await lightWallTorches494xa();
    s = await state();
    logStep('7', 'wall_torches_494xa', true, 'lit=' + s.m.galleryTorchesLit.filter(Boolean).length + ' of ' + s.m.galleryTorchesLit.length + ' presses=' + JSON.stringify(torchLog494xa).slice(0, 1500), { walker: s.walker });
`, false);
const outPath = join(TOOLS, 'emulator-full-playthrough-494tc-walltorches.generated.mjs');
writeFileSync(outPath, src);
console.log('494XA | wrote ' + outPath);
