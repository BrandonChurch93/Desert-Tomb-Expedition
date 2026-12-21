// The made shapes of a wall torch's fire (parts row gallery.wall-torches-in-holders): the flame's five shells, the
// smoke's and the hot air's columns, the soot's arc on the pillar and the glow's ball, as they lie on disk in one
// model (public/assets/gallery/air/torch_fire_shapes.glb, pipeline/blender/gallery_hall/make_torch_fire_shapes.py),
// held to the shapes the page once wrote and to what is written beside the fire's programs
// (GALLERY_TORCH_FIRE_SHAPES in fire/torchFire.ts). The page has no shape of its own: with no model, no fire.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import { GALLERY_TORCH_FAN } from './fire/litAir';
import {
  GALLERY_TORCH_FIRE_SHAPES,
  GALLERY_TORCH_SPARK_CARDS,
  createGalleryTorchFires,
  hangGalleryTorchFireShapes,
  hangGalleryTorchSparkCards,
  readGalleryTorchFireShapes,
  readGalleryTorchSparkCards,
  type GalleryTorchFireShapeName,
} from './fire/torchFire';
import { readGalleryAirMade } from './polish';
import { GALLERY_TORCHES } from './spec';

const ROOT = resolve(__dirname, '../../..');
const PUBLIC = resolve(ROOT, 'public');
const ROW = 'gallery.wall-torches-in-holders';
const S = GALLERY_TORCH_FIRE_SHAPES;
const NAMES = Object.keys(S.shapes) as GalleryTorchFireShapeName[];
// the table's path is written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

async function modelOnDisk(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(file))).buffer, '')).scene;
}
/** A map as the page holds it once it is loaded: an image with a size. */
function loaded(width = 64, height = 64): THREE.Texture {
  const map = new THREE.Texture();
  (map as { image: unknown }).image = { width, height };
  return map;
}
const readMade = (): ReturnType<typeof readGalleryAirMade> =>
  readGalleryAirMade({
    model: modelOnDisk,
    map: async (file) =>
      file === GALLERY_TORCH_FAN.map ? loaded(GALLERY_TORCH_FAN.width, GALLERY_TORCH_FAN.height) : new THREE.Texture(),
  });
/** Every mesh of a rig that takes a made shape, in the order the rig hangs them. */
function shapedOf(group: THREE.Object3D): THREE.Mesh[] {
  const found: THREE.Mesh[] = [];
  group.traverse((child) => {
    if (child instanceof THREE.Mesh && (NAMES as string[]).includes(child.name)) found.push(child);
  });
  return found;
}

type TorchRigMode = 'unbatched' | 'instanced';

/** Expected world-space anchor in the rig for a given torch and fire shape kind. */
function expectedAnchorFor(
  torch: (typeof GALLERY_TORCHES)[number],
  name: GalleryTorchFireShapeName,
): { pos: [number, number, number]; tol: number } {
  const inwardSign = torch.side === 'left' ? 1 : -1;
  const cupX = torch.firePoint[0] - inwardSign * 0.008;
  const cupY = torch.firePoint[1] - 0.11;
  const cupZ = torch.firePoint[2];
  if (name === 'gallery_torch_soot_arc') {
    const pillarCenterX = torch.side === 'left' ? -3.95 : 3.95;
    return { pos: [pillarCenterX, torch.firePoint[1] - 0.12, torch.firePoint[2]], tol: 1e-3 };
  }
  if (name === 'gallery_torch_glow_ball') return { pos: [cupX, cupY + 0.34, cupZ], tol: 1e-3 };
  if (name === 'gallery_torch_smoke') return { pos: [cupX, cupY + 0.55, cupZ], tol: 1e-3 };
  if (name === 'gallery_torch_haze') return { pos: [cupX, cupY + 0.48, cupZ], tol: 1e-3 };
  // Five flame shells sit inside the torch cup with small per-layer offsets (<= 0.055 m from cup center)
  return { pos: [cupX, cupY, cupZ], tol: 0.06 };
}

