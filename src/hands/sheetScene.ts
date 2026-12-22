import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HERO_TOOL_SPECS, applyHeroGeometrySwaps, loadHeroTool } from './heroLoader';
import { loadMpfbHandModel } from './loader';
import { buildPitchTorch } from './models';

export type SheetTool =
  | 'torch'
  | 'prybar'
  | 'hand_left_back'
  | 'hand_left_palm'
  | 'hand_right_back'
  | 'hand_right_palm';

export interface SheetSceneOptions {
  tool: SheetTool;
  clay?: boolean;
  mask?: boolean;
  width?: number;
  height?: number;
}

export interface SheetSceneStats {
  tool: SheetTool;
  clay: boolean;
  mask: boolean;
  triangles: number;
  drawCalls: number;
}

function makeStoneTexture(baseHex: number, spread: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const r0 = (baseHex >> 16) & 0xff;
  const g0 = (baseHex >> 8) & 0xff;
  const b0 = baseHex & 0xff;
  const img = ctx.createImageData(512, 512);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const hash2 = (ix: number, iy: number) => {
    const h = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  const vnoise = (x: number, y: number, freq: number) => {
    const fx = x * freq;
    const fy = y * freq;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const u = tx * tx * (3 - 2 * tx);
    const v = ty * ty * (3 - 2 * ty);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c0 = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return (a * (1 - u) + b * u) * (1 - v) + (c0 * (1 - u) + d * u) * v;
  };
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const fbm =
        (vnoise(x, y, 0.025) - 0.5) * 0.65 +
        (vnoise(x, y, 0.075) - 0.5) * 0.45 +
        (vnoise(x, y, 0.22) - 0.5) * 0.35 +
        (rand() - 0.5) * 0.45;
      const delta = fbm * spread * 1.4;
      const i = (y * 512 + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, Math.round(r0 + delta)));
      img.data[i + 1] = Math.max(0, Math.min(255, Math.round(g0 + delta * 0.96)));
      img.data[i + 2] = Math.max(0, Math.min(255, Math.round(b0 + delta * 0.92)));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeFlagstoneFloor(clay: boolean, mask: boolean, isTorch: boolean): THREE.Group {
  const group = new THREE.Group();
  group.name = 'sheet_flagstone_floor';

  // Worn grey-brown flagstones with tighter natural stone joints (T-A / T-B, not pale paper slabs with wide dark gaps)
  const stoneTex = !clay && !mask ? makeStoneTexture(isTorch ? 0x3b3732 : 0x3f3933, isTorch ? 22 : 30) : null;
  const stoneMat = mask
    ? new THREE.MeshBasicMaterial({ color: 0x000080 })
    : clay
      ? new THREE.MeshStandardMaterial({ color: 0x7a7a7a, roughness: 0.85, metalness: 0.0 })
      : new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: stoneTex,
          roughness: 0.92,
          metalness: 0.0,
        });

  const groutMat = mask
    ? new THREE.MeshBasicMaterial({ color: 0x000040 })
    : clay
      ? new THREE.MeshStandardMaterial({ color: 0x5c5c5c, roughness: 0.95, metalness: 0.0 })
      : new THREE.MeshStandardMaterial({ color: 0x221f1c, roughness: 0.96, metalness: 0.0 });

  // Base mortar bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.02, 1.6), groutMat);
  bed.position.set(0, -0.015, 0);
  bed.receiveShadow = !mask;
  group.add(bed);

  // Tightly laid worn flagstones with subtle height/tilt variation and narrow natural joints
  const tiles: Array<[number, number, number, number, number, number]> = [
    [-0.38, -0.24, 0.37, 0.30, 0.001, 0.008],
    [0.00, -0.23, 0.38, 0.31, -0.001, -0.006],
    [0.38, -0.24, 0.36, 0.30, 0.001, 0.009],
    [-0.36, 0.08, 0.38, 0.31, -0.001, -0.005],
    [0.02, 0.08, 0.37, 0.30, 0.001, 0.005],
    [0.38, 0.08, 0.35, 0.31, -0.001, -0.007],
    [-0.28, 0.38, 0.42, 0.28, 0.001, 0.006],
    [0.15, 0.38, 0.42, 0.28, -0.001, -0.005],
  ];

  for (let i = 0; i < tiles.length; i++) {
    const [tx, tz, w, d, dy, rot] = tiles[i];
    const geo = new THREE.BoxGeometry(w, 0.024, d, 6, 1, 6);
    const pos = geo.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const edge = Math.max(Math.abs(vx) / (w * 0.5), Math.abs(vz) / (d * 0.5));
      const bump =
        Math.sin(vx * 37 + i * 1.9) * Math.cos(vz * 41 + i * 2.3) * 0.0022 +
        Math.sin(vx * 83 - vz * 79 + i) * 0.0009;
      const bevel = edge > 0.88 && vy > 0 ? -0.0035 * ((edge - 0.88) / 0.12) : 0;
      pos.setY(vi, vy + (vy > 0 ? bump + bevel : 0));
    }
    geo.computeVertexNormals();
    const tile = new THREE.Mesh(geo, stoneMat);
    tile.position.set(tx, -0.012 + dy, tz);
    tile.rotation.y = rot;
    tile.receiveShadow = !mask;
    tile.castShadow = !mask;
    group.add(tile);
  }
  return group;
}

