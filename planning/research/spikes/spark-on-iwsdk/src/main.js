// Smallest possible test: an IWSDK world, one Spark SplatMesh, one lit mesh box.
// Same scene and camera as ../splat-software-render/page.html so the two can be compared pixel by pixel.
import { World, SessionMode, LocomotionEnvironment } from "@iwsdk/core";
import * as THREE from "three";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";

const S = { errors: [], frames: 0, xrFrames: 0 };
window.S = S;
window.addEventListener("error", (e) => S.errors.push("error: " + e.message));
window.addEventListener("unhandledrejection", (e) => S.errors.push("rejection: " + String(e.reason && e.reason.message || e.reason)));

// opts: { url, box:{pos,size}, full }
window.init = async (opts) => {
  const t0 = performance.now();
  const world = await World.create(document.getElementById("scene-container"), {
    xr: { sessionMode: SessionMode.ImmersiveVR, offer: "none" },
    render: { fov: 60, near: 0.05, far: 1000, camera: { position: [0, 0, 0] } },
    // Default: every optional feature off. opts.full switches on the SDK's movement, grabbing and physics
    // to see whether Spark still draws with those systems running.
    features: opts.full
      ? { locomotion: true, grabbing: true, physics: true, sceneUnderstanding: false, spatialUI: false }
      : { locomotion: false, grabbing: false, physics: false, sceneUnderstanding: false, spatialUI: false },
  });
  // With movement on, the walker needs something to stand on: a splat is not a floor. Without it the walker
  // falls for ever (measured: 2,690 m down in two minutes) and the still is black. A floor added after the splat
  // had loaded came too late (second try). Third try: add the floor in the same tick the world is made, 3 m below
  // the start, and move the whole scene down 3 m with it, so the walker lands with the eye where the other stills have it.
  // The floor is an ordinary mesh that draws nothing (no colour, no depth).
  const drop = opts.full ? 3 : 0;
  if (opts.full) {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 1, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    floor.position.set(0, -drop - 0.5, 0);
    world.createTransformEntity(floor).addComponent(LocomotionEnvironment, { type: "static" });
    S.floor = floor;
  }
  const renderer = world.renderer;
  const gl = renderer.getContext();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  world.scene.background = new THREE.Color(0x000000);

  const spark = new SparkRenderer({ renderer });   // autoUpdate left on: the SDK's own loop drives it
  world.scene.add(spark);

  const splats = new SplatMesh({ url: opts.url });
  splats.quaternion.set(1, 0, 0, 0);               // OpenCV -> three.js axes (180 degrees about X)
  splats.position.y = -drop;
  const splatEntity = world.createTransformEntity(splats);   // the SDK's way of adding an object
  await splats.initialized;

  world.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.position.set(2, 4, 3);
  world.scene.add(sun);
  let box = null;
  if (opts.box) {
    const s = opts.box.size;
    box = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: 0xff2020, roughness: 0.5, metalness: 0.0 }));
    box.position.fromArray(opts.box.pos);
    box.position.y -= drop;
    box.rotation.set(0.3, 0.6, 0);
    world.createTransformEntity(box);
  }

  // Count frames and grab the canvas straight after the SDK's own draw (no preserveDrawingBuffer in the SDK renderer).
  const draw = renderer.render.bind(renderer);
  renderer.render = (scene, camera) => {
    draw(scene, camera);
    if (scene !== world.scene) return;
    S.frames++;
    if (renderer.xr.isPresenting) S.xrFrames++;
    if (S.grab) { const g = S.grab; S.grab = null; g(renderer.domElement.toDataURL("image/png")); }
  };

  Object.assign(S, { THREE, world, renderer, gl, spark, splats, box, splatEntity });
  S.info = {
    threeRevision: THREE.REVISION,
    sceneIsThreeScene: world.scene instanceof THREE.Scene,
    cameraIsThreeCamera: world.camera instanceof THREE.PerspectiveCamera,
    gl: { version: gl.getParameter(gl.VERSION), renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          antialias: gl.getContextAttributes().antialias, samples: gl.getParameter(gl.SAMPLES), drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          multiviewExt: !!(gl.getExtension("OCULUS_multiview") || gl.getExtension("OVR_multiview2")) },
    pixelRatio: renderer.getPixelRatio(),
    toneMapping: renderer.toneMapping,
    numSplats: splats.numSplats ?? splats.packedSplats?.numSplats ?? null,
    loadMs: performance.now() - t0,
    xrObject: !!navigator.xr,
    cameraParent: world.camera.parent?.name || world.camera.parent?.type || null,
    sceneChildren: world.scene.children.map((c) => c.name || c.type),
  };
  return S.info;
};

