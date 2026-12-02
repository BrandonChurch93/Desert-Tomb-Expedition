// node tools/fill.mjs : builds RESULTS.md from dev/results_head.md, dev/results_body.md, dev/features_section.md, dev/results_tail.md and the numbers in out/
import fs from "node:fs"; import { execSync } from "node:child_process";
const rd = (f) => fs.existsSync(f) ? fs.readFileSync(f, "utf8") : ""; const res = JSON.parse(rd("out/results.json") || '{"items":{}}');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const tot = (k) => res.items[k]?.frames.map(f => f.totalS);
let t = rd("dev/results_head.md") + rd("dev/results_body.md") + rd("dev/features_section.md") + "\n" + rd("dev/results_tail.md");
t = t.replace(/\{\{med:([^}]+)\}\}/g, (_, k) => tot(k) ? med(tot(k)).toFixed(1) : "NOT RENDERED").replace(/\{\{range:([^}]+)\}\}/g, (_, k) => tot(k) ? `${Math.min(...tot(k)).toFixed(1)} to ${Math.max(...tot(k)).toFixed(1)}` : "none")
  .replace(/\{\{f:([^:}]+):(\d)\}\}/g, (_, k, i) => tot(k)?.[+i]?.toFixed(1) ?? "NOT RENDERED");
const d = res.items["1r"]?.diffAgainstFirst; t = t.replace("{{diffB}}", d ? d[0] : "NOT RENDERED").replace("{{diffC}}", d ? d[1] : "NOT RENDERED");
const d8 = res.items["8"]?.diffAgainstFirst; t = t.replace("{{swapMean}}", d8 ? d8[0] : "NOT RENDERED").replace("{{swapMax}}", d8 ? d8[1] : "NOT RENDERED");
t = t.replace("{{table}}", fs.existsSync("out/results.json") ? "Final pictures, kitchen_500k, 1920x1080 per frame (update = Spark update and sort, draw = draw and read back):\n\n" + execSync("node tools/times.mjs out", { encoding: "utf8" }).split("\n").slice(2).join("\n") : "");
const cost = fs.existsSync("out/cost.json") ? JSON.parse(rd("out/cost.json")) : fs.existsSync("dev/cost.json") ? JSON.parse(rd("dev/cost.json")) : null;
t = t.replace("{{cost}}", cost ? `Cost of each trick, same view, ${cost.file}, ${cost.width}x${cost.height}, median of ${cost.repeats} frames after one warm-up frame (cost.mjs, run ${cost.when}):\n\n| Case | s per frame | update s | draw s |\n|---|---|---|---|\n` + cost.rows.map(r => `| ${r.name} | ${r.totalS.toFixed(2)} | ${r.updateS.toFixed(2)} | ${r.drawS.toFixed(2)} |`).join("\n") + "\n" : "- cost.mjs (cost of each trick against the plain room) was not run.\n");
const sh = fs.existsSync("out/shcheck.json") ? JSON.parse(rd("out/shcheck.json")) : null; const P = Object.values(sh?.pairs || {});
t = t.replace("{{sh}}", sh ? `MEASURED on ${sh.file}.spz (${sh.numSplats} splats, spherical harmonics present: ${sh.numSh} extra bands): one box of splats turned 90 degrees by route A and by route B. Mean absolute difference between the two pictures (0 to 255): ${P[1].meanAbsDiff} turned, against ${P[0].meanAbsDiff} for the unturned control. ${rd("dev/sh_note.txt").trim()}` : "The check on snow-street.spz (the one file with degree 2) was not run: UNKNOWN by picture.")
  .replace("{{shpic}}", sh ? ', "1s View Dependent Colour Route A B Difference"' : "");
t = t.replace("{{swapnote}}", rd("dev/swap_note.txt").trim());
const st = fs.existsSync("out/shstrength.json") ? JSON.parse(rd("out/shstrength.json")) : null;
t = t.replace("{{shstrength}}", st ? `MEASURED (shstrength.mjs, picture "1t View Dependent Colour On Off Difference"): the same view of ${st.file}.spz drawn with its view-dependent colour on and off differs by ${st.meanAbsDiff} out of 255 on average, ${(st.shareOfValuesOver8 * 100).toFixed(2)} percent of pixel values by more than 8, largest ${st.largest}. ${rd("dev/shstrength_note.txt").trim()}` : "The strength of the view-dependent colour in that file could not be measured (see above); shstrength.mjs is kept as an unfinished tool.");
t = t.replace("{{loadnote}}", rd("dev/load_note.txt").trim() || "load not recorded.").replace("{{notdone}}", rd("dev/notdone.md").trim() || "- Nothing known.");
fs.writeFileSync("RESULTS.md", t); console.log("RESULTS.md", t.length, "chars;", (t.match(/NOT RENDERED|\{\{/g) || []).length, "gaps");
