// The frame interface (kit/05-ARCHITECTURE.md, The frame interface): how tools drive the page.
// window.__DTE__ . Everything here answers honestly: what is not built says so and returns empty data.
import * as THREE from 'three';
import type { Engine } from '../core/engine';
import type { Input } from '../walk/state';
import { FILM_SHOTS, getFilmShotById, sampleFilmShotCamera, type FilmShotId } from './filmShots';
import { collectMemorySnapshot } from './memorySnapshot';

/** Order 200: the name of the film take's fill light in the scene (never there in the game). */
export const FILM_FILL_NAME = 'film-fill-200';

function base64(bytes: Uint8Array, from: number, to: number): string {
  let s = '';
  const step = 0x8000;
  for (let i = from; i < to; i += step) s += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(to, i + step)) as unknown as number[]);
  return btoa(s);
}

export function frameInterface(engine: Engine) {
  return {
    info: () => engine.info(),
    setFormat: (width: number, height: number, fps?: number) => engine.setFormat(width, height, fps),
    setTier: (name: string) => engine.setTier(name),
    setDiagnostic: (name: string | null) => engine.setDiagnostic(name),
    standinsInView: () => engine.standinsInView(),
    standinsPixelBreakdown: () => engine.standinsPixelBreakdown(),
    meshInventory: () => engine.meshInventory(),
    /** Loads a take: its text, its object, or the name of a take the build can make itself (heavy-test.walk). */
    loadTake: (take: any) => engine.loadTake(take),
    /** The loaded take as its file's text (one fixed text for one take). */
    takeText: () => engine.takeText(),
    frame: (index: number) => engine.frame(index),
    still: (view: string) => engine.still(view),
    /** Room culling on or off (off draws every room, as before the culler); for before/after counts. */
    setRoomCulling: (on: boolean) => {
      engine.roomCullingEnabled = on;
      return engine.roomCullingEnabled;
    },
    /** What the room culler applied at the last drawing (null before the first). */
    roomVisibility: () => engine.lastRoomVisibility,
    step: (ticks: number) => engine.step(ticks),
    state: () => (engine.sceneKind === 'blockout' ? engine.walkSim?.snapshot() ?? null : engine.sim.snapshot()),
    inputs: (list: Input[]) => {
      if (engine.sceneKind !== 'heavy-test') return engine.walkSim?.state.tick ?? 0;
      engine.sim.addInputs(list);
      return engine.sim.state.tick;
    },
    /** The ids of the parts of the scene (for `npm run look -- --part <id>`). */
    parts: () => (engine.sceneKind === 'heavy-test' ? engine.place.parts.map((p) => p.id) : []),
    /** A tuning look at one part: the fixed lighting of the view, the eye before the part. */
    lookAt: (part: string) => engine.lookAt(part),
    /** Draws the stepped state as it stands (the rough picture of a test). */
    draw: () => engine.drawLive(true),
    /** Deterministic camera placement for motion sweeps and Phase 3 views. */
    setCamera: (
      pos: readonly [number, number, number],
      lookAt: readonly [number, number, number],
      vfovDeg?: number,
    ) => engine.setCamera(pos, lookAt, vfovDeg),
    /** The named film cameras of src/capture/filmShots.ts (Order 495ar): what a recorder may ask for by name. */
    filmCameras: () => FILM_SHOTS.map((s) => ({
      id: s.id, areaId: s.areaId, unit: s.unit, title: s.title, escapeState: s.escapeState, vfovDeg: s.vfovDeg,
      startPos: [...s.startPos], endPos: [...s.endPos], startLookAt: [...s.startLookAt], endLookAt: [...s.endLookAt],
    })),
    /** One named film camera at t in [0, 1] along its move (0 its start, 1 its end); the caller hands it to setCamera. */
    filmCamera: (id: string, t: number) => sampleFilmShotCamera(getFilmShotById(id as FilmShotId), t),
    /**
     * Order 197: the game's floating words (the take lines, the door-seal lines, the door-hold line: every sprite of
     * the scene's `world-messages` group) drawn or not. For a film take alone: the game never calls this, so it keeps
     * its words. Answers what now holds, or null when the scene has no such group.
     */
    setWorldWords: (shown: boolean) => {
      const group = engine.blockout?.messagesGroup;
      if (!group) return null;
      group.visible = shown === true;
      return group.visible;
    },
    /** Order 197: the floating words as the scene holds them now (each sprite: where, how large, shown or not), and whether their group is drawn. */
    worldWords: () => {
      const group = engine.blockout?.messagesGroup;
      if (!group) return null;
      return {
        groupShown: group.visible,
        words: group.children.map((o) => ({
          position: [o.position.x, o.position.y, o.position.z], size: [o.scale.x, o.scale.y], shown: o.visible,
          opacity: Number((o as { material?: { opacity?: number } }).material?.opacity ?? 1),
        })),
      };
    },
    /**
     * Order 200: a film take's fill light, for the shots that fall before the walk lights a room (the Gallery before
     * its wall torches, the burial chamber before its oil) and are near black through any eye, the walker's own with
     * its lit torch included. One soft warm light from above and below, of the strength given; 0 takes it away. For a
     * film take alone: the game never calls this, so its rooms stay as dark as they are. Answers the strength now held.
     */
    setFilmFill: (strength: number) => {
      const want = Number.isFinite(strength) && strength > 0 ? strength : 0;
      let light = engine.scene.getObjectByName(FILM_FILL_NAME) as THREE.HemisphereLight | undefined;
      if (want === 0) {
        if (light) { engine.scene.remove(light); light.dispose(); }
        return 0;
      }
      if (!light) {
        light = new THREE.HemisphereLight(0xffd2a0, 0x6a5038, want);
        light.name = FILM_FILL_NAME;
        engine.scene.add(light);
      }
      light.intensity = want;
      return light.intensity;
    },
    /** Order 200: the strength of the film take's fill light as the scene holds it now (0: none, as in the game). */
    filmFill: () => {
      const light = engine.scene.getObjectByName(FILM_FILL_NAME) as THREE.HemisphereLight | undefined;
      return light ? light.intensity : 0;
    },
    /** Deterministic first-person hands stride bob, wrist sway, and torch flicker (seconds). */
    setHandsMotion: (phaseS: number) => engine.setHandsMotion(phaseS),
    /** Mount or unmount first-person explorer hands with lit Hero Torch (left) and Forged Pry Bar (right). */
    setHandsMounted: (mounted: boolean, phaseS?: number) => engine.setHandsMounted(mounted, phaseS),
    /** Start a performer-driven clip stepped through real walking, grabbing, and tool simulation. */
    startPerformerClip: (
      clipName?: 'human-motion' | 'camp-motion',
      seed?: number | null,
      clipSeconds?: number | null,
    ) => engine.startPerformerClip(clipName, seed, clipSeconds),
    /** Advance the active performer clip and real WalkSimulation by fixed-clock ticks. */
    stepPerformerClip: (ticks?: number) => engine.stepPerformerClip(ticks),
    /** Phase 2 step 4: projected pixel metrics for active floating world-space messages. */
    messageMetrics: () => engine.messageMetrics(),
    setReadingTestView: (view: 'msg-bright' | 'msg-dark') => engine.setReadingTestView(view),
    interact: () => engine.interactBlockout(),
    /** A headset session (the emulator's runs): the test takes the clock and the session's frames step its ticks. */
    sessionTestStart: () => { engine.clock.takeOver(); engine.reset(); return engine.sessionReport(); },
    /** Capture use only (Ruling 538ua): a test gives the clock it took back to the page, once no session is on, so real keys step a seeded state. */
    sessionTestRelease: () => { if (engine.inSession || !engine.clock.stepped) return false; engine.clock.release(); return true; },
    sessionStep: (ticks: number, perFrame?: number) => engine.queueSessionTicks(ticks, perFrame),
    sessionPace: (frames: number, hz: number, blend?: boolean) => engine.queueSessionFrames(frames, hz, blend),
    sessionPlace: (x: number, z: number, yaw?: number) => engine.placeWalkerInSession(x, z, yaw),
    sessionMechanisms: (patch: Record<string, unknown>) => engine.setSessionMechanisms(patch),
    sessionTurn: (mode: 'snap' | 'smooth') => engine.setSessionTurn(mode),
    sessionReport: () => engine.sessionReport(),
    memorySnapshot: () => collectMemorySnapshot(engine),
    deferredLoadStatus: () => engine.blockout?.getDeferredLoadStatus() ?? [],
    doorHoldStats: () => engine.blockout?.getDoorHoldStats() ?? [],
    ensureDeferredForZ: (z: number) => { engine.blockout?.ensureUnitsForZ(z); },
    waitForDeferredLoads: () => engine.blockout?.waitForTriggeredDeferredLoads() ?? Promise.resolve(),
    drop: () => engine.dropHeldBlockout(),
    satchelKey: () => engine.toggleSatchelKeyBlockout(),
    events: () => ({ built: false, events: [], note: 'no sound events yet: Phase 0 has no sound and a take holds none' }),
    film: () => ({ built: false, frames: 0, fps: engine.config.film.fps, shots: [], note: 'the film runner is not built yet (Phase 6); there are no shots' }),
    filmState: (frame: number) => ({ built: false, frame, state: null, note: 'the film runner is not built yet (Phase 6); no state for any frame of the film' }),
    /** The last drawn frame: raw RGBA, 8 bits, row by row from the top, as base64 in pieces of `chunk` bytes. */
    pixels: (from = 0, chunk = 0) => {
      const p = engine.lastPixels; const to = chunk > 0 ? Math.min(p.length, from + chunk) : p.length;
      return { width: engine.format.width, height: engine.format.height, length: p.length, from, to, base64: base64(p, from, to) };
    },
  };
}
