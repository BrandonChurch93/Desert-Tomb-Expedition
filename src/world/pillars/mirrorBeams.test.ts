// The light beams between the hall's bronze mirrors as a made mesh and a baked map (part pillars.mirror-beams,
// Ruling 538mv). Checked by code: the two files against the numbers the code makes, the stand-in flag and the row
// before and after the files load, and that the mechanic is as it was with the made mesh on: each leg of the beam
// follows its mirror as a hand turns it, and the seal lights only when the path is complete, by day and in the
// night escape, by desktop keys and by a headset hand. No picture is opened.

import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildPillarsUnit } from './index';
import { PILLARS_BUILT_ASSETS } from './assetManifest';
import {
  HALL_MIRROR_BEAMS_GLB_URL, HALL_MIRROR_BEAMS_NODE, HALL_MIRROR_BEAMS_PART_ID, HALL_MIRROR_BEAM_PROFILE_URL,
  adoptHallMirrorBeamsMade, madeMirrorBeamsFrom, prepareMirrorBeamProfile,
} from './mirrorBeamsLoader';
import { PILLARS_MIRRORS, pillarsBeamLegs, pillarsMirrorAlignedYaw } from './spec';
import { collectMeshInventory, isDrawnAsStandIn, resolveObjectPartId, syncStandInFlags } from '../../parts/register';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveHand } from '../../walk/live-step';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';

type Unit = ReturnType<typeof buildPillarsUnit>;
const onDisk = (url: string): URL => new URL(`../../../public${url}`, import.meta.url);
const sha256 = (buf: Uint8Array): string => createHash('sha256').update(buf).digest('hex');
const CORNERS_PER_LEG = 72;
const MESH = 'pillars_mirror_beams';

