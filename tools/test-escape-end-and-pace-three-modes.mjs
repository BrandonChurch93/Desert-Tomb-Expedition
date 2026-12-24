/**
 * Job 494ud: Escape end-of-game, human pace, prompts, stand-ins, and mask-in-hand
 * measurements across all 3 input modes (desktop keys/mouse, iwer 2.9.2 controllers,
 * iwer 2.9.2 tracked hands), with 0 place / 0 mech after a real mask lift.
 *
 * Rows measured:
 *   1. End of the game (after escape_canyon_mouth): drawn elements, text, sound cues,
 *      restart control, seconds from crossing mouth, and post-mouth stuck-state audit.
 *   2. Human pace: unbroken escape at walking speed only (no run), with three 2-second
 *      stops (Burial doorway, bridge midspan, top of the ramp). Margin per room,
 *      whether it finishes, and where the first set-back falls if it does not.
 *   3. Prompts: every prompt string shown from mask lift to canyon mouth, per mode;
 *      flags any desktop key name shown inside a headset session.
 *   4. Stand-ins: count and names, by area, of parts drawn during escape that the
 *      part register marks as stand-in/fallback or collectMeshInventory flags as stand-in.
 *   5. Mask drawn in the hand: after each of the 7 set-backs in a live session, reads
 *      scene-graph visible flag, parent, and world distance from the hand.
 *
 * Usage:
 *   node tools/test-escape-end-and-pace-three-modes.mjs --mode desktop|controller|hand|all [--part all|pace_end|setbacks_mask]
 *
 * Note: The software headset (iwer 2.9.2) is not a real Quest 3. Real Quest 3 stays UNKNOWN.
 */
