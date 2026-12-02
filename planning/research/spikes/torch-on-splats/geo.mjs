// Reads floor and counter heights from the Marble collider mesh:  node geo.mjs
import { startServer, launch, openPage } from "./lib.mjs";
const { srv, base } = await startServer();
const { browser } = await launch();
const { page, logs } = await openPage(browser, base, 320, 180);
await page.evaluate(async () => { window.S.THREE = (await import("three")); });
console.log("bounds", JSON.stringify(await page.evaluate(() => window.loadCollider("/splats/kitchen_collider.glb"))));
const xs = []; for (let x = -2.5; x <= 2.51; x += 0.25) xs.push(+x.toFixed(2));
console.log("       x: " + xs.map(x => x.toFixed(2).padStart(6)).join(""));
for (let z = 0.5; z >= -6.01; z -= 0.5) {
  const ys = await page.evaluate(([xs, z]) => window.rayDown(xs.map(x => [x, z]), 0.3), [xs, z]);
  console.log(`z=${z.toFixed(1).padStart(5)}: ` + ys.map(y => (y === null ? "  --  " : y.toFixed(2).padStart(6))).join(""));
}
for (const d of [[0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) console.log("ray from origin", d, JSON.stringify(await page.evaluate((d) => window.rayDir([0, 0, 0], d), d)));
console.log(logs.join("\n"));
await browser.close(); srv.close();