/** Non-instanced vertex attributes on a geometry; instanced rigs may additionally attach InstancedBufferAttributes. */
function vertexAttributeNames(geometry: THREE.BufferGeometry, allowInstanced: boolean): string[] {
  const vertexNames: string[] = [];
  for (const [key, attr] of Object.entries(geometry.attributes)) {
    if (allowInstanced && attr instanceof THREE.InstancedBufferAttribute) continue;
    vertexNames.push(key);
  }
  return vertexNames.sort();
}

/**
 * Classifies a rig as either today's unbatched layout (16 separate Mesh per fire kind = 144 meshes)
 * or the Ruling 538gn batched layout (1 InstancedMesh per fire kind with 16 instances each = 9 meshes).
 */
function classifyRigMode(meshes: THREE.Mesh[]): TorchRigMode {
  const instancedFlags = meshes.map((m) => m instanceof THREE.InstancedMesh);
  const allInstanced = instancedFlags.every(Boolean);
  const noneInstanced = instancedFlags.every((f) => !f);
  if (!allInstanced && !noneInstanced) {
    throw new Error('Torch fire rig mixes instanced and non-instanced fire meshes');
  }
  if (allInstanced) {
    if (meshes.length !== NAMES.length) {
      throw new Error(`Expected ${NAMES.length} instanced fire meshes, got ${meshes.length}`);
    }
    for (const name of NAMES) {
      const ofKind = meshes.filter((m) => m.name === name);
      if (ofKind.length !== 1) {
        throw new Error(`Expected 1 InstancedMesh for ${name}, got ${ofKind.length}`);
      }
      const inst = ofKind[0] as THREE.InstancedMesh;
      if (inst.instanceMatrix.count !== GALLERY_TORCHES.length) {
        throw new Error(
          `Expected ${GALLERY_TORCHES.length} instance slots (instanceMatrix.count) for ${name}, got ${inst.instanceMatrix.count}`,
        );
      }
      if (inst.count < 0 || inst.count > GALLERY_TORCHES.length) {
        throw new Error(`Expected 0..${GALLERY_TORCHES.length} active count for ${name}, got ${inst.count}`);
      }
    }
    return 'instanced';
  }
  if (meshes.length !== GALLERY_TORCHES.length * NAMES.length) {
    throw new Error(`Expected ${GALLERY_TORCHES.length * NAMES.length} unbatched fire meshes, got ${meshes.length}`);
  }
  for (const name of NAMES) {
    const ofKind = meshes.filter((m) => m.name === name);
    if (ofKind.length !== GALLERY_TORCHES.length) {
      throw new Error(`Expected ${GALLERY_TORCHES.length} meshes for ${name}, got ${ofKind.length}`);
    }
  }
  return 'unbatched';
}

/**
 * Ruling 538gn gate helper: accepts EITHER the 16x9 unbatched rig OR the 9x16 instanced rig and proves:
 *  (1) each fire kind uses the made geometry from torch_fire_shapes.glb (never a code-made shape),
 *  (2) one instance per torch, placed 1-to-1 on its own torch,
 *  (3) nothing else in the rig is a mesh except gallery_torch_sparks.
 */
