// Hides the hall's staging in code and the first bay's five parts once this hall has loaded.
// Nothing is deleted: every hidden mesh stays in the scene with its flags, and `visible` is all that changes.
// Kept: the kings (staging and the first bay's King 1), the scorpion, the flames, the live torch lights.

import * as THREE from 'three';

/** The staging meshes of the hall's architecture (src/world/gallery/architecture.ts and torches.ts). */
export const ARCH_STAGING_MESH_NAMES: readonly string[] = [
  'gallery_floor_sandstone',
  'gallery_floor_gold_reliefs',
  'gallery_star_ceiling',
  'gallery_painted_walls',
  'gallery_carved_beams_and_doorways',
  'gallery_gilded_pillars',
  'gallery_gilded_trim',
  'gallery_stone_plinths_and_bases',
  'gallery_sand_drifts_and_cone',
  'gallery_torch_sconces_bronze',
  'gallery_torch_brackets_iron',
];

/** The first bay's five parts (src/world/gallery/bay1/loader.ts); its King 1 stays. */
export const BAY1_ARCH_PART_NAMES: readonly string[] = [
  'bay1_plinth_left1',
  'bay1_pillar_left2',
  'bay1_torch_left2',
  'bay1_wall_left_bay1',
  'bay1_floor_bay1',
];

/** Hides the staging architecture among the gallery's meshes. Returns the names it hid. */
export function hideArchitectureStaging(stagingMeshes: readonly THREE.Object3D[]): string[] {
  const hidden: string[] = [];
  for (const mesh of stagingMeshes) {
    if (ARCH_STAGING_MESH_NAMES.includes(mesh.name)) {
      mesh.visible = false;
      mesh.userData.hiddenBy = 'gallery.architecture';
      hidden.push(mesh.name);
    }
  }
  return hidden;
}

/** Hides the first bay's five architecture parts under its group. Returns the names it hid. */
export function hideBay1Architecture(bay1Group: THREE.Object3D | null | undefined): string[] {
  const hidden: string[] = [];
  if (!bay1Group) return hidden;
  for (const child of bay1Group.children) {
    if (BAY1_ARCH_PART_NAMES.includes(child.name)) {
      child.visible = false;
      child.userData.hiddenBy = 'gallery.architecture';
      hidden.push(child.name);
    }
  }
  return hidden;
}
