// Contact sheet of all stills with captions:  node sheet.mjs            (reads out/results.json)
//                                            OUT=dev node sheet.mjs    (draft folder)
import fs from "node:fs";
import sharp from "sharp";
import { ROOT } from "./lib.mjs";
const OUT = `${ROOT}/${process.env.OUT || "out"}`;
const res = JSON.parse(fs.readFileSync(`${OUT}/results.json`, "utf8"));
const order = (process.env.ORDER || "0,1,1b,1c,2,2b,2c,3,3b,4,5a,5,6,6b,6c").split(",").filter(k => res.shots[k]);
const COLS = 4, TW = 960, TH = 540, CAP = 56, PAD = 12;
const rows = Math.ceil(order.length / COLS);
const SW = COLS * TW + (COLS + 1) * PAD, SH = rows * (TH + CAP) + (rows + 1) * PAD;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const comps = [];
for (let i = 0; i < order.length; i++) {
  const s = res.shots[order[i]], x = PAD + (i % COLS) * (TW + PAD), y = PAD + Math.floor(i / COLS) * (TH + CAP + PAD);
  comps.push({ input: await sharp(`${OUT}/${s.file}`).resize(TW, TH, { fit: "contain", background: "#000" }).toBuffer(), left: x, top: y });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${CAP}"><rect width="100%" height="100%" fill="#111"/><text x="12" y="37" font-family="DejaVu Sans, Arial, sans-serif" font-size="27" fill="#eee">${esc(s.caption)}</text></svg>`;
  comps.push({ input: Buffer.from(svg), left: x, top: y + TH });
}
const name = `Swamp Temple Expedition - Water On Splats Test Sheet - ${SW}x${SH}.jpg`;
await sharp({ create: { width: SW, height: SH, channels: 3, background: "#000" } }).composite(comps).jpeg({ quality: 92 }).toFile(`${OUT}/${name}`);
console.log(name);
