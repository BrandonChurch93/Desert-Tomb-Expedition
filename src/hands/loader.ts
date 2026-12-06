// Browser-side loader for MPFB v2.0.18 CC0 first-person archaeologist hands
// (public/assets/hands/hand_left.glb, hand_right.glb + shared 2048x2048 PBR maps).
// Strictly local assets under /assets/hands/; never runs in Node/Vitest (typeof window === 'undefined').

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HandGripPose, HandSide } from './models';
import { HANDS_UNDER_BASKET_SHARE, NEAR_LIGHT_KNEE_CEILING, applyNearLightKnee } from './nearLightKnee';
import { createCanvasCuffTextures } from './textures';

export const HANDS_ASSETS_BASE_URL = '/assets/hands';

export const HANDS_ASSET_URLS = {
  left: `${HANDS_ASSETS_BASE_URL}/hand_left.glb`,
  right: `${HANDS_ASSETS_BASE_URL}/hand_right.glb`,
  albedo: `${HANDS_ASSETS_BASE_URL}/hands_albedo.png`,
  normal: `${HANDS_ASSETS_BASE_URL}/hands_normal.png`,
  orm: `${HANDS_ASSETS_BASE_URL}/hands_orm.png`,
} as const;

interface MpfbGripSpec {
  // Curl radians for [index, middle, ring, pinky] across proximal (01), middle (02), distal (03)
  f01: readonly [number, number, number, number];
  f02: readonly [number, number, number, number];
  f03: readonly [number, number, number, number];
  // Thumb [01_x, 01_y, 01_z, 02_x, 03_x]
  thumb: readonly [number, number, number, number, number];
}

/** Roll, inward yaw and upward pitch (radians) of the hand for the two upright grips, and the grip's centre (m, left hand). */
export const UPRIGHT_GRIP_ROLL = 1.25;
export const UPRIGHT_GRIP_YAW = 0.22;
export const UPRIGHT_GRIP_PITCH = 0.10;
export const UPRIGHT_GRIP_CENTRE: readonly [number, number, number] = [0.002, -0.028, -0.058];

const MPFB_GRIP_SPECS: Record<HandGripPose, MpfbGripSpec> = {
  relaxed: {
    f01: [0.22, 0.28, 0.34, 0.42],
    f02: [0.24, 0.28, 0.34, 0.40],
    f03: [0.14, 0.16, 0.20, 0.24],
    thumb: [0.14, 0.12, -0.10, 0.18, 0.14],
  },
  torch: {
    // Round 28: clearly parted fingers & readable thumb wrapped round lower stitched leather grip
    f01: [0.56, 0.62, 0.56, 0.48],
    f02: [0.92, 0.96, 0.90, 0.80],
    f03: [0.84, 0.88, 0.84, 0.72],
    thumb: [-0.26, 0.22, 0.74, 0.34, 0.38],
  },
  prybar: {
    // Round 26 final: firm adult grip on prybar cord with natural finger length, knuckles & nails visible
    f01: [0.58, 0.64, 0.60, 0.54],
    f02: [0.98, 1.04, 0.98, 0.90],
    f03: [0.84, 0.92, 0.86, 0.78],
    thumb: [-0.20, 0.24, 0.82, 0.32, 0.36],
  },
  disc: {
    f01: [0.46, 0.52, 0.56, 0.62],
    f02: [0.52, 0.56, 0.60, 0.64],
    f03: [0.30, 0.34, 0.36, 0.40],
    thumb: [0.26, 0.20, -0.14, 0.30, 0.24],
  },
  key: {
    f01: [0.78, 0.98, 1.10, 1.18],
    f02: [0.84, 0.96, 1.04, 1.10],
    f03: [0.46, 0.54, 0.58, 0.62],
    thumb: [0.34, 0.26, -0.18, 0.38, 0.30],
  },
  mask: {
    f01: [0.54, 0.60, 0.64, 0.70],
    f02: [0.58, 0.62, 0.66, 0.70],
    f03: [0.34, 0.38, 0.40, 0.44],
    thumb: [0.30, 0.22, -0.16, 0.34, 0.28],
  },
  brush: {
    f01: [0.88, 0.98, 1.06, 1.14],
    f02: [0.90, 0.96, 1.02, 1.08],
    f03: [0.48, 0.54, 0.58, 0.62],
    thumb: [0.34, 0.26, -0.20, 0.40, 0.32],
  },
};

