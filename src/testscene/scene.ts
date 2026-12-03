// The heavy test scene (kit/08-BUILD-ORDER.md, Phase 0, step 8): a dark hall with sixteen reflecting gold figures,
// eight a side, sixteen live fires that light it one at a time, dust in the light shafts, and painted walls at the
// texture sizes the gallery of kings is expected to hold. It is made of plain test pieces and nothing in it ships.
// Every part here is a stand-in and flags itself as one.
import * as THREE from 'three';
import { SeededRandom, hashInts, hashString, smoothNoise, toUnit } from '../core/random';
import { readHall, type Hall, type Solid } from './hall';
import { texturePlan, paintedPanel, flagstoneTile, pillarBands, reliefNormalTile, softSpot, type TexturePlan } from './textures';
import type { Moment } from '../capture/take';

export type TierName = 'rough' | 'preview' | 'film';
export interface Part { id: string; kind: string; meshes: THREE.Mesh[]; standin: boolean }

/** How each tier draws the same scene. A tier changes how a thing is drawn, never what it is, where it is or what it does. */
const TIER_DRAW: Record<TierName, { assets: 'small' | 'full'; shadowFires: number; shadowMapPx: number; ownCaptures: number; captureFacePx: number; specks: number }> = {
  rough: { assets: 'small', shadowFires: 0, shadowMapPx: 256, ownCaptures: 0, captureFacePx: 64, specks: 3000 },
  preview: { assets: 'full', shadowFires: 2, shadowMapPx: 512, ownCaptures: 2, captureFacePx: 128, specks: 12000 },
  film: { assets: 'full', shadowFires: 4, shadowMapPx: 1024, ownCaptures: 6, captureFacePx: 256, specks: 24000 },
};
const MAX_SPECKS = 24000;
const SPARKS_PER_FIRE = 12;
const FIRE_CANDELA = 7;
const FIRE_REACH_M = 13;
const CATCH_SECONDS = 0.6;

export const DIAGNOSTICS = ['standins', 'ids', 'albedo', 'normals', 'depth', 'texels', 'light', 'fires', 'colliders', 'path', 'messages'] as const;
export const DIAGNOSTICS_BUILT = ['standins', 'ids', 'albedo', 'normals', 'depth', 'light', 'fires'];

export class HeavyTestScene {
  readonly id = 'heavy-test';
  readonly root = new THREE.Group();
  readonly hall: Hall;
  readonly plan: TexturePlan;
  readonly lens = { apertureRadiusM: 0.0025, focusDistanceM: 7 };
  readonly exposure = 1.0;
  parts: Part[] = [];
  private config: any;
  private seed: number;
  private random: SeededRandom;
  private assets: 'small' | 'full' | null = null;
  private tier: TierName = 'rough';
  private disposables: { dispose(): void }[] = [];
  private lights: THREE.PointLight[] = [];
  private flames: THREE.Sprite[][] = [];
  private glows: THREE.Sprite[] = [];
  private markers: THREE.Mesh[] = [];
  private fx = new THREE.Group();
  private markerGroup = new THREE.Group();
  private specks!: THREE.Points;
  private speckBase!: Float32Array;
  private sparks!: THREE.Points;
  private levels = new Float32Array(16);
  private eye = new THREE.Vector3(0, 0, 1e6);
  private figures: { group: THREE.Group; material: THREE.MeshStandardMaterial; centre: THREE.Vector3; index: number }[] = [];
  private hallCapture: { cam: THREE.CubeCamera; rt: THREE.WebGLCubeRenderTarget; pm: THREE.WebGLRenderTarget | null } | null = null;
  private ownCaptures: { cam: THREE.CubeCamera; rt: THREE.WebGLCubeRenderTarget; pm: THREE.WebGLRenderTarget | null }[] = [];
  private pmrem: THREE.PMREMGenerator | null = null;
  private diagnostic: string | null = null;
  private diagMaterials = new Map<string, THREE.Material>();
  private firesUniforms = { uFirePos: { value: [] as THREE.Vector3[] }, uFireLevel: { value: new Float32Array(16) }, uFireHue: { value: [] as THREE.Vector3[] }, uReach: { value: FIRE_REACH_M } };
  stats = { triangles: 0, meshes: 0, textureMb: 0, lights: 0, specks: 0, sparks: 0 };

