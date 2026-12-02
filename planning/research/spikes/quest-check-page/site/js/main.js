// Quest check: measures Spark Gaussian splat frame rate in WebXR (or on a flat canvas) and reports it.
// Test page only. See ../../README.md.
import * as THREE from "three";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { THREE_VERSION, SPARK_VERSION } from "../vendor/versions.js";
import { summarize, formatText, resultCode, fmt1, fmtInt, stageDrawn } from "./stats.js";

// ---------------------------------------------------------------- options
const Q = new URLSearchParams(location.search);
const num = (key, def, lo, hi) => {
  const v = parseFloat(Q.get(key));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
};
const STAGE_S = num("stage_seconds", 12, 0.5, 120);
const WARMUP_S = Math.min(num("warmup_seconds", 2, 0, 60), (STAGE_S * 2) / 3);
const FB_SCALE_URL = num("fb", 1, 0.25, 2); // render scale used by the "Enter VR" button
const LOAD_TIMEOUT_MS = num("load_timeout", 180, 1, 900) * 1000;
const ONLY = (Q.get("stages") || "").toUpperCase().split(",").filter(Boolean); // for example ?stages=S4,S6 runs only those stages
const BREAK = (Q.get("break") || "").split(",").filter(Boolean); // test only: make these files fail to load
const MAX_STD_DEV = Math.sqrt(5); // the Spark performance page recommends sqrt(5) for VR; Spark's WebXR example uses it
const SETTLE_S = num("settle_seconds", 15, 0, 300); // longest wait for a new splat set to reach the screen before a stage is timed
const HASH_KEY = "r=";
const MAX_KEPT_RUNS = 3;

// ---------------------------------------------------------------- scene placement
// Both sample scenes are in arbitrary units with +y down (OpenCV axes), so each mesh is turned 180 degrees
// about X (quaternion 1,0,0,0), scaled, and lifted so its floor is at y = 0. The numbers come from
// tests/analyze-splats.mjs and tests/analyze-fine.mjs (histograms of splat heights). See README.md.
const PLACE = {
  // Kitchen: floor layer at y = -1.00, worktop layer at y = -0.34 (0.66 units above the floor).
  // A worktop is about 0.90 m high, so 1 unit is about 1.35 m. Ceiling then lands at about 2.9 m.
  kitchen: { scale: 1.35, origin: [0, -1.0, 0] },
  // Snow street: Spark's own example views it from (8, 12, 104); the snow layer under that point is at y = 8.15.
  // Scale 0.4 puts that viewpoint 1.5 m above the ground. This scale is a guess (no known-size object was measured).
  snow: { scale: 0.4, origin: [8, 8.15, 104] },
};

const ASSETS = {
  kitchen500k: {
    label: "Kitchen, 500,000 splats",
    url: "https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_500k.spz",
    lod: false,
    place: "kitchen",
  },
  kitchen2m: {
    label: "Kitchen, 2,000,000 splats",
    url: "https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_2m.spz",
    lod: true, // also builds Spark's level-of-detail tree, used for the splat cap
    place: "kitchen",
  },
  snow: {
    label: "Snow street (outdoor)",
    url: "https://sparkjs.dev/assets/splats/snow-street.spz",
    lod: false,
    place: "snow",
  },
};

// cap: Spark splat budget (SparkRenderer.lodSplatCount). null = level of detail off, every splat in the file.
// fov: "default" keeps the foveation the session started with. "other" is the opposite extreme: three.js r187 already
// sets fixed foveation to 1 (maximum) when a session starts, so if the default is 1 the comparison stage runs at 0,
// and if the default is anything lower it runs at 1.
const STAGES = [
  { id: "S1", label: "kitchen 500k", asset: "kitchen500k", cap: null, meshes: false, fov: "default" },
  { id: "S2", label: "kitchen 2m at splat count 1m", asset: "kitchen2m", cap: 1000000, meshes: false, fov: "default" },
  { id: "S3", label: "kitchen 2m full", asset: "kitchen2m", cap: null, meshes: false, fov: "default" },
  { id: "S4", label: "kitchen 2m full + lit meshes", asset: "kitchen2m", cap: null, meshes: true, fov: "default" },
  { id: "S5", label: "kitchen 2m + meshes, other foveation", asset: "kitchen2m", cap: null, meshes: true, fov: "other" },
  { id: "S6", label: "snow street", asset: "snow", cap: null, meshes: false, fov: "default" },
];
const FREE_CAPS = [
  { label: "full", cap: null },
  { label: "500k", cap: 500000 },
  { label: "1m", cap: 1000000 },
];

// ---------------------------------------------------------------- page elements and errors
const $ = (id) => document.getElementById(id);
const el = {
  assets: $("assets"), xrStatus: $("xrStatus"), runStatus: $("runStatus"), results: $("results"),
  enterVr: $("enterVr"), enterVrHalf: $("enterVrHalf"), runFlat: $("runFlat"), clear: $("clearResults"),
  stage: $("stage"), stopFlat: $("stopFlat"),
};
const pageErrors = [];
let current = null; // the run in progress
function recordError(where, err) {
  const msg = `${where}: ${err && err.message ? err.message : String(err)}`.slice(0, 240);
  const list = current ? current.run.errors : pageErrors;
  if (list.length < 30 && !list.includes(msg)) list.push(msg);
}
window.addEventListener("error", (e) => recordError("page error", e.error || e.message));
window.addEventListener("unhandledrejection", (e) => recordError("unhandled promise", e.reason));

// ---------------------------------------------------------------- three.js and Spark
let renderer = null, spark = null, glInfo = null;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 1000);
// Spark's WebXR example keeps the camera and the SparkRenderer in one movable "local frame". Walking moves this rig.
const rig = new THREE.Group();
scene.add(rig);
rig.add(camera);
const content = new THREE.Group();
scene.add(content);