const settled = () => !S.spark.sorting && !S.spark.sortDirty;
const nextFrame = () => { const n = S.frames; return new Promise((r) => { const t = setInterval(() => { if (S.frames > n) { clearInterval(t); r(); } }, 5); }); };

// Wait until Spark's sort is clean for `quiet` frames in a row, then return the next drawn frame as a PNG data URL.
window.still = async (quiet = 3, maxFrames = 60) => {
  const t0 = performance.now(), f0 = S.frames;
  let clean = 0;
  while (clean < quiet && S.frames - f0 < maxFrames) { await nextFrame(); clean = settled() ? clean + 1 : 0; }
  const url = await new Promise((r) => { S.grab = r; });
  const cam = S.renderer.xr.isPresenting ? S.renderer.xr.getCamera() : S.world.camera;
  const p = new THREE.Vector3(), d = new THREE.Vector3();
  S.world.camera.getWorldPosition(p); S.world.camera.getWorldDirection(d);
  // Exact pose and projection of the first eye, so a flat still can be drawn from the very same place.
  let eye = null;
  if (cam.cameras && cam.cameras[0]) {
    const ep = new THREE.Vector3(), eq = new THREE.Quaternion(), es = new THREE.Vector3();
    cam.cameras[0].matrixWorld.decompose(ep, eq, es);
    eye = { pos: ep.toArray(), quat: eq.toArray(), proj: cam.cameras[0].projectionMatrix.toArray() };
  }
  return {
    url, eye, ms: performance.now() - t0, framesWaited: S.frames - f0, settled: settled(), activeSplats: S.spark.activeSplats,
    presenting: S.renderer.xr.isPresenting, xrViews: cam.cameras ? cam.cameras.length : 1,
    viewports: cam.cameras ? cam.cameras.map((c) => c.viewport && c.viewport.toArray()) : null,
    cameraPos: p.toArray(), cameraDir: d.toArray(), fov: S.world.camera.fov, aspect: S.world.camera.aspect,
    splatQuat: S.splats.quaternion.toArray(), calls: S.renderer.info.render.calls, triangles: S.renderer.info.render.triangles,
    drawingBuffer: [S.gl.drawingBufferWidth, S.gl.drawingBufferHeight], errors: S.errors,
  };
};

window.setFlatCamera = (pos, look) => { const c = S.world.camera; c.position.fromArray(pos); c.lookAt(look[0], look[1], look[2]); c.updateMatrixWorld(true); };

window.setFlatCameraExact = (eye) => {
  const c = S.world.camera;
  c.position.fromArray(eye.pos); c.quaternion.fromArray(eye.quat); c.updateMatrixWorld(true);
  c.projectionMatrix.fromArray(eye.proj); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
};

// Enter an immersive-vr session through the SDK. Resolves when the session is presenting, or with the error.
window.enterXR = async (timeoutMs = 60000) => {
  const t0 = performance.now();
  try { S.world.launchXR(); } catch (e) { return { ok: false, error: String(e) }; }
  while (performance.now() - t0 < timeoutMs) {
    if (S.renderer.xr.isPresenting && S.xrFrames > 0) {
      const s = S.renderer.xr.getSession();
      return { ok: true, ms: performance.now() - t0, mode: s.mode ?? null, blend: s.environmentBlendMode, refSpace: String(S.renderer.xr.getReferenceSpace()?.constructor?.name),
               baseLayer: !!s.renderState.baseLayer, layers: s.renderState.layers ? s.renderState.layers.length : 0, player: S.world.player.position.toArray() };
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return { ok: false, error: "timeout waiting for presenting", errors: S.errors };
};