  constructor(config: any, seed: number, maxTextureSize: number) {
    this.config = config; this.seed = seed;
    this.random = new SeededRandom(seed);
    this.hall = readHall();
    if (this.hall.fires.length !== 16 || this.hall.kings.length !== 16) throw new Error(`the heavy test scene needs sixteen fires and sixteen figures from world/layout.json; it found ${this.hall.fires.length} and ${this.hall.kings.length}`);
    this.plan = texturePlan(config, this.hall, maxTextureSize);
    this.root.name = 'heavy-test';
  }

  // ---- building ----------------------------------------------------------------------------------------------

  private own<T extends { dispose(): void }>(d: T): T { this.disposables.push(d); return d; }
  private addPart(id: string, kind: string, ...meshes: THREE.Mesh[]): void {
    for (const m of meshes) { m.userData.real = m.material; m.userData.part = id; }
    this.parts.push({ id, kind, meshes, standin: true });
  }

  setTier(tier: TierName, renderer: THREE.WebGLRenderer): void {
    this.tier = tier;
    const want = TIER_DRAW[tier].assets;
    if (this.assets !== want) this.build(want);
    const d = TIER_DRAW[tier];
    renderer.shadowMap.enabled = d.shadowFires > 0;
    renderer.shadowMap.autoUpdate = false;
    for (const l of this.lights) { l.castShadow = false; l.shadow.mapSize.set(d.shadowMapPx, d.shadowMapPx); if (l.shadow.map) { l.shadow.map.dispose(); (l.shadow as any).map = null; } }
    this.specks.geometry.setDrawRange(0, d.specks);
    this.stats.specks = d.specks;
    // the captures of this tier
    for (const c of [this.hallCapture, ...this.ownCaptures]) if (c) { c.rt.dispose(); if (c.pm) c.pm.dispose(); }
    if (!this.pmrem) this.pmrem = new THREE.PMREMGenerator(renderer);
    const mk = () => { const rt = new THREE.WebGLCubeRenderTarget(d.captureFacePx, { type: THREE.HalfFloatType, generateMipmaps: false }); return { cam: new THREE.CubeCamera(0.05, 80, rt), rt, pm: null as THREE.WebGLRenderTarget | null }; };
    this.hallCapture = mk();
    this.ownCaptures = []; for (let i = 0; i < d.ownCaptures; i++) this.ownCaptures.push(mk());
    this.applyDiagnostic();
  }

