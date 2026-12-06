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
  sleeveInteriorMaterial: THREE.MeshStandardMaterial;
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
        side: THREE.DoubleSide,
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
        side: THREE.DoubleSide,
      });
      applyNearLightKnee(leatherCuffMaterial, 0.26, 0.34, 'hand', 0.78);

      // Recessed dark shaded cloth interior lining inside the rolled cuff opening
      const sleeveInteriorMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_interior_pbr',
        color: new THREE.Color('#3a3022'),
        map: canvasTex.map,
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.96,
        metalness: 0.0,
        specularIntensity: 0.02,
        envMapIntensity: 0.14,
        side: THREE.DoubleSide,
      });
      applyNearLightKnee(sleeveInteriorMaterial, 0.22, 0.30, 'hand', 0.72);

      const extraTextures: THREE.Texture[] = [
        canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap,
      ].filter((t): t is THREE.DataTexture => Boolean(t));

      return {
        material,
        canvasCuffMaterial,
        leatherCuffMaterial,
        sleeveInteriorMaterial,
        textures: [albedo, normal, orm, ...extraTextures],
      };
    });
  }
  return sharedMaterialPromise;
}

/**
 * Build a physical wrist-to-shoulder woven-linen sleeve continuation matched to
 * `explorer_cuff_canvas_{left,right}` (which terminates open at z = 0.22 m).
 * Preserves the exact wrist/mid-forearm tapered profile of R4 tapered-hem
 * (z = 0.148..0.274 m) with +3 mm skin clearance, then continues naturally up
 * the forearm toward the shoulder (z = 0.325..0.820 m) with plain woven-linen
 * UVs (strictly in v = [0.14, 0.42] to avoid decorative cuff-border stripes)
 * so real simulated downward reaches and weight-dips exit cleanly off the bottom
 * of the viewport instead of exposing a floating rounded stub over the crate,
 * while normal first-person views stay identical and exit behind the camera.
 */