const FINGER_NAMES = ['index', 'middle', 'ring', 'pinky'] as const;

export interface LoadedMpfbHand {
  readonly side: HandSide;
  readonly group: THREE.Group;
  readonly bones: ReadonlyMap<string, THREE.Bone>;
  readonly applyPose: (pose: HandGripPose) => void;
  readonly dispose: () => void;
}

interface SharedHandsPbrBundle {
  material: THREE.MeshStandardMaterial;
  canvasCuffMaterial: THREE.MeshStandardMaterial;
  leatherCuffMaterial: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

let sharedMaterialPromise: Promise<SharedHandsPbrBundle> | null = null;

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  anisotropy = 1,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        if (anisotropy > 1) tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function getSharedHandsMaterial(): Promise<SharedHandsPbrBundle> {
  if (!sharedMaterialPromise) {
    const texLoader = new THREE.TextureLoader();
    sharedMaterialPromise = Promise.all([
      loadTexture(texLoader, HANDS_ASSET_URLS.albedo, THREE.SRGBColorSpace, 8),
      loadTexture(texLoader, HANDS_ASSET_URLS.normal, THREE.NoColorSpace, 4),
      loadTexture(texLoader, HANDS_ASSET_URLS.orm, THREE.NoColorSpace, 4),
    ]).then(([albedo, normal, orm]) => {
      const material = new THREE.MeshPhysicalMaterial({
        name: 'explorer_hands_mpfb_pbr',
        // Natural weathered skin albedo (R29 Item 7: neutral-tan base keeps real skin tone under #ff9838 instead of orange-red rubber glove)
        color: new THREE.Color('#b6a596'),
        map: albedo,
        normalMap: normal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        aoMap: orm,
        // R29 Item 7: lower aoMapIntensity (1.85 -> 0.42) so low-AO nail/tip pixels in hands_orm.png never crush fingertips to black caps
        aoMapIntensity: 0.42,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
        specularIntensity: 0.30,
        envMapIntensity: 0.24,
        sheen: 0.03,
        sheenRoughness: 0.82,
        sheenColor: new THREE.Color('#c2b2a4'),
      });
      // held beside the flame: keep ruled HANDS_UNDER_BASKET_SHARE (0.46) & knee (0.58); moderate chromaKeep (0.64) preserves natural skin tone under #ff9838
      applyNearLightKnee(material, 0.58, HANDS_UNDER_BASKET_SHARE, 'hand', 0.64);

      // Tailored woven khaki-linen expedition shirt sleeve with crisp sculpted folds & rolled cuff (fine weave, never woolly!)
      const canvasTex = createCanvasCuffTextures(20261205, 256);
      for (const t of [canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap]) {
        if (t) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(4, 2);
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.anisotropy = 8;
          t.needsUpdate = true;
        }
      }
      const canvasCuffMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_canvas_pbr',
        color: new THREE.Color('#a6926c'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.94,
        metalness: 0.0,
        specularIntensity: 0.06,
        envMapIntensity: 0.24,
      });
      applyNearLightKnee(canvasCuffMaterial, 0.26, 0.34, 'hand', 0.78);

      // Stitched wrist cuff hem band (slightly lighter sun-faded khaki-linen edge)
      const leatherCuffMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_leather_pbr',
        color: new THREE.Color('#b4a078'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.94,
        metalness: 0.0,
        specularIntensity: 0.06,
        envMapIntensity: 0.24,
      });
      applyNearLightKnee(leatherCuffMaterial, 0.26, 0.34, 'hand', 0.78);

      const extraTextures: THREE.Texture[] = [
        canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap,
      ].filter((t): t is THREE.DataTexture => Boolean(t));

      return { material, canvasCuffMaterial, leatherCuffMaterial, textures: [albedo, normal, orm, ...extraTextures] };
    });
  }
  return sharedMaterialPromise;
}