function assertRigUsesMadeFireShapes(
  group: THREE.Object3D,
  made: Record<GalleryTorchFireShapeName, THREE.BufferGeometry>,
): TorchRigMode {
  const meshes = shapedOf(group);
  const mode = classifyRigMode(meshes);
  const allowInstanced = mode === 'instanced';

  for (const mesh of meshes) {
    const name = mesh.name as GalleryTorchFireShapeName;
    const expected = made[name];
    if (mesh.geometry.type !== 'BufferGeometry') {
      throw new Error(`${name}: expected BufferGeometry, got ${mesh.geometry.type}`);
    }
    const vertAttrs = vertexAttributeNames(mesh.geometry, allowInstanced);
    if (vertAttrs.join(',') !== 'normal,position,uv') {
      throw new Error(`${name}: unexpected vertex attributes [${vertAttrs.join(', ')}]`);
    }
    for (const attr of ['position', 'normal', 'uv'] as const) {
      if (mesh.geometry.getAttribute(attr) !== expected.getAttribute(attr)) {
        throw new Error(`${name}: attribute "${attr}" does not come from made torch_fire_shapes.glb`);
      }
    }
    if (mesh.geometry.index !== expected.index) {
      throw new Error(`${name}: index buffer does not come from made torch_fire_shapes.glb`);
    }
  }

  // Nothing else in the rig is a mesh except gallery_torch_sparks
  const others: THREE.Mesh[] = [];
  group.traverse((child) => {
    if (child instanceof THREE.Mesh && !meshes.includes(child)) others.push(child);
  });
  if (others.length !== 1 || others[0].name !== 'gallery_torch_sparks') {
    throw new Error(
      `Expected only gallery_torch_sparks beside the 9 fire kinds, got [${others.map((m) => m.name).join(', ')}]`,
    );
  }

  // One instance per torch, placed 1-to-1 on its own torch
  group.updateMatrixWorld(true);
  const instMat = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();

  for (const name of NAMES) {
    const ofKind = meshes.filter((m) => m.name === name);
    const placements: Array<{ pos: THREE.Vector3; scl: THREE.Vector3 }> = [];
    if (mode === 'instanced') {
      const inst = ofKind[0] as THREE.InstancedMesh;
      for (let i = 0; i < inst.instanceMatrix.count; i++) {
        inst.getMatrixAt(i, instMat);
        worldMat.multiplyMatrices(inst.matrixWorld, instMat);
        worldMat.decompose(pos, quat, scl);
        placements.push({ pos: pos.clone(), scl: scl.clone() });
      }
    } else {
      for (const m of ofKind) {
        m.matrixWorld.decompose(pos, quat, scl);
        placements.push({ pos: pos.clone(), scl: scl.clone() });
      }
    }
    if (placements.length !== GALLERY_TORCHES.length) {
      throw new Error(`${name}: expected ${GALLERY_TORCHES.length} placements, got ${placements.length}`);
    }
    const matched = new Set<number>();
    for (let ti = 0; ti < GALLERY_TORCHES.length; ti++) {
      const target = expectedAnchorFor(GALLERY_TORCHES[ti], name);
      const foundIdx = placements.findIndex(
        (p, pi) =>
          !matched.has(pi) &&
          Math.hypot(p.pos.x - target.pos[0], p.pos.y - target.pos[1], p.pos.z - target.pos[2]) <= target.tol,
      );
      if (foundIdx === -1) {
        throw new Error(`${name}: no instance placed on torch ${ti} (${GALLERY_TORCHES[ti].side}_${GALLERY_TORCHES[ti].pillarNumber})`);
      }
      matched.add(foundIdx);
      if (name === 'gallery_torch_glow_ball') {
        const s = placements[foundIdx].scl;
        if (Math.abs(s.x - 1) > 1e-3 || Math.abs(s.y - 1.32) > 1e-3 || Math.abs(s.z - 1) > 1e-3) {
          throw new Error(`${name}: torch ${ti} glow scale [${s.toArray().join(', ')}] != [1, 1.32, 1]`);
        }
      }
    }
  }

  return mode;
}