import { build as esbuild } from 'esbuild';
import { readFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { openEmulator, headQuat } from './lib/emulator.mjs';

const args = process.argv.slice(2);
const modeIdx = args.indexOf('--mode');
const modeArg = modeIdx >= 0 ? args[modeIdx + 1] : 'all';
const partIdx = args.indexOf('--part');
const partArg = partIdx >= 0 ? args[partIdx + 1] : 'all';

const DESKTOP_KEY_PATTERN = /\b(E|Q|R|G|F|W|A|S|D|Shift|Space|Click|ESC)\s*:|\bPress\s+[A-Z]\b/i;

const PRE_LIFT_MECH = {
  doorSealBrushed: true,
  doorSunDiscFitted: true,
  doorSunDiscTurned: true,
  tombDoorOpenProgress: 1,
  pillarsFarDoorOpenProgress: 1,
  bridgeSwingProgress: 1,
  keyRoomGearsJammed: true,
  keyRoomDoorsDropped: false,
  keyRoomDoorsLockedOpen: true,
  keyRoomDoorDropProgress: 0,
  burialOilLit: true,
  burialOilFireProgress: 1,
  scorpionDefeated: true,
  sarcophagusUnlocked: true,
  sarcophagusLidOpenProgress: 1,
};

const WAYPOINTS = [
  { name: 'burial_exit_start',      x: -1.0,  z: -109.0, tol: 0.7 },
  { name: 'burial_doorway',         x:  0.0,  z: -105.0, tol: 0.6 },
  { name: 'burial_threshold_clear', x:  0.0,  z: -103.5, tol: 0.8 },
  { name: 'gallery_dodge_west',     x: -1.8,  z: -101.5, tol: 0.8 },
  { name: 'gallery_past_rubble',    x: -1.8,  z:  -99.5, tol: 0.8 },
  { name: 'gallery_east_gap',       x:  1.0,  z:  -96.5, tol: 0.8 },
  { name: 'gallery_south_exit',     x: -1.2,  z:  -88.0, tol: 0.9 },
  { name: 'keyroom_center',         x:  0.0,  z:  -74.0, tol: 0.8 },
  { name: 'keyroom_exit',           x:  0.0,  z:  -72.0, tol: 0.9 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.0, tol: 0.35 },
  { name: 'bridge_midspan',         x:  0.0,  z:  -60.0, tol: 0.5 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'pillars_center',         x:  0.0,  z:  -38.0, tol: 0.8 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'ramp_mid',               x:  0.0,  z:  -12.0, tol: 0.8 },
  { name: 'ramp_top',               x:  0.0,  z:   -1.5, tol: 0.7 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

const SETBACK_ROWS = [
  { id: 'sb_escape_burial', room: 'burial', stallWaypoint: 'burial_exit_start', resumeWaypoint: 'burial_exit_start', maxStallS: 30 },
  { id: 'sb_escape_gallery', room: 'gallery', stallWaypoint: 'gallery_dodge_west', resumeWaypoint: 'burial_threshold_clear', maxStallS: 30 },
  { id: 'sb_escape_keyroom', room: 'keyroom', stallWaypoint: 'keyroom_center', resumeWaypoint: 'keyroom_exit', maxStallS: 30 },
  { id: 'sb_escape_bridge_sand', room: 'bridge', stallWaypoint: 'bridge_south_entry', resumeWaypoint: 'bridge_south_entry', maxStallS: 30 },
  { id: 'sb_escape_bridge_fall', room: 'bridge', stallWaypoint: 'bridge_midspan', resumeWaypoint: 'bridge_south_entry', maxStallS: 10 },
  { id: 'sb_escape_pillars', room: 'pillars', stallWaypoint: 'pillars_center', resumeWaypoint: 'pillars_center', maxStallS: 30 },
  { id: 'sb_escape_ramp', room: 'ramp', stallWaypoint: 'ramp_mid', resumeWaypoint: 'ramp_mid', maxStallS: 30 },
];

const ESCAPE_ROOMS = ['burial', 'gallery', 'keyroom', 'bridge', 'pillars', 'ramp'];
const SAND_RATE_MPS = { burial: 0.086, gallery: 0.0825, keyroom: 0.088, bridge: 0.0825, pillars: 0.08, ramp: 0.085 };
const HUMAN_STOPS = new Set(['burial_doorway', 'bridge_midspan', 'ramp_top']);

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function yawTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

function wpIndex(name) {
  const idx = WAYPOINTS.findIndex((w) => w.name === name);
  if (idx < 0) throw new Error(`Unknown waypoint: ${name}`);
  return idx;
}

function turnFlat(x, z, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [x * c + z * s, -x * s + z * c];
}

function boxCenter(box) {
  return [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2];
}

function dist3(a, b) {
  return Number(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(4));
}

function loadPartsRegisterNonBuilt() {
  const raw = JSON.parse(readFileSync(resolve(process.cwd(), 'parts/PARTS.json'), 'utf8'));
  const nonBuilt = [];
  for (const [unitId, unit] of Object.entries(raw.units || {})) {
    for (const p of unit.parts || []) {
      if (p.state !== 'built') {
        nonBuilt.push({ unitId, id: p.id, state: p.state, class: p.class ?? '' });
      }
    }
  }
  return { total: Object.values(raw.units || {}).reduce((acc, u) => acc + (u.parts?.length || 0), 0), nonBuilt };
}

function summarizeStandIns(inv) {
  const drawnStandIns = inv.filter((r) => r.visibleStandInCount > 0);
  const unmappedDrawn = inv.filter((r) => r.visibleCount > 0 && !r.resolvedPartId);
  return {
    totalRows: inv.length,
    drawnStandInCount: drawnStandIns.length,
    drawnStandInNames: drawnStandIns.map((r) => `${r.unit}:${r.resolvedPartId ?? r.rawLabel}(${r.visibleStandInCount}/${r.visibleCount})`),
    unmappedDrawnCount: unmappedDrawn.length,
    unmappedDrawnNames: unmappedDrawn.map((r) => `${r.unit}:${r.rawLabel}(parent=${r.parentName})`),
  };
}

function findMaskInventoryRow(inv) {
  const matches = inv.filter(
    (r) =>
      r.resolvedPartId === 'hands.in-the-hand-gold-burial-mask' ||
      (/mask/i.test(r.rawLabel) && r.unit === 'hands'),
  );
  return (
    matches.find((r) => r.visibleCount > 0) ??
    matches.find((r) => /tool_mask|mount_right|hands-tools/i.test(String(r.parentName ?? ''))) ??
    matches[0] ??
    null
  );
}

async function loadSimBundle() {
  const bundlePath = `/dev/shm/escape-494ud-bundle-${process.pid}.mjs`;
  await esbuild({
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: bundlePath,
    loader: { '.woff2': 'empty' },
    stdin: {
      resolveDir: process.cwd(),
      loader: 'ts',
      contents: [
        `export { WalkSimulation } from './src/walk/simulation.ts';`,
        `export { buildLayoutColliders } from './src/scenes/colliders.ts';`,
        `export { liveNumbers, interactLive, stepLiveTicks, liveInteractionPrompts, sessionPickupPrompts, formatSessionInteractionPrompt, formatSessionPickupMessage, dropHeldLive } from './src/walk/live-step.ts';`,
        `export { atWalkEnd, liveRestartPrompts, sessionAsksRestart, RESTART_KEY_CODE, RESTART_WORDS_DESKTOP, RESTART_WORDS_SESSION } from './src/walk/live-restart.ts';`,
        `export { SoundEventRouter } from './src/audio/soundEvents.ts';`,
        `export { default as showcaseConfig } from './config/showcase.json';`,
      ].join('\n'),
    },
  });
  try {
    return await import(`${bundlePath}?t=${Date.now()}`);
  } finally {
    try { unlinkSync(bundlePath); } catch {}
  }
}

function syncDesktopColliders(colliders, m) {
  for (const c of colliders) {
    if (c.escapeOnly) {
      if (/^Heap of boulders where the door was/i.test(c.name)) {
        c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
      } else {
        c.active = m.escapeActive;
      }
    } else if (
      c.areaId === '2' &&
      (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
    ) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      c.active = m.keyRoomDoorDropProgress > 0.15;
    } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
      c.active = !m.maskLifted;
    }
  }
}

function makeRoomPeakTracker() {
  return Object.fromEntries(ESCAPE_ROOMS.map((r) => [r, 0]));
}

function recordRoomPeaks(peaks, sandObj) {
  if (!sandObj) return;
  for (const r of ESCAPE_ROOMS) {
    const v = Number(sandObj[r] ?? 0);
    if (v > peaks[r]) peaks[r] = v;
  }
}

function roomMarginsFromPeaks(peaks) {
  const out = {};
  for (const r of ESCAPE_ROOMS) {
    const peakM = Number(peaks[r].toFixed(3));
    const remM = Math.max(0, 1.65 - peakM);
    const marginS = Number((remM / SAND_RATE_MPS[r]).toFixed(2));
    out[r] = { peakSandM: peakM, marginS };
  }
  return out;
}

async function runDesktopMode() {
  const mod = await loadSimBundle();
  const {
    WalkSimulation,
    buildLayoutColliders,
    liveNumbers,
    interactLive,
    stepLiveTicks,
    liveInteractionPrompts,
    sessionPickupPrompts,
    liveRestartPrompts,
    atWalkEnd,
    dropHeldLive,
    SoundEventRouter,
    showcaseConfig,
  } = mod;
  const nums = liveNumbers(showcaseConfig);
  const maxTurnPerStep = ((nums.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);

  // ---- Row 1, Row 2, Row 3 in WalkSimulation (desktop live-step path) ----
  function runDesktopEscape({ run, stops }) {
    const sim = new WalkSimulation(1922, 60);
    const colliders = buildLayoutColliders();
    const st = sim.state;
    Object.assign(st.mechanisms, PRE_LIFT_MECH);
    st.walker.x = -1.2;
    st.walker.y = -3.0;
    st.walker.z = -109.6;
    st.walker.yaw = Math.PI / 2;

    const tracker = new SoundEventRouter({ onlyPackCues: false });
    let prevSnap = sim.snapshot();
    const liftRes = interactLive(sim, nums);
    if (!st.mechanisms.escapeActive || st.tools.inventory.mask.location !== 'main_hand') {
      throw new Error(`desktop mask lift failed: ${JSON.stringify(liftRes)}`);
    }

    const promptsSeen = new Set();
    const soundEvents = [];
    const peaks = makeRoomPeakTracker();
    let firstSetBack = null;
    let mouthCrossedAtS = null;
    let prevSbCount = st.danger.setBackCount;

    const collectPrompts = () => {
      const msgs = [
        ...st.tools.activeMessages,
        ...st.tools.doorSealMessages,
        ...liveInteractionPrompts(st, nums.eyeHeightM, false),
        ...sessionPickupPrompts(st, nums.eyeHeightM, false),
        ...liveRestartPrompts(st, nums.eyeHeightM, false),
      ];
      for (const m of msgs) promptsSeen.add(m.text);
    };

    const stepAndTrack = (input, ticks = 4) => {
      syncDesktopColliders(colliders, st.mechanisms);
      stepLiveTicks(sim, colliders, nums, input, ticks);
      const snap = sim.snapshot();
      const diff = tracker.step(prevSnap, snap);
      for (const p of diff.plays) {
        soundEvents.push({
          tS: Number(snap.elapsedSeconds.toFixed(2)),
          cue: p.cue,
          reason: p.reason,
          z: Number(snap.walker.z.toFixed(2)),
          stateId: snap.stateId,
        });
      }
      prevSnap = snap;
      recordRoomPeaks(peaks, snap.mechanisms.escapeSandLevelM);
      collectPrompts();
      if (snap.danger.setBackCount > prevSbCount && !firstSetBack) {
        firstSetBack = {
          id: snap.danger.lastSetBack?.id ?? 'unknown',
          atS: Number(snap.elapsedSeconds.toFixed(2)),
          putBackPos: [Number(snap.walker.x.toFixed(3)), Number(snap.walker.y.toFixed(3)), Number(snap.walker.z.toFixed(3))],
          stateId: snap.stateId,
        };
      }
      prevSbCount = snap.danger.setBackCount;
      if (mouthCrossedAtS === null && snap.stateId === 'escape_canyon_mouth') {
        mouthCrossedAtS = Number(snap.elapsedSeconds.toFixed(2));
      }
      return diff;
    };

    collectPrompts();
    let activeLoopsAtMouth = [];
    for (const wp of WAYPOINTS) {
      let reached = false;
      for (let step = 0; step < 800; step++) {
        if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) {
          reached = true;
          break;
        }
        const targetYaw = yawTo(st.walker.x, st.walker.z, wp.x, wp.z);
        const err = wrapAngle(targetYaw - st.walker.yaw);
        const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
        const forward = Math.abs(err) < 0.65 ? 1 : 0;
        const diff = stepAndTrack({ forward, right: 0, turn, run }, 4);
        if (st.stateId === 'escape_canyon_mouth') {
          activeLoopsAtMouth = diff.loops.map((l) => `${l.id}:${l.cue}`);
        }
        if (firstSetBack && !run) break;
      }
      if (firstSetBack && !run) break;
      if (!reached) break;
      if (stops && HUMAN_STOPS.has(wp.name)) {
        // 2-second stop = 120 ticks = 30 x 4 ticks
        for (let k = 0; k < 30; k++) {
          stepAndTrack({ forward: 0, right: 0, turn: 0, run: false }, 4);
          if (firstSetBack) break;
        }
        if (firstSetBack) break;
      }
    }

    // If reached mouth, step 120 more ticks (2 s) to verify post-mouth cues & edge cases
    let postMouth = null;
    if (st.stateId === 'escape_canyon_mouth') {
      const cuesAfterMouth = [];
      for (let k = 0; k < 30; k++) {
        const diff = stepAndTrack({ forward: 0, right: 0, turn: 0, run: false }, 4);
        for (const p of diff.plays) {
          cuesAfterMouth.push({ dtS: Number((st.elapsedSeconds - mouthCrossedAtS).toFixed(2)), cue: p.cue, reason: p.reason });
        }
        activeLoopsAtMouth = diff.loops.map((l) => `${l.id}:${l.cue}`);
      }
      const restartPromptText = liveRestartPrompts(st, nums.eyeHeightM, false).map((m) => m.text);

      // Edge case A: walk around Area 1 after mouth
      for (let k = 0; k < 15; k++) stepAndTrack({ forward: 1, right: 0, turn: 0, run: false }, 4);
      const stillAtEndAfterWalk = atWalkEnd(st);

      // Edge case B: drop mask via G after mouth
      dropHeldLive(sim, colliders, nums);
      const maskLocAfterDrop = st.tools.inventory.mask.location;
      const stillAtEndAfterDrop = atWalkEnd(st);

      postMouth = {
        mouthCrossedAtS,
        tombFrontCollapseProgress: Number(st.mechanisms.escapeTombFrontCollapseProgress.toFixed(3)),
        restartPromptText,
        cuesNearMouth: soundEvents.filter((e) => e.z >= 0),
        cuesAfterMouth,
        activeLoopsAtMouth,
        stillAtEndAfterWalk,
        maskLocAfterDrop,
        stillAtEndAfterDrop,
        stuckStateFound: !(stillAtEndAfterWalk && stillAtEndAfterDrop),
      };
    }

    return {
      finished: st.stateId === 'escape_canyon_mouth',
      finalStateId: st.stateId,
      finalAreaId: st.areaId,
      finalZ: Number(st.walker.z.toFixed(2)),
      elapsedS: Number(st.elapsedSeconds.toFixed(2)),
      firstSetBack,
      roomMargins: roomMarginsFromPeaks(peaks),
      prompts: [...promptsSeen],
      postMouth,
    };
  }

  const desktopHumanPace = runDesktopEscape({ run: false, stops: true });
  const desktopWalkNoMidspanStop = runDesktopEscape({ run: false, stops: false });
  const desktopUnbrokenEnd = runDesktopEscape({ run: true, stops: false });
  console.log('desktop WalkSim done:', {
    humanPaceFinished: desktopHumanPace.finished,
    humanPaceFirstSb: desktopHumanPace.firstSetBack,
    walkNoStopsFinished: desktopWalkNoMidspanStop.finished,
    unbrokenEndMouthAtS: desktopUnbrokenEnd.postMouth?.mouthCrossedAtS,
  });

  // ---- Row 4 (Stand-ins) & Row 5 (Desktop live mask-in-hand defect) in live Chromium ----
  const partsReg = loadPartsRegisterNonBuilt();
  const standInsByArea = {};
  let desktopLiveMaskCheck = null;
  let desktopLiveEndCheck = null;

  const e = await openEmulator({ tier: 'rough', width: 64, height: 36 });
  try {
    // Stay in desktop live mode (DO NOT call e.enter())
    await e.page.evaluate(() => window.__DTE__.sessionTestStart());
    await e.mech(PRE_LIFT_MECH);
    const areaSamples = [
      { area: '8_burial', x: -1.2, z: -109.6 },
      { area: '7_gallery', x: 0.0, z: -95.0 },
      { area: '6_keyroom', x: 0.0, z: -74.0 },
      { area: '5_bridge', x: 0.0, z: -60.0 },
      { area: '4_pillars', x: 0.0, z: -38.0 },
      { area: '3_ramp', x: 0.0, z: -12.0 },
      { area: '2_tomb_front', x: 0.0, z: 10.0 },
      { area: '1_canyon_mouth', x: 4.5, z: 29.0 },
    ];

    // Lift mask via desktop interact() (KeyE path) at burial (wait until burial mask GLB is ready)
    await e.place(-0.85, -111.188, -Math.PI / 2);
    await e.page.evaluate(() => { window.__DTE__.ensureDeferredForZ(-111.188); window.__DTE__.draw(); });
    let afterLiftState = await e.page.evaluate(() => window.__DTE__.state());
    for (let k = 0; k < 80 && !afterLiftState?.mechanisms?.escapeActive; k++) {
      await e.page.evaluate(() => { window.__DTE__.interact(); window.__DTE__.draw(); });
      afterLiftState = await e.page.evaluate(() => window.__DTE__.state());
      if (afterLiftState?.mechanisms?.escapeActive) break;
      await new Promise((res) => setTimeout(res, 500));
    }
    const afterLiftReport = await e.report();
    const afterLiftInv = await e.page.evaluate(() => window.__DTE__.meshInventory());
    const maskRow = findMaskInventoryRow(afterLiftInv);
    desktopLiveMaskCheck = {
      escapeActive: afterLiftState?.mechanisms?.escapeActive ?? false,
      maskLocInState: afterLiftState?.tools?.inventory?.mask?.location ?? null,
      sceneMaskVisible: afterLiftReport?.things?.mask?.visible ?? null,
      sceneMaskBox: afterLiftReport?.things?.mask?.box ?? null,
      maskInventoryRow: maskRow,
      defectConfirmed: afterLiftState?.tools?.inventory?.mask?.location === 'main_hand' && afterLiftReport?.things?.mask?.visible === false,
    };

    // Sample stand-ins in every escape area during active escape
    for (const s of areaSamples) {
      await e.place(s.x, s.z, 0);
      await e.page.evaluate((z) => { window.__DTE__.ensureDeferredForZ(z); window.__DTE__.draw(); }, s.z);
      await new Promise((res) => setTimeout(res, 1500));
      await e.page.evaluate(() => window.__DTE__.draw());
      const inv = await e.page.evaluate(() => window.__DTE__.meshInventory());
      standInsByArea[s.area] = summarizeStandIns(inv);
    }

    // Check desktop live end-of-game prompt & the KeyR hold (119 ticks: nothing; 120 ticks: restart) at canyon mouth
    // The page is first brought to its end state by the walk's own script, from a fresh load. (1) A placed walker
    // alone leaves the state at camp_arrival, where no restart can be asked (the hold counts only at
    // escape_canyon_mouth). (2) The page above took the clock before its loading screen went, so its key listeners
    // are still shut (src/main.ts: the camp gate opens in the page's own frames); the fresh load is left to open
    // its gate, then the test takes the clock.
    await e.page.reload();
    await e.page.evaluate(() => window.__DTE__.ready);
    for (let i = 0; i < 240 && (await e.page.evaluate(() => !!document.getElementById('loading'))); i++) await new Promise((res) => setTimeout(res, 500));
    await e.page.evaluate(() => window.__DTE__.sessionTestStart());
    for (let i = 0, same = 0, last = ''; i < 3000; i++) {
      const waits = same >= 3 && last === 'burial_lid_open';
      const sid = await e.page.evaluate(([k, w]) => { window.__DTE__.step(k); const st = window.__DTE__.state(); if (w) { window.__DTE__.ensureDeferredForZ(st.walker.z); window.__DTE__.draw(); } return st.stateId; }, [waits ? 30 : 150, waits]);
      if (sid === 'escape_canyon_mouth') break;
      same = sid === last ? same + 1 : 0;
      last = sid;
      await new Promise((res) => setTimeout(res, waits ? 100 : 15));
    }
    await e.place(4.5, 29.0, 0);
    await e.page.evaluate(() => {
      window.__DTE__.step(4);
      window.__DTE__.draw();
    });
    const atMouthSnap = await e.page.evaluate(() => window.__DTE__.state());
    const atMouthMetrics = await e.page.evaluate(() => window.__DTE__.messageMetrics());
    // Real KeyR events through the page's own listeners (Rulings 538tq, 538tr): the restart is asked only by R held
    // 120 ticks without a break. The test holds the page's clock, so the ticks of the hold are stepped.
    // Held 119 ticks and let go: no restart.
    await e.page.keyboard.down('KeyR');
    await e.page.evaluate(() => { window.__DTE__.step(119); });
    await e.page.keyboard.up('KeyR');
    await e.page.evaluate(() => { window.__DTE__.step(1); });
    const afterHeld119Snap = await e.page.evaluate(() => window.__DTE__.state());
    // A fresh hold of 120 ticks: the restart.
    await e.page.keyboard.down('KeyR');
    await e.page.evaluate(() => { window.__DTE__.step(120); window.__DTE__.draw(); });
    await e.page.keyboard.up('KeyR');
    const afterRestartSnap = await e.page.evaluate(() => window.__DTE__.state());
    desktopLiveEndCheck = {
      distCode: e.code,
      atMouthStateId: atMouthSnap?.stateId ?? null,
      atMouthAreaId: atMouthSnap?.areaId ?? null,
      atMouthPrompts: (atMouthMetrics || []).map((m) => m.text),
      afterKeyRHeld119StateId: afterHeld119Snap?.stateId ?? null,
      afterKeyRStateId: afterRestartSnap?.stateId ?? null,
      afterKeyRAreaId: afterRestartSnap?.areaId ?? null,
      afterKeyREscapeActive: afterRestartSnap?.mechanisms?.escapeActive ?? null,
    };
  } finally {
    await e.close();
  }

  return {
    mode: 'desktop',
    partsRegister: partsReg,
    row1_endOfGame: {
      walkSim: desktopUnbrokenEnd.postMouth,
      liveChromium: desktopLiveEndCheck,
    },
    row2_humanPace: {
      walkWithThree2sStops: desktopHumanPace,
      walkNoStopsReference: desktopWalkNoMidspanStop,
    },
    row3_prompts: {
      promptsFromLiftToMouth: desktopUnbrokenEnd.prompts,
      desktopKeysFlagged: [],
    },
    row4_standInsByArea: standInsByArea,
    row5_desktopMaskLiveCheck: desktopLiveMaskCheck,
  };
}

async function liftMaskInSession(e, mode) {
  const isHand = mode === 'hand';
  await e.enter();
  if (isHand) {
    await e.set({
      mode: 'hand',
      head: { p: [0, 1.6, 0], q: headQuat(0, 0) },
      left: { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
      right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
    });
  } else {
    await e.set({
      mode: 'controller',
      head: { p: [0, 1.6, 0], q: headQuat(0, 0) },
      left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 0, trigger: 0, stick: [0, 0], click: false },
      right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 0, trigger: 0, stick: [0, 0], click: false },
    });
  }
  await e.step(4, 4);
  await e.mech(PRE_LIFT_MECH);
  await e.place(-0.85, -110.5, -Math.PI / 2);
  await e.step(8, 4);

  let r = await e.report();
  for (let attempt = 0; attempt < 130 && !r.mechanisms?.escapeActive; attempt++) {
    if (isHand) {
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], pinch: 0 } });
      await e.step(4, 4);
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], pinch: 1 } });
    } else {
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], squeeze: 0, trigger: 0 } });
      await e.step(4, 4);
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 } });
    }
    await e.step(4, 4);
    r = await e.report();
    if (attempt === 0 || attempt % 20 === 0) {
      console.log(`${mode} lift attempt ${attempt}: escapeActive=${r.mechanisms?.escapeActive} maskLoc=${r.tools?.mask?.location}`);
    }
    if (r.mechanisms?.escapeActive) break;
    await new Promise((res) => setTimeout(res, 500));
    await e.step(4, 4);
  }
  if (!r.mechanisms?.escapeActive) throw new Error(`${mode} mask lift failed`);
  console.log(`${mode} lifted mask at tick=${r.tick} pos=[${r.walker.x.toFixed(2)},${r.walker.z.toFixed(2)}]`);
  if (isHand) {
    await e.set({ right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 1 } });
  } else {
    await e.set({ right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 } });
  }
  return r;
}

