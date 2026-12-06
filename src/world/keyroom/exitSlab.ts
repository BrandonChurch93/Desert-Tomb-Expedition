import * as THREE from 'three';

// Exit panel art only, from agent/keyroom-integ-r20 at 9428d6f1. No room-wide look changes.
const FAR_DOOR = {
  baseLinear: [0.2, 0.15, 0.1] as readonly [number, number, number],
  grooveShade: 0.6,
  jointShade: 0.55,
  lipLift: 0.14,
  wear: 0.6,
  streakShade: 0.16,
  footShade: 0.22,
  size: [256, 512] as readonly [number, number],
} as const;

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(iz | 0, 2147483647) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/** Smooth value noise in [-1, 1]; the same point always gives the same value (shared edges stay closed). */
function keyroomNoise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  let v = 0;
  for (let dz = 0; dz <= 1; dz++) {
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        const w = (dx ? ux : 1 - ux) * (dy ? uy : 1 - uy) * (dz ? uz : 1 - uz);
        v += w * hash3(ix + dx, iy + dy, iz + dz, seed);
      }
    }
  }
  return v * 2 - 1;
}

/**
 * Look round 20: the far door's face as a picture of shade (linear, 1 = the stone as it is): a cut panel border, an
 * inner frame, a ringed disc above the middle, two bands and three short strokes below, all shallow and worn, under
 * rain streaks and a dark foot. Laid over the slab's own 0..1 face (1.0 x 2.0 m). Made in code, the same every time.
 */
