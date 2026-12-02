// node tools/times.mjs [out|dev] : per-test frame times from results.json as a Markdown table
import fs from "node:fs";
const r = JSON.parse(fs.readFileSync(`${process.argv[2] || "out"}/results.json`, "utf8"));
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
console.log(`file ${r.file}, ${r.width}x${r.height}, ${r.init.numSplats} splats\n`);
console.log("| Test | Frames | Median s per frame | Lowest | Highest | Median update s | Median draw s | Extra splats |\n|---|---|---|---|---|---|---|---|");
for (const [k, it] of Object.entries(r.items)) { const t = it.frames.map(f => f.totalS); console.log(`| ${k} | ${t.length} | ${med(t).toFixed(2)} | ${Math.min(...t).toFixed(2)} | ${Math.max(...t).toFixed(2)} | ${med(it.frames.map(f => f.updateS)).toFixed(2)} | ${med(it.frames.map(f => f.drawS)).toFixed(2)} | ${Math.max(...it.frames.map(f => f.particles || 0))} |`); }
