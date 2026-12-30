// Desert Tomb Expedition: the page. Vite + TypeScript, static, no page framework.
// Modes by address: ?mode=live (default), autopilot, capture, probe.
// Scenes: ?scene=blockout (default, Phase 2 grey stand-in walk) or ?scene=heavy-test (Phase 0 heavy test scene).
// Reading test views (blockout): ?view=msg-bright, ?view=msg-dark.
import { loadConfigInPage } from './core/config';
import { Engine, type SceneKind } from './core/engine';
import { notifySessionFrame, yieldNextFrame } from './core/frameYield';
import {
  allowEarlyEnterVr,
  isEarlyEnterVrAllowed,
  isEnterVrAllowed,
  isPrepared,
  onEnterVrAllowed,
  onPrepareProgress,
  prepareAllAreas,
  registerAreaPreparer,
} from './core/prepare';
import { realNowMs } from './core/realtime';
import { frameInterface } from './capture/interface';
import { PRESETS, TIERS, repair } from './capture/presets';
import { detectKingsLightFlag, setKingsLightTier } from './world/gallery/kings/lod';
import { DIAGNOSTICS } from './testscene/scene';
import { HEAVY_TAKE } from './testscene/take';
import type { Input } from './walk/state';
import { readSessionSample } from './walk/session-read';
import { bindDesktopControls, shouldHideControlsBadge, shouldHideEnterVrCard } from './ui/desktop-controls';
import {
  OPEN_IN_OWN_TAB_LABEL,
  VR_BELT_HINT,
  VR_NEEDS_CONTROLLERS,
  VR_TURN_HINT,
  isEmbeddedWithoutVrPermission,
  isFramedWindow,
  isXrSecurityError,
  shouldOfferOpenInOwnTab,
  splitWhyAndCableHint,
  whyNoEnterVr,
} from './ui/xr-why';
import { createPrepareCardController } from './ui/xr-prepare-card';
import {
  SessionReportRecorder,
  createSessionReportWidget,
  isSessionReportEnabled,
  loadSessionReport,
  saveSessionReport,
  type SessionReportWidget,
} from './ui/session-report';
import {
  XR_LIGHTER_PICTURE_LABEL,
  XrAutoScaler,
  applyXrScaleBeforeSession,
  applyXrViewportScaleToFrame,
  loadLighterPicturePref,
  resolveXrScale,
  saveLighterPicturePref,
  type ResolvedXrScale,
} from './ui/xr-scale';

const MODES = ['live', 'autopilot', 'capture', 'probe'] as const;
const SCENES = ['blockout', 'heavy-test'] as const;
const note = document.getElementById('note') as HTMLElement;
const loadingView = document.getElementById('loading');
// While the loading screen is up nothing of the game may be played or entered (Rulings 538qw, 538qz): the walk is
// not stepped, the keys and the mouse do nothing, and the Enter VR button is disabled until `clearLoading`.
const loadingIsUp = () => Boolean(loadingView && loadingView.parentNode);
let onLoadingCleared: (() => void) | null = null;
const clearLoading = () => {
  if (loadingView && loadingView.parentNode) loadingView.remove();
  if (onLoadingCleared) {
    onLoadingCleared();
  } else {
    const enter = document.getElementById('xr-enter') as HTMLButtonElement | null;
    if (enter) enter.disabled = false;
  }
};
const say = (text: string) => { if (note) { note.textContent = text; note.style.display = text ? 'block' : 'none'; } };