function createFarDoorReliefTexture(): THREE.DataTexture {
  const f = FAR_DOOR;
  const [w, h] = f.size;
  const cut = new Float32Array(w * h);
  const line = (d: number, half: number): number => Math.exp(-(d * d) / (half * half));
  const box = (x: number, y: number, hx: number, hy: number): number => {
    const dx = Math.abs(x) - hx;
    const dy = Math.abs(y) - hy;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
  };
  const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number): number => {
    const px = x - ax;
    const py = y - ay;
    const ex = bx - ax;
    const ey = by - ay;
    const t = Math.min(1, Math.max(0, (px * ex + py * ey) / (ex * ex + ey * ey)));
    return Math.hypot(px - ex * t, py - ey * t);
  };
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / w - 0.5; // metres across, -0.5..0.5
      const y = ((j + 0.5) / h) * 2 - 1; // metres up, -1..1
      let c = line(box(x, y, 0.4, 0.9), 0.011);
      c = Math.max(c, 0.6 * line(box(x, y, 0.33, 0.83), 0.007));
      const r = Math.hypot(x, y - 0.3);
      c = Math.max(c, 0.9 * line(r - 0.2, 0.009), 0.6 * line(r - 0.135, 0.007), 0.75 * line(r - 0.05, 0.008));
      c = Math.max(c, 0.7 * line(seg(x, y, -0.33, -0.1, 0.33, -0.1), 0.008), 0.55 * line(seg(x, y, -0.33, 0.62, 0.33, 0.62), 0.007));
      for (const sx of [-0.15, 0, 0.15]) c = Math.max(c, 0.6 * line(seg(x, y, sx, -0.62, sx, -0.3), 0.009));
      // worn away in places: the relief is old
      const worn = 0.5 + 0.5 * keyroomNoise3(x * 5.5 + 3.1, y * 5.5 - 1.7, 0.37, 20011);
      cut[j * w + i] = c * (1 - f.wear * Math.min(1, Math.max(0, (worn - 0.35) / 0.4)));
    }
  }
  const data = new Uint8Array(w * h * 4);
  const at = (i: number, j: number): number => cut[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / w - 0.5;
      const y = ((j + 0.5) / h) * 2 - 1;
      const c = cut[j * w + i];
      // the cut's wall toward the light (from the right and above) is a little lighter, the far wall darker
      const slope = (at(i + 1, j) - at(i - 1, j)) * 0.8 + (at(i, j + 1) - at(i, j - 1)) * 0.6;
      const streak = Math.max(0, keyroomNoise3(x * 11 + 0.7, y * 0.9 + 4.2, 1.9, 20023)) * (0.4 + 0.6 * Math.max(0, keyroomNoise3(x * 3.1, y * 2.3, 7.7, 20029) + 0.5));
      const blotch = 0.5 + 0.5 * keyroomNoise3(x * 2.6 - 4.4, y * 2.6 + 1.2, 3.3, 20047);
      const foot = Math.min(1, Math.max(0, (-0.35 - y) / 0.65));
      const rimD = Math.min(0.5 - Math.abs(x), 1 - Math.abs(y));
      const edge = Math.exp(-rimD / 0.045);
      const joint = Math.exp(-(rimD * rimD) / (0.012 * 0.012)); // the dark joint between the slab and the doorway
      let v = (1 - f.grooveShade * c) * (1 + f.lipLift * Math.max(-1, Math.min(1, slope * 2.2)));
      v *= (1 - f.streakShade * Math.min(1, streak * 1.6)) * (0.86 + 0.14 * blotch) * (1 - f.footShade * foot * foot) * (1 - 0.18 * edge) * (1 - f.jointShade * joint);
      const b = Math.round(255 * Math.min(1, Math.max(0, v * 0.92)));
      const o = (j * w + i) * 4;
      data[o] = b;
      data[o + 1] = b;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.name = 'keyroom_far_door_relief';
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/**
 * Uncarved weathered dressed sandstone surface for the Gallery-facing (-Z) reverse side of the
 * exit slab: mottled sedimentary stone grain, subtle vertical dust streaks, darkened foot,
 * perimeter joint shadow, and a matching micro-relief bump map. Carries no carved motif.
 */
function createReverseSlabStoneTextures(): { map: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const f = FAR_DOOR;
  const [w, h] = f.size;
  const albedoData = new Uint8Array(w * h * 4);
  const bumpData = new Uint8Array(w * h * 4);

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / w - 0.5; // metres across, -0.5..0.5
      const y = ((j + 0.5) / h) * 2 - 1; // metres up, -1..1

      // Multi-scale sandstone mottling and horizontal sedimentary bedding (uncarved dressed stone)
      const broad = 0.5 + 0.5 * keyroomNoise3(x * 2.6 + 6.3, y * 2.4 - 3.8, 1.7, 30011);
      const mid = 0.5 + 0.5 * keyroomNoise3(x * 7.2 - 2.1, y * 5.8 + 4.9, 5.2, 30029);
      const fine = 0.5 + 0.5 * keyroomNoise3(x * 16.0 + 1.9, y * 15.0 - 4.3, 3.6, 30037);
      const bedding = 0.5 + 0.5 * keyroomNoise3(x * 2.1 + 1.1, y * 16.0 - 0.8, 2.4, 30047);
      const grain = 0.5 + 0.5 * keyroomNoise3(x * 32.0 + 3.7, y * 32.0 - 5.1, 8.3, 30059);

      // Subtle vertical dust/moisture streaks & worn darkened foot
      const streak =
        Math.max(0, keyroomNoise3(x * 10.5 - 1.4, y * 0.85 + 2.6, 4.1, 30071)) *
        (0.4 + 0.6 * Math.max(0, keyroomNoise3(x * 2.9, y * 2.1, 6.5, 30089) + 0.5));
      const foot = Math.min(1, Math.max(0, (-0.30 - y) / 0.70));

      // Perimeter joint shadow & worn chamfered edge darkening
      const rimD = Math.min(0.5 - Math.abs(x), 1 - Math.abs(y));
      const edge = Math.exp(-rimD / 0.055);
      const joint = Math.exp(-(rimD * rimD) / (0.014 * 0.014));

      // Stone luminance multiplier in linear shade space (preserves base sandstone luminance)
      const v =
        (0.76 + 0.30 * broad + 0.16 * mid + 0.08 * fine) *
        (0.90 + 0.12 * bedding) *
        (0.93 + 0.10 * grain) *
        (1 - f.streakShade * Math.min(1, streak * 1.4)) *
        (1 - f.footShade * foot * foot) *
        (1 - 0.18 * edge) *
        (1 - f.jointShade * joint);

      // Slight warm/cool mineral variation across the sandstone blotches
      const warmTint = 0.95 + 0.10 * broad;
      const coolTint = 1.05 - 0.10 * broad;
      const o = (j * w + i) * 4;
      albedoData[o] = Math.round(255 * Math.min(1, Math.max(0, v * 0.95 * warmTint)));
      albedoData[o + 1] = Math.round(255 * Math.min(1, Math.max(0, v * 0.93)));
      albedoData[o + 2] = Math.round(255 * Math.min(1, Math.max(0, v * 0.89 * coolTint)));
      albedoData[o + 3] = 255;

      // Matching micro-relief heightfield for raking torchlight
      const hVal = Math.min(
        1,
        Math.max(0, 0.35 * mid + 0.25 * fine + 0.20 * bedding + 0.20 * grain - 0.25 * joint),
      );
      const hb = Math.round(255 * hVal);
      bumpData[o] = hb;
      bumpData[o + 1] = hb;
      bumpData[o + 2] = hb;
      bumpData[o + 3] = 255;
    }
  }

  const configure = (data: Uint8Array, name: string): THREE.DataTexture => {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.name = name;
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };

  return {
    map: configure(albedoData, 'keyroom_reverse_stone_albedo'),
    bumpMap: configure(bumpData, 'keyroom_reverse_stone_bump'),
  };
}

