import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildEscapeUnit } from './index';
import { buildFrontUnit } from '../front/index';
import { HERO_TOOL_SPECS } from '../../hands/heroLoader';
import { buildExplorerHandsPair } from '../../hands/models';
import { withDesktopMask, withDesktopHeldTools } from '../../hands/desktopPrybar';

describe('Order 417: named escape/front runtime materials and F10 held mask scale/offset', () => {
  it('gives every escape runtime material (including prebuilt night framing & collapse FX) a non-empty name', () => {
    const host = new THREE.Group();
    const esc = buildEscapeUnit({ seed: 1922, stageMapUploads: false });
    host.add(esc.group);
    esc.attachInPassWarmup(host);

    const names = new Set<string>();
    const unnamed: string[] = [];
    esc.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.material) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat.name || mat.name.trim().length === 0) {
          unnamed.push(`${obj.name || '(unnamed mesh)'}:${mat.type}`);
        } else {
          names.add(mat.name);
        }
      }
    });

    expect(unnamed).toEqual([]);
    for (const expected of [
      'escape_debris_spark',
      'escape_night_sky_dome_mat',
      'escape_night_s13a_rock_mat',
      'escape_night_mouth_rock_mat',
      'escape_night_collapse_dust_mat',
      'escape_night_mist_s13a_mat',
      'escape_night_impact_halo_s13a_mat',
      'escape_night_mist_s13b_mat',
      'escape_night_camp_shadow_mat',
      'escape_night_sand_floor_s13b_mat',
      'escape_night_sand_spill_s13b_mat',
      'escape_collapse_torch_flame_mat',
      'escape_collapse_torch_glow_mat',
      'escape_collapse_flagstones_mat',
      'escape_collapse_dust_falloff_mat',
      'escape_collapse_ceiling_vault_mat',
    ]) {
      expect(names.has(expected), `missing material name ${expected}`).toBe(true);
    }

    esc.dispose();
  });

  it('pre-creates front_rim_dust_veil (front_rim_dust_veil_mat) and front_sand_wisp synchronously on buildFrontArea', () => {
    const front = buildFrontUnit({ seed: 1922 });
    const veil = front.group.getObjectByName('front_rim_dust_veil') as THREE.Mesh | undefined;
    expect(veil).toBeDefined();
    expect((veil!.material as THREE.Material).name).toBe('front_rim_dust_veil_mat');
    expect(veil!.visible).toBe(false);

    const wisp = front.group.getObjectByName('front_sand_wisp_1') as THREE.Mesh | undefined;
    expect(wisp).toBeDefined();
    expect((wisp!.material as THREE.Material).name).toBe('front_sand_wisp');

    front.dispose();
  });

  it('F10: keeps held golden mask compact and tucked into the lower-right desktop corner', () => {
    const maskSpec = HERO_TOOL_SPECS.find((s) => s.id === 'mask');
    expect(maskSpec).toBeDefined();
    expect(maskSpec!.localScale!).toBeLessThanOrEqual(0.60);
    expect(maskSpec!.localScale!).toBeGreaterThanOrEqual(0.45);
    expect(maskSpec!.localPosition![1]).toBeLessThanOrEqual(0.07);

    const scene = new THREE.Scene();
    const pair = buildExplorerHandsPair();
    scene.add(pair.root);
    const cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 200);
    cam.position.set(0, 1.56, 0);
    cam.updateMatrixWorld(true);

    const mask = new THREE.Group();
    mask.name = 'tool_mask';
    scene.add(mask);

    const measureDesktopPos = (fn: (cb: () => void) => void): THREE.Vector3 => {
      const localPos = new THREE.Vector3();
      fn(() => {
        scene.updateMatrixWorld(true);
        const worldPos = new THREE.Vector3();
        mask.getWorldPosition(worldPos);
        localPos.copy(cam.worldToLocal(worldPos));
      });
      return localPos;
    };

    const singlePos = measureDesktopPos((cb) => withDesktopMask(cam, pair, mask, cb));
    const dualPos = measureDesktopPos((cb) =>
      withDesktopHeldTools(cam, pair, { right: { obj: mask, grip: 'mask' } }, cb),
    );

    for (const pos of [singlePos, dualPos]) {
      expect(pos.x).toBeGreaterThan(0.25);
      expect(pos.y).toBeLessThan(-0.18);
      expect(pos.z).toBeLessThan(-0.58);
    }

    pair.dispose();
  });
});
