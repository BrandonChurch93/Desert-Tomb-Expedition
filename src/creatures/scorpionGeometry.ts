// Procedural sculpted BufferGeometry builders for the Phase 3 giant desert scorpion.
// Pure Three.js BufferGeometry math (zero external assets, 100% deterministic).
//
// Anatomical look targets: S09, T-G, T-H (kit/02-SUBJECT.md, kit/04-LOOK.md):
// - Bevelled shield-shaped prosoma/cephalothorax with anterior notch & ocular tubercle
// - 7 overlapping arched mesosoma tergite plates with dorsal ridges & dusty crevices
// - 5 keeled metasoma tail segments + bulbous venomous telson smoothly lofted into curved stinger
// - Dual serrated chelicerae mandibles & 8 glossy dark ocelli eyes (2 median + 6 lateral)
// - Two massive articulated pedipalps (coxa/femur, patella, bulbous palm + serrated fixed/moving fingers)
// - Eight 4-segment articulated legs (coxa/trochanter/femur + patella/tibia/tarsus/claws + fine setae)

import * as THREE from 'three';

interface LoftRing {
  center: [number, number, number];
  tangent: [number, number, number];
  up: [number, number, number];
  rx: number;
  ry: number;
  /** Optional dorsal ridge pinch / keel sharpness [0..1]. */
  keel?: number;
  /** Optional flat ventral flattening [0..1]. */
  flatBottom?: number;
  /** Per-ring vertex color tint (RGB in [0..1.4]). */
  color: [number, number, number];
  /** V texture coordinate along spine. */
  v: number;
}