  private build(assets: 'small' | 'full'): void {
    for (const d of this.disposables) d.dispose();
    this.disposables = []; this.parts = []; this.lights = []; this.flames = []; this.glows = []; this.markers = []; this.figures = [];
    this.root.clear(); this.fx = new THREE.Group(); this.markerGroup = new THREE.Group(); this.diagMaterials.clear();
    this.assets = assets;
    const hall = this.hall, plan = this.plan, seed = this.seed;
    const div = assets === 'small' ? 2 : 1;
    const midY = (hall.min[1] + hall.max[1]) / 2;
    const relief = this.own(reliefNormalTile(seed, 1024 / div, 7));
    const reliefFor = (rx: number, ry: number) => { const t = relief.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
    let textureBytes = (1024 / div) ** 2 * 4;

    // floor
    const floorTex = this.own(flagstoneTile(seed, plan.floor.sizePx / div));
    floorTex.repeat.set(hall.floor.size[0] / plan.floor.tileM, hall.floor.size[2] / plan.floor.tileM);
    textureBytes += (plan.floor.sizePx / div) ** 2 * 4;
    const floorMat = this.own(new THREE.MeshStandardMaterial({ map: floorTex, normalMap: reliefFor(4, 14), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.82, metalness: 0 }));
    const floor = this.box(hall.floor, floorMat); floor.receiveShadow = true;
    this.addPart('testscene.floor', 'floor', floor);

    // painted side walls, in panels
    const [pw, ph] = plan.wall.sizePx;
    for (const side of [0, 1]) {
      const x = side === 0 ? hall.min[0] : hall.max[0];
      for (let k = 0; k < plan.wall.panelsPerSide; k++) {
        const tex = this.own(paintedPanel(seed, side * 100 + k, pw / div, ph / div));
        textureBytes += (pw / div) * (ph / div) * 4;
        const mat = this.own(new THREE.MeshStandardMaterial({ map: tex, normalMap: reliefFor(3, 3), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.9, metalness: 0 }));
        const geo = this.own(new THREE.PlaneGeometry(plan.wall.panelLengthM, hall.height));
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, midY, hall.max[2] - (k + 0.5) * plan.wall.panelLengthM);
        m.rotation.y = side === 0 ? Math.PI / 2 : -Math.PI / 2;
        m.receiveShadow = true;
        this.root.add(m);
        this.addPart(`testscene.wall.${side === 0 ? 'left' : 'right'}.${k + 1}`, 'wall', m);
      }
    }
    // end walls (the long wall boxes of the layout are the panels above)
    const plaster = this.own(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.52, 0.4, 0.26), normalMap: reliefFor(2, 3), roughness: 0.92, metalness: 0 }));
    hall.walls.filter((w) => w.size[2] < w.size[0]).forEach((w, i) => { const m = this.box(w, plaster); m.receiveShadow = true; this.addPart(`testscene.endwall.${i + 1}`, 'wall', m); });
    // ceiling and beams
    const ceilingMat = this.own(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.03, 0.05, 0.14), roughness: 0.9, metalness: 0 }));
    const beamMat = this.own(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.45, 0.3, 0.12), normalMap: reliefFor(2, 12), roughness: 0.85, metalness: 0 }));
    hall.ceilings.forEach((c, i) => { const m = this.box(c, /beam/i.test(c.name) ? beamMat : ceilingMat); m.receiveShadow = true; this.addPart(`testscene.ceiling.${i + 1}`, 'ceiling', m); });
    // pillars
    const [qw, qh] = plan.pillar.sizePx;
    const pillarTex = this.own(pillarBands(seed, qw / div, qh / div)); pillarTex.repeat.set(2, 1);
    textureBytes += (qw / div) * (qh / div) * 4;
    const pillarMat = this.own(new THREE.MeshStandardMaterial({ map: pillarTex, normalMap: reliefFor(3, 6), normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.7, metalness: 0.15 }));
    const pillarGeo = this.own(new THREE.CylinderGeometry(0.5, 0.5, 1, assets === 'small' ? 20 : 48, 1, true));
    hall.pillars.forEach((p, i) => {
      const m = new THREE.Mesh(pillarGeo, pillarMat); m.position.set(p.centre[0], p.centre[1], p.centre[2]); m.scale.set(p.size[0], p.size[1], p.size[2]);
      m.castShadow = true; m.receiveShadow = true; this.root.add(m); this.addPart(`testscene.pillar.${i + 1}`, 'pillar', m);
    });
    // plinths and torch irons
    const stone = this.own(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.3, 0.25, 0.19), normalMap: reliefFor(1, 1), roughness: 0.88, metalness: 0 }));
    hall.plinths.forEach((p, i) => { const m = this.box(p, stone); m.castShadow = true; m.receiveShadow = true; this.addPart(`testscene.plinth.${i + 1}`, 'plinth', m); });
    const iron = this.own(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.03, 0.03, 0.035), roughness: 0.6, metalness: 0.8 }));
    hall.torchIrons.forEach((p, i) => { const m = this.box(p, iron); this.addPart(`testscene.torchiron.${i + 1}`, 'prop', m); });

    // sixteen gold figures, eight a side
    const seg: [number, number] = assets === 'small' ? [24, 40] : [96, 140];
    const bodyGeo = this.own(figureGeometry(seg[0], seg[1]));
    const armGeo = this.own(new THREE.CapsuleGeometry(0.1, 0.62, assets === 'small' ? 4 : 10, assets === 'small' ? 10 : 28));
    const figs = this.random.fresh('testscene.figures');
    hall.kings.forEach((k, i) => {
      const mat = this.own(new THREE.MeshStandardMaterial({ color: new THREE.Color(1.0, 0.766, 0.336), metalness: 1, roughness: 0.26 + figs.next() * 0.1, normalMap: reliefFor(3, 8), normalScale: new THREE.Vector2(0.3, 0.3) }));
      const group = new THREE.Group();
      const sx = k.size[0], sy = k.size[1] * (0.96 + figs.next() * 0.04), sz = k.size[2];
      const body = new THREE.Mesh(bodyGeo, mat); body.scale.set(sx, sy, sz);
      const armL = new THREE.Mesh(armGeo, mat), armR = new THREE.Mesh(armGeo, mat);
      armL.scale.set(sx, sy / 3.5 * 1.6, sz * 0.8); armR.scale.copy(armL.scale);
      armL.position.set(0, sy * 0.61, sz * 0.4); armR.position.set(0, sy * 0.61, -sz * 0.4);
      group.add(body, armL, armR);
      group.position.set(k.centre[0], k.centre[1] - k.size[1] / 2, k.centre[2]);
      for (const m of [body, armL, armR]) { m.castShadow = true; m.receiveShadow = true; }
      this.root.add(group);
      this.addPart(`testscene.figure.${i + 1}`, 'figure', body, armL, armR);
      this.figures.push({ group, material: mat, centre: new THREE.Vector3(k.centre[0], k.centre[1], k.centre[2]), index: i });
    });

    // sixteen live fires
    const flameTex = this.own(softSpot(128 / div, true)), spotTex = this.own(softSpot(128 / div, false));
    this.firesUniforms.uFirePos.value = []; this.firesUniforms.uFireHue.value = [];
    const markerGeo = this.own(new THREE.SphereGeometry(0.12, 12, 8));
    hall.fires.forEach((f, i) => {
      const light = new THREE.PointLight(new THREE.Color(1.0, 0.58, 0.24), 0, FIRE_REACH_M, 2);
      light.position.set(f.p[0], f.p[1] + 0.12, f.p[2]);
      light.shadow.bias = -0.004; light.shadow.camera.near = 0.08; light.shadow.camera.far = FIRE_REACH_M;
      this.root.add(light); this.lights.push(light);
      const layers: THREE.Sprite[] = [];
      const cols: [number, number, number][] = [[2.2, 0.55, 0.08], [3.0, 1.5, 0.3], [3.2, 2.8, 1.6]];
      cols.forEach((c) => {
        const sm = this.own(new THREE.SpriteMaterial({ map: flameTex, color: new THREE.Color(c[0], c[1], c[2]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        const s = new THREE.Sprite(sm); s.visible = false; this.fx.add(s); layers.push(s);
      });
      this.flames.push(layers);
      const gm = this.own(new THREE.SpriteMaterial({ map: spotTex, color: new THREE.Color(1.0, 0.55, 0.22), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      const glow = new THREE.Sprite(gm); glow.position.set(f.p[0], f.p[1] + 0.2, f.p[2]); glow.scale.set(5.5, 5.5, 1); glow.visible = false; this.fx.add(glow); this.glows.push(glow);
      this.firesUniforms.uFirePos.value.push(light.position.clone());
      const h = i / hall.fires.length;
      this.firesUniforms.uFireHue.value.push(new THREE.Vector3(0.5 + 0.5 * Math.cos(6.2832 * h), 0.5 + 0.5 * Math.cos(6.2832 * (h + 0.33)), 0.5 + 0.5 * Math.cos(6.2832 * (h + 0.67))));
      const marker = new THREE.Mesh(markerGeo, this.own(new THREE.MeshBasicMaterial({ color: 0x223344 })));
      marker.position.copy(light.position); this.markerGroup.add(marker); this.markers.push(marker);
    });

    // sparks: a function of the tick and the seed
    const sparkGeo = this.own(new THREE.BufferGeometry());
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * SPARKS_PER_FIRE * 3), 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(16 * SPARKS_PER_FIRE * 3), 3));
    this.sparks = new THREE.Points(sparkGeo, this.own(new THREE.PointsMaterial({ size: 0.022, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
    this.sparks.frustumCulled = false; this.fx.add(this.sparks);
    // dust specks in the fans of light: a function of the tick and the seed
    const speckGeo = this.own(new THREE.BufferGeometry());
    speckGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_SPECKS * 3), 3));
    speckGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_SPECKS * 3), 3));
    this.speckBase = new Float32Array(MAX_SPECKS * 6);
    const dust = this.random.fresh('testscene.dust');
    for (let i = 0; i < MAX_SPECKS; i++) {
      this.speckBase[i * 6] = dust.range(hall.min[0], hall.max[0]); this.speckBase[i * 6 + 1] = dust.range(hall.min[1], hall.max[1]); this.speckBase[i * 6 + 2] = dust.range(hall.min[2], hall.max[2]);
      this.speckBase[i * 6 + 3] = dust.range(-0.02, 0.02); this.speckBase[i * 6 + 4] = dust.range(-0.012, 0.004); this.speckBase[i * 6 + 5] = dust.range(-0.02, 0.02);
    }
    this.specks = new THREE.Points(speckGeo, this.own(new THREE.PointsMaterial({ size: 0.014, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
    this.specks.frustumCulled = false; this.fx.add(this.specks);
    this.root.add(this.fx); this.markerGroup.visible = false; this.root.add(this.markerGroup);

    // what it weighs
    let tris = 0, meshes = 0;
    this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; const g = m.geometry; tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3; } });
    this.stats = { triangles: Math.round(tris), meshes, textureMb: Math.round(((textureBytes * 4) / 3 / 2 ** 20) * 10) / 10, lights: this.lights.length, specks: 0, sparks: 16 * SPARKS_PER_FIRE };
  }

  private box(s: Solid, material: THREE.Material): THREE.Mesh {
    const geo = this.own(new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]));
    const m = new THREE.Mesh(geo, material);
    m.position.set(s.centre[0], s.centre[1], s.centre[2]);
    this.root.add(m);
    return m;
  }

  // ---- what moves: functions of the tick and the seed ---------------------------------------------------------

  /** How bright fire i burns at a time (in ticks): 0 while unlit, a short catch, then a flicker. */
  fireLevel(i: number, time: number, litAt: number): number {
    if (litAt < 0 && litAt > -1000) return 0;
    const hz = this.config.clock.tickHz;
    const since = (time - litAt) / hz;
    if (since <= 0) return 0;
    const c = Math.min(1, since / CATCH_SECONDS); const caught = c * c * (3 - 2 * c);
    const sec = time / hz;
    const s = hashString('testscene.flicker');
    const flick = 1 + 0.16 * smoothNoise(this.seed, s, i, sec * 9) + 0.08 * smoothNoise(this.seed, s, i + 64, sec * 23);
    return caught * flick;
  }

  /** Sets everything that moves for a time, in ticks (a fraction of a tick falls inside the open shutter). Call placeCamera first: the dust is weighed from the eye. */
  applyTime(time: number, fires: readonly number[]): void {
    const hz = this.config.clock.tickHz; const sec = time / hz;
    const sFlame = hashString('testscene.flame');
    for (let i = 0; i < this.lights.length; i++) {
      const level = this.fireLevel(i, time, fires[i]);
      this.levels[i] = level;
      const light = this.lights[i];
      light.intensity = FIRE_CANDELA * level;
      const on = level > 0.001;
      const p = this.hall.fires[i].p;
      for (let k = 0; k < 3; k++) {
        const s = this.flames[i][k]; s.visible = on;
        if (!on) continue;
        const wob = smoothNoise(this.seed, sFlame, i * 4 + k, sec * (7 + k * 4));
        const tall = (0.5 - k * 0.12) * (0.75 + 0.35 * level) * (1 + 0.18 * wob);
        s.scale.set(0.24 - k * 0.05, tall, 1);
        s.position.set(p[0] + 0.02 * smoothNoise(this.seed, sFlame, i * 4 + k + 200, sec * 5), p[1] + 0.12 + tall * 0.42, p[2] + 0.02 * smoothNoise(this.seed, sFlame, i * 4 + k + 400, sec * 5));
      }
      const glow = this.glows[i]; glow.visible = on; (glow.material as THREE.SpriteMaterial).opacity = 0.05 * level;
      const marker = this.markers[i]; if (marker) (marker.material as THREE.MeshBasicMaterial).color.setHex(on ? 0xffee88 : 0x223344);
    }
    this.firesUniforms.uFireLevel.value.set(this.levels);
    // sparks
    const sp = this.sparks.geometry.attributes.position as THREE.BufferAttribute, sc = this.sparks.geometry.attributes.color as THREE.BufferAttribute;
    const sSpark = hashString('testscene.sparks');
    for (let i = 0; i < 16; i++) {
      const p = this.hall.fires[i].p; const level = this.levels[i];
      for (let k = 0; k < SPARKS_PER_FIRE; k++) {
        const n = i * SPARKS_PER_FIRE + k;
        const period = 0.9 + 1.6 * toUnit(hashInts(this.seed, sSpark, n, 1));
        const phase = toUnit(hashInts(this.seed, sSpark, n, 2));
        const cyc = sec / period + phase; const life = Math.floor(cyc); const age = cyc - life;
        const vx = (toUnit(hashInts(this.seed, sSpark, n, life, 3)) - 0.5) * 0.5, vz = (toUnit(hashInts(this.seed, sSpark, n, life, 4)) - 0.5) * 0.5, vy = 0.7 + 0.8 * toUnit(hashInts(this.seed, sSpark, n, life, 5));
        const t = age * period;
        sp.setXYZ(n, p[0] + vx * t, p[1] + 0.25 + vy * t - 0.35 * t * t, p[2] + vz * t);
        const b = level > 0.001 ? (1 - age) * (1 - age) * 3 * level : 0;
        sc.setXYZ(n, b, b * 0.5, b * 0.12);
      }
    }
    sp.needsUpdate = true; sc.needsUpdate = true;
    // dust specks: each drifts on its own line through the hall and is lit by the fires it is near
    const count = TIER_DRAW[this.tier].specks;
    const dp = this.specks.geometry.attributes.position as THREE.BufferAttribute, dc = this.specks.geometry.attributes.color as THREE.BufferAttribute;
    const pa = dp.array as Float32Array, ca = dc.array as Float32Array;
    const h = this.hall; const wx = h.max[0] - h.min[0], wy = h.max[1] - h.min[1], wz = h.max[2] - h.min[2];
    const reach = 3.6, reach2 = reach * reach;
    for (let i = 0; i < count; i++) {
      const o = i * 6;
      let x = this.speckBase[o] + this.speckBase[o + 3] * sec - h.min[0]; x = x - Math.floor(x / wx) * wx + h.min[0];
      let y = this.speckBase[o + 1] + this.speckBase[o + 4] * sec - h.min[1]; y = y - Math.floor(y / wy) * wy + h.min[1];
      let z = this.speckBase[o + 2] + this.speckBase[o + 5] * sec - h.min[2]; z = z - Math.floor(z / wz) * wz + h.min[2];
      let lit = 0;
      for (let f = 0; f < 16; f++) {
        const lv = this.levels[f]; if (lv <= 0.001) continue;
        const q = this.hall.fires[f].p; const dx = x - q[0], dy = y - q[1], dz = z - q[2]; const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < reach2) { const a = 1 - d2 / reach2; lit += lv * a * a; }
      }
      // a speck far off covers less than a pixel: its light falls with the square of its distance from the eye
      const ex = x - this.eye.x, ey = y - this.eye.y, ez = z - this.eye.z; const far2 = ex * ex + ey * ey + ez * ez;
      lit *= far2 > 16 ? 16 / far2 : 1;
      pa[i * 3] = x; pa[i * 3 + 1] = y; pa[i * 3 + 2] = z;
      ca[i * 3] = lit * 1.2; ca[i * 3 + 1] = lit * 0.8; ca[i * 3 + 2] = lit * 0.42;
    }
    dp.needsUpdate = true; dc.needsUpdate = true;
  }

  /**
   * Once a frame, before its samples: which fires throw shadows, and the gold's reflections of the room as it is lit
   * at this tick. rough: one capture of the room for the zone. preview and film: each figure near the view also
   * reflects a capture taken where it stands. Nothing is kept from an earlier frame.
   */
  prepareFrame(renderer: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.Vector3): void {
    const d = TIER_DRAW[this.tier];
    const plain = this.diagnostic === null || this.diagnostic === 'light';
    // shadows: the lit fires nearest the eye (ties by index); the count is the same in every frame
    const order = this.lights.map((l, i) => ({ i, lit: this.levels[i] > 0.001 ? 0 : 1, d: l.position.distanceToSquared(eye) })).sort((a, b) => a.lit - b.lit || a.d - b.d || a.i - b.i);
    this.lights.forEach((l) => { l.castShadow = false; });
    for (let k = 0; k < d.shadowFires; k++) this.lights[order[k].i].castShadow = true;
    renderer.shadowMap.needsUpdate = d.shadowFires > 0;
    if (!plain || this.diagnostic === 'light') return;
    // reflections
    const pm = this.pmrem!;
    const savedFx = this.specks.visible; this.specks.visible = false;
    for (const f of this.figures) f.material.envMap = null;
    const hc = this.hallCapture!;
    hc.cam.position.set(0, this.hall.floorY + this.config.walk.eyeHeightM, (this.hall.min[2] + this.hall.max[2]) / 2);
    hc.cam.update(renderer, scene);
    hc.pm = pm.fromCubemap(hc.rt.texture, hc.pm);
    for (const f of this.figures) f.material.envMap = hc.pm.texture;
    const near = this.figures.map((f) => ({ f, d: f.centre.distanceToSquared(eye) })).sort((a, b) => a.d - b.d || a.f.index - b.f.index).slice(0, d.ownCaptures);
    near.forEach(({ f }, k) => {
      const c = this.ownCaptures[k];
      c.cam.position.copy(f.centre);
      f.group.visible = false;
      c.cam.update(renderer, scene);
      f.group.visible = true;
      c.pm = pm.fromCubemap(c.rt.texture, c.pm);
    });
    near.forEach(({ f }, k) => { f.material.envMap = this.ownCaptures[k].pm!.texture; });
    this.specks.visible = savedFx;
  }

  /** The eye of a moment of a take: the walker's eyes. */
  placeCamera(camera: THREE.PerspectiveCamera, m: Moment): void {
    camera.position.set(m.x, m.floorY + this.config.walk.eyeHeightM, m.z);
    camera.rotation.set(m.pitch, m.yaw, 0, 'YXZ');
    camera.updateMatrixWorld(true);
    this.eye.copy(camera.position);
  }

  // ---- diagnostic views: drawn by code from the scene, never across a picture ---------------------------------

  setDiagnostic(name: string | null): { name: string | null; built: boolean; message: string } {
    if (name === null || name === '' || name === 'none') { this.diagnostic = null; this.applyDiagnostic(); return { name: null, built: true, message: 'no diagnostic view: the clean picture' }; }
    if (!(DIAGNOSTICS as readonly string[]).includes(name)) return { name: this.diagnostic, built: false, message: `"${name}" is not a diagnostic view. The names are fixed: ${DIAGNOSTICS.join(', ')}` };
    if (!DIAGNOSTICS_BUILT.includes(name)) return { name: this.diagnostic, built: false, message: `the diagnostic view "${name}" is registered and not built yet (Phase 0 builds ${DIAGNOSTICS_BUILT.join(', ')}); the view was left as it was` };
    this.diagnostic = name; this.applyDiagnostic();
    return { name, built: true, message: `diagnostic view "${name}"` };
  }
  get diagnosticName(): string | null { return this.diagnostic; }
  /** Whether the grade's tone curve applies: yes for the clean picture and for `light`, no for the flat views. */
  get graded(): boolean { return this.diagnostic === null || this.diagnostic === 'light'; }

  private diag(key: string, make: () => THREE.Material): THREE.Material {
    let m = this.diagMaterials.get(key);
    if (!m) { m = this.own(make()); this.diagMaterials.set(key, m); }
    return m;
  }
  private applyDiagnostic(): void {
    const name = this.diagnostic;
    this.fx.visible = name === null;
    this.markerGroup.visible = name === 'fires';
    const worldVert = `varying vec3 vWorld; varying vec3 vNormalW; varying vec3 vViewPos;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vec4 v = viewMatrix * w; vViewPos = v.xyz;
        vNormalW = normalize((vec4(normalMatrix * normal, 0.0) * viewMatrix).xyz); gl_Position = projectionMatrix * v; }`;
    for (const part of this.parts) {
      for (const mesh of part.meshes) {
        const real = mesh.userData.real as THREE.MeshStandardMaterial;
        let m: THREE.Material = real;
        if (name === 'ids') {
          const h = hashInts(hashString(part.id), 77);
          m = this.diag(`ids:${part.id}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(((h & 255) + 40) / 295, (((h >>> 8) & 255) + 40) / 295, (((h >>> 16) & 255) + 40) / 295, THREE.SRGBColorSpace) }));
        } else if (name === 'albedo') {
          m = this.diag(`albedo:${real.uuid}`, () => new THREE.MeshBasicMaterial({ map: real.map ?? null, color: real.color.clone() }));
        } else if (name === 'normals') {
          m = this.diag('normals', () => new THREE.ShaderMaterial({ vertexShader: worldVert, fragmentShader: `varying vec3 vNormalW; void main() { vec3 n = normalize(vNormalW) * 0.5 + 0.5; gl_FragColor = vec4(pow(n, vec3(2.2)), 1.0); }`, side: THREE.DoubleSide }));
        } else if (name === 'depth') {
          m = this.diag('depth', () => new THREE.ShaderMaterial({ uniforms: { uFar: { value: this.hall.length } }, vertexShader: worldVert, fragmentShader: `uniform float uFar; varying vec3 vViewPos; void main() { float g = 1.0 - clamp(length(vViewPos) / uFar, 0.0, 1.0); gl_FragColor = vec4(vec3(g * g), 1.0); }`, side: THREE.DoubleSide }));
        } else if (name === 'light') {
          m = this.diag('light', () => new THREE.MeshStandardMaterial({ color: new THREE.Color(0.8, 0.8, 0.8), roughness: 1, metalness: 0 }));
        } else if (name === 'fires') {
          m = this.diag('fires', () => new THREE.ShaderMaterial({ uniforms: this.firesUniforms, vertexShader: worldVert, side: THREE.DoubleSide, fragmentShader: `
            uniform vec3 uFirePos[16]; uniform float uFireLevel[16]; uniform vec3 uFireHue[16]; uniform float uReach; varying vec3 vWorld;
            void main() { vec3 c = vec3(0.004);
              for (int i = 0; i < 16; i++) { float d = distance(vWorld, uFirePos[i]); float lit = step(0.001, uFireLevel[i]);
                float inside = 1.0 - smoothstep(uReach * 0.985, uReach, d);
                c += lit * inside * (0.03 + 0.9 / (1.0 + d * d)) * uFireHue[i];
                c += lit * (smoothstep(uReach * 0.97, uReach * 0.985, d) - smoothstep(uReach * 0.985, uReach, d)) * uFireHue[i] * 0.5; }
              gl_FragColor = vec4(c, 1.0); }` }));
        } else if (name === 'standins') {
          const key = part.standin ? 'standin:yes' : 'standin:no';
          m = this.diag(key, () => new THREE.ShaderMaterial({ uniforms: { uColor: { value: part.standin ? new THREE.Vector3(1.0, 0.0, 0.55) : new THREE.Vector3(0.05, 0.05, 0.05) } }, vertexShader: worldVert, side: THREE.DoubleSide, fragmentShader: `
            uniform vec3 uColor; varying vec3 vNormalW; varying vec3 vWorld;
            void main() { float k = 0.55 + 0.45 * abs(dot(normalize(vNormalW), normalize(cameraPosition - vWorld))); gl_FragColor = vec4(uColor * k, 1.0); }` }));
        }
        mesh.material = m;
      }
    }
  }

  standins(): string[] { return this.parts.filter((p) => p.standin).map((p) => p.id); }
  describe() {
    return {
      id: this.id, nothingShips: true,
      hall: { from: 'world/layout.json, area ' + this.hall.areaId + ' (' + this.hall.name + ')', widthM: this.hall.width, heightM: this.hall.height, lengthM: this.hall.length },
      figures: this.hall.kings.length, fires: this.hall.fires.length, fireReachM: FIRE_REACH_M,
      tiers: TIER_DRAW, stats: this.stats, textures: this.plan,
      lightGroups: { live: ['fires'], baked: [], note: 'the test scene bakes nothing: its sixteen fires are live lights' },
    };
  }
}

/** A standing figure as a turned shape: a plain test piece, one unit tall, one unit wide and deep. */
function figureGeometry(radial: number, rings: number): THREE.BufferGeometry {
  const profile: [number, number][] = [[0, 0.0], [0.42, 0.0], [0.44, 0.03], [0.36, 0.06], [0.3, 0.2], [0.33, 0.3], [0.44, 0.44], [0.31, 0.54], [0.42, 0.66], [0.5, 0.75], [0.2, 0.8], [0.27, 0.85], [0.29, 0.89], [0.24, 0.93], [0.3, 0.95], [0.2, 1.0], [0, 1.0]];
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(rings).map((p) => new THREE.Vector2(Math.max(0, p.x), Math.min(1, Math.max(0, p.y))));
  return new THREE.LatheGeometry(pts, radial);
}
