// node tools/view.mjs <picture> <frames per view> [crop x y w h]  : cuts a strip into views for looking at (dev/view_<i>.jpg), or one true-pixel crop
import sharp from "sharp"; import path from "node:path";
const [file, per = "2", cx, cy, cw, ch] = process.argv.slice(2); const m = await sharp(file).metadata();
const fw = +(process.env.FW || (m.height * 16 / 9)); const n = Math.round(m.width / fw);
if (cx !== undefined) { await sharp(file).extract({ left: +cx, top: +cy, width: +cw, height: +ch }).jpeg({ quality: 92 }).toFile("dev/view_crop.jpg"); console.log("dev/view_crop.jpg"); }
else for (let i = 0, k = 0; i < n; i += +per, k++) { const w = Math.min(+per, n - i) * fw; await sharp(file).extract({ left: i * fw, top: 0, width: w, height: m.height }).resize({ width: Math.min(w, 1920 * Math.min(+per, 2)) }).jpeg({ quality: 90 }).toFile(`dev/view_${k}.jpg`); console.log(`dev/view_${k}.jpg`); }