try {
  // antialias off, as the Spark docs ask (multisampling costs a lot and does not help splats)
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  el.stage.appendChild(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost", () => recordError("graphics", "WebGL context lost"));
  const gl = renderer.getContext();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  glInfo = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  spark = new SparkRenderer({ renderer, maxStdDev: MAX_STD_DEV });
  rig.add(spark);
} catch (err) {
  recordError("graphics start", err);
}

// ---------------------------------------------------------------- lit mesh group (stages S4 and S5)
const meshGroup = new THREE.Group();
let warmLight = null;
function buildMeshGroup() {
  const stone = new THREE.MeshStandardMaterial({ color: 0xb9b2a3, roughness: 0.85, metalness: 0.0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x6f6a61, roughness: 0.9, metalness: 0.0 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.45, metalness: 0.8 });
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    meshGroup.add(m);
    return m;
  };
  add(new THREE.CylinderGeometry(0.85, 0.85, 0.04, 48), dark, 0, 0.02, 0); // floor slab that catches the shadows
  add(new THREE.BoxGeometry(0.42, 0.9, 0.42), stone, 0, 0.47, 0); // pedestal
  add(new THREE.BoxGeometry(0.52, 0.06, 0.52), stone, 0, 0.95, 0);
  // statue-like shape: a lathed body, a head and two arms
  const profile = [[0.0, 0.0], [0.17, 0.0], [0.15, 0.06], [0.09, 0.2], [0.11, 0.34], [0.15, 0.46], [0.13, 0.56], [0.06, 0.62], [0.05, 0.66], [0.0, 0.66]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(profile, 40), bronze, 0, 0.98, 0);
  add(new THREE.SphereGeometry(0.085, 32, 20), bronze, 0, 1.72, 0);
  const armL = add(new THREE.CapsuleGeometry(0.035, 0.3, 6, 12), bronze, -0.2, 1.42, 0);
  armL.rotation.z = -0.5;
  const armR = add(new THREE.CapsuleGeometry(0.035, 0.3, 6, 12), bronze, 0.22, 1.56, 0);
  armR.rotation.z = 1.0;
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
    add(new THREE.CylinderGeometry(0.07, 0.08, 2.1, 24), stone, x, 1.07, z); // pillar
    add(new THREE.BoxGeometry(0.22, 0.06, 0.22), stone, x, 2.15, z);
  }
  meshGroup.add(new THREE.HemisphereLight(0xdde6ff, 0x3a2f25, 0.5));
  warmLight = new THREE.PointLight(0xffb060, 9, 10, 2);
  warmLight.castShadow = true;
  warmLight.shadow.mapSize.set(1024, 1024);
  warmLight.shadow.camera.near = 0.05;
  warmLight.shadow.camera.far = 10;
  warmLight.shadow.bias = -0.002;
  warmLight.shadow.normalBias = 0.02;
  meshGroup.add(warmLight);
  meshGroup.position.set(0, 0, -2.2); // 2.2 m in front of the start position, on the floor
  meshGroup.visible = false;
  content.add(meshGroup);
}
buildMeshGroup();

// ---------------------------------------------------------------- panel (canvas texture on a plane)
const PANEL_W = 1024, PANEL_H = 640;
const panelCanvas = document.createElement("canvas");
panelCanvas.width = PANEL_W;
panelCanvas.height = PANEL_H;
const pc = panelCanvas.getContext("2d");
const panelTex = new THREE.CanvasTexture(panelCanvas);
panelTex.colorSpace = THREE.SRGBColorSpace;
const panel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.9, (0.9 * PANEL_H) / PANEL_W),
  new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
);
panel.renderOrder = 1000; // drawn after the splats so it is never hidden by them
panel.frustumCulled = false;
rig.add(panel);
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const COL = { bg: "rgba(14,16,18,0.93)", text: "#ffffff", muted: "#b6bec6", accent: "#ffc247", line: "#3b4248" };

function fitText(text, x, y, maxW, px, weight = 600, color = COL.text, align = "left") {
  let size = px;
  do {
    pc.font = `${weight} ${size}px ${FONT}`;
    if (pc.measureText(text).width <= maxW) break;
    size -= 2;
  } while (size > 12);
  pc.fillStyle = color;
  pc.textAlign = align;
  pc.fillText(text, x, y);
}
function panelBase() {
  pc.clearRect(0, 0, PANEL_W, PANEL_H);
  pc.fillStyle = COL.bg;
  pc.beginPath();
  pc.roundRect(0, 0, PANEL_W, PANEL_H, 28);
  pc.fill();
  pc.textBaseline = "alphabetic";
}
function drawStatusPanel(title, lines) {
  panelBase();
  fitText(title, 48, 100, 928, 64, 700);
  let y = 180;
  for (const line of lines.slice(0, 9)) {
    fitText(line, 48, y, 928, 36, 500, COL.muted);
    y += 52;
  }
  panelTex.needsUpdate = true;
}
function drawStagePanel(st, secondsLeft, fps, status) {
  panelBase();
  fitText(`Stage ${st.index + 1} of ${STAGES.length}`, 48, 84, 600, 38, 600, COL.muted);
  fitText(`${st.def.id}  ${st.def.label}`, 48, 180, 928, 66, 700);
  pc.strokeStyle = COL.line;
  pc.lineWidth = 2;
  pc.beginPath();
  pc.moveTo(48, 222);
  pc.lineTo(976, 222);
  pc.stroke();
  fitText(`${secondsLeft}`, 48, 400, 300, 150, 700, COL.accent);
  fitText("seconds left", 48, 452, 400, 36, 500, COL.muted);
  fitText(fps == null ? "-" : fmt1(fps), 976, 400, 520, 150, 700, COL.text, "right");
  fitText("frames per second", 976, 452, 500, 36, 500, COL.muted, "right");
  fitText(status || "", 48, 580, 928, 32, 500, COL.muted);
  panelTex.needsUpdate = true;
}
function drawResultsPanel(run, free, fps) {
  panelBase();
  fitText(free ? "Free look" : "Results", 48, 70, 400, 50, 700);
  if (free) {
    fitText(`${fps == null ? "-" : fmt1(fps)} fps`, 976, 70, 300, 50, 700, COL.accent, "right");
    fitText(`Splat count: ${free.capLabel}. Drawn now: ${fmtInt(free.drawn)}. ${free.rate}`, 48, 116, 928, 30, 500, COL.muted);
  } else {
    fitText(resultCode(run), 976, 70, 600, 40, 700, COL.accent, "right");
  }
  const cols = [48, 500, 660, 800, 976];
  const head = ["stage", "fps", "median ms", "99% ms", "slow"];
  let y = 166;
  pc.font = `600 24px ${FONT}`;
  head.forEach((h, i) => fitText(h, cols[i], y, 200, 24, 600, COL.muted, i ? "right" : "left"));
  y += 12;
  for (const s of run.stages) {
    y += 36;
    fitText(`${s.id} ${s.label}`, cols[0], y, 350, 26, 500);
    if (s.skipped) {
      fitText("skipped", cols[1], y, 200, 28, 500, COL.accent, "right");
      continue;
    }
    fitText(fmt1(s.avgFps), cols[1], y, 130, 28, 700, COL.text, "right");
    fitText(fmt1(s.medianMs), cols[2], y, 130, 28, 500, COL.text, "right");
    fitText(fmt1(s.p99Ms), cols[3], y, 130, 28, 500, COL.text, "right");
    fitText(`${s.longFrames}/${s.frames}`, cols[4], y, 170, 28, 500, COL.text, "right");
  }
  if (free) {
    fitText(`Result code:  ${resultCode(run)}`, 48, 448, 928, 34, 700);
    fitText("Walk up to a wall and a shelf. Is it sharp or soft?", 48, 506, 928, 42, 700, COL.accent);
    fitText("Left stick walks. Right stick turns. A changes the splat count. B hides this panel.", 48, 552, 928, 28, 500, COL.muted);
    fitText("Press both triggers together to leave VR and see the results page.", 48, 594, 928, 28, 500, COL.muted);
  }
  panelTex.needsUpdate = true;
}