/** Ensures a BufferGeometry is non-indexed and has position, normal, uv, and color attributes. */
function normalizeForMerge(
  src: THREE.BufferGeometry,
  tint: [number, number, number] = [1, 1, 1],
): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  const pos = g.getAttribute('position');
  const count = pos.count;

  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  if (!g.getAttribute('uv')) {
    const uvs = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.5 + 0.5;
      uvs[i * 2 + 1] = pos.getZ(i) * 0.5 + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  const existingColor = g.getAttribute('color');
  if (!existingColor) {
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tint[0];
      colors[i * 3 + 1] = tint[1];
      colors[i * 3 + 2] = tint[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  } else if (tint[0] !== 1 || tint[1] !== 1 || tint[2] !== 1) {
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = existingColor.getX(i) * tint[0];
      colors[i * 3 + 1] = existingColor.getY(i) * tint[1];
      colors[i * 3 + 2] = existingColor.getZ(i) * tint[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return g;
}

/** Merges multiple BufferGeometries into a single BufferGeometry (1 draw call). */
export function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = geos.map((g) => normalizeForMerge(g));
  let totalVerts = 0;
  for (const g of normalized) {
    totalVerts += g.getAttribute('position').count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const g of normalized) {
    const pos = g.getAttribute('position');
    const norm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const col = g.getAttribute('color');
    const n = pos.count;

    for (let i = 0; i < n; i++) {
      const i3 = (offset + i) * 3;
      const i2 = (offset + i) * 2;
      positions[i3] = pos.getX(i);
      positions[i3 + 1] = pos.getY(i);
      positions[i3 + 2] = pos.getZ(i);

      normals[i3] = norm.getX(i);
      normals[i3 + 1] = norm.getY(i);
      normals[i3 + 2] = norm.getZ(i);

      uvs[i2] = uv.getX(i);
      uvs[i2 + 1] = uv.getY(i);

      colors[i3] = col.getX(i);
      colors[i3 + 1] = col.getY(i);
      colors[i3 + 2] = col.getZ(i);
    }
    offset += n;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds a closed lofted mesh from an array of cross-section rings with optional
 * dorsal keels, ventral flattening, and per-ring vertex color shading.
 */
function buildLoft(rings: LoftRing[], radialSegs: number, capStart = true, capEnd = true): THREE.BufferGeometry {
  const numRings = rings.length;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const tVec = new THREE.Vector3();
  const uVec = new THREE.Vector3();
  const rVec = new THREE.Vector3();
  const nUp = new THREE.Vector3();

  for (let ri = 0; ri < numRings; ri++) {
    const ring = rings[ri];
    tVec.set(ring.tangent[0], ring.tangent[1], ring.tangent[2]).normalize();
    uVec.set(ring.up[0], ring.up[1], ring.up[2]).normalize();
    rVec.crossVectors(uVec, tVec).normalize();
    if (rVec.lengthSq() < 1e-6) {
      rVec.set(1, 0, 0);
    }
    nUp.crossVectors(tVec, rVec).normalize();

    const keel = ring.keel ?? 0;
    const flatBottom = ring.flatBottom ?? 0;

    for (let si = 0; si <= radialSegs; si++) {
      const u = si / radialSegs;
      const theta = u * Math.PI * 2;
      let cx = Math.cos(theta);
      let cy = Math.sin(theta);

      // Optional flat ventral underside for body & carapace plates
      if (flatBottom > 0 && cy < 0) {
        cy *= 1 - flatBottom * 0.55;
      }
      // Optional paired dorsal/lateral chitin carinae ridges
      let ridgeScale = 1.0;
      if (keel > 0) {
        const kWave = Math.cos(theta * 4);
        ridgeScale += keel * 0.14 * Math.max(0, kWave);
      }

      const px = ring.center[0] + rVec.x * (cx * ring.rx * ridgeScale) + nUp.x * (cy * ring.ry * ridgeScale);
      const py = ring.center[1] + rVec.y * (cx * ring.rx * ridgeScale) + nUp.y * (cy * ring.ry * ridgeScale);
      const pz = ring.center[2] + rVec.z * (cx * ring.rx * ridgeScale) + nUp.z * (cy * ring.ry * ridgeScale);

      positions.push(px, py, pz);
      uvs.push(u * 2.0, ring.v);

      // Subtle dorsal dust highlight vs darker ventral underside
      const dorsalLift = cy > 0 ? 1.0 + cy * 0.18 : 0.72 + (1 + cy) * 0.28;
      colors.push(
        ring.color[0] * dorsalLift,
        ring.color[1] * dorsalLift,
        ring.color[2] * dorsalLift,
      );
    }
  }

  for (let ri = 0; ri < numRings - 1; ri++) {
    for (let si = 0; si < radialSegs; si++) {
      const a = ri * cols + si;
      const b = (ri + 1) * cols + si;
      const c = (ri + 1) * cols + (si + 1);
      const d = ri * cols + (si + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capStart) {
    const r0 = rings[0];
    const centerIdx = positions.length / 3;
    positions.push(r0.center[0], r0.center[1], r0.center[2]);
    uvs.push(0.5, r0.v);
    colors.push(r0.color[0] * 0.75, r0.color[1] * 0.75, r0.color[2] * 0.75);
    for (let si = 0; si < radialSegs; si++) {
      indices.push(centerIdx, si + 1, si);
    }
  }

  if (capEnd) {
    const rN = rings[numRings - 1];
    const base = (numRings - 1) * cols;
    const centerIdx = positions.length / 3;
    positions.push(rN.center[0], rN.center[1], rN.center[2]);
    uvs.push(0.5, rN.v);
    colors.push(rN.color[0] * 0.75, rN.color[1] * 0.75, rN.color[2] * 0.75);
    for (let si = 0; si < radialSegs; si++) {
      indices.push(centerIdx, base + si, base + si + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1. Combined hero carapace: bevelled prosoma/cephalothorax + 7 overlapping arched mesosoma
 * tergite plates + median ocular tubercle + sternal under-plate (1 draw call).
 * Total carapace length: z in [-1.32, +1.18] (~2.50 m body carapace; ~3.0 m with chelicerae & folded claws/tail).
 */
export function buildCarapaceGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // A. Bevelled shield-shaped Prosoma / Cephalothorax (z in [+0.20, +1.18])
  const prosomaRings: LoftRing[] = [
    { center: [0, -0.02, 1.18], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.20, ry: 0.08, flatBottom: 0.8, keel: 0.25, color: [0.85, 0.82, 0.78], v: 0.0 },
    { center: [0, 0.03, 1.08], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.42, ry: 0.16, flatBottom: 0.85, keel: 0.45, color: [0.95, 0.90, 0.84], v: 0.2 },
    { center: [0, 0.07, 0.88], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.54, ry: 0.22, flatBottom: 0.85, keel: 0.55, color: [1.05, 0.98, 0.88], v: 0.5 },
    { center: [0, 0.08, 0.56], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.58, ry: 0.24, flatBottom: 0.85, keel: 0.50, color: [1.08, 1.00, 0.89], v: 0.8 },
    { center: [0, 0.06, 0.24], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.56, ry: 0.22, flatBottom: 0.85, keel: 0.35, color: [0.76, 0.70, 0.64], v: 1.0 },
  ];
  parts.push(buildLoft(prosomaRings, 14, true, true));

  // Raised median ocular tubercle & brow ridges on anterior prosoma
  const tubercle = new THREE.SphereGeometry(0.11, 8, 6);
  tubercle.scale(1.25, 0.55, 1.55);
  tubercle.translate(0, 0.24, 0.84);
  parts.push(normalizeForMerge(tubercle, [0.92, 0.88, 0.84]));
  tubercle.dispose();

  // Anterior carapace brow horns flanking the chelicerae
  for (const s of [-1, 1]) {
    const brow = new THREE.ConeGeometry(0.10, 0.24, 6);
    brow.rotateX(Math.PI * 0.46);
    brow.rotateY(s * 0.22);
    brow.translate(s * 0.27, 0.08, 1.13);
    parts.push(normalizeForMerge(brow, [0.88, 0.84, 0.80]));
    brow.dispose();
  }

  // B. 7 overlapping arched Mesosoma tergite plates (z in [-1.30, +0.28])
  // Tergites 0..6 progressively widen at mid-body then taper cleanly into the metasoma tail base.
  const tergiteSpecs = [
    { z: 0.16, rx: 0.58, ry: 0.24, len: 0.25, y: 0.065 },
    { z: -0.05, rx: 0.60, ry: 0.25, len: 0.26, y: 0.072 },
    { z: -0.27, rx: 0.59, ry: 0.25, len: 0.26, y: 0.070 },
    { z: -0.49, rx: 0.55, ry: 0.23, len: 0.25, y: 0.062 },
    { z: -0.70, rx: 0.48, ry: 0.21, len: 0.24, y: 0.052 },
    { z: -0.90, rx: 0.39, ry: 0.19, len: 0.23, y: 0.042 },
    { z: -1.10, rx: 0.29, ry: 0.16, len: 0.24, y: 0.036 },
  ];

  for (let i = 0; i < tergiteSpecs.length; i++) {
    const t = tergiteSpecs[i];
    const half = t.len * 0.5;
    // Slight dusty mottling on dorsal center, dark crevice at front/back overlap edges
    const dustTone: [number, number, number] = i % 2 === 0 ? [1.10, 1.00, 0.88] : [0.98, 0.90, 0.80];
    const plateRings: LoftRing[] = [
      { center: [0, t.y - 0.02, t.z + half], tangent: [0, 0, 1], up: [0, 1, 0], rx: t.rx * 0.90, ry: t.ry * 0.86, flatBottom: 0.85, keel: 0.25, color: [0.62, 0.56, 0.50], v: i * 0.25 },
      { center: [0, t.y + 0.01, t.z + half * 0.35], tangent: [0, 0, 1], up: [0, 1, 0], rx: t.rx, ry: t.ry, flatBottom: 0.85, keel: 0.55, color: dustTone, v: i * 0.25 + 0.08 },
      { center: [0, t.y + 0.015, t.z - half * 0.45], tangent: [0, 0, 1], up: [0, 1, 0], rx: t.rx * 1.02, ry: t.ry * 1.03, flatBottom: 0.85, keel: 0.60, color: dustTone, v: i * 0.25 + 0.18 },
      { center: [0, t.y - 0.025, t.z - half], tangent: [0, 0, 1], up: [0, 1, 0], rx: t.rx * 0.84, ry: t.ry * 0.80, flatBottom: 0.85, keel: 0.20, color: [0.54, 0.48, 0.44], v: i * 0.25 + 0.25 },
    ];
    parts.push(buildLoft(plateRings, 12, true, true));
  }

  // The dorsal plates alone form a hollow lid: rolled onto one side, its
  // leg sockets and mouthparts would carry the entire animal through the
  // floor. Give the fallback the shallow ventral sternum the sculpt has.
  const sternum = new THREE.SphereGeometry(1, 12, 6);
  sternum.scale(.47, .16, .94);
  sternum.translate(0, -.11, .04);
  parts.push(normalizeForMerge(sternum, [.58, .53, .49]));
  sternum.dispose();

  return mergeGeometries(parts);
}

/**
 * 2. Glossy dark eye cluster: 2 larger median eyes on the ocular tubercle + 3 lateral ocelli per side (1 draw call).
 */
export function buildEyeClusterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Median eyes
  for (const s of [-1, 1]) {
    const med = new THREE.IcosahedronGeometry(0.036, 1);
    med.translate(s * 0.055, 0.275, 0.88);
    parts.push(med);
  }
  // 3 lateral ocelli per side along anterior-lateral carapace margin
  const latOffsets: Array<[number, number, number]> = [
    [0.24, 0.155, 1.07],
    [0.29, 0.150, 1.02],
    [0.33, 0.145, 0.96],
  ];
  for (const s of [-1, 1]) {
    for (const [x, y, z] of latOffsets) {
      const lat = new THREE.OctahedronGeometry(0.022, 1);
      lat.translate(s * x, y, z);
      parts.push(lat);
    }
  }
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * 3. Sculpted toothed chelicera mandible (1 draw call per side).
 */
export function buildCheliceraGeometry(sideSign: -1 | 1): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Basal hand of mandible
  const baseRings: LoftRing[] = [
    { center: [0, 0, 0], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.065, ry: 0.06, color: [0.75, 0.70, 0.65], v: 0 },
    { center: [0, -0.01, 0.10], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.08, ry: 0.075, keel: 0.3, color: [0.95, 0.90, 0.85], v: 0.5 },
    { center: [-sideSign * 0.02, -0.02, 0.19], tangent: [0, 0, 1], up: [0, 1, 0], rx: 0.05, ry: 0.045, color: [0.85, 0.75, 0.68], v: 1.0 },
  ];
  parts.push(buildLoft(baseRings, 8, true, true));

  // Upper & lower curved fangs
  for (const fangSign of [-1, 1]) {
    const fang = new THREE.ConeGeometry(0.028, 0.14, 6);
    fang.rotateX(Math.PI * 0.5 + fangSign * 0.18);
    fang.rotateZ(sideSign * 0.25);
    fang.translate(-sideSign * 0.03, fangSign * 0.032 - 0.01, 0.22);
    parts.push(normalizeForMerge(fang, [0.88, 0.58, 0.48]));
    fang.dispose();
  }

  return mergeGeometries(parts);
}

/**
 * 4. Sculpted keeled metasoma tail segment (indices 0..4, 1 draw call per segment).
 * Extends from y = 0 to y = len along local +Y.
 */
export function buildTailSegmentGeometry(len: number, radius: number, segIndex: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const taper = 0.86;
  const rMid = radius * 1.06;
  const rTop = radius * taper;

  // Main keeled exoskeleton cylinder
  const rings: LoftRing[] = [
    { center: [0, 0.0, 0], tangent: [0, 1, 0], up: [0, 0, 1], rx: radius * 0.78, ry: radius * 0.78, keel: 0.15, color: [0.58, 0.54, 0.50], v: 0.0 },
    { center: [0, len * 0.12, 0], tangent: [0, 1, 0], up: [0, 0, 1], rx: radius, ry: radius * 1.04, keel: 0.55, color: [0.95, 0.90, 0.84], v: 0.15 },
    { center: [0, len * 0.52, -radius * 0.08], tangent: [0, 1, 0], up: [0, 0, 1], rx: rMid, ry: rMid * 1.08, keel: 0.75, color: [1.05, 0.98, 0.90], v: 0.55 },
    { center: [0, len * 0.88, -radius * 0.04], tangent: [0, 1, 0], up: [0, 0, 1], rx: rTop * 1.05, ry: rTop * 1.06, keel: 0.65, color: [0.96, 0.90, 0.84], v: 0.88 },
    { center: [0, len, 0], tangent: [0, 1, 0], up: [0, 0, 1], rx: rTop * 0.76, ry: rTop * 0.76, keel: 0.15, color: [0.55, 0.50, 0.46], v: 1.0 },
  ];
  parts.push(buildLoft(rings, 10, true, true));

  // Paired dorsal-posterior armor spines / serrations on each metasoma segment
  for (const s of [-1, 1]) {
    const spine = new THREE.ConeGeometry(radius * 0.18, radius * 0.55, 5);
    spine.rotateX(-0.35);
    spine.rotateZ(-s * 0.30);
    spine.translate(s * radius * 0.56, len * 0.78, -radius * 0.65);
    parts.push(normalizeForMerge(spine, [0.90 + segIndex * 0.02, 0.82, 0.76]));
    spine.dispose();
  }

  return mergeGeometries(parts);
}

/**
 * 5. Bulbous venomous telson smoothly lofted into the curved razor-sharp aculeus stinger barb (1 draw call).
 * Base at y = 0, vesicle spans y in [0, 0.36], curved aculeus stinger curves forward toward +Z to tip ~(0, 0.61, 0.18).
 */
export function buildTelsonAndStingerGeometry(vesicleLen: number, vesicleRadius: number): THREE.BufferGeometry {
  const rings: LoftRing[] = [
    // Joint neck at base
    { center: [0, 0.00, 0.00], tangent: [0, 1, 0], up: [0, 0, 1], rx: vesicleRadius * 0.52, ry: vesicleRadius * 0.52, keel: 0.1, color: [0.65, 0.42, 0.36], v: 0.0 },
    // Swelling ampulla / venom gland
    { center: [0, vesicleLen * 0.25, -0.02], tangent: [0, 1, -0.08], up: [0, 0, 1], rx: vesicleRadius * 1.05, ry: vesicleRadius * 1.15, keel: 0.25, color: [0.95, 0.52, 0.42], v: 0.22 },
    { center: [0, vesicleLen * 0.55, -0.03], tangent: [0, 1, 0.0], up: [0, 0, 1], rx: vesicleRadius * 1.18, ry: vesicleRadius * 1.28, keel: 0.20, color: [1.05, 0.58, 0.46], v: 0.45 },
    { center: [0, vesicleLen * 0.82, -0.01], tangent: [0, 0.96, 0.28], up: [0, 0, 1], rx: vesicleRadius * 0.90, ry: vesicleRadius * 0.98, keel: 0.15, color: [0.95, 0.48, 0.38], v: 0.62 },
    // Transition into curved aculeus stinger barb
    { center: [0, vesicleLen * 1.02, 0.03], tangent: [0, 0.86, 0.51], up: [0, 0, 1], rx: vesicleRadius * 0.46, ry: vesicleRadius * 0.50, color: [0.85, 0.38, 0.30], v: 0.74 },
    { center: [0, vesicleLen + 0.11, 0.085], tangent: [0, 0.74, 0.67], up: [0, 0, 1], rx: vesicleRadius * 0.28, ry: vesicleRadius * 0.30, color: [0.76, 0.30, 0.24], v: 0.86 },
    { center: [0, vesicleLen + 0.20, 0.145], tangent: [0, 0.58, 0.81], up: [0, 0, 1], rx: vesicleRadius * 0.13, ry: vesicleRadius * 0.14, color: [0.62, 0.22, 0.18], v: 0.95 },
    // Razor-sharp venomous tip
    { center: [0, vesicleLen + 0.255, 0.185], tangent: [0, 0.45, 0.89], up: [0, 0, 1], rx: 0.008, ry: 0.008, color: [0.45, 0.16, 0.14], v: 1.0 },
  ];
  return buildLoft(rings, 12, true, true);
}

/**
 * 6a. Pedipalp upper arm (coxa + sculpted keeled femur + pale elbow membrane cuff, 1 draw call per side).
 * Extends from x = 0 to x = sideSign * 0.95.
 */
export function buildClawUpperGeometry(sideSign: -1 | 1): THREE.BufferGeometry {
  const s = sideSign;
  const parts: THREE.BufferGeometry[] = [];
  const rings: LoftRing[] = [
    { center: [s * 0.0, 0.0, 0.0], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.14, ry: 0.13, keel: 0.2, color: [0.72, 0.68, 0.64], v: 0.0 },
    { center: [s * 0.16, 0.02, 0.03], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.16, ry: 0.15, keel: 0.55, color: [1.02, 0.96, 0.88], v: 0.2 },
    { center: [s * 0.52, 0.03, 0.04], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.17, ry: 0.15, keel: 0.65, color: [1.08, 1.00, 0.90], v: 0.55 },
    { center: [s * 0.84, 0.01, 0.01], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.15, ry: 0.14, keel: 0.45, color: [0.95, 0.90, 0.85], v: 0.86 },
    // Pale flexible elbow membrane cuff visible in T-G & T-H
    { center: [s * 0.95, 0.0, 0.0], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.125, ry: 0.12, keel: 0.05, color: [1.28, 1.20, 1.08], v: 1.0 },
  ];
  parts.push(buildLoft(rings, 10, true, true));

  // Anterior armor tubercles along femur ridge
  for (let i = 0; i < 3; i++) {
    const bump = new THREE.ConeGeometry(0.035, 0.09, 5);
    bump.rotateX(Math.PI * 0.48);
    bump.translate(s * (0.28 + i * 0.22), 0.04, 0.15);
    parts.push(normalizeForMerge(bump, [0.92, 0.86, 0.80]));
    bump.dispose();
  }
  return mergeGeometries(parts);
}

/**
 * 6b. Pedipalp forearm (broad keeled patella + wrist condyle, 1 draw call per side).
 * Extends from x = 0 to x = sideSign * 0.90.
 */
export function buildClawForearmGeometry(sideSign: -1 | 1): THREE.BufferGeometry {
  const s = sideSign;
  const parts: THREE.BufferGeometry[] = [];
  const rings: LoftRing[] = [
    { center: [s * 0.0, 0.0, 0.0], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.13, ry: 0.125, keel: 0.1, color: [1.25, 1.18, 1.06], v: 0.0 },
    { center: [s * 0.18, 0.02, 0.02], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.17, ry: 0.16, keel: 0.55, color: [0.98, 0.92, 0.86], v: 0.2 },
    { center: [s * 0.50, 0.03, 0.03], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.19, ry: 0.17, keel: 0.65, color: [1.06, 0.98, 0.88], v: 0.56 },
    { center: [s * 0.80, 0.01, 0.01], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.17, ry: 0.16, keel: 0.45, color: [0.92, 0.88, 0.84], v: 0.88 },
    { center: [s * 0.90, 0.0, 0.0], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.14, ry: 0.14, keel: 0.15, color: [0.76, 0.72, 0.68], v: 1.0 },
  ];
  parts.push(buildLoft(rings, 10, true, true));

  // Inner medial patellar spur
  const spur = new THREE.ConeGeometry(0.05, 0.14, 5);
  spur.rotateX(Math.PI * 0.5);
  spur.translate(s * 0.36, 0.01, 0.18);
  parts.push(normalizeForMerge(spur, [0.86, 0.80, 0.76]));
  spur.dispose();

  return mergeGeometries(parts);
}

/**
 * 6c. Pedipalp massive bulbous pitted palm (manus) + curved serrated fixed pincer finger (1 draw call per side).
 * Extends from x = 0 to tip near x = sideSign * 1.04.
 */
export function buildClawPalmGeometry(sideSign: -1 | 1): THREE.BufferGeometry {
  const s = sideSign;
  const parts: THREE.BufferGeometry[] = [];

  // Massive bulbous manus (palm) matching S09, T-G, T-H
  const palmRings: LoftRing[] = [
    { center: [s * 0.0, 0.0, 0.0], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.15, ry: 0.15, keel: 0.15, color: [0.74, 0.70, 0.66], v: 0.0 },
    { center: [s * 0.16, 0.02, 0.02], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.25, ry: 0.22, keel: 0.35, color: [0.98, 0.92, 0.86], v: 0.25 },
    { center: [s * 0.34, 0.03, 0.03], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.27, ry: 0.24, keel: 0.35, color: [1.04, 0.96, 0.88], v: 0.55 },
    { center: [s * 0.50, 0.04, 0.04], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.20, ry: 0.17, keel: 0.25, color: [0.94, 0.86, 0.80], v: 0.82 },
    // Smooth transition into curved fixed upper pincer finger
    { center: [s * 0.68, 0.08, 0.06], tangent: [s * 0.96, 0.18, 0.12], up: [0, 1, 0], rx: 0.11, ry: 0.095, keel: 0.20, color: [0.88, 0.72, 0.64], v: 0.92 },
    { center: [s * 0.88, 0.095, 0.08], tangent: [s * 0.96, -0.10, 0.18], up: [0, 1, 0], rx: 0.068, ry: 0.062, color: [0.82, 0.56, 0.46], v: 0.97 },
    { center: [s * 1.03, 0.055, 0.095], tangent: [s * 0.86, -0.46, 0.20], up: [0, 1, 0], rx: 0.018, ry: 0.018, color: [0.68, 0.34, 0.26], v: 1.0 },
  ];
  parts.push(buildLoft(palmRings, 12, true, true));

  // Serrated crushing teeth along the underside of the fixed pincer finger
  for (let i = 0; i < 4; i++) {
    const tooth = new THREE.ConeGeometry(0.026 - i * 0.003, 0.058, 5);
    tooth.rotateX(Math.PI); // point downward toward movable finger
    tooth.translate(s * (0.58 + i * 0.105), 0.035 - i * 0.004, 0.055 + i * 0.008);
    parts.push(normalizeForMerge(tooth, [0.92, 0.72, 0.60]));
    tooth.dispose();
  }

  return mergeGeometries(parts);
}

/**
 * 6d. Pedipalp articulated movable serrated pincer finger (1 draw call per side).
 * Extends from x = 0 to tip near x = sideSign * 0.54.
 */
export function buildClawMovableFingerGeometry(sideSign: -1 | 1): THREE.BufferGeometry {
  const s = sideSign;
  const parts: THREE.BufferGeometry[] = [];

  const fingerRings: LoftRing[] = [
    { center: [s * 0.0, 0.0, 0.0], tangent: [s, 0, 0], up: [0, 1, 0], rx: 0.095, ry: 0.085, color: [0.82, 0.76, 0.70], v: 0.0 },
    { center: [s * 0.18, -0.02, 0.03], tangent: [s, -0.06, 0.14], up: [0, 1, 0], rx: 0.082, ry: 0.072, keel: 0.2, color: [0.90, 0.78, 0.70], v: 0.38 },
    { center: [s * 0.38, -0.01, 0.06], tangent: [s * 0.96, 0.16, 0.18], up: [0, 1, 0], rx: 0.055, ry: 0.048, color: [0.82, 0.56, 0.46], v: 0.76 },
    { center: [s * 0.54, 0.035, 0.085], tangent: [s * 0.84, 0.48, 0.22], up: [0, 1, 0], rx: 0.016, ry: 0.016, color: [0.68, 0.34, 0.26], v: 1.0 },
  ];
  parts.push(buildLoft(fingerRings, 8, true, true));

  // Serrated crushing teeth along top edge of movable finger
  for (let i = 0; i < 4; i++) {
    const tooth = new THREE.ConeGeometry(0.024 - i * 0.003, 0.052, 5);
    tooth.translate(s * (0.10 + i * 0.10), 0.042 + i * 0.002, 0.02 + i * 0.014);
    parts.push(normalizeForMerge(tooth, [0.92, 0.72, 0.60]));
    tooth.dispose();
  }

  return mergeGeometries(parts);
}

/**
 * 7a. Walking leg upper segment: coxa/trochanter base + arched sculpted femur + knee condyle + sensory setae (1 draw call).
 * Extends along local +X from 0 to `femurLen`.
 */
export function buildLegFemurGeometry(femurLen: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const rings: LoftRing[] = [
    // Coxa/trochanter socket
    { center: [0.0, 0.0, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.085, ry: 0.085, color: [0.68, 0.62, 0.56], v: 0.0 },
    { center: [femurLen * 0.12, 0.015, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.095, ry: 0.082, keel: 0.4, color: [1.14, 1.06, 0.96], v: 0.15 },
    // Sculpted arched femur shaft
    { center: [femurLen * 0.50, 0.028, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.072, ry: 0.068, keel: 0.5, color: [1.02, 0.96, 0.88], v: 0.55 },
    { center: [femurLen * 0.88, 0.012, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.068, ry: 0.066, keel: 0.35, color: [0.95, 0.90, 0.85], v: 0.90 },
    // Rounded knee condyle joint
    { center: [femurLen, 0.0, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.074, ry: 0.074, keel: 0.1, color: [1.18, 1.10, 1.00], v: 1.0 },
  ];
  parts.push(buildLoft(rings, 8, true, true));

  // Fine sensory setae spines along dorsal femur ridge
  for (let i = 0; i < 3; i++) {
    const seta = new THREE.ConeGeometry(0.009, 0.09, 4);
    seta.rotateZ(-0.45);
    seta.translate(femurLen * (0.30 + i * 0.24), 0.095, 0);
    parts.push(normalizeForMerge(seta, [0.85, 0.72, 0.58]));
    seta.dispose();
  }

  return mergeGeometries(parts);
}

/**
 * 7b. Walking leg lower segment: patella + tapered tibia + tarsus + twin ungues claws + setae (1 draw call).
 * Extends along local +X from 0 to `tibiaLen` (exact foot tip at x = tibiaLen, y = 0, z = 0).
 */
export function buildLegTibiaGeometry(tibiaLen: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const rings: LoftRing[] = [
    // Patella knee cap
    { center: [0.0, 0.0, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.068, ry: 0.068, color: [1.15, 1.08, 0.98], v: 0.0 },
    { center: [tibiaLen * 0.18, 0.015, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.066, ry: 0.064, keel: 0.45, color: [0.98, 0.92, 0.86], v: 0.18 },
    // Tapered tibia
    { center: [tibiaLen * 0.56, 0.010, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.052, ry: 0.050, keel: 0.40, color: [0.94, 0.88, 0.82], v: 0.56 },
    // Basitarsus / tarsus ankle joint
    { center: [tibiaLen * 0.80, 0.002, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.044, ry: 0.042, keel: 0.25, color: [1.08, 0.96, 0.84], v: 0.80 },
    // Tapered pretarsus at exact foot tip
    { center: [tibiaLen * 0.96, 0.0, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.024, ry: 0.024, color: [0.84, 0.62, 0.50], v: 0.96 },
    { center: [tibiaLen, 0.0, 0.0], tangent: [1, 0, 0], up: [0, 1, 0], rx: 0.008, ry: 0.008, color: [0.68, 0.40, 0.30], v: 1.0 },
  ];
  parts.push(buildLoft(rings, 8, true, true));

  // Twin curved ungues (tarsal claws) at the foot tip (do not extend past x = tibiaLen so floor contact stays exact)
  for (const s of [-1, 1]) {
    const claw = new THREE.ConeGeometry(0.012, 0.075, 4);
    claw.rotateZ(-Math.PI * 0.48);
    claw.rotateY(s * 0.32);
    claw.translate(tibiaLen - 0.036, 0.0, s * 0.018);
    parts.push(normalizeForMerge(claw, [0.76, 0.44, 0.34]));
    claw.dispose();
  }

  // Fine sensory setae bristles along tibia/tarsus
  for (let i = 0; i < 3; i++) {
    const seta = new THREE.ConeGeometry(0.007, 0.085, 4);
    seta.rotateZ(-0.55);
    seta.translate(tibiaLen * (0.28 + i * 0.24), 0.068, 0);
    parts.push(normalizeForMerge(seta, [0.85, 0.72, 0.58]));
    seta.dispose();
  }

  return mergeGeometries(parts);
}
