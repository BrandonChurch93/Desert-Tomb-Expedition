// Contact sheet of every picture in a folder, with captions.   node sheet.mjs [out|dev]
import fs from "node:fs"; import sharp from "sharp"; import { ROOT } from "./lib.mjs";
const dir = `${ROOT}/${process.argv[2] || "out"}`; const res = JSON.parse(fs.readFileSync(`${dir}/results.json`, "utf8"));
const PREFIX = "Desert Tomb Expedition - Breaking Room Test";
const ORDER = ["0", "1", "1r", "1s", "1t", "2", "3a", "3b", "3c", "4", "4s", "5a", "5b", "6", "6x", "7a", "7b", "8"];
const all = { ...res.items };
if (fs.existsSync(`${dir}/shcheck.json`)) { const sh = JSON.parse(fs.readFileSync(`${dir}/shcheck.json`, "utf8")); all["1s"] = { file: sh.picture, rows: 2, caption: `1s view-dependent colour on ${sh.file}.spz: top row box not turned, bottom row box turned 90 degrees; left route A (modifier), middle route B (second SplatMesh), right difference times 8` }; }
if (fs.existsSync(`${dir}/shstrength.json`)) { const st = JSON.parse(fs.readFileSync(`${dir}/shstrength.json`, "utf8")); all["1t"] = { file: st.picture, caption: `1t view-dependent colour of ${st.file}.spz: on (as stored), off, difference times 8` }; }
const list = ORDER.map(k => all[k]).filter(i => i && fs.existsSync(`${dir}/${i.file}`));
const TW = 2400, FH = 270, LAB = 40, PAD = 12; const comps = []; let y = PAD;
for (const it of list) {
  const m = await sharp(`${dir}/${it.file}`).metadata(); const h = FH * (it.rows || 1); let w = Math.round(m.width * h / m.height), hh = h; if (w > TW) { w = TW; hh = Math.round(m.height * TW / m.width); }
  comps.push({ input: await sharp(`${dir}/${it.file}`).resize(w, hh).toBuffer(), left: PAD, top: y });
  const cap = it.caption.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${LAB}"><rect width="100%" height="100%" fill="#111"/><text x="8" y="27" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" fill="#fff">${cap}</text></svg>`), left: PAD, top: y + hh });
  y += hh + LAB + PAD;
}
const Wt = TW + 2 * PAD, Ht = y;
for (const old of fs.readdirSync(dir)) if (old.startsWith(`${PREFIX} Sheet - `)) fs.unlinkSync(`${dir}/${old}`);
const name = `${PREFIX} Sheet - ${Wt}x${Ht}.jpg`;
await sharp({ create: { width: Wt, height: Ht, channels: 3, background: "#333" } }).composite(comps).jpeg({ quality: 92 }).toFile(`${dir}/${name}`);
console.log(name, list.length, "pictures");