// The line that says why there is no Enter VR button. It goes when the player starts to play, as the note does.
let whyDismissed = false;
let whyText = '';
let whyOfferOwnTab = false;
function showWhyNoEnterVr(text: string, offerOpenOwnTab = false): void {
  whyText = text;
  whyOfferOwnTab = offerOpenOwnTab;
  if (whyDismissed || document.getElementById('xr-why')) return;
  const line = document.createElement('div');
  line.id = 'xr-why';
  line.setAttribute('role', 'note');
  if (offerOpenOwnTab) {
    const { reason, cableHint } = splitWhyAndCableHint(text);
    const reasonEl = document.createElement('div');
    reasonEl.textContent = reason;
    line.appendChild(reasonEl);

    const linkRow = document.createElement('div');
    linkRow.style.margin = '4px 0';
    const openLink = document.createElement('a');
    openLink.id = 'xr-open-own-tab';
    openLink.href = location.href;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.textContent = OPEN_IN_OWN_TAB_LABEL;
    Object.assign(openLink.style, {
      color: '#F6EFE0',
      textDecoration: 'underline',
      fontWeight: '600',
    });
    linkRow.appendChild(openLink);
    line.appendChild(linkRow);

    if (cableHint) {
      const cableEl = document.createElement('div');
      cableEl.textContent = cableHint;
      line.appendChild(cableEl);
    }
  } else {
    line.textContent = text;
  }
  Object.assign(line.style, {
    position: 'fixed',
    right: '14px',
    top: '14px',
    zIndex: '20',
    maxWidth: 'calc(100vw - 28px)',
    boxSizing: 'border-box',
    padding: '6px 10px',
    background: 'rgba(20, 16, 12, 0.82)',
    color: '#F6EFE0',
    border: '1px solid rgba(246, 239, 224, 0.2)',
    font: '13px/1.35 Georgia, "Times New Roman", serif',
    textAlign: 'right',
    pointerEvents: offerOpenOwnTab ? 'auto' : 'none',
  });
  document.body.appendChild(line);
}
function dismissWhyNoEnterVr(): void {
  whyDismissed = true;
  const line = document.getElementById('xr-why');
  if (line && line.parentNode) line.remove();
}

