import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  buildEscapeUnit,
  computeDoorwayHeapEyeClearance,
  ESCAPE_DOORWAY_HEAP_MIN_CLEARANCE_M,
} from './index';
import {
  computeEscapeNightBlend,
  ESCAPE_NIGHT_SPEC,
  EscapeNightAtmosphereController,
} from './nightSky';
import { ESCAPE_DUST_SHEETS } from './spec';
import { buildFrontUnit } from '../front/index';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { buildLayoutColliders, resolveHorizontalCollision } from '../../scenes/colliders';

describe('src/world/escape/nightSky (exterior night transition)', () => {
  it('applies night fog, dims daylight sun, boosts warm camp lamp at progress >= 0.85, and restores daylight cleanly', () => {
    const scene = new THREE.Scene();
    const dayBg = new THREE.Color(0xdca56c);
    const dayFog = new THREE.Fog(0xdca56c, 58, 215);
    scene.background = dayBg;
    scene.fog = dayFog;

    const sun = new THREE.DirectionalLight(0xffdfb0, 2.5);
    sun.name = 'camp_sunset_sun';
    sun.castShadow = true;
    const hemi = new THREE.HemisphereLight(0x88aadd, 0x554433, 0.9);
    hemi.name = 'camp_open_sky';
    const lamp = new THREE.PointLight(0xffbb66, 2.0, 10, 2.0);
    lamp.name = 'camp_oil_lamp_light';
    const courtGroundMat = new THREE.MeshStandardMaterial({ color: 0xd98038 });
    const courtGround = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), courtGroundMat);
    courtGround.name = 'front_canyon_court_ground';
    scene.add(sun, hemi, lamp, courtGround);

    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false, initialProgress: 0 });
    scene.add(escape.group);

    // Inactive escape leaves daylight untouched
    expect(scene.background).toBe(dayBg);
    expect(scene.fog).toBe(dayFog);
    expect(sun.intensity).toBe(2.5);
    expect(lamp.intensity).toBe(2.0);

    // Mid-escape interior (0.55) still leaves exterior daylight untouched
    escape.setActive(true);
    escape.setEscapeProgress(0.55);
    expect(scene.background).toBe(dayBg);
    expect(sun.intensity).toBe(2.5);

    // Smooth crossfade across 0.58..0.90: monotonically dims sun and boosts camp lamp with no 1-frame snap
    escape.setEscapeProgress(0.66);
    const sun66 = sun.intensity;
    const lamp66 = lamp.intensity;
    expect(sun66).toBeLessThan(2.5);
    expect(sun66).toBeGreaterThan(0);
    expect(lamp66).toBeGreaterThan(2.0);
    expect(lamp66).toBeLessThan(ESCAPE_NIGHT_SPEC.campLampIntensity);

    escape.setEscapeProgress(0.76);
    expect(sun.intensity).toBeLessThan(sun66);
    expect(sun.intensity).toBeGreaterThan(0);
    expect(lamp.intensity).toBeGreaterThan(lamp66);
    expect(lamp.intensity).toBeLessThan(ESCAPE_NIGHT_SPEC.campLampIntensity);

    // Late exterior escape (0.92, 1.0) reaches full night exterior; camp_sunset_sun
    // stays visible with castShadow intact (Job 494xg: zero NUM_DIR_LIGHTS / shadow
    // transitions) and smoothly crossfades into the exterior night moon.
    escape.setEscapeProgress(0.92);
    expect(scene.fog).toBeInstanceOf(THREE.Fog);
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(ESCAPE_NIGHT_SPEC.fogColorHex);
    expect(sun.visible).toBe(true);
    expect(sun.castShadow).toBe(true);
    expect(sun.color.getHex()).toBe(ESCAPE_NIGHT_SPEC.moonColorHex);
    expect(sun.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.moonIntensity, 4);
    expect(hemi.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.hemiIntensity, 4);
    expect(lamp.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.campLampIntensity, 4);
    expect(escape.moonLight.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.moonIntensity, 4);
    expect(scene.getObjectByName('escape_exterior_night_framing')).toBeTruthy();
    expect(scene.getObjectByName('escape_canyon_exit_sand_bridge')).toBeTruthy();
    expect(courtGroundMat.color.getHex()).toBe(0x6d788b);

    // Turning escape off restores original daylight identically
    escape.setActive(false);
    expect(scene.background).toBe(dayBg);
    expect(scene.fog).toBe(dayFog);
    expect(sun.intensity).toBe(2.5);
    expect(sun.visible).toBe(true);
    expect(sun.castShadow).toBe(true);
    expect(hemi.intensity).toBeCloseTo(0.9, 4);
    expect(hemi.color.getHex()).toBe(0x88aadd);
    expect(lamp.intensity).toBeCloseTo(2.0, 4);
    expect(scene.getObjectByName('escape_exterior_night_framing')).toBeUndefined();
    expect(scene.getObjectByName('escape_canyon_exit_sand_bridge')).toBeUndefined();
    expect(courtGroundMat.color.getHex()).toBe(0xd98038);

    escape.dispose();
  });

  it('hides front_canyon_exit_haze and cools front_slot_canyon_walls / front_cliff_tie_ins at night, restoring daylight cleanly', () => {
    const scene = new THREE.Scene();
    const hazeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hazeMat);
    haze.name = 'front_canyon_exit_haze';

    const wallsMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wallsMat);
    walls.name = 'front_slot_canyon_walls';

    const cliffsMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
    const cliffs = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), cliffsMat);
    cliffs.name = 'front_cliff_tie_ins';

    scene.add(haze, walls, cliffs);

    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false, initialProgress: 0 });
    scene.add(escape.group);

    escape.setActive(true);
    escape.setEscapeProgress(0.92);
    expect(haze.visible).toBe(false);
    expect(wallsMat.color.getHex()).toBe(0x365ce0);
    expect(cliffsMat.color.getHex()).toBe(0x365ce0);

    escape.setActive(false);
    expect(haze.visible).toBe(true);
    expect(hazeMat.opacity).toBeCloseTo(0.9, 4);
    expect(wallsMat.color.getHex()).toBe(0xffffff);
    expect(cliffsMat.color.getHex()).toBe(0xeeeeee);

    escape.dispose();
  });

  it('guard: Front night-managed meshes exist by exact expected names (fails loudly on rename in joined builds)', () => {
    const front = buildFrontUnit({ seed: 1, tier: 'rough' });
    const scene = new THREE.Scene();
    scene.add(front.group);

    // front_slot_canyon_walls is required in every Front build
    const slotWalls = front.group.getObjectByName('front_slot_canyon_walls');
    expect(slotWalls, 'front_slot_canyon_walls missing from Tomb Front unit (renamed?)').toBeInstanceOf(THREE.Mesh);

    // In Q3 joined Front builds (where legacy front_cliff_tie_ins was merged into front_slot_canyon_walls),
    // front_canyon_exit_haze MUST exist under that exact name — never skip silently.
    const cliffTieIns = front.group.getObjectByName('front_cliff_tie_ins');
    const isJoinedQ3Front = !cliffTieIns;
    const exitHaze = front.group.getObjectByName('front_canyon_exit_haze');
    if (isJoinedQ3Front) {
      expect(exitHaze, 'front_canyon_exit_haze missing from joined Tomb Front unit (renamed?)').toBeInstanceOf(THREE.Mesh);
    } else {
      expect(cliffTieIns, 'front_cliff_tie_ins missing from standalone Tomb Front unit (renamed?)').toBeInstanceOf(THREE.Mesh);
    }

    // Verify Escape's night pass actually hides/tints and restores the live Front meshes
    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false, initialProgress: 0 });
    scene.add(escape.group);

    escape.setActive(true);
    escape.setEscapeProgress(0.92);
    if (exitHaze) {
      expect(exitHaze.visible).toBe(false);
    }

    escape.setActive(false);
    if (exitHaze) {
      expect(exitHaze.visible).toBe(true);
    }

    escape.dispose();
    front.dispose();
  });

  it('latches the doorway collapse seal from escape progress (with falling rubble & dust) and never hooks scene.onBeforeRender', () => {
    const scene = new THREE.Scene();
    const originalOnBeforeRender = scene.onBeforeRender;
    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false, initialProgress: 0 });
    scene.add(escape.group);

    escape.setActive(true);
    // Before collapse threshold (< 0.60): doorway open, no seal/rubble/dust
    escape.setEscapeProgress(0.55);
    expect(scene.onBeforeRender).toBe(originalOnBeforeRender);

    // During short visible collapse event (0.60..0.85): dropping seal, falling rubble, billowing dust
    escape.setEscapeProgress(0.72);
    const seal = scene.getObjectByName('escape_night_doorway_collapse_seal');
    const rubble = scene.getObjectByName('escape_night_doorway_collapse_rubble');
    const dust = scene.getObjectByName('escape_night_doorway_collapse_dust');
    expect(seal).toBeTruthy();
    expect(rubble).toBeTruthy();
    expect(dust).toBeTruthy();
    expect(scene.onBeforeRender).toBe(originalOnBeforeRender);
    expect(seal!.visible).toBe(true);
    expect(seal!.position.y).toBeGreaterThan(0.1);
    expect(rubble!.visible).toBe(true);
    expect(dust!.visible).toBe(true);

    // Confirm below threshold hides all three cleanly
    escape.setEscapeProgress(0.59);
    expect(seal!.visible).toBe(false);
    expect(rubble!.visible).toBe(false);
    expect(dust!.visible).toBe(false);

    // Latched (>= 0.85, matching blockout boulder-heap collider threshold): seal seated at y=0, rubble done
    escape.setEscapeProgress(0.88);
    expect(seal!.visible).toBe(true);
    expect(seal!.position.y).toBeCloseTo(0, 5);
    expect(rubble!.visible).toBe(false);
    expect(dust!.visible).toBe(true);

    // Settled (>= 0.96, s13a / s13b): seal stays latched, dust cleared for zero extra overdraw
    escape.setEscapeProgress(0.98);
    expect(escape.isDoorwaySealLatched()).toBe(true);
    expect(seal!.visible).toBe(true);
    expect(seal!.position.y).toBeCloseTo(0, 5);
    expect(rubble!.visible).toBe(false);
    expect(dust!.visible).toBe(false);

    // Monotonic latch: a lower non-zero progress value never unlatches while escape stays active
    escape.setEscapeProgress(0.72);
    expect(escape.isDoorwaySealLatched()).toBe(true);
    expect(seal!.visible).toBe(true);
    // Ruling 538hq Item 1: latched dust must never extrapolate negative fadeU into >1 opacity or negative z
    expect(dust!.visible).toBe(false);
    const dustMesh = dust!.children[0] as THREE.Mesh | undefined;
    expect(dustMesh).toBeTruthy();
    expect((dustMesh!.material as THREE.MeshBasicMaterial).opacity).toBe(0);

    // Seeking back inside the doorway (eyeZ < 2.0) unlatches cleanly even if sand progress is high,
    // so the walker never sees a phantom dust flash or walks through a latched rubble block
    escape.setEyePosition([0, 1.5, -0.95]);
    escape.setEscapeProgress(0.165);
    expect(escape.isDoorwaySealLatched()).toBe(false);
    expect(seal!.visible).toBe(false);
    expect(dust!.visible).toBe(false);
    expect((dustMesh!.material as THREE.MeshBasicMaterial).opacity).toBe(0);
    escape.setEscapeProgress(0.91);
    expect(escape.isDoorwaySealLatched()).toBe(false);
    expect(seal!.visible).toBe(false);
    expect(dust!.visible).toBe(false);

    // Once outside and latched again, walking back from outside (eyeZ >= 3.4, progress = 1.0) stays sealed
    escape.setEyePosition([0, 1.5, 3.4]);
    escape.setEscapeProgress(1.0);
    expect(escape.isDoorwaySealLatched()).toBe(true);
    expect(seal!.visible).toBe(true);

    // Resetting escape cleanly hides the seal and clears the latch
    escape.setActive(false);
    expect(escape.isDoorwaySealLatched()).toBe(false);
    expect(seal!.visible).toBe(false);
    expect(scene.onBeforeRender).toBe(originalOnBeforeRender);

    escape.dispose();
  });

  it('keeps the doorway collapse latched and blocks re-entry with collision when walking back after exit', () => {
    const sim = new WalkSimulation(1);
    sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.mechanisms.escapeTombFrontCollapseProgress).toBe(1);

    // One-way latch: walking back toward the doorway never drops collapse progress
    sim.runScript([{ kind: 'move_to', to: [0, -1.0, 3.4], run: true }]);
    expect(sim.state.mechanisms.escapeTombFrontCollapseProgress).toBe(1);

    // Physical doorway collapse collider (blockout.ts:1363 latches active at progress >= 0.85)
    const colliders = buildLayoutColliders();
    const heap = colliders.find((c) => /^Heap of boulders where the door was/i.test(c.name));
    expect(heap).toBeTruthy();
    heap!.active = sim.state.mechanisms.escapeActive && sim.state.mechanisms.escapeTombFrontCollapseProgress >= 0.85;
    expect(heap!.active).toBe(true);

    // Stepping into the doorway from outside (z = 2.8) is pushed back out to z >= 3.35
    const hit = resolveHorizontalCollision(0, -1.0, 2.8, 0.35, 1.75, colliders);
    expect(hit.collidedWith.some((n) => /^Heap of boulders where the door was/i.test(n))).toBe(true);
    expect(hit.z).toBeCloseTo(3.35, 2);
  });

  it('fades sand curtains near the eye and keeps doorwayHeapMesh hidden when eye clearance < 0.25 m', () => {
    // Eye inside ESCAPE_DOORWAY_HEAP (centre [0, 0.05, 1.65], size [6, 2.5, 2.7] -> z in [0.30, 3.00])
    expect(computeDoorwayHeapEyeClearance(0, 0.45, 1.65)).toBe(0);
    expect(computeDoorwayHeapEyeClearance(0, 0.45, 3.10)).toBeCloseTo(0.10, 5);
    expect(computeDoorwayHeapEyeClearance(0, 0.45, 3.25)).toBeCloseTo(0.25, 5);
    expect(computeDoorwayHeapEyeClearance(0, 0.45, 0.05)).toBeCloseTo(0.25, 5);

    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: true, initialProgress: 0.75 });
    // Inside / too close to heap (< 0.25 m) -> hidden regardless of progress or direction
    escape.setEyePosition([0, 0.45, 1.65]);
    escape.update(1.0);
    expect(escape.doorwayHeapMesh.visible).toBe(false);
    escape.setEyePosition([0, 0.45, 3.15]);
    escape.update(1.0);
    expect(escape.doorwayHeapMesh.visible).toBe(false);
    // At >= 0.25 m clearance (both outside +Z and inside -Z) -> visible
    escape.setEyePosition([0, 0.45, 3.0 + ESCAPE_DOORWAY_HEAP_MIN_CLEARANCE_M]);
    escape.update(1.0);
    expect(escape.doorwayHeapMesh.visible).toBe(true);
    escape.setEyePosition([0, 0.45, 0.3 - ESCAPE_DOORWAY_HEAP_MIN_CLEARANCE_M - 0.01]);
    escape.update(1.0);
    expect(escape.doorwayHeapMesh.visible).toBe(true);

    // Sand curtain material installs camera-distance soft fade shader hook
    const curtainMesh = escape.group.getObjectByName('escape_sand_curtains') as THREE.Mesh | undefined;
    expect(curtainMesh).toBeDefined();
    const mat = curtainMesh!.material as THREE.MeshLambertMaterial;
    expect(mat.customProgramCacheKey?.()).toContain('camfade');
    escape.dispose();
  });

  it('eliminates one-tick look-back pops for dust sheets, doorway boulder heap, and interior doorway lintels', () => {
    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: true, initialProgress: 0.8767 });
    const dustMesh = escape.group.getObjectByName('escape_dust_sheets') as THREE.Mesh;
    const lintelsMesh = escape.group.getObjectByName('escape_broken_lintels') as THREE.Mesh;

    // Looking back from outside doorway at z = 7.6 m (tick 23828): dust sheets already faded near 0
    // and interior broken lintels do not protrude outside the sealed doorway.
    escape.setEyePosition([0, 0.72, 7.6]);
    escape.update(1.0);
    expect((dustMesh.material as THREE.MeshBasicMaterial).opacity).toBeLessThan(0.02);
    expect(lintelsMesh.visible).toBe(false);

    // At progress >= 0.98 while still near doorway (z = 8.1 m, tick 23840): doorwayHeapMesh stays visible
    escape.setEscapeProgress(0.985);
    escape.setEyePosition([0, 0.72, 8.1]);
    escape.update(1.1);
    expect(escape.doorwayHeapMesh.visible).toBe(true);

    // Past the canyon mouth (z >= 18 m, escape.s13b): doorwayHeapMesh culls cleanly
    escape.setEyePosition([1.15, 0.72, 23.64]);
    escape.update(1.2);
    expect(escape.doorwayHeapMesh.visible).toBe(false);

    escape.dispose();
  });

  it('smooths canyon-exit day-to-night crossfade across z=2..16.5 m without changing s12/s13a/s13b (D8)', () => {
    const zs = [2.7, 4.6, 6.6, 8.5, 10.5, 12.4, 14.4, 16.5];
    const blends = zs.map((z) => computeEscapeNightBlend(true, 1.0, z));
    for (let i = 1; i < blends.length; i++) {
      expect(blends[i]).toBeGreaterThanOrEqual(blends[i - 1]);
      expect(blends[i] - blends[i - 1]).toBeLessThan(0.25);
    }
    expect(computeEscapeNightBlend(true, 0.55, -80)).toBe(0);
    expect(computeEscapeNightBlend(true, 0.92, 16.98)).toBe(1);
    expect(computeEscapeNightBlend(true, 1.0, 23.64)).toBe(1);
  });

  it('completes exterior night transition underground before far doorway sightline and removes floating Area 2/3 cutout sheets (Ruling 538ai)', () => {
    // Low live-walk escapeProgress (0.27) completes night transition in Key Room / Bridge (z = -70..-56 m)
    // before the far tomb doorway becomes visible from the Hall of Pillars and Entry Ramp.
    expect(computeEscapeNightBlend(true, 0.27, -70.5)).toBe(0);
    expect(computeEscapeNightBlend(true, 0.27, -63.0)).toBeGreaterThan(0);
    expect(computeEscapeNightBlend(true, 0.27, -63.0)).toBeLessThan(1);
    expect(computeEscapeNightBlend(true, 0.27, -56.0)).toBe(1);
    expect(computeEscapeNightBlend(true, 0.27, -28.4)).toBe(1);
    expect(computeEscapeNightBlend(true, 0.27, -22.6)).toBe(1);
    expect(computeEscapeNightBlend(true, 0.27, -18.7)).toBe(1);
    expect(computeEscapeNightBlend(true, 0.27, -12.0)).toBe(1);
    expect(computeEscapeNightBlend(true, 0.27, 4.6)).toBe(1);
    // No unlit Area 2 exterior floating fog-band slabs or Area 3 flat ramp cutout remain in ESCAPE_DUST_SHEETS
    expect(ESCAPE_DUST_SHEETS.some((s) => s.areaId === '2' || s.areaId === '3')).toBe(false);
  });

  it('cools MeshLambertMaterial Tomb Front court ground at night (including async swap) and restores cleanly in daylight (Ruling 538cx)', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const initialMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const courtGround = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
      new THREE.PlaneGeometry(4, 4),
      initialMat,
    );
    courtGround.name = 'front_canyon_court_ground';
    scene.add(courtGround);

    const nightSky = new EscapeNightAtmosphereController(1);
    nightSky.apply(anchor, 1.0, 1.0);
    expect(initialMat.color.getHex()).toBe(0x6d788b);

    // Simulate async Browser load swapping front_canyon_court_ground to front_sand_drifts_lambert
    const lambertMat = new THREE.MeshLambertMaterial({
      name: 'front_sand_drifts_lambert',
      color: 0xffffff,
    });
    courtGround.material = lambertMat;

    nightSky.apply(anchor, 1.0, 1.0);
    expect(lambertMat.color.getHex()).toBe(0x6d788b);
    expect((lambertMat.userData.escapeLitSandNightBlend as { value: number } | undefined)?.value).toBe(1);

    // Restore to daylight -> byte-identical 0xffffff and zero night desaturation blend
    nightSky.apply(anchor, 0.0, 0.0);
    expect(lambertMat.color.getHex()).toBe(0xffffff);
    expect(initialMat.color.getHex()).toBe(0xffffff);
    expect((lambertMat.userData.escapeLitSandNightBlend as { value: number } | undefined)?.value).toBe(0);

    nightSky.dispose();
    initialMat.dispose();
    lambertMat.dispose();
    courtGround.geometry.dispose();
  });

  it('never double-wraps onBeforeCompile or redeclares uEscapeUnlitNightBlend when sand and slot rock share a MeshBasicMaterial (Ruling 538hq #2)', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const sharedBasicMat = new THREE.MeshBasicMaterial({ name: 'front_canyon_rock', color: 0xffffff });
    const sandMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sharedBasicMat);
    sandMesh.name = 'front_sand_drifts';
    const slotWallMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sharedBasicMat);
    slotWallMesh.name = 'front_slot_canyon_walls';
    scene.add(sandMesh, slotWallMesh);

    const nightSky = new EscapeNightAtmosphereController(1);
    nightSky.apply(anchor, 1.0, 1.0);

    const fakeShader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <dithering_fragment>',
    };
    sharedBasicMat.onBeforeCompile(fakeShader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    const declCount = (fakeShader.fragmentShader.match(/uniform float uEscapeUnlitNightBlend;/g) ?? []).length;
    expect(declCount).toBe(1);
    expect(fakeShader.fragmentShader).toContain('moonRock');
    // Ruling 538il #3: rock night grade must inject before #include <tonemapping_fragment>
    // (linear space) so desktop Sampler GRADE and Quest 3 XR colorspace_fragment both encode sRGB once.
    expect(fakeShader.fragmentShader.indexOf('moonRock')).toBeLessThan(
      fakeShader.fragmentShader.indexOf('#include <tonemapping_fragment>'),
    );

    nightSky.apply(anchor, 0.0, 0.0);
    expect(sharedBasicMat.color.getHex()).toBe(0xffffff);

    nightSky.dispose();
    sharedBasicMat.dispose();
    sandMesh.geometry.dispose();
    slotWallMesh.geometry.dispose();
  });

  it('injects all four remaining night colour hooks before tonemapping_fragment (Ruling 538kd)', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const basicSandMat = new THREE.MeshBasicMaterial({ name: 'camp_sand_basic', color: 0xffffff });
    const basicSandMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), basicSandMat);
    basicSandMesh.name = 'camp_sand_ground';

    const farSandMat = new THREE.MeshLambertMaterial({ name: 'front_facade_lambert', color: 0xffffff });
    const farSandMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), farSandMat);
    farSandMesh.name = 'front_facade_hero';

    const campCliffMat = new THREE.MeshStandardMaterial({ name: 'camp_red_rock_cliffs_baked', color: 0xffffff });
    campCliffMat.onBeforeCompile = () => {};
    const campCliffMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), campCliffMat);
    campCliffMesh.name = 'camp_red_rock_cliffs';

    const litSandMat = new THREE.MeshLambertMaterial({ name: 'front_sand_drifts_lambert', color: 0xffffff });
    const litSandMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), litSandMat);
    litSandMesh.name = 'front_canyon_court_ground';

    scene.add(basicSandMesh, farSandMesh, campCliffMesh, litSandMesh);

    const nightSky = new EscapeNightAtmosphereController(1);
    nightSky.apply(anchor, 1.0, 1.0);

    const template = '#include <common>\n#include <color_fragment>\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <dithering_fragment>';
    for (const [label, mat, token] of [
      ['sand', basicSandMat, 'moonSand'],
      ['farSand', farSandMat, 'farSandMask'],
      ['campCliff', campCliffMat, 'moonCliff'],
      ['litSand', litSandMat, 'coolLitSand'],
    ] as const) {
      const fakeShader = {
        uniforms: {} as Record<string, { value: unknown }>,
        vertexShader: '#include <common>\n#include <begin_vertex>',
        fragmentShader: template,
      };
      mat.onBeforeCompile(fakeShader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      expect(fakeShader.fragmentShader, `${label} missing ${token}`).toContain(token);
      expect(
        fakeShader.fragmentShader.indexOf(token),
        `${label} must inject before tonemapping_fragment`,
      ).toBeLessThan(fakeShader.fragmentShader.indexOf('#include <tonemapping_fragment>'));
      expect(
        fakeShader.fragmentShader.indexOf('#include <dithering_fragment>'),
        `${label} must leave dithering_fragment at tail`,
      ).toBeGreaterThan(fakeShader.fragmentShader.indexOf('#include <colorspace_fragment>'));
    }

    nightSky.dispose();
    for (const m of [basicSandMesh, farSandMesh, campCliffMesh, litSandMesh]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });

  it('Ruling 538mr: restores camp_oil_lamp_light to its pre-escape baseline when pointLightBudget suppressed it before night began', () => {
    const scene = new THREE.Scene();
    const lamp = new THREE.PointLight(0xffbb66, 0.936, 12, 2.0);
    lamp.name = 'camp_oil_lamp_light';
    lamp.position.set(0, 1.5, 22);
    scene.add(lamp);

    // Place 16 interior PointLights near the player in Burial/Gallery so the
    // 14-light escape budget suppresses far-away camp_oil_lamp_light to 0
    // before atmosphereNightBlend crosses 0.001.
    for (let i = 0; i < 16; i++) {
      const torch = new THREE.PointLight(0xffaa55, 2.5, 10, 2);
      torch.name = `interior_torch_${i}`;
      torch.position.set(0, 2.0, -108 + i * 2);
      scene.add(torch);
    }

    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false, initialProgress: 0 });
    scene.add(escape.group);

    // 1. Escape starts deep inside Burial (progress 0.10, night blend 0): budget suppresses camp lamp to 0.
    escape.setEyePosition([0, 1.65, -110]);
    escape.setActive(true);
    escape.setEscapeProgress(0.1);
    expect(lamp.intensity).toBe(0);

    // 2. Escape crosses into night transition (progress 0.65 -> night blend > 0) while still inside.
    escape.setEyePosition([0, 1.65, -90]);
    escape.setEscapeProgress(0.65);

    // 3. Escape reaches camp at full night (progress 1.0, eye at z = +22): lamp is now closest and bright.
    escape.setEyePosition([0, 1.65, 22]);
    escape.setEscapeProgress(1.0);
    expect(lamp.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.campLampIntensity, 4);

    // 4. Escape ends (restart): lamp must return to its true pre-escape 0.936 baseline, never 0.
    escape.setActive(false);
    expect(lamp.intensity).toBeCloseTo(0.936, 4);

    escape.dispose();
  });
});