function makeLeaningStone(clay: boolean, mask: boolean): THREE.Mesh {
  // Flat-topped rough-hewn rectangular tomb stone block matching T-A
  const geo = new THREE.BoxGeometry(0.185, 0.115, 0.145, 8, 6, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n =
      Math.sin(x * 38 + y * 29 + z * 21) * 0.0045 +
      Math.cos(z * 47 - y * 33 + x * 19) * 0.0032 +
      Math.sin((x - z) * 74) * 0.0014;
    if (y > -0.052) {
      x += n;
      y += n * 0.45;
      z += n;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  // Weathered rough-hewn grey stone block (T-A, not a smooth cream box)
  const blockTex = !clay && !mask ? makeStoneTexture(0x4a4845, 28) : null;
  const mat = mask
    ? new THREE.MeshBasicMaterial({ color: 0x008080 })
    : clay
      ? new THREE.MeshStandardMaterial({ color: 0x868686, roughness: 0.84, metalness: 0.0 })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, map: blockTex, roughness: 0.94, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sheet_leaning_stone';
  mesh.castShadow = !mask;
  mesh.receiveShadow = !mask;
  mesh.position.set(-0.155, 0.057, -0.015);
  mesh.rotation.set(0.0, 0.18, 0.0);
  return mesh;
}

function applyClayOverride(root: THREE.Object3D): void {
  const clayMat = new THREE.MeshStandardMaterial({
    name: 'sheet_clay_override',
    color: 0x989898,
    roughness: 0.78,
    metalness: 0.0,
  });
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (
        obj.name.includes('flame') ||
        obj.name.includes('smoke') ||
        obj.name.includes('spark')
      ) {
        obj.visible = false;
      } else {
        obj.material = clayMat;
      }
    }
  });
}

function applyMaskOverride(root: THREE.Object3D, tool: SheetTool): void {
  const toolMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x00ff00, side: THREE.DoubleSide });
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x0000ff, side: THREE.DoubleSide });
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.name.includes('flame')) {
        obj.material = flameMat;
      } else if (obj.name.includes('smoke') || obj.name.includes('spark')) {
        obj.material = smokeMat;
      } else if (tool === 'torch' || tool === 'prybar') {
        obj.material = toolMat;
      }
    }
  });
}