async function madeOnDisk(): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(HALL_MIRROR_BEAMS_GLB_URL))).buffer, '')).scene;
}
/** The baked map as the page's loader hands it over: a picture with a size (its numbers are read below from the file). */
function profileTexture(): THREE.Texture {
  const tex = new THREE.Texture();
  (tex as THREE.Texture & { image: unknown }).image = { width: 4, height: 256 };
  return tex;
}
/** The hall's file reader with only the beam's two files (and any map) served; every other model is refused. */
function io(refuse: 'none' | 'glb' | 'map' = 'none', asked: string[] = []) {
  return {
    loadGlb: async (url: string): Promise<THREE.Object3D> => {
      asked.push(url);
      if (url !== HALL_MIRROR_BEAMS_GLB_URL || refuse === 'glb') throw new Error('refused');
      return madeOnDisk();
    },
    loadTexture: async (url: string): Promise<THREE.Texture> => {
      asked.push(url);
      if (url === HALL_MIRROR_BEAM_PROFILE_URL && refuse === 'map') throw new Error('refused');
      return profileTexture();
    },
  };
}
const beam = (u: Unit): THREE.Mesh => u.group.getObjectByName(MESH) as THREE.Mesh;
const beamMaterial = (u: Unit): THREE.ShaderMaterial => beam(u).material as THREE.ShaderMaterial;
const legsInMesh = (u: Unit): number => (beam(u).visible ? beam(u).geometry.drawRange.count / CORNERS_PER_LEG : 0);
const sealGlow = (u: Unit): number =>
  ((u.group.getObjectByName('pillars_sun_seal_left') as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity;
function row(u: Unit) {
  syncStandInFlags(u.group);
  const rows = collectMeshInventory(u.group).filter((r) => r.resolvedPartId === HALL_MIRROR_BEAMS_PART_ID);
  expect(rows).toHaveLength(1);
  return rows[0]!;
}
const numbers = (g: THREE.BufferGeometry, name: string): number[] => Array.from(g.getAttribute(name).array as Float32Array);

/** An 8-bit RGB, non-interlaced PNG written with no row filter, as rows of r, g, b. */
function readRgbPng(url: string): { width: number; height: number; data: Uint8Array } {
  const buf = readFileSync(onDisk(url));
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  expect([buf[24], buf[25], buf[28]]).toEqual([8, 2, 0]); // 8 bits, RGB, not interlaced
  const parts: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const length = buf.readUInt32BE(at);
    if (buf.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(buf.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * 3;
  expect(raw.length).toBe((stride + 1) * height);
  const data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    expect(raw[y * (stride + 1)]).toBe(0);
    data.set(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), y * stride);
  }
  return { width, height, data };
}

describe('Hall of Pillars: the mirror beams as a made mesh and a baked map (the two files)', () => {
  it('both files are in the build, named in the hall\'s table and in the part row with their bytes', () => {
    expect(PILLARS_BUILT_ASSETS[HALL_MIRROR_BEAMS_PART_ID]).toEqual([HALL_MIRROR_BEAMS_GLB_URL, HALL_MIRROR_BEAM_PROFILE_URL]);
    const parts = JSON.parse(readFileSync(new URL('../../../parts/PARTS.json', import.meta.url), 'utf8')) as {
      units: Record<string, { parts: Array<Record<string, any>> }>;
    };
    const entry = parts.units.pillars!.parts.find((p) => p.id === HALL_MIRROR_BEAMS_PART_ID)!;
    expect([entry.state, entry.method, entry.script]).toEqual(['built', 'mesh', 'pipeline/pillars/build_hall_mirror_beams.mjs']);
    expect(entry.files.map((f: { path: string }) => f.path)).toEqual([`public${HALL_MIRROR_BEAMS_GLB_URL}`, `public${HALL_MIRROR_BEAM_PROFILE_URL}`]);
    for (const f of entry.files as Array<{ path: string; sha256: string; bytes: number }>) {
      const buf = readFileSync(new URL(`../../../${f.path}`, import.meta.url));
      expect(buf.length).toBe(f.bytes);
      expect(sha256(buf)).toBe(f.sha256);
    }
    const loader = readFileSync(new URL('./mirrorBeamsLoader.ts', import.meta.url));
    expect(entry.standInSha256['src/world/pillars/mirrorBeamsLoader.ts']).toBe(sha256(loader));
    const assets = readFileSync(new URL('../../../ASSETS.md', import.meta.url), 'utf8');
    for (const f of entry.files as Array<{ path: string }>) expect(assets).toContain(f.path);
  });

  it('the made mesh is the four legs the code makes, corner for corner: places, normals and UVs', async () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', blenderAssets: false });
    try {
      const code = beam(unit).geometry;
      const root = await madeOnDisk();
      const made = madeMirrorBeamsFrom(root);
      expect(made.getIndex()).toBeNull();
      expect(code.getIndex()).toBeNull();
      expect(made.getAttribute('position').count).toBe(4 * CORNERS_PER_LEG);
      expect(code.getAttribute('position').count).toBe(4 * CORNERS_PER_LEG);
      for (const name of ['position', 'normal', 'uv']) {
        expect(made.getAttribute(name).itemSize).toBe(code.getAttribute(name).itemSize);
        expect(numbers(made, name)).toEqual(numbers(code, name));
      }
      // one node, one mesh, no picture and no material of its own in the file
      const buf = readFileSync(onDisk(HALL_MIRROR_BEAMS_GLB_URL));
      const json = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12))) as Record<string, any>;
      expect(json.nodes).toEqual([{ name: HALL_MIRROR_BEAMS_NODE, mesh: 0 }]);
      expect(json.meshes).toHaveLength(1);
      expect(json.meshes[0].primitives).toEqual([{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, mode: 4 }]);
      expect(json.images ?? []).toHaveLength(0);
      expect(json.materials ?? []).toHaveLength(0);
    } finally { unit.dispose(); }
  });

  it('every texel of the baked map is the number the shader worked out at that place along a leg', () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', blenderAssets: false });
    let endFeather = 0;
    try {
      const u = beamMaterial(unit).uniforms;
      endFeather = u.uEndFeather.value as number;
      expect(endFeather).toBe(0.16); // the feather the map was baked with is the one the material asks for
      expect(u.uEndFlare.value as number).toBeGreaterThan(0.001); // the shader's test for "a mirror beam"
    } finally { unit.dispose(); }
    const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
    const smoothstep = (e0: number, e1: number, x: number): number => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
    const { width, height, data } = readRgbPng(HALL_MIRROR_BEAM_PROFILE_URL);
    expect([width, height]).toEqual([4, 256]);
    let worst = 0;
    for (let j = 0; j < height; j += 1) {
      const v = (j + 0.5) / height;
      const endBias = Math.abs(v * 2 - 1);
      const spanDip = 0.6 + 0.4 * endBias * endBias;
      const endSoft = smoothstep(0, Math.max(0.001, endFeather), v) * smoothstep(1, 1 - Math.max(0.001, endFeather * 1.4), v);
      const e0 = Math.max(0, 1 - v * 3.6); const e1 = Math.max(0, 1 - (1 - v) * 3.6);
      const flareZone = (e0 * e0 * e0 + e1 * e1 * e1) * smoothstep(0, 0.11, v) * smoothstep(1, 0.89, v);
      const want = [spanDip, endSoft, flareZone];
      for (let i = 0; i < width; i += 1) {
        for (let c = 0; c < 3; c += 1) {
          const got = data[(j * width + i) * 3 + c]!;
          expect(got).toBe(Math.round(255 * clamp01(want[c]!)));
          worst = Math.max(worst, Math.abs(got / 255 - want[c]!));
        }
      }
    }
    expect(worst).toBeLessThanOrEqual(0.5 / 255 + 1e-12); // nothing but the rounding to 8 bits
  });

  it('the map is read as plain numbers, and the shader reads it only for a mirror beam with the map loaded', () => {
    const tex = prepareMirrorBeamProfile(profileTexture());
    expect([tex.colorSpace, tex.flipY, tex.generateMipmaps]).toEqual([THREE.NoColorSpace, false, false]);
    expect([tex.wrapS, tex.wrapT, tex.minFilter, tex.magFilter]).toEqual([
      THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearFilter,
    ]);
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', blenderAssets: false });
    try {
      const frag = beamMaterial(unit).fragmentShader;
      expect(frag).toContain('bool bakedProfile = isMirrorBeam && uHasProfileMap > 0.5;');
      expect(frag).toContain('texture2D(uProfileMap, vec2(0.5, vUv.y)).rgb');
      expect(frag).toContain('spanDip = beamProfile.r;');
      expect(frag).toContain('? beamProfile.g');
      expect(frag).toContain('float flareZone = beamProfile.b;');
      // worked out as before when the map is not there
      expect(frag).toContain('spanDip = mix(0.60, 1.0, endBias * endBias);');
      expect(frag).toContain('flareZone = endZone * endCap;');
      // the sun shaft is drawn by the same shader and has no profile map
      const shaft = (unit.group.getObjectByName('pillars_sun_shaft') as THREE.Mesh).material as THREE.ShaderMaterial;
      expect(shaft.uniforms.uHasProfileMap.value).toBe(0);
      expect(shaft.uniforms.uEndFlare.value).toBe(0);
    } finally { unit.dispose(); }
  });
});