function buildProximalSleeveContinuation(side: HandSide): THREE.BufferGeometry {
  const sx = side === 'left' ? 1 : -1;
  // Physical wrist-to-shoulder cross-sections: [z, cx, cy, rx, ry, foldAmp, drapeY]
  const rings: ReadonlyArray<[number, number, number, number, number, number, number]> = [
    [0.148, sx * 0.013, -0.004, 0.0450, 0.0465, 0.0005, 0.0000],
    [0.176, sx * 0.017, -0.005, 0.0490, 0.0500, 0.0022, -0.0010],
    [0.208, sx * 0.021, -0.006, 0.0512, 0.0515, 0.0030, -0.0022],
    [0.242, sx * 0.025, -0.008, 0.0518, 0.0512, 0.0028, -0.0026],
    [0.274, sx * 0.026, -0.010, 0.0510, 0.0505, 0.0024, -0.0024],
    [0.340, sx * 0.025, -0.009, 0.0520, 0.0512, 0.0026, -0.0022],
    [0.430, sx * 0.022, -0.003, 0.0550, 0.0535, 0.0028, -0.0020],
    [0.540, sx * 0.018,  0.008, 0.0580, 0.0565, 0.0024, -0.0016],
    [0.670, sx * 0.014,  0.024, 0.0605, 0.0590, 0.0020, -0.0012],
    [0.800, sx * 0.010,  0.042, 0.0615, 0.0600, 0.0012, -0.0006],
    [0.820, sx * 0.010,  0.045, 0.0440, 0.0430, 0.0000,  0.0000],
  ];
  const radialSegs = 32;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const [z, cx, cy, rx, ry, foldAmp, drapeY] = rings[r]!;
    // Keep v strictly inside [0.14, 0.42] (plain woven linen band, zero decorative stripe)
    const v = 0.14 + ((z - 0.148) / 0.672) * 0.28;
    for (let c = 0; c <= radialSegs; c++) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      // Organic gathered linen creases (3-lobe primary + 4-lobe diagonal + 6-lobe fine gather)
      const crease =
        foldAmp *
        (0.50 * Math.sin(theta * 3 + z * 16.0 + sx * 0.4) +
          0.32 * Math.cos(theta * 4 - z * 11.0) +
          0.18 * Math.sin(theta * 6 + z * 22.0));
      // Soft downward cloth drape along the underside (sinT < 0)
      const underside = Math.max(0, -sinT);
      const yDrape = drapeY * underside * underside;
      const x = cx + (rx + crease) * cosT;
      const y = cy + (ry + crease) * sinT + yDrape;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  // Watertight proximal cap at z = 0.825 (off-screen / behind camera even at full crate reach)
  const lastRingStart = (rings.length - 1) * cols;
  const capCenterIdx = positions.length / 3;
  positions.push(sx * 0.010, 0.045, 0.825);
  uvs.push(0.5, 0.42);
  for (let c = 0; c < radialSegs; c++) {
    indices.push(lastRingStart + c, capCenterIdx, lastRingStart + c + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Recessed inner cuff lining baffle tapering from the wrist skin (z = 0.095)
 * into the sleeve wall (z = 0.155) so grazing/reverse views cannot see through
 * the gap between the rolled canvas cuff and the wrist.
 */
function buildCuffInteriorLining(side: HandSide): THREE.BufferGeometry {
  const sx = side === 'left' ? 1 : -1;
  const rings: ReadonlyArray<[number, number, number, number, number]> = [
    [0.095, sx * 0.009, 0.000, 0.0295, 0.0290],
    [0.125, sx * 0.011, -0.002, 0.0380, 0.0390],
    [0.155, sx * 0.014, -0.004, 0.0460, 0.0480],
  ];
  const radialSegs = 24;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const [z, cx, cy, rx, ry] = rings[r]!;
    const v = (z - 0.095) / 0.06;
    for (let c = 0; c <= radialSegs; c++) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      positions.push(cx + rx * Math.cos(theta), cy + ry * Math.sin(theta), z);
      uvs.push(u, v);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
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

  // Scoped geometric/cuff remedy: closed proximal sleeve continuation + recessed cuff interior lining,
  // grouped under an articulated wrist pivot at z = 0.148 m (anatomical wrist crease) so performer
  // forearm pitch can follow the crouched shoulder while keeping palm, fingers, and tool mount upright.
  const wristPivotZ = 0.148;
  const wristPivot = new THREE.Group();
  wristPivot.name = `explorer_wrist_sleeve_pivot_${side}`;
  wristPivot.position.set(0, 0, wristPivotZ);
  gltf.scene.add(wristPivot);

  const sleeveExtMesh = new THREE.Mesh(
    buildProximalSleeveContinuation(side),
    pbr.canvasCuffMaterial,
  );
  sleeveExtMesh.name = `explorer_cuff_sleeve_ext_${side}`;
  sleeveExtMesh.position.z = -wristPivotZ;
  wristPivot.add(sleeveExtMesh);

  const cuffLiningMesh = new THREE.Mesh(
    buildCuffInteriorLining(side),
    pbr.sleeveInteriorMaterial,
  );
  cuffLiningMesh.name = `explorer_cuff_lining_${side}`;
  cuffLiningMesh.position.z = -wristPivotZ;
  wristPivot.add(cuffLiningMesh);

  // Reparent the GLB rolled cuff mesh under wristPivot (preserving exact world rest transform)
  // and tuck hidden proximal bare-skin stump vertices (z > 0.162, already inside opaque cuff)
  // to z = 0.162 so articulating the wrist never causes bare skin poke-through.
  const cuffMeshesToReparent: THREE.Object3D[] = [];
  gltf.scene.traverse((obj) => {
    if (obj === wristPivot || obj === sleeveExtMesh || obj === cuffLiningMesh) return;
    if (obj instanceof THREE.Mesh) {
      const n = obj.name.toLowerCase();
      if (n.includes('cuff_canvas') || n.includes('cuff') || n.includes('sleeve')) {
        cuffMeshesToReparent.push(obj);
      } else if (obj.geometry) {
        const pos = obj.geometry.getAttribute('position');
        if (pos) {
          let modified = false;
          for (let i = 0; i < pos.count; i++) {
            const z = pos.getZ(i);
            if (z > 0.162) {
              pos.setZ(i, 0.162);
              modified = true;
            }
          }
          if (modified) {
            pos.needsUpdate = true;
            obj.geometry.computeBoundingSphere();
          }
        }
      }
    }
  });
  for (const cm of cuffMeshesToReparent) {
    cm.position.z -= wristPivotZ;
    wristPivot.add(cm);
  }

  const bones = new Map<string, THREE.Bone>();
  const restQuats = new Map<string, THREE.Quaternion>();

  const handStandIn = isPartStandIn('hands.walker-hands');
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
      if (obj.name.includes('cuff_lining')) {
        obj.material = pbr.sleeveInteriorMaterial;
      } else if (
        obj.name.includes('cuff_canvas') ||
        obj.name.includes('cuff_leather') ||
        obj.name.includes('cuff_sleeve_ext')
      ) {
        // Sleeve, wrist hem cuff, and proximal continuation share the worn khaki-linen cloth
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