export async function loadMpfbHandModel(side: HandSide): Promise<LoadedMpfbHand> {
  const gltfLoader = new GLTFLoader();
  const url = side === 'left' ? HANDS_ASSET_URLS.left : HANDS_ASSET_URLS.right;
  const suffix = side === 'left' ? 'l' : 'r';
  const sgn = side === 'right' ? 1 : -1;

  const [gltf, pbr] = await Promise.all([
    gltfLoader.loadAsync(url),
    getSharedHandsMaterial(),
  ]);

  const group = new THREE.Group();
  group.name = `mpfb_hand_root_${side}`;
  group.add(gltf.scene);

  const bones = new Map<string, THREE.Bone>();
  const restQuats = new Map<string, THREE.Quaternion>();

  const handStandIn = isPartStandIn('hands.walker-hands');
  let cuffCanvasMesh: THREE.Mesh | null = null;
  group.traverse((obj) => {
    obj.userData = {
      ...obj.userData,
      unit: 'hands',
      partId: 'hands.walker-hands',
      side,
      isStandIn: handStandIn,
      standin: handStandIn,
      source: 'mpfb-v2.0.18-cc0',
    };
    if (obj instanceof THREE.Bone) {
      bones.set(obj.name, obj);
      restQuats.set(obj.name, obj.quaternion.clone());
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.name.includes('cuff_canvas')) {
        cuffCanvasMesh = obj;
      }
      if (obj.name.includes('cuff_canvas') || obj.name.includes('cuff_leather')) {
        // Both sleeve and wrist hem cuff use the same worn khaki/dull-olive canvas cloth (R18 item 2)
        obj.material = pbr.canvasCuffMaterial;
      } else {
        obj.material = pbr.material;
      }
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      const geo = obj.geometry;
      if (geo && !geo.attributes.uv1 && geo.attributes.uv) {
        geo.setAttribute('uv1', geo.attributes.uv);
      }
    }
  });

  // Extract the exact topological rear boundary loop of explorer_cuff_canvas_${side} (edges shared by 1 triangle)
  // ordered CCW in XY around its centroid so the sleeve continuation follows every sculpted fold with outward normals.
  const extractRearCuffLoop = (mesh: THREE.Mesh | null): Array<[number, number, number]> | null => {
    if (!mesh) return null;
    const posAttr = mesh.geometry.getAttribute('position');
    const idxAttr = mesh.geometry.getIndex();
    if (!posAttr || !idxAttr) return null;

    const keyToCanon = new Map<string, number>();
    const canonPos: Array<[number, number, number]> = [];
    const vertToCanon = new Int32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
      let c = keyToCanon.get(key);
      if (c === undefined) {
        c = canonPos.length;
        keyToCanon.set(key, c);
        canonPos.push([x, y, z]);
      }
      vertToCanon[i] = c;
    }

    const edgeCount = new Map<string, number>();
    const edgeVerts = new Map<string, [number, number]>();
    for (let t = 0; t < idxAttr.count; t += 3) {
      const tri = [
        vertToCanon[idxAttr.getX(t)],
        vertToCanon[idxAttr.getX(t + 1)],
        vertToCanon[idxAttr.getX(t + 2)],
      ];
      for (let e = 0; e < 3; e++) {
        const a = tri[e];
        const b = tri[(e + 1) % 3];
        if (a === b) continue;
        const k = a < b ? `${a}_${b}` : `${b}_${a}`;
        edgeCount.set(k, (edgeCount.get(k) ?? 0) + 1);
        edgeVerts.set(k, [a, b]);
      }
    }

    const adj = new Map<number, number[]>();
    for (const [k, count] of edgeCount.entries()) {
      if (count !== 1) continue;
      const [a, b] = edgeVerts.get(k)!;
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a)!.push(b);
      adj.get(b)!.push(a);
    }

    const visited = new Set<number>();
    const loops: number[][] = [];
    for (const start of adj.keys()) {
      if (visited.has(start)) continue;
      const loop = [start];
      visited.add(start);
      let prev = -1;
      let curr = start;
      while (true) {
        const nexts = adj.get(curr) ?? [];
        const nxt = nexts.find((n) => n !== prev && !visited.has(n));
        if (nxt === undefined) break;
        loop.push(nxt);
        visited.add(nxt);
        prev = curr;
        curr = nxt;
      }
      if (loop.length >= 8) loops.push(loop);
    }
    if (loops.length === 0) return null;

    // Select the rear-most boundary loop (highest mean Z, z ~ 0.220 m)
    loops.sort((a, b) => {
      const za = a.reduce((s, c) => s + canonPos[c][2], 0) / a.length;
      const zb = b.reduce((s, c) => s + canonPos[c][2], 0) / b.length;
      return zb - za;
    });
    const pts = loops[0].map((c) => canonPos[c]);

    // Ensure CCW ordering in XY around loop centroid so outward tube normals point strictly outward
    let signedArea = 0;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % pts.length];
      signedArea += p0[0] * p1[1] - p1[0] * p0[1];
    }
    if (signedArea < 0) pts.reverse();
    return pts;
  };

  // Desktop-only forearm sleeve continuation (hidden by default so capture, XR, and performer remain untouched).
  // Lofts with outward-facing normals directly from the exact 64-vertex folded rear boundary loop of
  // explorer_cuff_canvas_${side} and binds to lowerarm_${suffix} so skeletal motion matches identically.
  const buildForearmContinuation = (): THREE.Mesh => {
    const rimLoop = extractRearCuffLoop(cuffCanvasMesh);
    const segU = rimLoop ? rimLoop.length : 32;
    const segV = 18;
    const zEnd = 0.96;

    let rimCx = -sgn * 0.0156;
    let rimCy = -0.0072;
    let rimCz = 0.22;
    if (rimLoop) {
      rimCx = rimLoop.reduce((s, p) => s + p[0], 0) / rimLoop.length;
      rimCy = rimLoop.reduce((s, p) => s + p[1], 0) / rimLoop.length;
      rimCz = rimLoop.reduce((s, p) => s + p[2], 0) / rimLoop.length;
    }

    // Ring profile: iv=0 tucks 8mm inside the sculpted cuff rim (z=rimCz-0.008) to prevent any grazing seam,
    // iv=1 matches the exact folded open boundary at z=rimCz, iv=2..segV blend smoothly along the forearm to zEnd.
    const zLevels: number[] = [rimCz - 0.008, rimCz];
    for (let k = 1; k <= segV - 1; k++) {
      const t = k / (segV - 1);
      zLevels.push(rimCz + (zEnd - rimCz) * t);
    }

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iv = 0; iv <= segV; iv++) {
      const z = zLevels[iv];
      const v = Math.max(0, (z - rimCz) / (zEnd - rimCz));
      const blend = Math.min(1, v / 0.22);
      const smoothBlend = blend * blend * (3 - 2 * blend);
      const cx = rimCx - sgn * (0.032 * v);
      const cy = rimCy - 0.022 * v;
      const targetR = 0.052 + (0.072 - 0.052) * v;

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        let px: number;
        let py: number;
        let pz = z;

        if (rimLoop) {
          const rp = rimLoop[iu % segU];
          const dx = rp[0] - rimCx;
          const dy = rp[1] - rimCy;
          const theta = Math.atan2(dy, dx);
          const fold =
            0.0022 * Math.sin(theta * 5 + v * 2.4 + (side === 'left' ? 0.4 : 2.1)) +
            0.0012 * Math.cos(theta * 3 - v * 3.8);
          const tubeX = cx + Math.cos(theta) * (targetR + fold * smoothBlend);
          const tubeY = cy + Math.sin(theta) * (targetR + fold * smoothBlend) * 0.97;

          if (iv === 0) {
            // Tucked 1.5% inside the sculpted cuff rim at z = rp[2] - 0.008 so it never pokes through outside
            px = rimCx + dx * 0.985;
            py = rimCy + dy * 0.985;
            pz = rp[2] - 0.008;
          } else {
            // Seamlessly match the exact sculpted folded rim at iv=1 (smoothBlend=0) and loft into the forearm sleeve
            const rimX = rimCx + dx * 0.996;
            const rimY = rimCy + dy * 0.996;
            px = rimX + (tubeX - rimX) * smoothBlend;
            py = rimY + (tubeY - rimY) * smoothBlend;
            pz = rp[2] + (z - rp[2]) * Math.min(1, v / 0.05 + (iv === 1 ? 0 : 1));
          }
        } else {
          const theta = u * Math.PI * 2;
          const fold =
            0.0022 * Math.sin(theta * 5 + v * 2.4 + (side === 'left' ? 0.4 : 2.1)) +
            0.0012 * Math.cos(theta * 3 - v * 3.8);
          const r = targetR + fold * smoothBlend;
          px = cx + Math.cos(theta) * r;
          py = cy + Math.sin(theta) * r * 0.97;
        }

        positions.push(px, py, pz);
        // Stay inside v=[0.34..0.92] of canvasCuffMaterial so the cuff-hem band (v<0.26) never repeats as stripes
        uvs.push(u * 1.5, 0.34 + 0.58 * v);
      }
    }

    const rowStride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * rowStride + iu;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        // Outward-facing CCW winding: (b - a) x (c - a) = (+theta) x (+z) = +radial outward
        indices.push(a, b, c, b, d, c);
      }
    }

    // Closed outward-facing rear cap at z = zEnd so no hollow tube interior is ever visible
    const capCenterIdx = positions.length / 3;
    positions.push(rimCx - sgn * 0.032, rimCy - 0.022, zEnd);
    uvs.push(0.5, 0.92);
    const lastRowStart = segV * rowStride;
    for (let iu = 0; iu < segU; iu++) {
      indices.push(lastRowStart + iu, lastRowStart + iu + 1, capCenterIdx);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    let mesh: THREE.Mesh;
    const skinnedCuff = cuffCanvasMesh as THREE.SkinnedMesh | null;
    if (skinnedCuff && skinnedCuff.isSkinnedMesh && skinnedCuff.skeleton) {
      const lowerBoneName = `lowerarm_${suffix}`;
      let lowerJointIdx = skinnedCuff.skeleton.bones.findIndex((b) => b.name === lowerBoneName);
      if (lowerJointIdx < 0) lowerJointIdx = 0;
      const vertCount = positions.length / 3;
      const skinIndices = new Uint16Array(vertCount * 4);
      const skinWeights = new Float32Array(vertCount * 4);
      for (let i = 0; i < vertCount; i++) {
        skinIndices[i * 4] = lowerJointIdx;
        skinWeights[i * 4] = 1;
      }
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
      const skinned = new THREE.SkinnedMesh(geo, pbr.canvasCuffMaterial);
      skinned.bind(skinnedCuff.skeleton, skinnedCuff.bindMatrix);
      mesh = skinned;
    } else {
      mesh = new THREE.Mesh(geo, pbr.canvasCuffMaterial);
    }

    mesh.name = `explorer_forearm_continuation_${side}`;
    mesh.visible = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData = {
      unit: 'hands',
      partId: 'hands.walker-hands',
      side,
      isStandIn: handStandIn,
      standin: handStandIn,
      desktopOnlyForearmContinuation: true,
    };
    return mesh;
  };
  const forearmContinuation = buildForearmContinuation();
  ((cuffCanvasMesh as THREE.Object3D | null)?.parent ?? gltf.scene).add(forearmContinuation);

  const tmpEuler = new THREE.Euler();
  const tmpVec = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  const setBoneDelta = (name: string, rx: number, ry: number, rz: number): void => {
    const bone = bones.get(name);
    const rest = restQuats.get(name);
    if (!bone || !rest) return;
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    bone.quaternion.copy(rest).multiply(tmpQuat);
  };

  const applyPose = (pose: HandGripPose): void => {
    // A torch or a pry bar stands upright in the fist. The MPFB hand rests palm down, so for these two grips the
    // hand is rolled about the forearm until the palm faces inward and the thumb is on top, and turned a little
    // toward the eye: the curled fingers and the thumb then wrap the handle on the side the player sees. The
    // turn is about the grip's own centre, so the handle stays in the fist. The tool mount does not move.
    if (pose === 'torch' || pose === 'prybar') {
      group.rotation.set(UPRIGHT_GRIP_PITCH, sgn * UPRIGHT_GRIP_YAW, -sgn * UPRIGHT_GRIP_ROLL, 'XYZ');
      tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
      group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
      // Measured contact offset so palm & fingers close onto shaft/bar with zero gap and zero interpenetration
      if (pose === 'torch') {
        // Round 28: roll inward so curled fingers & thumb read cleanly round handle; grip lower so dark wood + stitched leather top show above hand
        group.rotation.set(
          UPRIGHT_GRIP_PITCH - 0.06,
          sgn * (UPRIGHT_GRIP_YAW - 0.06),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.20),
          'XYZ',
        );
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.011;
        group.position.y += -0.048;
        group.position.z += 0.006;
      } else {
        // Round 23 parallel-knuckle closed-fist contact offset on the prybar cord grip (palm +0.6mm, all 4 fingers + thumb in contact, zero air gap)
        group.rotation.set(
          UPRIGHT_GRIP_PITCH + 0.017,
          sgn * (UPRIGHT_GRIP_YAW - 0.027),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.266),
          'XYZ',
        );
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.0031;
        group.position.y += -0.0040;
        group.position.z += 0.0066;
      }
    } else {
      group.rotation.set(0, 0, 0);
      group.position.set(0, 0, 0);
    }
    const spec = MPFB_GRIP_SPECS[pose];
    // Distinct natural finger parting on torch & prybar shafts so each finger silhouette separates cleanly
    const splay = pose === 'torch' ? [0.095, 0.025, -0.025, -0.090] : pose === 'prybar' ? [0.068, 0.014, -0.018, -0.052] : [0.04, 0.01, -0.015, -0.04];
    for (let i = 0; i < FINGER_NAMES.length; i++) {
      const f = FINGER_NAMES[i];
      setBoneDelta(`${f}_01_${suffix}`, spec.f01[i], 0, sgn * splay[i]);
      setBoneDelta(`${f}_02_${suffix}`, spec.f02[i], 0, 0);
      setBoneDelta(`${f}_03_${suffix}`, spec.f03[i], 0, 0);
    }
    const [t1x, t1y, t1z, t2x, t3x] = spec.thumb;
    setBoneDelta(`thumb_01_${suffix}`, t1x, sgn * t1y, sgn * t1z);
    setBoneDelta(`thumb_02_${suffix}`, t2x, 0, 0);
    setBoneDelta(`thumb_03_${suffix}`, t3x, 0, 0);
  };

  return {
    side,
    group,
    bones,
    applyPose,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
