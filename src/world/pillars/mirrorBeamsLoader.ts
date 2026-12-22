import * as THREE from 'three';

/**
 * The light beams between the bronze mirrors of the Hall of Pillars as a made mesh and a baked map (part
 * `pillars.mirror-beams`; Ruling 538mi: a code-drawn effect gets a part row, then a made version).
 *
 * Until this the four legs of `pillars_mirror_beams` were made in code (`makeBeamPart`, ./geometry.ts) and the
 * beam's three profiles along a leg (the dip in mid span, the feather at the ends, where the glow at a mirror
 * sits) were worked out in its shader (SHAFT_FRAGMENT, ./softFx.ts). Now the legs come from hall_mirror_beams.glb
 * and the three profiles from hall_mirror_beam_profile.png, both written by
 * pipeline/pillars/build_hall_mirror_beams.mjs with the same numbers.
 *
 * What depends on the eye or on time stays in the shader: the soft rim, the drifting dust, the sparkle.
 * Nothing here touches a light, which legs are drawn, or when the beam shows. The made mesh has the same
 * corners in the same order, so the hall's draw range per leg (./index.ts) holds as it is.
 * If either file fails to load nothing is changed: the legs made in code stand, still counted as a stand-in.
 */

export const HALL_MIRROR_BEAMS_PART_ID = 'pillars.mirror-beams';
export const HALL_MIRROR_BEAMS_NODE = 'hall_mirror_beams';
export const HALL_MIRROR_BEAMS_GLB_URL = '/assets/pillars_treasury/hall_mirror_beams.glb';
export const HALL_MIRROR_BEAM_PROFILE_URL = '/assets/pillars_treasury/hall_mirror_beam_profile.png';

export interface HallMirrorBeamsIo {
  readonly loadGlb: (url: string) => Promise<THREE.Object3D>;
  readonly loadTexture: (url: string) => Promise<THREE.Texture>;
}

export interface LoadedHallMirrorBeams {
  readonly geometry: THREE.BufferGeometry;
  readonly profile: THREE.Texture;
  readonly dispose: () => void;
}

/**
 * The made legs out of a loaded file. The mesh is found by the name the file gave it (the GLTF loader may hand
 * it back as `<node>_1` with the file's name on `userData.name`).
 */
export function madeMirrorBeamsFrom(root: THREE.Object3D): THREE.BufferGeometry {
  let found: THREE.Mesh | null = null;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (found || !m.isMesh) return;
    if (m.name === HALL_MIRROR_BEAMS_NODE || m.userData?.name === HALL_MIRROR_BEAMS_NODE || m.parent?.name === HALL_MIRROR_BEAMS_NODE) found = m;
  });
  const mesh = found as THREE.Mesh | null;
  if (!mesh) throw new Error(`no mesh named ${HALL_MIRROR_BEAMS_NODE} in the file`);
  const g = mesh.geometry;
  if (!g.getAttribute('position') || !g.getAttribute('normal') || !g.getAttribute('uv')) {
    throw new Error(`${HALL_MIRROR_BEAMS_NODE} has no points, no normals or no UVs`);
  }
  return g;
}

/** The baked profile is read as plain numbers: no colour change, no smaller copies, top row at v = 0. */
export function prepareMirrorBeamProfile(map: THREE.Texture): THREE.Texture {
  map.colorSpace = THREE.NoColorSpace;
  map.flipY = false;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/**
 * Puts the made legs and the baked profile on the beam and names its part row. Refuses (and changes nothing) if
 * the made mesh has not the corners the hall's draw range counts on.
 */
export function adoptHallMirrorBeamsMade(
  beams: THREE.Mesh,
  material: THREE.ShaderMaterial,
  made: { geometry: THREE.BufferGeometry; profile: THREE.Texture },
): () => void {
  const codeGeometry = beams.geometry;
  const want = codeGeometry.getAttribute('position').count;
  const got = made.geometry.getAttribute('position').count;
  if (got !== want || made.geometry.getIndex() !== null) {
    throw new Error(`${HALL_MIRROR_BEAMS_NODE}: ${got} corners${made.geometry.getIndex() ? ', indexed' : ''}; the hall draws ${want}, not indexed`);
  }
  const userDataBefore = beams.userData;
  // the legs that are drawn now stay the legs that are drawn
  made.geometry.setDrawRange(codeGeometry.drawRange.start, codeGeometry.drawRange.count);
  beams.geometry = made.geometry;
  material.uniforms.uProfileMap.value = made.profile;
  material.uniforms.uHasProfileMap.value = 1.0;
  beams.userData = { ...beams.userData, partId: HALL_MIRROR_BEAMS_PART_ID, isStandIn: false, standin: false };
  return () => {
    codeGeometry.setDrawRange(beams.geometry.drawRange.start, beams.geometry.drawRange.count);
    beams.geometry = codeGeometry;
    material.uniforms.uProfileMap.value = null;
    material.uniforms.uHasProfileMap.value = 0.0;
    beams.userData = userDataBefore;
  };
}

export async function loadHallMirrorBeamsAsset(
  beams: THREE.Mesh,
  material: THREE.ShaderMaterial,
  io: HallMirrorBeamsIo,
  isDisposed: () => boolean,
): Promise<LoadedHallMirrorBeams | null> {
  if (isDisposed()) return null;
  const freeGlb = (root: THREE.Object3D): void => {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat?.dispose?.();
    });
  };
  const [glb, map] = await Promise.allSettled([io.loadGlb(HALL_MIRROR_BEAMS_GLB_URL), io.loadTexture(HALL_MIRROR_BEAM_PROFILE_URL)]);
  if (glb.status !== 'fulfilled' || map.status !== 'fulfilled' || isDisposed()) {
    if (glb.status === 'fulfilled') freeGlb(glb.value);
    if (map.status === 'fulfilled') map.value.dispose();
    return null; // the legs made in code stay, flagged as a stand-in
  }
  let undo: () => void;
  let geometry: THREE.BufferGeometry;
  const profile = prepareMirrorBeamProfile(map.value);
  try {
    geometry = madeMirrorBeamsFrom(glb.value);
    undo = adoptHallMirrorBeamsMade(beams, material, { geometry, profile });
  } catch {
    freeGlb(glb.value);
    profile.dispose();
    return null;
  }
  // the file's own materials are not used
  glb.value.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat?.dispose?.();
  });
  return {
    geometry,
    profile,
    dispose: () => {
      undo();
      geometry.dispose();
      profile.dispose();
    },
  };
}