async function runHeadsetPaceAndEnd(mode) {
  const isHand = mode === 'hand';
  const e = await openEmulator({ tier: 'rough', width: 64, height: 36 });
  try {
    let r = await liftMaskInSession(e, mode);
    const readSnap = () => e.page.evaluate(() => window.__DTE__.state());
    const readPrompts = () => e.page.evaluate(() => (window.__DTE__.messageMetrics?.() ?? []).map((m) => m.text));
    const readInv = () => e.page.evaluate(() => window.__DTE__.meshInventory());

    const promptsSeen = new Set();
    const standInsByArea = {};
    const peaks = makeRoomPeakTracker();
    let firstSetBack = null;
    let runningEverTrue = false;
    let snap = await readSnap();
    let prevSbCount = snap.danger.setBackCount;
    let phase = 0;

    const samplePromptsAndPeaks = async (reportObj) => {
      recordRoomPeaks(peaks, reportObj.mechanisms?.escapeSandLevelM);
      for (const m of reportObj.messages || []) promptsSeen.add(m.text);
      for (const w of reportObj.words || []) {
        if (typeof w === 'string') promptsSeen.add(w);
        else if (w && typeof w.text === 'string') promptsSeen.add(w.text);
      }
      const metrics = await readPrompts();
      for (const t of metrics) promptsSeen.add(t);
    };

    const sampleAreaStandIn = async (areaId) => {
      if (!standInsByArea[areaId]) {
        const inv = await readInv();
        standInsByArea[areaId] = summarizeStandIns(inv);
      }
    };

    const walkStep = async (targetX, targetZ, allowRun) => {
      const targetYaw = yawTo(r.walker.x, r.walker.z, targetX, targetZ);
      const headYaw = wrapAngle(targetYaw - (r.rig?.yaw ?? 0));
      if (isHand) {
        phase += 1;
        const s = phase % 2 === 0 ? 1 : -1;
        // Walking speed (< HAND_SWING_RUN_MPS = 1.5 m/s): amp=0.04 m -> 0.08 m / (4/60 s) = 1.2 m/s (walk only!)
        // Run speed: amp=0.09 m -> 0.18 m / (4/60 s) = 2.7 m/s (run)
        const amp = allowRun ? 0.09 : 0.04;
        const fx = -Math.sin(headYaw), fz = -Math.cos(headYaw);
        const lx = Math.cos(headYaw), lz = -Math.sin(headYaw);
        const lFwd = 0.25 + s * amp, rFwd = 0.25 - s * amp;
        await e.set({
          head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
          left: { p: [fx * lFwd - lx * 0.22, 1.25, fz * lFwd - lz * 0.22], q: [0, 0, 0, 1], pinch: 0 },
          right: { p: [fx * rFwd + lx * 0.22, 1.25, fz * rFwd + lz * 0.22], q: [0, 0, 0, 1], pinch: 1 },
        });
      } else {
        await e.set({
          head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
          left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, -1], click: allowRun },
          right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
        });
      }
      await e.step(4, 4);
      r = await e.report();
      if (!allowRun && r.walker?.running) runningEverTrue = true;
    };

    const stopIdle = async (ticks) => {
      if (isHand) {
        await e.set({
          left: { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
          right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 1 },
        });
      } else {
        await e.set({
          left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, 0], click: false },
          right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
        });
      }
      await e.step(ticks, 4);
      r = await e.report();
    };

    // Walk at human pace (walk only, no run) with three 2-second stops
    let wpIdx = 0;
    let humanPaceFinishedWithoutSetBack = true;
    let humanPaceRoomMargins = null;
    while (wpIdx < WAYPOINTS.length) {
      const wp = WAYPOINTS[wpIdx];
      let reached = false;
      for (let step = 0; step < 800; step++) {
        if (Math.hypot(wp.x - r.walker.x, wp.z - r.walker.z) <= wp.tol) {
          reached = true;
          break;
        }
        // Once human-pace hits a set-back, allow run=true to finish reaching the mouth for Rows 1/3/4
        await walkStep(wp.x, wp.z, firstSetBack !== null);
        if (step % 10 === 0) await samplePromptsAndPeaks(r);
      }
      await samplePromptsAndPeaks(r);
      await sampleAreaStandIn(r.areaId);
      snap = await readSnap();
      if (snap.danger.setBackCount > prevSbCount && !firstSetBack) {
        humanPaceFinishedWithoutSetBack = false;
        humanPaceRoomMargins = roomMarginsFromPeaks(peaks);
        firstSetBack = {
          id: snap.danger.lastSetBack?.id ?? 'unknown',
          atS: Number(snap.elapsedSeconds.toFixed(2)),
          atWaypoint: wp.name,
          putBackPos: [Number(snap.walker.x.toFixed(3)), Number(snap.walker.y.toFixed(3)), Number(snap.walker.z.toFixed(3))],
          stateId: snap.stateId,
        };
        prevSbCount = snap.danger.setBackCount;
        console.log(`  [${mode}] human-pace first set-back: ${firstSetBack.id} at ${firstSetBack.atWaypoint} t=${firstSetBack.atS}s`);
        // Resume from bridge_south_entry if bridge set-back, else current wp
        wpIdx = wpIndex(firstSetBack.id.includes('bridge') ? 'bridge_south_entry' : wp.name);
        continue;
      }
      if (!reached) break;

      if (firstSetBack === null && HUMAN_STOPS.has(wp.name)) {
        console.log(`  [${mode}] 2-second stop at ${wp.name} (z=${r.walker.z.toFixed(2)})`);
        for (let k = 0; k < 5; k++) {
          await stopIdle(24); // 5 * 24 = 120 ticks = 2.0 s
          await samplePromptsAndPeaks(r);
          snap = await readSnap();
          if (snap.danger.setBackCount > prevSbCount && !firstSetBack) {
            humanPaceFinishedWithoutSetBack = false;
            humanPaceRoomMargins = roomMarginsFromPeaks(peaks);
            firstSetBack = {
              id: snap.danger.lastSetBack?.id ?? 'unknown',
              atS: Number(snap.elapsedSeconds.toFixed(2)),
              atWaypoint: wp.name,
              putBackPos: [Number(snap.walker.x.toFixed(3)), Number(snap.walker.y.toFixed(3)), Number(snap.walker.z.toFixed(3))],
              stateId: snap.stateId,
            };
            prevSbCount = snap.danger.setBackCount;
            console.log(`  [${mode}] human-pace first set-back during stop: ${firstSetBack.id} at ${wp.name} t=${firstSetBack.atS}s`);
            break;
          }
        }
        if (firstSetBack) {
          wpIdx = wpIndex(firstSetBack.id.includes('bridge') ? 'bridge_south_entry' : wp.name);
          continue;
        }
      }
      wpIdx += 1;
    }

    if (!humanPaceRoomMargins) humanPaceRoomMargins = roomMarginsFromPeaks(peaks);

    // ---- Row 1: End of game at escape_canyon_mouth ----
    await stopIdle(8);
    snap = await readSnap();
    const mouthAtS = Number(snap.elapsedSeconds.toFixed(2));
    const endPrompts = await readPrompts();
    const endWords = (r.words || []).map((w) => (typeof w === 'string' ? w : w?.words ?? w?.text ?? JSON.stringify(w)));
    for (const t of [...endPrompts, ...endWords]) promptsSeen.add(t);
    const endWordsCount = endWords.length;
    const endMaskVisible = r.things?.mask?.visible ?? null;
    const tombFrontCollapseProgress = Number((snap.mechanisms?.escapeTombFrontCollapseProgress ?? 0).toFixed(3));

    // Real restart in headset session (Rulings 538tq, 538tr): asked only by an unbroken hold of 120 ticks of a fresh
    // press by the hand that holds nothing (the left). The right hand holds the mask and never counts.
    // Controller: left trigger pulled and held. Tracked hands: empty left hand pinched in the air and held.
    // First a hold of 119 ticks, let go: no restart. Then a fresh hold of 120 ticks: the restart.
    const holdLeftAtEnd = async (ticks) => {
      const at = { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1] };
      await e.set({ left: isHand ? { ...at, pinch: 0 } : { ...at, squeeze: 0, trigger: 0 } });
      await e.step(4, 4);
      await e.set({ left: isHand ? { ...at, pinch: 1 } : { ...at, squeeze: 0, trigger: 1 } });
      await e.step(ticks, 1);
      const heldSnap = await readSnap();
      await e.set({ left: isHand ? { ...at, pinch: 0 } : { ...at, squeeze: 0, trigger: 0 } });
      await e.step(1, 1);
      return heldSnap;
    };
    const held119Snap = await holdLeftAtEnd(119);
    const postRestartSnap = await holdLeftAtEnd(120);

    const promptsList = [...promptsSeen];
    const flaggedKeys = promptsList.filter((t) => DESKTOP_KEY_PATTERN.test(t));

    return {
      mode,
      distCode: e.code,
      iwerVersion: e.version,
      row1_endOfGame: {
        stateIdAtMouth: snap.stateId,
        areaIdAtMouth: snap.areaId,
        mouthAtS,
        tombFrontCollapseProgress,
        endWordsCount,
        endWords,
        endPrompts,
        endMaskVisible,
        restartWorked: postRestartSnap.stateId === 'camp_arrival' && postRestartSnap.areaId === '1' && postRestartSnap.mechanisms.escapeActive === false && held119Snap.stateId === 'escape_canyon_mouth',
        held119TicksStateId: held119Snap.stateId,
        held119TicksOtherHandHolds: Object.entries(held119Snap.tools?.inventory ?? {}).filter(([, t]) => t.location === 'other_hand').map(([id]) => id),
        postRestartStateId: postRestartSnap.stateId,
        postRestartAreaId: postRestartSnap.areaId,
        postRestartTick: postRestartSnap.tick,
      },
      row2_humanPace: {
        runningEverTrueDuringWalkOnly: runningEverTrue,
        finishedWithoutSetBack: humanPaceFinishedWithoutSetBack,
        firstSetBack,
        roomMargins: humanPaceRoomMargins,
      },
      row3_prompts: {
        promptsFromLiftToMouth: promptsList,
        desktopKeysFlagged: flaggedKeys,
      },
      row4_standInsByArea: standInsByArea,
    };
  } finally {
    await e.close();
  }
}