describe('Hall of Pillars: the mirror beams, stand-in flag and row before and after the files load', () => {
  it('made in code (no window, or before the files are in) the beam is counted as a stand-in in its own row', () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, beamActive: true, blenderAssets: false });
    try {
      unit.update(0);
      const b = beam(unit);
      expect(resolveObjectPartId(b)).toBe(HALL_MIRROR_BEAMS_PART_ID);
      expect(isDrawnAsStandIn(b, HALL_MIRROR_BEAMS_PART_ID)).toBe(true);
      const r = row(unit);
      expect([r.meshCount, r.visibleCount, r.visibleStandInCount, r.isStandIn]).toEqual([1, 1, 1, true]);
      expect(beamMaterial(unit).uniforms.uHasProfileMap.value).toBe(0);
    } finally { unit.dispose(); }
  });

  it('once both files have loaded the beam is drawn from them and is no longer a stand-in', async () => {
    const asked: string[] = [];
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, beamActive: true, blenderAssets: io('none', asked) });
    try {
      const codeGeometry = beam(unit).geometry;
      unit.setBeamLegs(2); unit.update(0);
      expect(legsInMesh(unit)).toBe(2);
      await unit.blenderReady;
      expect(asked.filter((u) => u === HALL_MIRROR_BEAMS_GLB_URL)).toHaveLength(1);
      expect(asked.filter((u) => u === HALL_MIRROR_BEAM_PROFILE_URL)).toHaveLength(1);
      const b = beam(unit);
      expect(b.geometry).not.toBe(codeGeometry);
      expect(b.geometry.type).toBe('BufferGeometry');
      expect(numbers(b.geometry, 'position')).toEqual(numbers(codeGeometry, 'position'));
      // the legs that were drawn are still the legs that are drawn, with no update in between
      expect(legsInMesh(unit)).toBe(2);
      const u = beamMaterial(unit).uniforms;
      expect(u.uHasProfileMap.value).toBe(1);
      expect((u.uProfileMap.value as THREE.Texture).colorSpace).toBe(THREE.NoColorSpace);
      expect(resolveObjectPartId(b)).toBe(HALL_MIRROR_BEAMS_PART_ID);
      expect(isDrawnAsStandIn(b, HALL_MIRROR_BEAMS_PART_ID)).toBe(false);
      const r = row(unit);
      expect([r.meshCount, r.visibleCount, r.visibleStandInCount, r.isStandIn]).toEqual([1, 1, 0, false]);
      expect(b.userData.isStandIn).toBe(false);
      // one mesh, one material, as before: nothing added to the hall
      expect(unit.group.getObjectsByProperty('name', MESH)).toHaveLength(1);
    } finally { unit.dispose(); }
  });

  it.each(['glb', 'map'] as const)('with the %s refused nothing is changed: the legs made in code stand, counted as a stand-in', async (refused) => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, beamActive: true, blenderAssets: io(refused) });
    try {
      const codeGeometry = beam(unit).geometry;
      unit.update(0);
      await unit.blenderReady;
      expect(beam(unit).geometry).toBe(codeGeometry);
      expect(beamMaterial(unit).uniforms.uHasProfileMap.value).toBe(0);
      expect(beamMaterial(unit).uniforms.uProfileMap.value).toBeNull();
      const r = row(unit);
      expect([r.visibleCount, r.visibleStandInCount, r.isStandIn]).toEqual([1, 1, true]);
      expect(legsInMesh(unit)).toBe(4);
    } finally { unit.dispose(); }
  });

  it('a made mesh with other corners than the hall draws is refused, and taking the made mesh off puts the code\'s back', async () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, beamActive: true, blenderAssets: false });
    try {
      const b = beam(unit); const m = beamMaterial(unit); const codeGeometry = b.geometry;
      const short = new THREE.BufferGeometry();
      short.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      expect(() => adoptHallMirrorBeamsMade(b, m, { geometry: short, profile: profileTexture() })).toThrow(/corners/);
      expect(b.geometry).toBe(codeGeometry);
      expect(m.uniforms.uHasProfileMap.value).toBe(0);
      const made = madeMirrorBeamsFrom(await madeOnDisk());
      unit.setBeamLegs(3); unit.update(0);
      const undo = adoptHallMirrorBeamsMade(b, m, { geometry: made, profile: prepareMirrorBeamProfile(profileTexture()) });
      expect(legsInMesh(unit)).toBe(3);
      unit.setBeamLegs(1); unit.update(1);
      expect(made.drawRange.count).toBe(CORNERS_PER_LEG);
      undo();
      expect(b.geometry).toBe(codeGeometry);
      expect(legsInMesh(unit)).toBe(1);
      expect(m.uniforms.uHasProfileMap.value).toBe(0);
      expect(isDrawnAsStandIn(b, resolveObjectPartId(b))).toBe(true);
      made.dispose();
    } finally { unit.dispose(); }
  });

  it('the hall asks for the beam\'s files once, beside its other made parts, and adds no light', async () => {
    const source = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(source.split('loadHallMirrorBeams(blenderIo)').length - 1).toBe(1);
    expect(source.split('loadHallMirrorBeamsAsset(').length - 1).toBe(1);
    const loader = readFileSync(new URL('./mirrorBeamsLoader.ts', import.meta.url), 'utf8');
    expect(loader).not.toMatch(/Light\b|\.visible\s*=|intensity/);
    const lights = (u: Unit): number => { let n = 0; u.group.traverse((o) => { if ((o as THREE.Light).isLight) n += 1; }); return n; };
    const code = buildPillarsUnit({ seed: 7, tier: 'rough', blenderAssets: false });
    const made = buildPillarsUnit({ seed: 7, tier: 'rough', blenderAssets: io() });
    try {
      await made.blenderReady;
      expect(lights(made)).toBe(lights(code));
    } finally { code.dispose(); made.dispose(); }
  });
});