// The shapes as the page once wrote them (src/world/gallery/fire/torchFire.ts as it stood at
// f96a5048c1c5d3eab5c09464b0423a1f829805e9), with three's own makers.
function pageFlame(maxRadius: number, height: number, radialSegs: number, heightSegs: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.0015, 0.002, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, (y + height * 0.5) / height));
    const ang = Math.atan2(z, x);
    const profile = Math.pow(Math.sin(Math.pow(hNorm, 0.56) * Math.PI), 0.78) * (1.0 - 0.44 * hNorm);
    const lobe = 1.0 + 0.26 * Math.cos(ang * 3.0 + hNorm * 3.2) * Math.sin(hNorm * Math.PI);
    const r = maxRadius * profile * lobe;
    pos.setXYZ(i, r * Math.cos(ang), hNorm * height, r * Math.sin(ang));
  }
  geo.computeVertexNormals();
  return geo;
}
function pageColumn(baseRadius: number, topRadius: number, height: number, radialSegs: number, heightSegs: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topRadius, baseRadius, height, radialSegs, heightSegs, true);
  geo.translate(0, height * 0.5, 0);
  return geo;
}
function pageSootArc(radius: number, height: number, arcRad: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 14, 12, true, -arcRad * 0.5, arcRad);
  geo.translate(0, height * 0.5, 0);
  return geo;
}
/** The shape without the points no triangle uses (three's ball carries one at each pole), the rest in their order. */
function withoutUnusedPoints(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const index = Array.from(geo.index!.array);
  const used = [...new Set(index)].sort((a, b) => a - b);
  const at = new Map(used.map((point, k) => [point, k]));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const from = geo.getAttribute(name);
    const kept = new Float32Array(used.length * from.itemSize);
    used.forEach((point, k) => {
      for (let axis = 0; axis < from.itemSize; axis++) kept[k * from.itemSize + axis] = from.array[point * from.itemSize + axis];
    });
    out.setAttribute(name, new THREE.BufferAttribute(kept, from.itemSize));
  }
  out.setIndex(index.map((point) => at.get(point)!));
  expect(geo.attributes.position.count - used.length).toBe(2);
  geo.dispose();
  return out;
}
const PAGE: Record<GalleryTorchFireShapeName, () => THREE.BufferGeometry> = {
  gallery_torch_flame_outer: () => pageFlame(0.148, 0.96, 22, 22),
  gallery_torch_flame_mid: () => pageFlame(0.132, 0.84, 20, 20),
  gallery_torch_flame_lick: () => pageFlame(0.098, 1.04, 18, 18),
  gallery_torch_flame_lick2: () => pageFlame(0.09, 0.92, 18, 16),
  gallery_torch_flame_core: () => pageFlame(0.138, 0.78, 20, 18),
  gallery_torch_smoke: () => pageColumn(0.042, 0.175, 1.35, 14, 18),
  gallery_torch_haze: () => pageColumn(0.105, 0.215, 0.85, 14, 14),
  gallery_torch_soot_arc: () => pageSootArc(0.456, 1.38, 1.02),
  gallery_torch_glow_ball: () => new THREE.SphereGeometry(0.56, 16, 12),
};
const isFlame = (name: string): boolean => name.startsWith('gallery_torch_flame_');