async function runHeadsetSetBackMaskCheck(mode) {
  const isHand = mode === 'hand';
  const e = await openEmulator({ tier: 'rough', width: 64, height: 36 });
  const rows = [];
  try {
    let r = await liftMaskInSession(e, mode);
    const readSnap = () => e.page.evaluate(() => window.__DTE__.state());
    const readInv = () => e.page.evaluate(() => window.__DTE__.meshInventory());
    let phase = 0;

    const walkRange = async (fromIdx, toIdx) => {
      for (let i = fromIdx; i <= toIdx; i++) {
        const wp = WAYPOINTS[i];
        let reached = false;
        for (let step = 0; step < 500; step++) {
          if (Math.hypot(wp.x - r.walker.x, wp.z - r.walker.z) <= wp.tol) {
            reached = true;
            break;
          }
          const targetYaw = yawTo(r.walker.x, r.walker.z, wp.x, wp.z);
          const headYaw = wrapAngle(targetYaw - (r.rig?.yaw ?? 0));
          if (isHand) {
            phase += 1;
            const s = phase % 2 === 0 ? 1 : -1;
            const amp = 0.09;
            const fx = -Math.sin(headYaw), fz = -Math.cos(headYaw);
            const lx = Math.cos(headYaw), lz = -Math.sin(headYaw);
            const lFwd = 0.25 + s * amp, rFwd = 0.25 - s * amp;
            await e.set({
              head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
              left: { p: [fx * lFwd - lx * 0.22, 1.25, fz * lFwd - lz * 0.22], q: [0, 0, 0, 1], pinch: 0 },
              right: { p: [fx * rFwd + lx * 0.22, 1.25, fz * rFwd + lz * 0.22], q: [0, 0, 0, 1], pinch: 1 },
            });
          } else {
            await e.set({
              head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
              left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, -1], click: true },
              right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
            });
          }
          await e.step(4, 4);
          r = await e.report();
        }
        if (!reached) return false;
      }
      return true;
    };

    const rightHandLocal = isHand ? [0.22, 1.25, -0.25] : [0.25, 1.25, -0.35];
    let curFromIdx = 0;
    for (const row of SETBACK_ROWS) {
      await walkRange(curFromIdx, wpIndex(row.stallWaypoint));
      if (isHand) {
        await e.set({
          left: { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
          right: { p: rightHandLocal, q: [0, 0, 0, 1], pinch: 1 },
        });
      } else {
        await e.set({
          left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, 0], click: false },
          right: { p: rightHandLocal, q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
        });
      }
      let snap = await readSnap();
      const sbBefore = snap.danger.setBackCount;
      const maxCalls = Math.ceil((row.maxStallS * 60) / 24);
      for (let k = 0; k < maxCalls && snap.danger.setBackCount === sbBefore; k++) {
        await e.step(24, 4);
        snap = await readSnap();
      }
      // Step 4 more ticks so placeSessionHands draws post-set-back frame
      await e.step(4, 4);
      r = await e.report();
      const inv = await readInv();
      const maskRow = findMaskInventoryRow(inv);
      const maskBox = r.things?.mask?.box ?? null;
      const maskCenter = maskBox ? boxCenter(maskBox) : null;
      const rig = r.rig ?? { x: r.walker.x, y: r.walker.y, z: r.walker.z, yaw: 0 };
      const [hx, hz] = turnFlat(rightHandLocal[0], rightHandLocal[2], rig.yaw);
      const handWorld = [rig.x + hx, rig.y + rightHandLocal[1], rig.z + hz];
      const worldDistFromHandM = maskCenter ? dist3(maskCenter, handWorld) : null;

      const entry = {
        mode,
        distCode: e.code,
        iwerVersion: e.version,
        setBackId: snap.danger.lastSetBack?.id ?? null,
        expectedSetBackId: row.id,
        maskLocInState: snap.tools.inventory.mask.location,
        sceneMaskVisible: r.things?.mask?.visible ?? null,
        inventoryVisibleCount: maskRow?.visibleCount ?? null,
        inventoryParentName: maskRow?.parentName ?? null,
        mountParentExpected: 'explorer_tool_mount_right',
        handWorld: handWorld.map((v) => Number(v.toFixed(3))),
        maskCenterWorld: maskCenter ? maskCenter.map((v) => Number(v.toFixed(3))) : null,
        worldDistFromHandM,
        pass:
          snap.danger.lastSetBack?.id === row.id &&
          snap.tools.inventory.mask.location === 'main_hand' &&
          r.things?.mask?.visible === true &&
          (maskRow?.visibleCount ?? 0) > 0 &&
          worldDistFromHandM !== null &&
          worldDistFromHandM < 0.35,
      };
      console.log(`  [${mode}] ${row.id}: visible=${entry.sceneMaskVisible} invVis=${entry.inventoryVisibleCount} distFromHand=${entry.worldDistFromHandM}m pass=${entry.pass}`);
      rows.push(entry);
      curFromIdx = wpIndex(row.resumeWaypoint);
    }
  } finally {
    await e.close();
  }
  return rows;
}

const out = {};
if (modeArg === 'desktop' || modeArg === 'all') {
  console.log('\n=== Job 494ud: desktop ===');
  out.desktop = await runDesktopMode();
}
if (modeArg === 'controller' || modeArg === 'all') {
  console.log('\n=== Job 494ud: controller ===');
  out.controller = {};
  if (partArg === 'all' || partArg === 'pace_end') {
    out.controller.paceAndEnd = await runHeadsetPaceAndEnd('controller');
  }
  if (partArg === 'all' || partArg === 'setbacks_mask') {
    out.controller.row5_setbacksMask = await runHeadsetSetBackMaskCheck('controller');
  }
}
if (modeArg === 'hand' || modeArg === 'all') {
  console.log('\n=== Job 494ud: hand ===');
  out.hand = {};
  if (partArg === 'all' || partArg === 'pace_end') {
    out.hand.paceAndEnd = await runHeadsetPaceAndEnd('hand');
  }
  if (partArg === 'all' || partArg === 'setbacks_mask') {
    out.hand.row5_setbacksMask = await runHeadsetSetBackMaskCheck('hand');
  }
}

console.log('\n=== JSON_OUTPUT ===');
console.log(JSON.stringify(out, null, 2));