// ---- the mechanic, with the made mesh on --------------------------------------------------------------------------

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const n = liveNumbers(config);
const HZ = n.tickHz;

/** The page's collider sync for the far door of the hall (src/scenes/blockoutCore.ts), the only one this walk meets. */
function syncColliders(colliders: BoxCollider[], sim: WalkSimulation): void {
  const m = sim.state.mechanisms;
  for (const c of colliders) {
    if (c.escapeOnly) c.active = m.escapeActive;
    else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) c.active = m.pillarsFarDoorOpenProgress < 0.85;
  }
}

/** A walker driven only through the live tick: stepLiveTicks and interactLive (desktop keys, headset hands). */
class Hand {
  sim = new WalkSimulation(config.seed);
  colliders = buildLayoutColliders();
  constructor() {
    // Scripted arrival only: the route's commands up to the hall's door. No state of the hall is set by hand.
    const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    const b = full.findIndex((c) => c.targetStateId === 'pillars_entry');
    this.sim.runScript(full.slice(0, b + 1));
    syncColliders(this.colliders, this.sim);
  }
  get m() { return this.sim.state.mechanisms; }
  get w() { return this.sim.state.walker; }
  step(forward: number): void {
    stepLiveTicks(this.sim, this.colliders, n, { forward, right: 0, turn: 0, run: false, yawDelta: undefined }, 1);
    syncColliders(this.colliders, this.sim);
  }
  wait(seconds: number): void { for (let i = 0; i < Math.round(seconds * HZ); i += 1) this.step(0); }
  walkTo(x: number, z: number): boolean {
    for (let t = 0, still = 0; t < 60 * HZ && still <= 30; t += 1) {
      if (Math.hypot(x - this.w.x, z - this.w.z) < 0.03) return true;
      const yaw = Math.atan2(-(x - this.w.x), -(z - this.w.z));
      stepLiveTicks(this.sim, this.colliders, n, { forward: 0, right: 0, turn: 0, run: false, yawDelta: yaw - this.w.yaw }, 0);
      const px = this.w.x; const pz = this.w.z;
      this.step(1);
      still = Math.hypot(this.w.x - px, this.w.z - pz) < 1e-5 ? still + 1 : 0;
    }
    return false;
  }
  press(by?: LiveHand): string { const r = interactLive(this.sim, n, by); syncColliders(this.colliders, this.sim); return r.action; }
}