export async function mountSheetScene(
  container: HTMLElement,
  options: SheetSceneOptions,
): Promise<{ renderer: THREE.WebGLRenderer; stats: SheetSceneStats; dispose: () => void }> {
  const width = options.width ?? 2720;
  const height = options.height ?? 1530;
  const clay = Boolean(options.clay);
  const mask = Boolean(options.mask);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = mask ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !mask;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Dark warm-grey backdrop matching T-A / T-B (never pitch black!)
  scene.background = new THREE.Color(mask ? 0x000000 : clay ? 0x1e1f22 : 0x262422);

  const isHandView = options.tool.startsWith('hand_');

  // Neutral soft studio PMREM environment (kept low so shadow sides drop naturally like T-A / T-B)
  let envRT: THREE.WebGLRenderTarget | null = null;
  if (!mask) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = clay ? 0.36 : options.tool === 'prybar' ? 0.22 : 0.24;
    roomEnv.dispose();
    pmrem.dispose();
  }

  // One soft key light from the UPPER LEFT (matching T-A / T-B, never flat front-right glare)
  const keyLight = new THREE.DirectionalLight(
    clay ? 0xffffff : options.tool === 'prybar' ? 0xfff0e0 : 0xfff5e8,
    clay ? 2.6 : options.tool === 'prybar' ? 5.2 : 4.2,
  );
  if (isHandView) {
    // Raking 3/4 sculptural key so knuckles, tendons, fingernails & palm creases read cleanly in grey clay
    keyLight.position.set(0.65, 0.55, 0.65);
  } else {
    keyLight.position.set(options.tool === 'prybar' ? -0.78 : -1.05, 1.52, options.tool === 'prybar' ? 0.68 : 0.62);
  }
  keyLight.castShadow = !mask;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.2;
  keyLight.shadow.camera.far = 4.5;
  keyLight.shadow.camera.left = -0.65;
  keyLight.shadow.camera.right = 0.65;
  keyLight.shadow.camera.top = 0.65;
  keyLight.shadow.camera.bottom = -0.65;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.015;
  if (!mask) scene.add(keyLight);

  const rimFill = new THREE.HemisphereLight(
    options.tool === 'prybar' ? 0xead8c8 : 0xe4dfd8,
    0x141210,
    clay ? 0.36 : 0.03,
  );
  if (!mask) scene.add(rimFill);

  if (!isHandView) {
    const floor = makeFlagstoneFloor(clay, mask, options.tool === 'torch');
    scene.add(floor);
  }

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.02, 10);

  let toolRoot: THREE.Object3D;
  if (isHandView) {
    const side = options.tool.includes('left') ? 'left' : 'right';
    const isPalm = options.tool.includes('palm');
    const loadedHand = await loadMpfbHandModel(side);
    loadedHand.applyPose('relaxed');
    const pivot = new THREE.Group();
    pivot.name = `sheet_${options.tool}_pose`;
    pivot.add(loadedHand.group);
    // Hand local axes: fingers toward -Z, dorsal back +Y, palm -Y, wrist +Z.
    // Rotate so fingers point UP (+Y) and dorsal (back) or palmar (palm) faces camera (+Z) squarely.
    pivot.rotation.set(isPalm ? -Math.PI * 0.5 : Math.PI * 0.5, isPalm ? Math.PI : 0, 0);
    pivot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(pivot);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    pivot.position.sub(center);
    scene.add(pivot);
    toolRoot = pivot;

    // Frame closely on the hand itself (wrist to fingertips, upper ~46% of total arm height)
    const handFocusY = size.y * 0.28;
    const dist = size.y * 1.08;
    camera.position.set(0.0, handFocusY, dist);
    camera.lookAt(0.0, handFocusY, 0.0);
  } else if (options.tool === 'torch') {
    const stone = makeLeaningStone(clay, mask);
    scene.add(stone);

    const torchSpec = HERO_TOOL_SPECS.find((s) => s.id === 'torch')!;
    const loadedTorch = await loadHeroTool(torchSpec);
    const procTorch = buildPitchTorch();
    applyHeroGeometrySwaps(procTorch.flameGroup, loadedTorch.geometrySwaps);
    procTorch.update(1.4, !clay);

    // Pose matching T-A: torch resting its cage neck directly on the flat-topped stone block on the left,
    // pommel & lanyard resting on the flagstones to the right, flame rising vertically from the head
    const pivot = new THREE.Group();
    pivot.name = 'sheet_torch_pose';
    pivot.position.set(0.045, 0.088, 0.012);
    pivot.rotation.set(0.03, 0.14, 1.24);
    pivot.add(loadedTorch.root);
    // Keep cohesive tall turbulent flame & grey smoke leaving the longer drum head's mouth vertically (T-A)
    pivot.add(procTorch.flameGroup);
    procTorch.flameGroup.position.set(0.008, 0.282, 0.0);
    procTorch.flameGroup.rotation.z = -1.24;
    procTorch.flameGroup.rotation.x = -0.03;
    scene.add(pivot);
    toolRoot = pivot;

    // Warm flame glow onto the rough stone block and iron cage (T-A)
    if (!clay && !mask) {
      const flameLight = new THREE.PointLight(0xff9e3d, 0.92, 0.65, 2.0);
      flameLight.position.set(-0.205, 0.235, 0.045);
      scene.add(flameLight);
    }

    camera.position.set(0.01, 0.155, 0.78);
    camera.lookAt(-0.02, 0.125, 0.0);
  } else {
    const prybarSpec = HERO_TOOL_SPECS.find((s) => s.id === 'prybar')!;
    const loadedPrybar = await loadHeroTool(prybarSpec);

    // Pose matching T-B: pry bar resting on flagstones on its downward-curving split claw tip (left),
    // vertical folded leather strap (one loop up, one loop down), and flat beveled chisel end (right)
    const pivot = new THREE.Group();
    pivot.name = 'sheet_prybar_pose';
    pivot.position.set(0.02, 0.050, 0.0);
    // Rotate so +Y (claw) points left (-X), claw hook bends DOWN onto flagstones (-Y), strap stands vertical, chisel right (+X)
    pivot.rotation.set(Math.PI * 0.5 + 0.08, -0.12, Math.PI * 0.5 - 0.14);
    pivot.add(loadedPrybar.root);
    scene.add(pivot);
    toolRoot = pivot;

    camera.position.set(0.0, 0.105, 0.52);
    camera.lookAt(0.0, 0.045, 0.0);
  }

  if (clay) {
    applyClayOverride(toolRoot);
  } else if (mask) {
    applyMaskOverride(toolRoot, options.tool);
  }

  renderer.render(scene, camera);

  // Measure triangles & draw calls of the tool alone
  let toolTris = 0;
  let toolDrawCalls = 0;
  toolRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) {
      toolDrawCalls += 1;
      const geo = obj.geometry;
      if (geo.index) {
        toolTris += Math.floor(geo.index.count / 3);
      } else if (geo.attributes.position) {
        toolTris += Math.floor(geo.attributes.position.count / 3);
      }
    }
  });

  const stats: SheetSceneStats = {
    tool: options.tool,
    clay,
    mask,
    triangles: toolTris,
    drawCalls: toolDrawCalls,
  };

  return {
    renderer,
    stats,
    dispose: () => {
      envRT?.dispose();
      renderer.dispose();
    },
  };
}