async function attachWebXRButton(engine: Engine, mode: string): Promise<void> {
  const nav = navigator as Navigator & {
    xr?: {
      isSessionSupported?: (mode: string) => Promise<boolean>;
      requestSession?: (mode: string, init?: Record<string, unknown>) => Promise<any>;
    };
  };
  const hasXr = Boolean(nav.xr) && typeof nav.xr!.isSessionSupported === 'function' && typeof nav.xr!.requestSession === 'function';
  let supported: boolean | null = null;
  let securityError = false;
  if (hasXr) {
    try {
      supported = Boolean(await nav.xr!.isSessionSupported!('immersive-vr'));
    } catch (err) {
      supported = null;
      securityError = isXrSecurityError(err);
    }
  }
  // No button: the page says why, in one line at its top right, clear of the note at the bottom (src/ui/xr-why.ts).
  const why = whyNoEnterVr({
    secure: typeof isSecureContext === 'boolean' ? isSecureContext : true,
    hasXr,
    supported,
    embeddedNoVr: isEmbeddedWithoutVrPermission(),
  });
  if (why) {
    showWhyNoEnterVr(
      why,
      shouldOfferOpenInOwnTab({ why, framed: isFramedWindow(), securityError }),
    );
    return;
  }

  const isWebdriver = Boolean((navigator as Navigator & { webdriver?: boolean }).webdriver);
  const reportEnabled = isSessionReportEnabled({
    mode,
    search: location.search,
    webdriver: isWebdriver,
  });
  let reportWidget: SessionReportWidget | null = null;
  let reportRecorder: SessionReportRecorder | null = null;
  let escapeReported = false;
  if (reportEnabled) {
    try {
      reportWidget = createSessionReportWidget(document);
      const saved = loadSessionReport();
      if (saved) reportWidget.show(saved);
    } catch {
      reportWidget = null;
    }
  }

  const btn = document.createElement('button');
  btn.id = 'xr-enter';
  btn.textContent = 'Enter VR';
  // Disabled for pointer and keyboard alike until the loading screen goes (Ruling 538qz); `clearLoading` enables it.
  btn.disabled = loadingIsUp();
  Object.assign(btn.style, {
    position: 'fixed',
    right: '14px',
    bottom: '14px',
    zIndex: '20',
    padding: '8px 14px',
    background: 'rgba(20, 16, 12, 0.82)',
    color: '#F6EFE0',
    border: '1px solid rgba(246, 239, 224, 0.35)',
    font: '14px Georgia, "Times New Roman", serif',
    cursor: 'pointer',
  });
  let prepareStatusEl: HTMLElement | null = null;
  const prepareCtrl = createPrepareCardController({
    prepare: {
      prepareAllAreas,
      onPrepareProgress,
      isPrepared,
      isEnterVrAllowed,
      isEarlyEnterVrAllowed,
      onEnterVrAllowed,
    },
    loadingUp: loadingIsUp(),
    webdriver: isWebdriver,
    onUpdate: (state) => {
      btn.disabled = state.disabled;
      btn.textContent = state.buttonLabel;
      if (prepareStatusEl) {
        prepareStatusEl.textContent = state.statusText;
        prepareStatusEl.style.display = state.statusText ? 'block' : 'none';
      }
    },
  });
  onLoadingCleared = () => prepareCtrl.setLoadingUp(false);

  let activeSession: any = null;
  let lighterPictureOn = loadLighterPicturePref();
  btn.addEventListener('click', async () => {
    if (loadingIsUp() || btn.disabled) return;
    if (activeSession) {
      await activeSession.end();
      return;
    }
    try {
      let resolvedScale: ResolvedXrScale = { scale: null, source: 'default' };
      try {
        resolvedScale = resolveXrScale({ search: location.search, lighterPicture: lighterPictureOn });
        applyXrScaleBeforeSession(engine.renderer.xr, resolvedScale);
      } catch {
        resolvedScale = { scale: null, source: 'default' };
      }
      const session = await nav.xr!.requestSession!('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
      activeSession = session;
      if (reportEnabled) {
        try {
          reportRecorder = new SessionReportRecorder(
            navigator.userAgent,
            typeof session.frameRate === 'number' ? session.frameRate : null,
            resolvedScale.scale,
          );
          escapeReported = false;
        } catch {
          reportRecorder = null;
        }
      }
      engine.renderer.xr.enabled = true;
      await engine.renderer.xr.setSession(session);
      prepareCtrl.setInSession(true);
      session.addEventListener('end', () => {
        activeSession = null;
        engine.renderer.xr.enabled = false;
        engine.renderer.setAnimationLoop(null);
        engine.endSession();
        prepareCtrl.setInSession(false);
        if (reportEnabled && reportRecorder) {
          try {
            const snap = reportRecorder.snapshot(escapeReported ? 'escape_finished' : 'session_end');
            saveSessionReport(snap);
            reportWidget?.show(snap);
          } catch {
            // Never let report code break session teardown.
          }
          reportRecorder = null;
        }
      });
      // In a session the ticks follow the session's own frames, in whole ticks, and the world is drawn there, both eyes.
      // What the session tracks becomes the inputs of the tick (src/walk/session-input.ts). `time` is the session frame's own.
      const autoScaler = new XrAutoScaler({ enabled: resolvedScale.source === 'default' });
      engine.beginSession();
      engine.renderer.setAnimationLoop((time: number, frame?: unknown) => {
        const refSpace = engine.renderer.xr.getReferenceSpace();
        const sample = readSessionSample(frame, refSpace, session);
        if (!sample) {
          notifySessionFrame();
          return;
        }
        engine.stepSession(sample, time);
        engine.drawSession(sample);
        if (autoScaler.enabled) {
          const rate = typeof session.frameRate === 'number' ? session.frameRate : null;
          const tick = autoScaler.recordFrame(time, rate);
          if (tick.scale < 1.0 || tick.changed) {
            applyXrViewportScaleToFrame(frame, refSpace, tick.scale);
          }
        }
        if (reportEnabled && reportRecorder) {
          try {
            const st = engine.walkSim?.state;
            const areaId = st?.areaId ?? '1';
            const rate = typeof session.frameRate === 'number' ? session.frameRate : null;
            reportRecorder.recordFrame(time, areaId, rate);
            if (!escapeReported && st?.stateId === 'escape_canyon_mouth' && reportRecorder.hasFrames()) {
              escapeReported = true;
              // Order 367: Defer snapshot sorting, JSON localStorage write, and DOM widget
              // layout off the escape_canyon_mouth XR frame so arriving at z >= 28.5 never
              // stalls the canyon-mouth render callback.
              const rec = reportRecorder;
              const widget = reportWidget;
              setTimeout(() => {
                try {
                  const snap = rec.snapshot('escape_finished');
                  saveSessionReport(snap);
                  widget?.show(snap);
                } catch {
                  // Never let report code throw.
                }
              }, 0);
            }
          } catch {
            // Never let report code stop the game loop.
          }
        }
        notifySessionFrame();
      });
    } catch (err) {
      console.info('[xr] unable to start immersive-vr session:', err);
    }
  });
  document.body.appendChild(btn);
  // Beside the button: what a session needs, in one line, read before going in.
  const needs = document.createElement('div');
  needs.id = 'xr-needs';
  needs.setAttribute('role', 'note');
  if (typeof needs.appendChild === 'function') {
    const needsText = document.createElement('div');
    needsText.textContent = `${VR_NEEDS_CONTROLLERS}\n${VR_TURN_HINT}\n${VR_BELT_HINT}`;
    needs.appendChild(needsText);
    try {
      const lighterRow = document.createElement('label');
      lighterRow.id = 'xr-lighter-picture-row';
      Object.assign(lighterRow.style, {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: '6px',
        marginTop: '4px',
        fontSize: '12px',
        color: '#E9DFC9',
        cursor: 'pointer',
        pointerEvents: 'auto',
      });
      const lighterBox = document.createElement('input');
      lighterBox.id = 'xr-lighter-picture';
      lighterBox.type = 'checkbox';
      lighterBox.checked = lighterPictureOn;
      Object.assign(lighterBox.style, { margin: '0', cursor: 'pointer', accentColor: '#D6B87C' });
      lighterBox.addEventListener('change', () => {
        lighterPictureOn = lighterBox.checked;
        saveLighterPicturePref(lighterPictureOn);
      });
      const lighterLabel = document.createElement('span');
      lighterLabel.textContent = XR_LIGHTER_PICTURE_LABEL;
      lighterRow.appendChild(lighterBox);
      lighterRow.appendChild(lighterLabel);
      needs.appendChild(lighterRow);
      prepareStatusEl = document.createElement('div');
      prepareStatusEl.id = 'xr-prepare-status';
      Object.assign(prepareStatusEl.style, {
        display: 'none',
        marginTop: '4px',
        fontSize: '12px',
        color: '#E9DFC9',
      });
      needs.appendChild(prepareStatusEl);
    } catch {
      // Never block Enter VR card rendering if the switch cannot be mounted.
    }
  } else {
    needs.textContent = `${VR_NEEDS_CONTROLLERS}\n${VR_TURN_HINT}\n${VR_BELT_HINT}`;
  }
  Object.assign(needs.style, {
    position: 'fixed', right: '14px', bottom: '72px', zIndex: '20', maxWidth: 'calc(100vw - 28px)', boxSizing: 'border-box',
    padding: '6px 10px', background: 'rgba(20, 16, 12, 0.82)', color: '#F6EFE0', border: '1px solid rgba(246, 239, 224, 0.2)',
    font: '13px/1.35 Georgia, "Times New Roman", serif', textAlign: 'right', whiteSpace: 'pre-line', pointerEvents: 'none',
  });
  document.body.appendChild(needs);
  prepareCtrl.start();
}

async function start() {
  const q = new URLSearchParams(location.search);
  const config = loadConfigInPage();
  const mode = repair('mode', q.get('mode'), MODES, 'live');
  const sceneKind = repair('scene', q.get('scene'), SCENES, 'blockout') as SceneKind;
  const preset = repair('preset', q.get('preset'), PRESETS, PRESETS[0]);
  const tier = repair('tier', q.get('tier'), TIERS, 'rough') as any;
  setKingsLightTier(detectKingsLightFlag(q));
  let seed = config.seed;
  if (q.get('seed') !== null) {
    const n = Number(q.get('seed'));
    if (Number.isInteger(n) && n >= 0 && n <= 0xffffffff) seed = n;
    else console.info(`[address] seed "${q.get('seed')}" is not a whole number from 0 to 4294967295; using ${seed}`);
  }
  const stats = q.get('stats') !== null && q.get('stats') !== '0';
  const engine = new Engine(config, { seed, preset, mode, tier, scene: sceneKind });
  await engine.init(document.getElementById('stage') as HTMLElement);

  const view = q.get('view');
  if (view) {
    if (sceneKind === 'blockout' && (view === 'msg-bright' || view === 'msg-dark')) {
      const r = engine.setReadingTestView(view);
      console.info(`[address] reading test view ${r.view} at ${r.distanceM} m: "${r.messageText}"`);
    } else if (sceneKind === 'heavy-test') {
      const r = engine.place.setDiagnostic(repair('view', view, DIAGNOSTICS, 'standins'));
      console.info('[address] ' + r.message);
    } else {
      const r = engine.setDiagnostic(view);
      console.info('[address] ' + r.message);
    }
  }
  // cull=off draws every room, as before the room culler (for before/after counts)
  if (q.get('cull') === 'off') engine.roomCullingEnabled = false;
  const api = frameInterface(engine);

  if (mode === 'capture' || mode === 'probe') {
    engine.clock.takeOver();
    if (engine.blockout?.galleryUnit?.bay1Ready) {
      await engine.blockout.galleryUnit.bay1Ready;
      await engine.blockout.galleryUnit.preloadAllLightLayers();
    }
    // stills wait for the Blender-made parts of the blade bridge and the key room (or for their fallback)
    if (engine.blockout?.bridgeUnit?.blenderReady) await engine.blockout.bridgeUnit.blenderReady;
    if (engine.blockout?.keyroomUnit?.blenderReady) await engine.blockout.keyroomUnit.blenderReady;
    if (engine.blockout?.burialUnit?.chamberReady) {
      await engine.blockout.burialUnit.chamberReady;
    }
    if (engine.blockout?.escapeUnit?.escapeReady) {
      await engine.blockout.escapeUnit.escapeReady;
    }
    if (engine.blockout?.burialUnit?.mummyReady) {
      await engine.blockout.burialUnit.mummyReady;
    }
    if (engine.blockout?.scorpionRig?.heroReady) {
      await engine.blockout.scorpionRig.heroReady;
    }
    if (engine.blockout?.handsPair?.handsReady) {
      await engine.blockout.handsPair.handsReady;
    }
    if (engine.blockout?.heroToolsReady) {
      await engine.blockout.heroToolsReady;
    }
    if (engine.blockout?.burialUnit?.maskReady) {
      await engine.blockout.burialUnit.maskReady;
    }
    if (engine.blockout?.worldPropsReady) {
      await engine.blockout.worldPropsReady;
    }
    // Hall of Pillars + Treasury: wait for the Blender-built assets (or their clean fallback) before a still is drawn.
    await engine.blockout?.pillarsUnit?.blenderReady;
    await engine.blockout?.treasuryUnit?.blenderReady;
    if (engine.blockout?.exteriorHorizonReady) {
      await engine.blockout.exteriorHorizonReady;
    }
    if (engine.blockout?.campUnit?.assetsReady) await engine.blockout.campUnit.assetsReady;
    if (engine.blockout?.frontUnit?.assetsReady) await engine.blockout.frontUnit.assetsReady;
    if (engine.blockout?.rampUnit?.bakedReady) await engine.blockout.rampUnit.bakedReady;
    if (engine.blockout?.mechanismsReady) await engine.blockout.mechanismsReady;
    if (engine.blockout?.corridorsReady) await engine.blockout.corridorsReady;
    if (mode === 'probe') console.info('[probe] thin in Phase 0: no probe is drawn yet; info(), still() and frame() work as in capture');
    clearLoading();
    return api;
  }

  // live and autopilot: view fills the window and resizes with it; fixed 16:9 is for capture/probe alone.
  const stage = document.getElementById('stage') as HTMLElement;
  const syncWindowSize = () => {
    if (engine.clock.stepped) return;
    if (stage.clientWidth >= 16 && stage.clientHeight >= 16 &&
        (stage.clientWidth !== engine.format.width || stage.clientHeight !== engine.format.height)) {
      engine.setFormat(stage.clientWidth, stage.clientHeight);
    }
  };
  addEventListener('resize', syncWindowSize);

  if (sceneKind === 'heavy-test') {
    // Phase 0 heavy test scene live & autopilot path (preserved unchanged)
    const held = new Set<string>();
    let pending: Input | null = null;
    const controls = () => {
      const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
      const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const t = (held.has('ArrowRight') || held.has('KeyE') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyQ') ? 1 : 0);
      pending = { tick: 0, move: [f, r], run: held.has('ShiftLeft') || held.has('ShiftRight'), turn: t, ...(pending && pending.light ? { light: pending.light } : {}) };
    };
    if (mode === 'live') {
      engine.sim.addInputs([{ tick: 0, light: [0] }]);
      let noteUp = !stats;
      if (noteUp) say('Heavy test scene of Phase 0. It is not the world.\nF lights the next fire. W and S walk, A and D step sideways.\nQ and E turn, Shift runs.');
      addEventListener('keydown', (e) => {
        if (noteUp) { noteUp = false; say(''); }
        held.add(e.code); controls();
        if (e.code === 'KeyF') { const next = engine.sim.state.fires.findIndex((v) => v < 0); if (next >= 0) pending = { ...(pending ?? { tick: 0 }), light: [next] }; }
      });
      addEventListener('keyup', (e) => { held.delete(e.code); controls(); });
    } else {
      engine.sim.addInputs(engine.makeNamedTake(HEAVY_TAKE).inputs);
    }
    let drawn = 0, shownAt = 0;
    const loop = () => {
      requestAnimationFrame(loop);
      const now = realNowMs();
      const ticks = engine.clock.followRealTime(now);
      if (engine.clock.stepped) return;
      if (pending) { engine.sim.addInputs([{ ...pending, tick: engine.sim.state.tick }]); pending = null; }
      if (ticks > 0) { engine.sim.step(ticks); engine.clock.advance(ticks); }
      engine.drawLive(false);
      if (drawn === 0) clearLoading();
      drawn++;
      if (stats && now - shownAt > 1000) {
        const s = engine.place.stats;
        say(`${mode} | tier ${engine.tier} | ${engine.format.width}x${engine.format.height} | tick ${engine.sim.state.tick} | ${(drawn * 1000 / (now - shownAt)).toFixed(1)} frames a second | ${s.triangles} triangles, ${s.meshes} meshes, ${s.textureMb} MB textures | heavy test scene: every part is a stand-in`);
        shownAt = now; drawn = 0;
      }
    };
    requestAnimationFrame(loop);
    return api;
  }

  // Full 10-area expedition world: live WASD + pointer-lock mouse look + E/click pick-up + Q drop + WebXR entry
  const held = new Set<string>();
  let yawDelta = 0;
  let pitchDelta = 0;
  // Shut in live play until the first load is over and the loading screen has gone (Rulings 538ba, 538pa, 538qz).
  let campGateOpen = !(mode === 'live' && engine.blockout);

  let xrAttachDone: Promise<void> = Promise.resolve();
  let syncControlsBadgeVisibility = (): void => {};
  if (mode === 'live') {
    if (engine.blockout) {
      dte.prepared = false;
      registerAreaPreparer(async (reportProgress) => {
        if (!engine.inSession) {
          engine.setHeadsetPrewarmActive(true);
        }
        try {
          // Order 390 + 402: Warm Dig Camp + Tomb Front + hands/tools right after camp_extras
          // finishes, then unlock Enter VR immediately so the Enter VR wait stays sub-second;
          // interior rooms load 1-worker in walk order after entry, pausing during active events.
          await engine.blockout!.prepareAllAreasForHeadset(
            (f) => reportProgress(f * 0.65),
            () => engine.inSession,
            async () => {
              if (!engine.inSession) {
                await engine.warmupHeadsetCamp?.();
                allowEarlyEnterVr();
              }
            },
            () => engine.isWarmupPausedForEvent?.() ?? false,
          );
        } finally {
          engine.setHeadsetPrewarmActive(false);
        }
        if (!engine.inSession) {
          engine.blockout?.escapeUnit?.flushMapUploads(engine.renderer);
          await engine.warmupHeadsetAllAreas((f) => reportProgress(0.65 + f * 0.35));
        } else {
          reportProgress(1);
        }
        dte.prepared = true;
      });
    }
    xrAttachDone = attachWebXRButton(engine, mode);
    let noteUp = !stats;
    let controlsBadgeHidden = false;
    let vrCardHidden = false;
    syncControlsBadgeVisibility = () => {
      const group = engine.blockout?.messagesGroup;
      const hasVisiblePrompt = Boolean(group && group.visible && group.children.some((c) => c.visible));
      if (note) {
        const hide = shouldHideControlsBadge(noteUp, stats, hasVisiblePrompt);
        if (hide !== controlsBadgeHidden) {
          controlsBadgeHidden = hide;
          note.style.visibility = hide ? 'hidden' : '';
          note.style.opacity = hide ? '0' : '';
        }
      }
      const needs = document.getElementById('xr-needs') as HTMLElement | null;
      if (needs) {
        const hideCard = shouldHideEnterVrCard(hasVisiblePrompt, engine.inSession);
        if (hideCard !== vrCardHidden) {
          vrCardHidden = hideCard;
          needs.style.visibility = hideCard ? 'hidden' : '';
          needs.style.opacity = hideCard ? '0' : '';
        }
      }
    };
    const startNote = 'Desert Tomb Expedition · WASD walk · Arrow keys walk & turn · Mouse drag looks\nShift runs · E or click takes / uses · K opens satchel · Q drops tool · H hides';
    const quietHint = 'H: controls';
    if (noteUp) say(startNote);
    bindDesktopControls(engine.renderer.domElement, window, held, {
      dismissNote: () => { if (!campGateOpen) return; if (noteUp) { noteUp = false; say(quietHint); syncControlsBadgeVisibility(); } dismissWhyNoEnterVr(); },
      toggleHelp: () => {
        if (!campGateOpen || stats) return;
        noteUp = !noteUp;
        say(noteUp ? startNote : quietHint);
        syncControlsBadgeVisibility();
      },
      use: () => {
        if (!campGateOpen) return;
        engine.blockout?.startPostFirstFrameAssets(engine.walkSim?.state.walker.z ?? null);
        engine.interactBlockout();
      },
      drop: () => { if (campGateOpen) engine.dropHeldBlockout(); },
      satchelKey: () => { if (campGateOpen) engine.toggleSatchelKeyBlockout(); },
      // The restart at the end is a hold of R (Ruling 538tq): the engine counts it in the walk's ticks.
      restart: (down) => { engine.restartKeyDown = down && campGateOpen; },
      look: (dx, dy) => {
        if (!campGateOpen) return;
        yawDelta -= dx * 0.0025;
        pitchDelta -= dy * 0.0025;
      },
    });
    engine.onKeyRestart = () => {
      // The page's own start lines come back with the game, as a fresh load has them.
      if (!stats) { noteUp = true; say(startNote); syncControlsBadgeVisibility(); }
      whyDismissed = false;
      if (whyText) showWhyNoEnterVr(whyText, whyOfferOwnTab);
    };
  }

  let drawn = 0, shownAt = 0;
  let lastLiveLoopMs: number | null = null;
  const gl2 = engine.renderer.getContext() as WebGL2RenderingContext;
  const hasFence = typeof gl2.fenceSync === 'function' && typeof gl2.getSyncParameter === 'function';
  let liveSync: WebGLSync | null = null;
  const isGpuBusy = (): boolean => {
    if (!liveSync) return false;
    const status = gl2.getSyncParameter(liveSync, gl2.SYNC_STATUS);
    if (status === gl2.SIGNALED || status === null) {
      gl2.deleteSync(liveSync);
      liveSync = null;
      return false;
    }
    return true;
  };
  const drawDesktopLivePaced = (): void => {
    engine.drawDesktopLive(false);
    if (hasFence) {
      if (liveSync) gl2.deleteSync(liveSync);
      liveSync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
    }
  };
  const waitGpuIdle = (): Promise<void> => new Promise((resolve) => {
    const poll = () => {
      if (!isGpuBusy()) resolve();
      else void yieldNextFrame().then(poll);
    };
    void yieldNextFrame().then(poll);
  });
  const loop = () => {
    requestAnimationFrame(loop);
    if (engine.renderer.xr.isPresenting) return;
    const now = realNowMs();
    const frameElapsedMs = lastLiveLoopMs === null ? 0 : Math.max(0, Math.min(500, now - lastLiveLoopMs));
    lastLiveLoopMs = now;
    const ticks = engine.clock.followRealTime(now);
    if (engine.clock.stepped) return;

    // The loading screen is up: the walk is not stepped (Ruling 538qz). The ticks of this frame are dropped, not
    // owed, so the game starts at its first tick when the screen goes; held keys count from then on.
    if (!campGateOpen) {
      if (drawn === 0) {
        drawDesktopLivePaced();
        drawn++;
        void engine.blockout!.firstCampReady.then(() => {
          // Pre-compile headset (direct sRGB + CustomToneMapping + K=14 + visible hands)
          // shaders and upload Dig Camp textures behind #loading before Enter VR is enabled.
          engine.warmupHeadsetBoot?.();
          // Let queued GPU frames drain under #loading before revealing (Ruling 538ba).
          void waitGpuIdle().then(() => {
            drawDesktopLivePaced();
            drawn++;
            return waitGpuIdle();
          }).then(() => {
            campGateOpen = true;
            clearLoading();
            // Order 326: keep Enter VR gated behind "Preparing the tomb" until
            // prepareAllAreas() finishes building rooms and linking headset shaders
            // so shading-program links stay off walking frames.
            void yieldNextFrame().then(() => {
              void xrAttachDone.then(() => {
                if (document.getElementById('xr-enter')) {
                  void prepareAllAreas();
                } else {
                  setTimeout(() => {
                    engine.blockout?.startPrefetchChain();
                  }, 0);
                }
              });
            });
          });
        });
      }
      return;
    }

    if (mode === 'live') {
      const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
      const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const t = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
      const run = held.has('ShiftLeft') || held.has('ShiftRight');
      if (f !== 0 || r !== 0 || t !== 0 || yawDelta !== 0 || pitchDelta !== 0) {
        engine.blockout?.startPostFirstFrameAssets(engine.walkSim?.state.walker.z ?? null);
      }
      if (ticks > 0 || yawDelta !== 0 || pitchDelta !== 0 || (engine.restartKeyDown && frameElapsedMs > 0)) {
        engine.stepBlockoutLive({ forward: f, right: r, turn: t, run, yawDelta, pitchDelta }, ticks, frameElapsedMs);
        yawDelta = 0;
        pitchDelta = 0;
      }
    } else if (ticks > 0) {
      engine.stepBlockoutAutopilot(ticks);
    }

    if (mode === 'live') {
      if (isGpuBusy()) return;
      drawDesktopLivePaced();
      syncControlsBadgeVisibility();
    } else {
      engine.drawLive(false);
    }
    if (drawn === 0) {
      clearLoading();
    }
    drawn++;
    if (stats && now - shownAt > 1000) {
      const s = engine.blockout?.stats ?? { triangles: 0, meshes: 0 };
      const ws = engine.walkSim?.state;
      say(`${mode} | blockout | tier ${engine.tier} | ${engine.format.width}x${engine.format.height} | area ${ws?.areaId ?? '?'} | tick ${ws?.tick ?? 0} | ${(drawn * 1000 / (now - shownAt)).toFixed(1)} fps | ${s.triangles} tris, ${s.meshes} meshes`);
      shownAt = now; drawn = 0;
    }
  };
  requestAnimationFrame(loop);
  return api;
}

const dte: any = { ready: null, prepared: isPrepared(), prepareAllAreas };
dte.ready = start().then((api) => { Object.assign(dte, api); return true; }).catch((e) => {
  const text = String((e && e.message) || e);
  console.error(text);
  clearLoading();
  say(text);
  dte.error = text;
  throw e;
});
(window as any).__DTE__ = dte;