/** Where a walker stands to turn each mirror: 0.6 m to the aisle side of its centre in world/layout.json (x, z). */
const MIRROR_STANDS: ReadonlyArray<readonly [number, number]> = [[1.4, -32.04], [-1.27, -37.7], [1.4, -38.08], [1.4, -44.69]];
const ALIGNED_DEG = [-153.9, 65.0, -132.1, -82.5];

/** The same lines as src/scenes/blockoutCore.ts (area 4: troughs, beam, far door, mirrors, night). */
function draw(u: Unit, h: Hand, t: number): void {
  const m = h.m;
  u.setTroughsLit(m.pillarsOilLit); u.setTroughFireProgress(m.pillarsOilFireProgress);
  u.setBeamActive(m.sunBeamHitsSeal); u.setBeamLegs(pillarsBeamLegs(m.mirrorsAligned));
  u.setFarDoorOpen(m.pillarsFarDoorOpenProgress);
  for (let i = 0; i < 4; i += 1) u.setMirrorAngle(i, m.mirrorsAligned[i] ? pillarsMirrorAlignedYaw(i) : 0);
  u.setEscapeNight(m.escapeActive);
  u.update(t);
}
function plateYawDeg(u: Unit, i: number): number {
  const faces = u.group.getObjectByName('pillars_mirror_faces') as THREE.InstancedMesh;
  const mat = new THREE.Matrix4(); faces.getMatrixAt(i, mat);
  const z = new THREE.Vector3().setFromMatrixColumn(mat, 2);
  return (Math.atan2(z.x, z.z) * 180) / Math.PI;
}
/** A headset hand held 0.4 m toward the mirror from the walker, a metre up: a grip, or a trigger alone. */
function handAt(h: Hand, i: number, useOnly: boolean): LiveHand {
  const c = PILLARS_MIRRORS[i]!.centre;
  const d = Math.hypot(c[0] - h.w.x, c[2] - h.w.z) || 1;
  return { hand: 'main', at: [h.w.x + (0.4 * (c[0] - h.w.x)) / d, h.w.y + 1.0, h.w.z + (0.4 * (c[2] - h.w.z)) / d], useOnly };
}
type By = 'desktop key' | 'headset grip' | 'headset trigger';
const pressBy = (h: Hand, i: number, by: By): string => h.press(by === 'desktop key' ? undefined : handAt(h, i, by === 'headset trigger'));
const litHall = (): Hand => { const h = new Hand(); h.walkTo(-1.6, -29.6); expect(h.press()).toBe('light_pillars_oil'); return h; };
async function madeHall(): Promise<Unit> {
  const u = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, beamActive: false, blenderAssets: io() });
  await u.blenderReady;
  expect(beamMaterial(u).uniforms.uHasProfileMap.value).toBe(1); // the made mesh is on
  expect(isDrawnAsStandIn(beam(u), resolveObjectPartId(beam(u)))).toBe(false);
  return u;
}
const codeHall = (): Unit => buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, beamActive: false, blenderAssets: false });