// Head-locked but lazy: the panel only starts to follow once the head has turned 20 degrees away from it.
let panelYaw = 0, panelFollowing = false;
const _euler = new THREE.Euler(), _target = new THREE.Vector3();
function updatePanelPose(dtS, snap) {
  _euler.setFromQuaternion(camera.quaternion, "YXZ");
  const yaw = _euler.y;
  if (snap) panelYaw = yaw;
  let d = yaw - panelYaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  if (Math.abs(d) > 0.35) panelFollowing = true;
  if (panelFollowing) {
    panelYaw += d * (1 - Math.exp(-dtS * 4));
    if (Math.abs(d) < 0.03) panelFollowing = false;
  }
  // 1.5 m ahead of the head, 0.28 m below eye level, tilted up towards the eyes
  _target.set(camera.position.x - Math.sin(panelYaw) * 1.5, camera.position.y - 0.28, camera.position.z - Math.cos(panelYaw) * 1.5);
  if (snap) panel.position.copy(_target);
  else panel.position.lerp(_target, 1 - Math.exp(-dtS * 6));
  panel.rotation.set(0.18, panelYaw, 0, "YXZ");
}

// ---------------------------------------------------------------- loading the splat files
function assetRow(key) {
  const a = ASSETS[key];
  let li = a.row;
  if (!li) {
    li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = a.label;
    a.stateEl = document.createElement("span");
    a.stateEl.className = "state";
    a.bar = document.createElement("progress");
    a.bar.max = 1;
    a.bar.setAttribute("aria-label", `${a.label} download`);
    li.append(name, a.stateEl, a.bar);
    el.assets.appendChild(li);
    a.row = li;
  }
  const mb = (b) => (b / 1048576).toFixed(1);
  a.stateEl.className = "state" + (a.state === "ready" ? " ok" : a.state === "failed" ? " bad" : "");
  if (a.state === "ready") {
    a.stateEl.textContent = `ready, splat count ${fmtInt(a.splats)}, ${(a.loadMs / 1000).toFixed(1)} s`;
    a.bar.value = 1;
  } else if (a.state === "failed") {
    a.stateEl.textContent = `failed: ${a.error}`;
    a.bar.value = 0;
  } else if (a.loaded) {
    const done = a.total && a.loaded >= a.total;
    a.stateEl.textContent = done ? (a.lod ? "preparing level of detail" : "decoding") : `downloading ${mb(a.loaded)}${a.total ? " of " + mb(a.total) : ""} MB`;
    a.bar.value = a.total ? a.loaded / a.total : 0;
  } else {
    a.stateEl.textContent = "starting";
  }
}
function assetLine(key) {
  const a = ASSETS[key];
  if (a.state === "ready") return `${a.label}: ready`;
  if (a.state === "failed") return `${a.label}: failed`;
  if (a.loaded && a.total && a.loaded < a.total) return `${a.label}: ${Math.round((100 * a.loaded) / a.total)}%`;
  return `${a.label}: ${a.loaded ? "preparing" : "starting"}`;
}
function loadAsset(key) {
  const a = ASSETS[key];
  a.state = "loading";
  a.loaded = 0;
  a.total = 0;
  assetRow(key);
  const t0 = performance.now();
  const p = PLACE[a.place];
  let settled = false;
  const finish = (ok, err) => {
    if (settled) return;
    settled = true;
    if (ok) {
      a.state = "ready";
      a.splats = a.mesh.packedSplats?.numSplats ?? a.mesh.numSplats ?? null;
      a.hasLod = !!a.mesh.packedSplats?.lodSplats;
      a.loadMs = performance.now() - t0;
    } else {
      a.state = "failed";
      a.error = (err && err.message ? err.message : String(err)).slice(0, 160);
      recordError(`load ${key}`, a.error);
    }
    assetRow(key);
  };
  a.promise = new Promise((resolve) => {
    try {
      const opts = {
        url: a.url + (BREAK.includes(key) ? ".missing" : ""),
        onProgress: (e) => {
          a.loaded = e.loaded;
          a.total = e.total;
          assetRow(key);
        },
      };
      // lod: build Spark's level-of-detail tree in a worker. nonLod: also keep the original splats, for the "full" stages.
      if (a.lod) Object.assign(opts, { lod: true, nonLod: true });
      const mesh = new SplatMesh(opts);
      mesh.quaternion.set(1, 0, 0, 0); // OpenCV axes -> three.js axes
      mesh.scale.setScalar(p.scale);
      mesh.position.set(-p.origin[0] * p.scale, -p.origin[1] * p.scale, -p.origin[2] * p.scale);
      mesh.visible = false;
      a.mesh = mesh;
      content.add(mesh);
      const timer = setTimeout(() => { finish(false, `no answer after ${LOAD_TIMEOUT_MS / 1000} s`); resolve(); }, LOAD_TIMEOUT_MS);
      mesh.initialized.then(
        () => { clearTimeout(timer); finish(true); resolve(); },
        (err) => { clearTimeout(timer); finish(false, err); resolve(); }
      );
    } catch (err) {
      finish(false, err);
      resolve();
    }
  });
  return a.promise;
}
const assetsSettled = () => Object.values(ASSETS).every((a) => a.state === "ready" || a.state === "failed");