describe('gallery torch fire shapes (made model)', () => {
  it('lie in the air folder, are listed with their row, and are nine small meshes with no material', async () => {
    expect(NAMES).toEqual([
      'gallery_torch_flame_outer',
      'gallery_torch_flame_mid',
      'gallery_torch_flame_lick',
      'gallery_torch_flame_lick2',
      'gallery_torch_flame_core',
      'gallery_torch_smoke',
      'gallery_torch_haze',
      'gallery_torch_soot_arc',
      'gallery_torch_glow_ball',
    ]);
    expect(S.glb).toBe('../air/torch_fire_shapes.glb');
    expect(existsSync(onDisk(S.glb))).toBe(true);
    expect(GALLERY_BUILT_ASSETS[ROW]).toContain('/assets/gallery/air/torch_fire_shapes.glb');
    expect(statSync(onDisk(S.glb)).size).toBeLessThanOrEqual(160_000);
    const meshes: THREE.Mesh[] = [];
    (await modelOnDisk(S.glb)).traverse((child) => {
      if (child instanceof THREE.Mesh) meshes.push(child);
    });
    expect(meshes.map((mesh) => mesh.name).sort()).toEqual([...NAMES].sort());
    const file = readFileSync(onDisk(S.glb));
    const written = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) as Record<string, unknown[]>;
    expect(written.materials ?? []).toHaveLength(0);
    expect(written.images ?? []).toHaveLength(0);
    expect(written.meshes).toHaveLength(NAMES.length);
    // the script that makes it is kept, and the file is the one it wrote
    expect(existsSync(resolve(ROOT, 'pipeline/blender/gallery_hall/make_torch_fire_shapes.py'))).toBe(true);
    expect(createHash('sha256').update(file).digest('hex')).toBe('5649f003c19b5906be30a7e99cc7e1c6a00f23673147e4f642caea18992d8697');
  });

  it('are the shapes the page once wrote, point for point and triangle for triangle', async () => {
    const made = readGalleryTorchFireShapes(await modelOnDisk(S.glb));
    for (const name of NAMES) {
      // (the page's ball carried a point at each pole that no triangle used)
      const page = name === 'gallery_torch_glow_ball' ? withoutUnusedPoints(PAGE[name]()) : PAGE[name]();
      const shape = made[name];
      const [points, triangles] = S.shapes[name];
      expect(shape.type).toBe('BufferGeometry');
      expect(shape.attributes.position.count, name).toBe(points);
      expect(shape.index!.count, name).toBe(triangles * 3);
      // a flame shell of the page's had two flat end caps after its side; everything else is the page's whole shape
      if (isFlame(name)) {
        expect(page.groups).toHaveLength(3);
        expect(page.groups[0]).toMatchObject({ start: 0, count: triangles * 3 });
        expect(page.attributes.position.count).toBeGreaterThan(points);
      } else {
        expect(page.attributes.position.count, name).toBe(points);
        expect(page.index!.count, name).toBe(triangles * 3);
      }
      let [farthest, uvOff, facingOff] = [0, 0, 0];
      for (let i = 0; i < points; i++) {
        for (const axis of [0, 1, 2]) {
          const at = i * 3 + axis;
          farthest = Math.max(farthest, Math.abs(shape.attributes.position.array[at] - page.attributes.position.array[at]));
        }
        for (const axis of [0, 1]) {
          uvOff = Math.max(uvOff, Math.abs(shape.attributes.uv.array[i * 2 + axis] - page.attributes.uv.array[i * 2 + axis]));
        }
        // (a point of the page's with no facing, where every triangle round it was a line, has none in the model)
        for (const axis of [0, 1, 2]) {
          const at = i * 3 + axis;
          facingOff = Math.max(facingOff, Math.abs(shape.attributes.normal.array[at] - page.attributes.normal.array[at]));
        }
      }
      // the places to the last bit but for the points at a flame's tip (off by less than a millionth of a millionth
      // of a metre); the UVs and the facings to the last bit
      expect(farthest, name).toBeLessThanOrEqual(1e-12);
      expect(uvOff, name).toBe(0);
      expect(facingOff, name).toBe(0);
      expect(Array.from(shape.index!.array), name).toEqual(Array.from(page.index!.array).slice(0, triangles * 3));
      // the end caps left out of a flame shell had next to no size: every point of them lay at the foot or at the
      // tip, within 0.2 mm of the axis (a disc under 0.4 mm across in the torch's cup, and a far smaller one)
      if (isFlame(name)) {
        const height = page.boundingBox ? 0 : (page.computeBoundingBox(), page.boundingBox!.max.y);
        const at = new THREE.Vector3();
        for (let i = points; i < page.attributes.position.count; i++) {
          at.fromBufferAttribute(page.attributes.position, i);
          expect(Math.hypot(at.x, at.z), name).toBeLessThanOrEqual(2e-4);
          expect(Math.min(Math.abs(at.y), Math.abs(at.y - height)), name).toBeLessThanOrEqual(1e-6);
        }
        for (let k = triangles * 3; k < page.index!.count; k++) expect(page.index!.getX(k), name).toBeGreaterThanOrEqual(points);
      }
      page.dispose();
    }
  });

  it('are the only shapes a torch fire has: none before they are read, the made ones after', async () => {
    const rig = createGalleryTorchFires(7, []);
    const meshes = shapedOf(rig.group);
    const mode = classifyRigMode(meshes);
    const allowInstanced = mode === 'instanced';
    for (const mesh of meshes) {
      // the waiting mesh names a place, a facing and a UV set, each empty, as the made shape names them, so the
      // renderer keeps it on the program it has once the shape is hung
      for (const name of ['position', 'normal', 'uv']) expect(mesh.geometry.getAttribute(name).count).toBe(0);
      expect(vertexAttributeNames(mesh.geometry, allowInstanced)).toEqual(['normal', 'position', 'uv']);
      expect(mesh.geometry.index).toBeNull();
    }
    const made = readGalleryTorchFireShapes(await modelOnDisk(S.glb));
    hangGalleryTorchFireShapes(made);
    expect(assertRigUsesMadeFireShapes(rig.group, made)).toBe(mode);
    // nothing else that is a mesh hangs in the rig except gallery_torch_sparks, whose geometry is loaded from the made model file (Ruling 538cc (b) item 3)
    const others: THREE.Mesh[] = [];
    rig.group.traverse((child) => {
      if (child instanceof THREE.Mesh && !meshes.includes(child)) others.push(child);
    });
    expect(others).toHaveLength(1);
    const sparkMesh = others[0];
    expect(sparkMesh.name).toBe('gallery_torch_sparks');
    expect(sparkMesh.geometry.getAttribute('position').count).toBe(0);
    expect(sparkMesh.geometry.index).toBeNull();
    const madeSparks = readGalleryTorchSparkCards(await modelOnDisk(GALLERY_TORCH_SPARK_CARDS.glb));
    hangGalleryTorchSparkCards(madeSparks);
    for (const attr of ['position', 'uv', 'aCup', 'aTorch']) {
      expect(sparkMesh.geometry.getAttribute(attr)).toBe(madeSparks.getAttribute(attr));
    }
    expect(sparkMesh.geometry.index).toBe(madeSparks.index);
    // a fire hung after that read waits for the next one; the hall's own air reader brings it
    const later = createGalleryTorchFires(7, []);
    for (const mesh of shapedOf(later.group)) expect(mesh.geometry.getAttribute('position').count).toBe(0);
    await readMade();
    for (const mesh of shapedOf(later.group)) {
      expect(mesh.geometry.getAttribute('position').count).toBe(S.shapes[mesh.name as GalleryTorchFireShapeName][0]);
    }
    expect(assertRigUsesMadeFireShapes(rig.group, made)).toBe(mode);
    rig.dispose();
    later.dispose();
  });

  it('leaves a taken-down fire alone', async () => {
    const rig = createGalleryTorchFires(7, []);
    const meshes = shapedOf(rig.group);
    rig.dispose();
    await readMade();
    for (const mesh of meshes) expect(mesh.geometry.getAttribute('position').count).toBe(0);
  });

  it('hangs each shape where the page hung its own, in the order it was drawn', async () => {
    const rig = createGalleryTorchFires(7, []);
    const meshes = shapedOf(rig.group);
    const mode = classifyRigMode(meshes);
    const order: Record<string, number> = {
      gallery_torch_flame_outer: 10,
      gallery_torch_flame_mid: 11,
      gallery_torch_flame_lick: 12,
      gallery_torch_flame_lick2: 13,
      gallery_torch_flame_core: 14,
      gallery_torch_smoke: 9,
      gallery_torch_haze: 14,
      gallery_torch_soot_arc: 3,
      gallery_torch_glow_ball: 9,
    };
    for (const mesh of meshes) {
      expect(mesh.renderOrder, mesh.name).toBe(order[mesh.name]);
      expect(mesh.userData.standin).toBe(false);
      if (mode === 'unbatched') {
        // the soot hangs on the pillar, in the hall's own space; the rest hang on their torch
        const onTorch = /^gallery_fire_(left|right)_\d+$/.test(mesh.parent!.name);
        expect(onTorch, mesh.name).toBe(mesh.name !== 'gallery_torch_soot_arc');
      }
    }
    // Check world-space placement on all 16 torches (both unbatched 16x9 and batched 9x16 instanced rigs)
    const made = readGalleryTorchFireShapes(await modelOnDisk(S.glb));
    hangGalleryTorchFireShapes(made);
    expect(assertRigUsesMadeFireShapes(rig.group, made)).toBe(mode);
    rig.dispose();
  });

  it('Ruling 538gn negative controls: accepts a valid 9x16 instanced rig and fails on a code-made shape or 15-instance rig', async () => {
    const made = readGalleryTorchFireShapes(await modelOnDisk(S.glb));
    const buildSyntheticInstancedRig = (instanceSlots: number, overrideCodeShape?: GalleryTorchFireShapeName): THREE.Group => {
      const group = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial();
      const m4 = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      for (const name of NAMES) {
        const geo = name === overrideCodeShape ? PAGE[name]() : made[name];
        const inst = new THREE.InstancedMesh(geo, mat, instanceSlots);
        inst.name = name;
        inst.count = 0; // dynamic lit count may be 0 while all 16 torch slots are allocated
        for (let i = 0; i < instanceSlots; i++) {
          const anchor = expectedAnchorFor(GALLERY_TORCHES[i], name);
          pos.set(anchor.pos[0], anchor.pos[1], anchor.pos[2]);
          quat.identity();
          if (name === 'gallery_torch_glow_ball') scl.set(1, 1.32, 1);
          else scl.set(1, 1, 1);
          m4.compose(pos, quat, scl);
          inst.setMatrixAt(i, m4);
        }
        group.add(inst);
      }
      const sparks = new THREE.Mesh(new THREE.BufferGeometry(), mat);
      sparks.name = 'gallery_torch_sparks';
      group.add(sparks);
      return group;
    };

    // Positive control: a valid 9x16 batched instanced rig passes (even when active lit count = 0)
    const validBatched = buildSyntheticInstancedRig(GALLERY_TORCHES.length);
    expect(assertRigUsesMadeFireShapes(validBatched, made)).toBe('instanced');

    // Negative control 1a: a code-made Three primitive (CylinderGeometry) on any fire kind MUST fail
    const codeMadeRig = buildSyntheticInstancedRig(GALLERY_TORCHES.length, 'gallery_torch_flame_outer');
    expect(() => assertRigUsesMadeFireShapes(codeMadeRig, made)).toThrow(/expected BufferGeometry, got CylinderGeometry/);

    // Negative control 1b: a code-made raw BufferGeometry (cloned, not the made GLB attributes) MUST fail
    const clonedBufRig = buildSyntheticInstancedRig(GALLERY_TORCHES.length);
    const clonedOuter = clonedBufRig.getObjectByName('gallery_torch_flame_outer') as THREE.InstancedMesh;
    clonedOuter.geometry = made.gallery_torch_flame_outer.clone();
    expect(() => assertRigUsesMadeFireShapes(clonedBufRig, made)).toThrow(/does not come from made torch_fire_shapes\.glb/);

    // Negative control 2: 15 instances instead of 16 MUST fail
    const fifteenRig = buildSyntheticInstancedRig(GALLERY_TORCHES.length - 1);
    expect(() => assertRigUsesMadeFireShapes(fifteenRig, made)).toThrow(/Expected 16 instance slots/);

    // Negative control 3: an extra non-spark mesh in the rig MUST fail
    const extraMeshRig = buildSyntheticInstancedRig(GALLERY_TORCHES.length);
    const extra = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    extra.name = 'stray_mesh';
    extraMeshRig.add(extra);
    expect(() => assertRigUsesMadeFireShapes(extraMeshRig, made)).toThrow(/Expected only gallery_torch_sparks/);

    // Negative control 4: misplaced instance (torch 1 placed on torch 0) MUST fail
    const misplacedRig = buildSyntheticInstancedRig(GALLERY_TORCHES.length);
    const outer = misplacedRig.getObjectByName('gallery_torch_flame_outer') as THREE.InstancedMesh;
    const slot0 = new THREE.Matrix4();
    outer.getMatrixAt(0, slot0);
    outer.setMatrixAt(1, slot0);
    expect(() => assertRigUsesMadeFireShapes(misplacedRig, made)).toThrow(/no instance placed on torch 1/);
  });

  it('refuses a model that is not the one the script makes', async () => {
    const noModel = /torch_fire_shapes\.glb is not the model as it was made/;
    const changed = async (change: (scene: THREE.Object3D) => void): Promise<THREE.Object3D> => {
      const scene = await modelOnDisk(S.glb);
      change(scene);
      return scene;
    };
    const first = (scene: THREE.Object3D): THREE.Mesh => scene.getObjectByName(NAMES[0]) as THREE.Mesh;
    expect(() => readGalleryTorchFireShapes(new THREE.Group())).toThrow(noModel);
    await expect(changed((scene) => first(scene).removeFromParent()).then(readGalleryTorchFireShapes)).rejects.toThrow(noModel);
    await expect(changed((scene) => void (first(scene).name = 'flame')).then(readGalleryTorchFireShapes)).rejects.toThrow(noModel);
    await expect(
      changed((scene) => void scene.add(new THREE.Mesh(new THREE.BufferGeometry()))).then(readGalleryTorchFireShapes),
    ).rejects.toThrow(noModel);
    await expect(changed((scene) => void first(scene).position.set(0, 0.1, 0)).then(readGalleryTorchFireShapes)).rejects.toThrow(noModel);
    await expect(changed((scene) => void first(scene).scale.set(1, 2, 1)).then(readGalleryTorchFireShapes)).rejects.toThrow(noModel);
    await expect(
      changed((scene) => void first(scene).geometry.deleteAttribute('uv')).then(readGalleryTorchFireShapes),
    ).rejects.toThrow(noModel);
    await expect(
      changed((scene) => {
        const geometry = first(scene).geometry;
        geometry.setAttribute('color', geometry.attributes.position.clone());
      }).then(readGalleryTorchFireShapes),
    ).rejects.toThrow(noModel);
    await expect(
      changed((scene) => void (first(scene).geometry = PAGE[NAMES[0]]())).then(readGalleryTorchFireShapes),
    ).rejects.toThrow(noModel);
    // the model as it was made is taken
    expect(Object.keys(readGalleryTorchFireShapes(await modelOnDisk(S.glb))).sort()).toEqual([...NAMES].sort());
  });

  it('guard: a shape written in the page is a stand-in; the made shape with a made map on it is not', async () => {
    const rig = createGalleryTorchFires(7, []);
    const meshes = shapedOf(rig.group);
    const made = readGalleryTorchFireShapes(await modelOnDisk(S.glb));
    for (const name of NAMES) {
      const mesh = meshes.find((one) => one.name === name)!;
      const material = mesh.material as THREE.ShaderMaterial & THREE.MeshBasicMaterial;
      // where the mesh's map sits: a place in its program, or the material's own map (the soot's)
      const slot = material.uniforms
        ? Object.values(material.uniforms).find((uniform) => uniform.value instanceof THREE.Texture)!
        : null;
      const before = slot ? slot.value : material.map;
      const setMap = (map: THREE.Texture | null): void => {
        if (slot) slot.value = map;
        else material.map = map;
      };
      // no shape yet: nothing made is drawn, with or without a loaded map
      setMap(loaded());
      expect(isDrawnAsStandIn(mesh, ROW), name).toBe(true);
      // what the page drew before: its own shape
      const waiting = mesh.geometry;
      const page = PAGE[name]();
      mesh.geometry = page;
      expect(isDrawnAsStandIn(mesh, ROW), name).toBe(true);
      mesh.geometry = waiting;
      page.dispose();
      // the made shape with no map loaded is still a stand-in; with a loaded map it is the built part
      mesh.geometry = made[name];
      expect(isDrawnAsStandIn(mesh, ROW), name).toBe(false);
      setMap(null);
      expect(isDrawnAsStandIn(mesh, ROW), name).toBe(true);
      mesh.geometry = waiting;
      setMap(before as THREE.Texture | null);
      // the counter gives the mesh to the torches' row or to none; it is never another row's
      expect([ROW, null, undefined]).toContain(resolveObjectPartId(mesh));
    }
    rig.dispose();
  });

  it('has no shape of its own left in the page for a torch fire', () => {
    const page = readFileSync(resolve(ROOT, 'src/world/gallery/fire/torchFire.ts'), 'utf8');
    for (const maker of ['CylinderGeometry(', 'SphereGeometry(', 'PlaneGeometry(', 'ConeGeometry(', 'BoxGeometry(', 'computeVertexNormals', '.translate(']) {
      expect(page.includes(maker), maker).toBe(false);
    }
    // every mesh of the rig is hung through the helpers that wait for the made models (Ruling 538cc (b) item 3, Ruling 538gn)
    const meshCtors = page.match(/new THREE\.(Instanced)?Mesh\(/g) ?? [];
    expect(meshCtors).toHaveLength(2);
    expect(page).toMatch(/new THREE\.(Instanced)?Mesh\(noShapeYet\(\),\s*material/);
    expect(page).toContain('new THREE.Mesh(noSparkCardsYet(), sparkMat)');
  });
});