describe('Hall of Pillars: the mirror beams made, the mechanic as it was (hand-driven play)', () => {
  it.each(['desktop key', 'headset grip', 'headset trigger'] as const)(
    'by a %s: each press turns its own mirror, the beam runs one mirror on, the seal lights only at the fourth',
    async (by) => {
      const h = litHall(); const made = await madeHall(); const code = codeHall();
      try {
        draw(made, h, 0); draw(code, h, 0);
        expect(legsInMesh(made)).toBe(0);
        expect(beam(made).visible).toBe(false);
        expect(sealGlow(made)).toBe(0);
        for (let i = 0; i < 4; i += 1) {
          expect(h.walkTo(MIRROR_STANDS[i]![0], MIRROR_STANDS[i]![1])).toBe(true);
          expect(pressBy(h, i, by)).toBe(i === 3 ? 'align_four_mirrors' : 'align_mirror');
          draw(made, h, 1 + i); draw(code, h, 1 + i);
          for (let k = 0; k < 4; k += 1) expect(plateYawDeg(made, k)).toBeCloseTo(k <= i ? ALIGNED_DEG[k]! : 0, 1);
          expect(legsInMesh(made)).toBe(i + 1);
          expect(made.getBeamLegsDrawn()).toBe(i + 1);
          expect(beam(made).geometry.drawRange).toEqual({ start: 0, count: (i + 1) * CORNERS_PER_LEG });
          expect(sealGlow(made) > 0).toBe(i === 3);
          expect(h.m.sunBeamHitsSeal).toBe(i === 3);
          // made and made-in-code draw the same legs, the same seal and the same plates
          expect(legsInMesh(made)).toBe(legsInMesh(code));
          expect(sealGlow(made)).toBe(sealGlow(code));
          expect(isDrawnAsStandIn(beam(made), resolveObjectPartId(beam(made)))).toBe(false);
        }
        // the far door opens 3 s after the fourth turn, as before
        h.wait(3.05); draw(made, h, 8);
        expect(h.m.pillarsFarDoorOpenProgress).toBe(1);
        expect(legsInMesh(made)).toBe(4);
      } finally { made.dispose(); code.dispose(); }
    },
  );

  it('turned out of order, the beam waits at the first mirror not yet turned and the seal stays dark until the path is whole', async () => {
    const h = litHall(); const made = await madeHall();
    try {
      const legs: number[] = []; const seal: boolean[] = [];
      for (const i of [3, 1, 0, 2]) {
        h.walkTo(MIRROR_STANDS[i]![0], MIRROR_STANDS[i]![1]);
        expect(h.press()).toBe(i === 2 ? 'align_four_mirrors' : 'align_mirror');
        draw(made, h, 1);
        legs.push(legsInMesh(made)); seal.push(sealGlow(made) > 0);
      }
      expect(legs).toEqual([0, 0, 2, 4]);
      expect(seal).toEqual([false, false, false, true]);
    } finally { made.dispose(); }
  });

  it('with the troughs unlit no mirror turns and no leg of the made beam is drawn', async () => {
    const h = new Hand(); const made = await madeHall();
    try {
      h.walkTo(MIRROR_STANDS[0]![0], MIRROR_STANDS[0]![1]);
      expect(h.press()).not.toMatch(/align/);
      draw(made, h, 0);
      expect(h.m.mirrorsAligned).toEqual([false, false, false, false]);
      expect(legsInMesh(made)).toBe(0);
      expect(sealGlow(made)).toBe(0);
    } finally { made.dispose(); }
  });

  it('in the night escape the made beam is not drawn and the seal is dark, whatever the mirrors; by day it comes back', async () => {
    const h = litHall(); const made = await madeHall(); const code = codeHall();
    try {
      for (let i = 0; i < 4; i += 1) { h.walkTo(MIRROR_STANDS[i]![0], MIRROR_STANDS[i]![1]); h.press(); }
      draw(made, h, 1); draw(code, h, 1);
      expect([legsInMesh(made), sealGlow(made) > 0]).toEqual([4, true]);
      for (const u of [made, code]) { u.setEscapeNight(true); u.update(2); }
      expect(made.getBeamLegsDrawn()).toBe(0);
      expect(beam(made).visible).toBe(false);
      expect(legsInMesh(made)).toBe(0);
      expect(sealGlow(made)).toBe(0);
      expect([legsInMesh(code), sealGlow(code)]).toEqual([0, 0]);
      // hidden, the row has no shown stand-in either way
      expect(row(made).visibleStandInCount).toBe(0);
      for (const u of [made, code]) { u.setEscapeNight(false); u.update(3); }
      expect([legsInMesh(made), sealGlow(made) > 0]).toEqual([4, true]);
      expect(sealGlow(made)).toBe(sealGlow(code));
    } finally { made.dispose(); code.dispose(); }
  });
});
