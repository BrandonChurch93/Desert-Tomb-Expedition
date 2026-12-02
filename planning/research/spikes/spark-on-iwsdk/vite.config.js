import { defineConfig } from "vite";
// Same shape as the VR Poker repo: plain Vite, relative base, one three.js (super-three via the npm alias).
export default defineConfig({
  root: ".",
  base: "./",
  resolve: { dedupe: ["three"] },
  build: { outDir: "dist", emptyOutDir: true, target: "es2022", sourcemap: false, chunkSizeWarningLimit: 8000 },
  server: { host: "127.0.0.1" },
});