// ---------------------------------------------------------------- run state
function newRun(mode, fbScale) {
  return {
    startedIso: new Date().toISOString(),
    startedLocal: new Date().toLocaleString(),
    endedIso: null,
    mode,
    complete: false,
    options: { stageSeconds: STAGE_S, warmupSeconds: +WARMUP_S.toFixed(2), fbScale: mode === "vr" ? fbScale : "n/a", maxStdDev: +MAX_STD_DEV.toFixed(3) },
    env: { userAgent: navigator.userAgent, three: `${THREE_VERSION} (r${THREE.REVISION})`, spark: SPARK_VERSION, gl: glInfo },
    xr: mode === "vr" ? {} : null,
    targetFps: null,
    targetFpsSource: null,
    assets: {},
    stages: [],
    errors: pageErrors.splice(0),
  };
}
// Results are kept in memory. As a guard against a reload they are also written into the page address (after the #).
// Nothing is stored on the device.
let keptRuns = [];
const loadRuns = () => keptRuns;
function encodeRuns(runs) {
  let bin = "";
  for (const b of new TextEncoder().encode(JSON.stringify(runs))) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeRuns(text) {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
}
function writeAddress() {
  try {
    const hash = keptRuns.length ? "#" + HASH_KEY + encodeRuns(keptRuns.slice(0, 2)) : "";
    history.replaceState(null, "", location.pathname + location.search + hash);
  } catch {
    // not allowed in a sandboxed preview frame; the results stay in memory and on the page
  }
}
function readAddress() {
  try {
    if (!location.hash.startsWith("#" + HASH_KEY)) return;
    const runs = decodeRuns(location.hash.slice(1 + HASH_KEY.length));
    if (!Array.isArray(runs)) return;
    keptRuns = runs
      .filter((r) => r && r.env && r.options && Array.isArray(r.stages) && Array.isArray(r.errors))
      .slice(0, MAX_KEPT_RUNS)
      .map((r) => ({ ...r, restored: true }));
  } catch {
    keptRuns = [];
  }
}
function saveRun(run) {
  keptRuns = [run, ...keptRuns.filter((r) => r.startedIso !== run.startedIso)].slice(0, MAX_KEPT_RUNS);
  writeAddress();
}

function showOnly(assetKey) {
  for (const [k, a] of Object.entries(ASSETS)) if (a.mesh) a.mesh.visible = k === assetKey && a.state === "ready";
}
function applyCap(asset, cap) {
  if (!asset.mesh) return;
  if (cap && asset.hasLod) {
    asset.mesh.enableLod = true;
    spark.lodSplatCount = cap;
    spark.lodSplatScale = 1;
  } else {
    asset.mesh.enableLod = false;
  }
}
function resetRig() {
  rig.position.set(0, 0, 0);
  rig.rotation.set(0, 0, 0);
}
function renderSizeNow() {
  if (current && current.mode === "vr" && renderer.xr.isPresenting) {
    const cams = renderer.xr.getCamera().cameras;
    if (cams.length && cams[0].viewport.z > 1) return [Math.round(cams[0].viewport.z), Math.round(cams[0].viewport.w)];
    return null;
  }
  const v = renderer.getDrawingBufferSize(new THREE.Vector2());
  return [v.x, v.y];
}
function captureXrInfo(c) {
  const x = c.run.xr, session = c.session;
  try {
    const rs = session.renderState;
    const base = rs.baseLayer, layer = rs.layers && rs.layers[0];
    x.layerType = base ? "XRWebGLLayer" : layer ? "XRProjectionLayer" : "unknown layer";
    if (base) x.framebuffer = [base.framebufferWidth, base.framebufferHeight];
    else if (layer && layer.textureWidth) x.framebuffer = [layer.textureWidth, layer.textureHeight];
    const cams = renderer.xr.getCamera().cameras;
    x.eyes = cams.length;
    if (cams.length && cams[0].viewport.z > 1) x.eye = [Math.round(cams[0].viewport.z), Math.round(cams[0].viewport.w)];
    if (typeof XRWebGLLayer !== "undefined" && XRWebGLLayer.getNativeFramebufferScaleFactor) {
      x.nativeScale = +XRWebGLLayer.getNativeFramebufferScaleFactor(session).toFixed(3);
    }
  } catch (err) {
    recordError("read XR sizes", err);
  }
}

// ---------------------------------------------------------------- stages
// Spark builds, sorts and swaps in a new set of splats a few frames after a mesh is switched on. A stage is only
// timed once the set on screen is the one the stage asked for (or SETTLE_S seconds have passed). "On screen" is read
// from spark.display.mapping, which lists each splat mesh in the displayed set with its splat count.
function displayedSet() {
  try {
    const map = spark.display && spark.display.mapping;
    return Array.isArray(map) ? map.filter((m) => m.count > 0) : null;
  } catch {
    return null;
  }
}
function splatCountSettled(def) {
  const a = ASSETS[def.asset];
  const set = displayedSet();
  if (!set || set.length !== 1 || set[0].node !== a.mesh) return false;
  const count = set[0].count;
  if (def.cap && a.hasLod) return count < a.splats && count <= 1.15 * def.cap; // the level-of-detail set
  return count === a.splats; // every splat in the file
}
function beginStages(c, now) {
  const run = c.run;
  for (const [k, a] of Object.entries(ASSETS)) {
    run.assets[k] = a.state === "ready" ? { ok: true, splats: a.splats, loadSeconds: +(a.loadMs / 1000).toFixed(1), lod: a.hasLod } : { ok: false, error: a.error };
  }
  if (c.mode === "vr") {
    const fr = c.session.frameRate;
    run.xr.frameRateAfter = fr ?? null;
    if (fr) { run.targetFps = fr; run.targetFpsSource = "reported by the session"; }
    else if (run.xr.targetFrameRateRequest === "ok") { run.targetFps = 90; run.targetFpsSource = "requested, session did not report a rate"; }
    else { run.targetFps = 72; run.targetFpsSource = "assumed, session did not report a rate"; }
    captureXrInfo(c);
  } else {
    run.targetFps = 60;
    run.targetFpsSource = "assumed for a flat screen";
  }
  c.phase = "stages";
  c.stageIndex = -1;
  nextStage(c, now);
}
function nextStage(c, now) {
  const run = c.run;
  for (;;) {
    c.stageIndex++;
    if (c.stageIndex >= STAGES.length) return finishStages(c, now);
    const def = { ...STAGES[c.stageIndex] };
    const a = ASSETS[def.asset];
    let reason = null;
    if (ONLY.length && !ONLY.includes(def.id)) reason = "not selected (stages option in the page address)";
    else if (a.state !== "ready") reason = `file did not load (${a.error || "unknown"})`;
    else if (def.cap && !a.hasLod) reason = "no level-of-detail data, so no splat cap";
    if (reason) {
      run.stages.push({ id: def.id, label: def.label, skipped: true, reason });
      continue;
    }
    showOnly(def.asset);
    applyCap(a, def.cap);
    meshGroup.visible = def.meshes;
    let fovNote = null;
    if (c.mode === "vr") {
      const want = def.fov === "default" ? c.defaultFoveation : c.defaultFoveation >= 0.99 ? 0 : 1;
      if (def.fov === "other") def.label = `kitchen 2m + meshes, foveation ${want}`;
      if (typeof want === "number") {
        try { renderer.xr.setFoveation(want); } catch (err) { recordError("set foveation", err); }
      }
    } else if (def.fov !== "default") {
      fovNote = "foveation does not apply on a flat screen";
    }
    resetRig();
    c.st = { def, index: c.stageIndex, t0: now, settling: true, settleT0: now, settleOkFrames: 0, settleMs: null, settled: false, samples: [], drawnMin: null, drawnMax: null, drawnLast: null, interrupted: 0, note: fovNote, lastPanel: -1, fpsFrames: 0, fpsT0: now, fps: null };
    drawStagePanel(c.st, Math.ceil(STAGE_S), null, "Getting ready.");
    return;
  }
}
function finishStage(c, now) {
  const st = c.st, a = ASSETS[st.def.asset];
  const s = summarize(st.samples, 1000 / c.run.targetFps);
  const fov = c.mode === "vr" ? renderer.xr.getFoveation() : null;
  const notes = [];
  if (st.note) notes.push(st.note);
  if (!st.settled) notes.push(`splat count on screen had not settled after ${fmt1(st.settleMs / 1000)} s`);
  if (st.interrupted) notes.push("headset view was interrupted during this stage");
  if (!s.frames) notes.push("no frame finished inside the measured window");
  c.run.stages.push({
    id: st.def.id, label: st.def.label, skipped: false,
    fileSplats: a.splats, cap: st.def.cap, meshes: st.def.meshes,
    drawnMin: st.drawnMin, drawnMax: st.drawnMax, drawnLast: st.drawnLast,
    foveation: fov == null ? null : +(+fov).toFixed(2),
    renderSize: renderSizeNow(),
    readySeconds: st.settleMs == null ? null : +(st.settleMs / 1000).toFixed(2),
    frames: s.frames, measuredSeconds: +s.seconds.toFixed(2),
    avgFps: s.avgFps == null ? null : +s.avgFps.toFixed(2),
    medianMs: s.medianMs == null ? null : +s.medianMs.toFixed(2),
    p95Ms: s.p95Ms == null ? null : +s.p95Ms.toFixed(2),
    p99Ms: s.p99Ms == null ? null : +s.p99Ms.toFixed(2),
    maxMs: s.maxMs == null ? null : +s.maxMs.toFixed(2),
    longFrames: s.longFrames,
    note: notes.join("; ") || undefined,
  });
  saveRun(c.run);
  nextStage(c, now);
}
function finishStages(c, now) {
  c.run.complete = true;
  c.run.endedIso = new Date().toISOString();
  c.st = null;
  meshGroup.visible = false;
  if (c.mode === "vr" && typeof c.defaultFoveation === "number") {
    try { renderer.xr.setFoveation(c.defaultFoveation); } catch (err) { recordError("set foveation", err); }
  }
  saveRun(c.run);
  if (c.mode !== "vr") return endRun();
  // free look: kitchen at full quality (falls back to the 500k file if the 2m file did not load)
  c.phase = "free";
  c.freeAsset = ASSETS.kitchen2m.state === "ready" ? "kitchen2m" : ASSETS.kitchen500k.state === "ready" ? "kitchen500k" : null;
  c.capIndex = 0;
  c.fpsFrames = 0;
  c.fpsT0 = now;
  c.fps = null;
  c.lastPanel = 0;
  showOnly(c.freeAsset);
  if (c.freeAsset) applyCap(ASSETS[c.freeAsset], null);
  resetRig();
  drawFreePanel(c);
}
function drawFreePanel(c) {
  const hasLod = c.freeAsset && ASSETS[c.freeAsset].hasLod;
  const capLabel = !c.freeAsset ? "no kitchen file loaded" : hasLod ? FREE_CAPS[c.capIndex].label : "full (no limit available)";
  const x = c.run.xr || {};
  const rate = x.frameRateAfter ? `Headset reports ${x.frameRateAfter} Hz${x.supportedFrameRates ? " (supports " + x.supportedFrameRates.join(", ") + ")" : ""}.` : "Headset reports no frame rate.";
  drawResultsPanel(c.run, { capLabel, drawn: spark.activeSplats, rate }, c.fps);
}

// ---------------------------------------------------------------- controllers (free look)
const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _head = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function snapTurn(angle) {
  camera.getWorldPosition(_head);
  rig.position.sub(_head).applyAxisAngle(UP, angle).add(_head);
  rig.rotateY(angle);
}
function freeLookInput(c, now, dtS) {
  const pads = { left: null, right: null };
  for (const src of c.session.inputSources) if (src.gamepad && pads[src.handedness] === null) pads[src.handedness] = src.gamepad;
  const k = c.keys || (c.keys = { a: false, b: false, turn: 0, bothSince: 0 });
  const L = pads.left, R = pads.right;
  if (L && L.axes.length >= 4) {
    const x = L.axes[2], y = L.axes[3];
    if (Math.hypot(x, y) > 0.15) {
      camera.getWorldDirection(_fwd); // head-relative walking, kept level
      _fwd.y = 0;
      if (_fwd.lengthSq() > 1e-6) {
        _fwd.normalize();
        _right.crossVectors(_fwd, UP);
        const step = 1.5 * Math.min(dtS, 0.1);
        rig.position.addScaledVector(_fwd, -y * step).addScaledVector(_right, x * step);
      }
    }
  }
  if (R) {
    const x = R.axes.length >= 4 ? R.axes[2] : 0;
    if (k.turn === 0 && Math.abs(x) > 0.6) {
      k.turn = Math.sign(x);
      snapTurn(-k.turn * (Math.PI / 6)); // stick right turns right, 30 degrees
    } else if (Math.abs(x) < 0.3) k.turn = 0;
    const a = !!R.buttons[4]?.pressed, b = !!R.buttons[5]?.pressed;
    if (a && !k.a) {
      c.capIndex = (c.capIndex + 1) % FREE_CAPS.length;
      if (c.freeAsset) applyCap(ASSETS[c.freeAsset], FREE_CAPS[c.capIndex].cap);
      c.lastPanel = 0;
    }
    if (b && !k.b) panel.visible = !panel.visible;
    k.a = a;
    k.b = b;
  }
  const both = L && R && L.buttons[0]?.pressed && R.buttons[0]?.pressed;
  if (both) {
    if (!k.bothSince) k.bothSince = now;
    else if (now - k.bothSince > 400 && !c.ending) {
      c.ending = true;
      c.session.end().catch((err) => recordError("leave VR", err));
    }
  } else k.bothSince = 0;
}

// ---------------------------------------------------------------- frame loop
let frameCount = 0;
function onFrame() {
  const c = current;
  if (!c) return;
  frameCount++;
  const now = performance.now();
  const dt = c.lastNow ? now - c.lastNow : 0;
  c.lastNow = now;
  const dtS = dt / 1000;
  try {
    tick(c, now, dt, dtS);
  } catch (err) {
    recordError("frame", err);
  }
  if (current !== c) return; // the run ended inside tick
  renderer.render(scene, camera);
}
function tick(c, now, dt, dtS) {
  if (c.mode === "flat") {
    // slow look left and right, standing height, so every frame is a new view like a moving head
    const t = (now - c.t0) / 1000;
    camera.position.set(0, 1.6, 0);
    camera.rotation.set(0, 0.5 * Math.sin((t * 2 * Math.PI) / 10), 0, "YXZ");
  }
  updatePanelPose(dtS, !c.panelPlaced);
  c.panelPlaced = true;

  if (c.phase === "loading") {
    if (now - (c.lastPanel || 0) > 500) {
      c.lastPanel = now;
      const lines = Object.keys(ASSETS).map(assetLine);
      if (c.mode === "vr" && !c.xrReady) lines.push("Setting the display frame rate.");
      drawStatusPanel("Loading the test files", [...lines, "", "Stages start by themselves. Stand still and look around slowly."]);
    }
    if (assetsSettled() && (c.mode !== "vr" || c.xrReady)) beginStages(c, now);
    return;
  }
  if (c.phase === "stages") {
    const st = c.st;
    if (st.settling) {
      const ok = splatCountSettled(st.def);
      st.settleOkFrames = ok ? st.settleOkFrames + 1 : 0;
      const waited = now - st.settleT0;
      if (st.settleOkFrames < 2 && waited < SETTLE_S * 1000) return; // the panel says "Getting ready."
      st.settling = false;
      st.settled = ok;
      st.settleMs = waited;
      st.t0 = now; // the stage clock starts here
      st.fpsT0 = now;
      st.fpsFrames = 0;
    }
    const elapsed = now - st.t0;
    if (elapsed >= WARMUP_S * 1000 && dt > 0) {
      st.samples.push(dt);
      const drawn = spark.activeSplats;
      st.drawnLast = drawn;
      st.drawnMin = st.drawnMin == null ? drawn : Math.min(st.drawnMin, drawn);
      st.drawnMax = st.drawnMax == null ? drawn : Math.max(st.drawnMax, drawn);
    }
    if (warmLight) {
      const t = now / 1000; // the warm light circles the statue
      warmLight.position.set(Math.cos(t * 1.3) * 0.95, 1.75 + 0.25 * Math.sin(t * 0.9), Math.sin(t * 1.3) * 0.95);
    }
    if (elapsed >= STAGE_S * 1000) return finishStage(c, now);
    st.fpsFrames++;
    const left = Math.max(0, Math.ceil(STAGE_S - elapsed / 1000));
    if (left !== st.lastPanel) {
      // redrawn once a second, so the panel itself costs almost nothing
      if (st.lastPanel !== -1 && now > st.fpsT0) st.fps = (st.fpsFrames * 1000) / (now - st.fpsT0);
      st.fpsFrames = 0;
      st.fpsT0 = now;
      st.lastPanel = left;
      const status = elapsed < WARMUP_S * 1000 ? "Warming up." : `Measuring. Splat count drawn: ${fmtInt(spark.activeSplats)}.`;
      drawStagePanel(st, left, st.fps, status);
    }
    return;
  }
  if (c.phase === "free") {
    freeLookInput(c, now, dtS);
    c.fpsFrames++;
    if (now - c.lastPanel > 1000) {
      if (now > c.fpsT0) c.fps = (c.fpsFrames * 1000) / (now - c.fpsT0);
      c.fpsFrames = 0;
      c.fpsT0 = now;
      c.lastPanel = now;
      if (panel.visible) drawFreePanel(c);
    }
  }
}

// ---------------------------------------------------------------- starting and ending a run
function sizeFlatCanvas() {
  if (!current || current.mode !== "flat") return;
  const w = Math.max(2, window.innerWidth), h = Math.max(2, window.innerHeight);
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", sizeFlatCanvas);

function setButtons() {
  const busy = !!current;
  el.runFlat.disabled = busy || !renderer;
  el.enterVr.disabled = busy || !xrSupported || !renderer;
  el.enterVrHalf.disabled = busy || !xrSupported || !renderer;
}

function startRun(mode, fbScale) {
  if (current || !renderer) return;
  const run = newRun(mode, fbScale);
  const c = (current = { run, mode, phase: "loading", t0: performance.now(), lastNow: 0, session: null, xrReady: false, defaultFoveation: null, stageIndex: -1, st: null });
  setButtons();
  panel.visible = true;
  showOnly(null);
  meshGroup.visible = false;
  resetRig();
  el.runStatus.className = "status";

  if (mode === "flat") {
    el.stage.hidden = false;
    el.runStatus.textContent = "Running on this screen.";
    sizeFlatCanvas();
    renderer.setAnimationLoop(onFrame);
    return;
  }

  el.runStatus.textContent = "Asking the headset for a VR session.";
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local-floor");
  renderer.xr.setFramebufferScaleFactor(fbScale);
  // requestSession must be the first asynchronous call after the button press
  navigator.xr
    .requestSession("immersive-vr", { requiredFeatures: ["local-floor"] })
    .then(async (session) => {
      c.session = session;
      session.addEventListener("end", () => { if (current === c) endRun(); });
      session.addEventListener("visibilitychange", () => {
        if (session.visibilityState !== "visible" && c.st) c.st.interrupted++;
      });
      await renderer.xr.setSession(session);
      el.runStatus.textContent = "VR session running. Put the headset on.";
      const x = run.xr;
      x.defaultFoveation = c.defaultFoveation = renderer.xr.getFoveation() ?? null;
      renderer.setAnimationLoop(onFrame); // the panel is on screen from the first frame
      x.frameRateBefore = session.frameRate ?? null;
      x.supportedFrameRates = session.supportedFrameRates ? Array.from(session.supportedFrameRates) : null;
      if (typeof session.updateTargetFrameRate !== "function") x.targetFrameRateRequest = "not supported";
      else if (x.supportedFrameRates && !x.supportedFrameRates.includes(90)) x.targetFrameRateRequest = "90 is not in the supported list";
      else {
        try {
          await Promise.race([
            session.updateTargetFrameRate(90),
            new Promise((_, rej) => setTimeout(() => rej(new Error("no answer after 3 s")), 3000)),
          ]);
          x.targetFrameRateRequest = "ok";
        } catch (err) {
          x.targetFrameRateRequest = `failed: ${err && err.message ? err.message : err}`;
        }
      }
      c.xrReady = true;
    })
    .catch((err) => {
      recordError("start VR", err);
      el.runStatus.className = "status bad";
      el.runStatus.textContent = `Could not start VR: ${err && err.message ? err.message : err}. You can still use "Run on this screen".`;
      if (c.session) { try { c.session.end(); } catch { /* already ended */ } }
      if (current === c) endRun(true);
    });
}

function endRun(failedToStart = false) {
  const c = current;
  if (!c) return;
  current = null;
  renderer.setAnimationLoop(null);
  showOnly(null);
  meshGroup.visible = false;
  el.stage.hidden = true;
  if (!c.run.endedIso) c.run.endedIso = new Date().toISOString();
  if (c.phase === "stages" && c.st) {
    c.run.stages.push({ id: c.st.def.id, label: c.st.def.label, skipped: true, reason: "the run was stopped during this stage" });
    c.st = null;
  }
  if (!failedToStart || c.run.stages.length) {
    if (c.phase !== "loading" || c.run.errors.length) saveRun(c.run);
    if (!failedToStart) el.runStatus.textContent = c.run.complete ? "Finished. The results are below." : "Stopped before all stages finished. Partial results are below.";
  }
  renderResults();
  setButtons();
  if (!failedToStart) $("res").scrollIntoView({ block: "start" });
}

// ---------------------------------------------------------------- results on the flat page
function h(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function renderResults() {
  const runs = loadRuns();
  el.results.replaceChildren();
  el.clear.hidden = !runs.length;
  if (!runs.length) {
    el.results.appendChild(h("p", "No results yet.", "hint"));
    return;
  }
  runs.forEach((run, i) => {
    const box = h("div", null, "run");
    const where = run.mode === "vr" ? `VR, render scale ${run.options.fbScale}` : "flat screen";
    box.appendChild(h("h3", `${i === 0 ? "Latest run" : "Earlier run"}: ${run.startedLocal || run.startedIso}, ${where}${run.complete ? "" : " (ended early)"}${run.restored ? " (restored from the page address)" : ""}`));

    const facts = h("dl", null, "facts");
    const fact = (k, v) => { facts.append(h("dt", k), h("dd", v)); };
    fact("Browser", run.env.userAgent);
    fact("Graphics", run.env.gl || "not reported");
    fact("Libraries", `three ${run.env.three}, Spark ${run.env.spark}`);
    fact("Stage length", `${run.options.stageSeconds} s, first ${run.options.warmupSeconds} s not counted`);
    fact("Target", `${fmt1(run.targetFps)} frames per second (${run.targetFpsSource}). A slow frame is longer than ${fmt1(1500 / run.targetFps)} ms.`);
    if (run.mode === "vr" && run.xr) {
      const x = run.xr;
      fact("Frame rate reported by the headset", `${x.frameRateBefore ?? "not reported"} at start, ${x.frameRateAfter ?? "not reported"} after asking for 90 (${x.targetFrameRateRequest}). Supported rates: ${x.supportedFrameRates ? x.supportedFrameRates.join(", ") : "not reported"}.`);
      fact("Picture size", `${x.eye ? x.eye.join(" x ") : "not reported"} pixels per eye; framebuffer ${x.framebuffer ? x.framebuffer.join(" x ") : "not reported"} (${x.layerType}); native scale ${x.nativeScale ?? "not reported"}`);
      fact("Default foveation", `${x.defaultFoveation ?? "not reported"}`);
    }
    fact("Errors", run.errors.length ? run.errors.join(" ; ") : "none");
    box.appendChild(facts);

    const wrap = h("div", null, "tablewrap");
    const table = h("table");
    const head = h("tr");
    ["Stage", "Splat count in file", "Splat count drawn", "Frames per second", "Median ms", "95% ms", "99% ms", "Slow frames", "Frames", "Foveation", "Pixels"].forEach((t) => {
      const th = h("th", t);
      th.scope = "col";
      head.appendChild(th);
    });
    table.appendChild(h("thead")).appendChild(head);
    const body = table.appendChild(h("tbody"));
    for (const s of run.stages) {
      const tr = h("tr");
      tr.appendChild(h("td", `${s.id} ${s.label}`));
      if (s.skipped) {
        const td = h("td", `Skipped: ${s.reason}`, "skipped");
        td.colSpan = 10;
        tr.appendChild(td);
      } else {
        [fmtInt(s.fileSplats), stageDrawn(s), fmt1(s.avgFps), fmt1(s.medianMs), fmt1(s.p95Ms), fmt1(s.p99Ms), String(s.longFrames), String(s.frames), s.foveation == null ? "n/a" : String(s.foveation), s.renderSize ? s.renderSize.join(" x ") : "-"]
          .forEach((v) => tr.appendChild(h("td", v)));
      }
      body.appendChild(tr);
    }
    wrap.appendChild(table);
    box.appendChild(wrap);

    box.appendChild(h("p", "Result code. Read it aloud or type it on a phone: resolution (N normal, H half), then the median frames per second of stages A to F.", "hint"));
    const code = h("p", resultCode(run), "code");
    code.setAttribute("aria-label", "Result code");
    box.appendChild(code);
    const ta = h("textarea");
    ta.readOnly = true;
    ta.value = formatText(run);
    ta.rows = ta.value.split("\n").length + 1;
    ta.setAttribute("aria-label", "Results as text");
    box.appendChild(ta);
    const row = h("div", null, "buttons");
    const copy = h("button", "Copy results");
    const said = h("span", "", "status");
    said.setAttribute("role", "status");
    copy.addEventListener("click", async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(ta.value);
        ok = true;
      } catch {
        ta.focus();
        ta.select();
        try { ok = document.execCommand("copy"); } catch { ok = false; }
      }
      if (!ok) { ta.focus(); ta.select(); } // leave the text selected so a long press can copy it
      said.textContent = ok ? "Copied." : "Could not copy. The text is selected: long press it and choose copy.";
    });
    row.append(copy, said);
    box.appendChild(row);
    el.results.appendChild(box);
  });
}

// ---------------------------------------------------------------- start-up
let xrSupported = false;
el.runFlat.addEventListener("click", () => startRun("flat"));
el.enterVr.addEventListener("click", () => startRun("vr", FB_SCALE_URL));
el.enterVrHalf.addEventListener("click", () => startRun("vr", 0.5));
el.stopFlat.addEventListener("click", () => endRun());
el.clear.addEventListener("click", () => {
  keptRuns = [];
  writeAddress();
  renderResults();
});

readAddress();
try {
  renderResults();
} catch {
  keptRuns = []; // the address held something unreadable
  writeAddress();
  renderResults();
}
setButtons();

if (!renderer) {
  el.xrStatus.className = "status bad";
  el.xrStatus.textContent = "This browser could not start WebGL 2, so the test cannot run here.";
} else {
  for (const key of Object.keys(ASSETS)) loadAsset(key);
  const noXr = (why) => {
    el.xrStatus.className = "status bad";
    el.xrStatus.textContent = `VR is not available in this view. Open the page address directly in the Quest browser. You can still use "Run on this screen". (Reason: ${why})`;
  };
  if (!navigator.xr) {
    noXr(window.isSecureContext ? "this browser has no WebXR." : "the page is not on a secure https address.");
  } else {
    navigator.xr.isSessionSupported("immersive-vr").then(
      (ok) => {
        xrSupported = !!ok;
        if (ok) el.xrStatus.textContent = "WebXR immersive VR is available.";
        else noXr("the browser reports no immersive VR headset, or the page is inside a frame that blocks WebXR.");
        setButtons();
      },
      (err) => noXr(`the WebXR check was refused: ${err && err.message ? err.message : err}.`)
    );
  }
  if (Q.get("autostart") === "flat") startRun("flat");
}

// For the automated tests only.
window.questCheck = {
  get phase() { return current ? current.phase : "idle"; },
  get frames() { return frameCount; },
  get settling() { return !!(current && current.st && current.st.settling); },
  get displayed() { const set = displayedSet(); return set ? set.map((m) => m.count) : null; },
  get stageIndex() { return current ? current.stageIndex : -1; },
  get run() { return current ? current.run : null; },
  runs: loadRuns,
  assets: () => Object.fromEntries(Object.entries(ASSETS).map(([k, a]) => [k, { state: a.state, splats: a.splats, hasLod: a.hasLod, error: a.error }])),
  get activeSplats() { return spark ? spark.activeSplats : null; },
  get rig() { return { x: rig.position.x, y: rig.position.y, z: rig.position.z, yaw: rig.rotation.y }; },
  get panelVisible() { return panel.visible; },
  // draws a panel with the latest results and returns it as a picture, so the layout can be checked at full size
  panelPreview(kind) {
    const run = keptRuns[0];
    if (kind === "stage") drawStagePanel({ index: 1, def: STAGES[1] }, 7, 71.9, "Measuring. Splat count drawn: 1,000,000.");
    else if (run) drawResultsPanel(run, kind === "free" ? { capLabel: "full", drawn: 2000000, rate: "Headset reports 90 Hz (supports 72, 80, 90, 120)." } : null, 71.9);
    return panelCanvas.toDataURL("image/png");
  },
  get freeCap() { return current && current.phase === "free" ? FREE_CAPS[current.capIndex].label : null; },
};