export const EXIT_SLAB_RIM_WIDTH_M = 0.06;
export const EXIT_SLAB_PANEL_RECESS_M = 0.06;

function pushSlabQuad(
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[],
  v0: readonly [number, number, number],
  v1: readonly [number, number, number],
  v2: readonly [number, number, number],
  v3: readonly [number, number, number],
  normal: readonly [number, number, number],
): void {
  const base = positions.length / 3;
  positions.push(...v0, ...v1, ...v2, ...v3);
  normals.push(...normal, ...normal, ...normal, ...normal);
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/**
 * Builds the canonical 0.30 m exit slab with a load-bearing structural rim coinciding with the
 * collision box ([-w/2..+w/2], [-h/2..+h/2], [-d/2..+d/2]) and a carved relief panel recessed
 * 0.06 m behind the Key Room (+Z) rim so the relief stays behind bk_keyroom_doorframes without
 * depth fighting or shifting the structural slab off its collider.
 */
export function createExitSlab(
  width: number,
  height: number,
  depth: number,
  rimWidth = EXIT_SLAB_RIM_WIDTH_M,
  panelRecess = EXIT_SLAB_PANEL_RECESS_M,
) {
  const hw = width / 2;
  const hh = height / 2;
  const hd = depth / 2;
  const ix = Math.max(0.05, hw - rimWidth);
  const iy = Math.max(0.05, hh - rimWidth);
  const zp = hd - Math.min(panelRecess, depth * 0.45);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Group 0 (78 indices = 13 quads): structural stone body, Gallery face, load-bearing Key Room rim & reveal cheeks
  // 1. Gallery face (-Z at z = -hd)
  pushSlabQuad(positions, normals, uvs, indices, [hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd], [0, 0, -1]);
  // 2. Left outer edge (-X at x = -hw)
  pushSlabQuad(positions, normals, uvs, indices, [-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-1, 0, 0]);
  // 3. Right outer edge (+X at x = +hw)
  pushSlabQuad(positions, normals, uvs, indices, [hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [1, 0, 0]);
  // 4. Top outer edge (+Y at y = +hh)
  pushSlabQuad(positions, normals, uvs, indices, [-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd], [0, 1, 0]);
  // 5. Bottom outer edge (-Y at y = -hh)
  pushSlabQuad(positions, normals, uvs, indices, [-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]);

  // 6-9. Key Room (+Z) load-bearing perimeter rim at z = +hd (coincides with collision face)
  const rimStartVertex = positions.length / 3;
  pushSlabQuad(positions, normals, uvs, indices, [-hw, -hh, hd], [-ix, -hh, hd], [-ix, hh, hd], [-hw, hh, hd], [0, 0, 1]);
  pushSlabQuad(positions, normals, uvs, indices, [ix, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [ix, hh, hd], [0, 0, 1]);
  pushSlabQuad(positions, normals, uvs, indices, [-ix, iy, hd], [ix, iy, hd], [ix, hh, hd], [-ix, hh, hd], [0, 0, 1]);
  pushSlabQuad(positions, normals, uvs, indices, [-ix, -hh, hd], [ix, -hh, hd], [ix, -iy, hd], [-ix, -iy, hd], [0, 0, 1]);
  const rimVertexCount = positions.length / 3 - rimStartVertex;
  const rimBaseY = new Float32Array(rimVertexCount);
  for (let i = 0; i < rimVertexCount; i++) {
    rimBaseY[i] = positions[(rimStartVertex + i) * 3 + 1];
  }

  // 10-13. Recessed stone reveal cheeks connecting rim (+hd) to carved panel (zp)
  pushSlabQuad(positions, normals, uvs, indices, [-ix, -iy, zp], [-ix, -iy, hd], [-ix, iy, hd], [-ix, iy, zp], [1, 0, 0]);
  pushSlabQuad(positions, normals, uvs, indices, [ix, -iy, hd], [ix, -iy, zp], [ix, iy, zp], [ix, iy, hd], [-1, 0, 0]);
  pushSlabQuad(positions, normals, uvs, indices, [-ix, iy, zp], [ix, iy, zp], [ix, iy, hd], [-ix, iy, hd], [0, -1, 0]);
  pushSlabQuad(positions, normals, uvs, indices, [-ix, -iy, hd], [ix, -iy, hd], [ix, -iy, zp], [-ix, -iy, zp], [0, 1, 0]);

  const edgeIndexCount = indices.length; // 78

  // Group 1 (6 indices = 1 quad): recessed carved relief panel facing Key Room (+Z) at z = zp
  pushSlabQuad(positions, normals, uvs, indices, [-ix, -iy, zp], [ix, -iy, zp], [ix, iy, zp], [-ix, iy, zp], [0, 0, 1]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.clearGroups();
  geo.addGroup(6, edgeIndexCount - 6, 0);
  geo.addGroup(edgeIndexCount, 6, 1);
  geo.addGroup(0, 6, 2);
  geo.userData.rimStartVertex = rimStartVertex;
  geo.userData.rimBaseY = rimBaseY;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const map = createFarDoorReliefTexture();
  const reverseTextures = createReverseSlabStoneTextures();
  const stone = new THREE.MeshStandardMaterial({
    name: 'keyroom_worn_slab_edges', color: new THREE.Color().setRGB(...FAR_DOOR.baseLinear),
    roughness: 0.93, metalness: 0,
  });
  const face = stone.clone();
  face.name = 'keyroom_carved_exit_face';
  face.map = map;
  const reverse = stone.clone();
  reverse.name = 'keyroom_reverse_stone_face';
  reverse.map = reverseTextures.map;
  reverse.bumpMap = reverseTextures.bumpMap;
  reverse.bumpScale = 0.015;
  const mesh = new THREE.Mesh(geo, [stone, face, reverse]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, dispose() {
    geo.dispose();
    stone.dispose();
    face.dispose();
    map.dispose();
    reverse.dispose();
    reverseTextures.map.dispose();
    reverseTextures.bumpMap.dispose();
  } };
}

/**
 * Clamp the +Z load-bearing rim quads so they never extend above the doorway lintel
 * (y = lintelY) where bk_keyroom_shell sits at z = -70.000. Preserves the full 30 cm
 * canonical slab body while eliminating coplanar double faces above the lintel in
 * open and half states.
 */
export function syncExitSlabRimToLintel(
  mesh: THREE.Mesh,
  slabCenterY: number,
  lintelY: number,
): void {
  const geo = mesh.geometry;
  const start = geo.userData.rimStartVertex as number | undefined;
  const baseY = geo.userData.rimBaseY as Float32Array | undefined;
  const pos = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (start === undefined || !baseY || !pos) return;
  const maxLocalY = lintelY - slabCenterY;
  let changed = false;
  for (let i = 0; i < baseY.length; i++) {
    const targetY = Math.min(baseY[i], maxLocalY);
    if (Math.abs(pos.getY(start + i) - targetY) > 1e-6) {
      pos.setY(start + i, targetY);
      changed = true;
    }
  }
  if (changed) {
    pos.needsUpdate = true;
  }
}
