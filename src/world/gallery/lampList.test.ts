// Unit tests for the hall's lamp list (src/world/gallery/lighting.ts, createGalleryLampList): which live lamps the
// hall's stone reads, that the choice never depends on the camera, and that every other program stays as it was.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyGalleryFireLight,
  createGalleryLampList,
  createGalleryLightUniforms,
  GALLERY_LAMP_LIST_MAX,
} from './lighting';

const FIXED_REACH = 14.5;

function lamp(name: string, at: [number, number, number], reach: number, intensity = 2, decay = 1.7): THREE.PointLight {
  const light = new THREE.PointLight(0xffa25c, intensity, reach, decay);
  light.name = name;
  light.position.set(...at);
  return light;
}

function world() {
  const scene = new THREE.Scene();
  const hall = new THREE.Group();
  hall.position.set(0, 0, -87);
  scene.add(hall);
  const lamps = {
    camp: lamp('camp_lamp', [0, 0, 52], 4.2),
    torch: lamp('fixed_torch_left_2', [-3.4, -0.8, -77.3], FIXED_REACH, 0.6),
    unlit: lamp('fixed_torch_left_9', [-3.4, -0.8, -101.8], FIXED_REACH, 0),
    fill: lamp('fore_fill', [0, -1, -9], 9),
    hidden: lamp('hidden_fill', [0, -1, -80], 9),
    layered: lamp('other_layer_fill', [0, -1, -80], 9),
    carried: lamp('phase3_carried_torch_light', [0.3, -1.9, -74], 11.5, 3.1),
    endless: lamp('no_reach_lamp', [0, 0, 300], 0),
  };
  const hiddenParent = new THREE.Group();
  hiddenParent.visible = false;
  hiddenParent.add(lamps.hidden);
  lamps.layered.layers.set(5);
  scene.add(lamps.camp, lamps.torch, lamps.unlit, hiddenParent, lamps.layered, lamps.carried, lamps.endless);
  hall.add(lamps.fill); // world z -96
  scene.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(43, 16 / 9, 0.1, 500);
  camera.position.set(0, -1.85, -78);
  camera.lookAt(0, -1.6, -70.3);
  camera.updateMatrixWorld(true);
  const uniforms = createGalleryLightUniforms({ fixedLightDistances: [FIXED_REACH, FIXED_REACH] });
  const box = new THREE.Box3(new THREE.Vector3(-4.4, -3.5, -104.5), new THREE.Vector3(4.4, 3, -70));
  let frame = 0;
  const renderer = () => ({ info: { render: { frame: ++frame } } }) as unknown as THREE.WebGLRenderer;
  return { scene, lamps, camera, uniforms, box, renderer };
}

describe('gallery lamp list (the live lamps the hall stone reads)', () => {
  it('keeps every lamp that can add light to the stone, in three\'s order, and leaves out only exact zeros', () => {
    const w = world();
    const list = createGalleryLampList({ fixed: w.uniforms.uGalleryFixed });
    list.box.copy(w.box);
    list.update(w.renderer(), w.scene, w.camera);
    // out: camp lamp (reach ends 118 m short), unlit torch (intensity 0), hidden lamp, lamp on another layer
    expect(list.names()).toEqual(['fore_fill', 'fixed_torch_left_2', 'phase3_carried_torch_light', 'no_reach_lamp']);
    expect(list.uniforms.uGalleryLampCount.value).toBe(4);
    expect(list.fixedGlint).toBe(true);
  });

  it('writes each lamp the way three writes its own point lights', () => {
    const w = world();
    const list = createGalleryLampList({ fixed: w.uniforms.uGalleryFixed });
    list.box.copy(w.box);
    list.update(w.renderer(), w.scene, w.camera);
    const k = list.names().indexOf('phase3_carried_torch_light');
    const light = w.lamps.carried;
    const position = new THREE.Vector3().setFromMatrixPosition(light.matrixWorld).applyMatrix4(w.camera.matrixWorldInverse);
    const colour = new THREE.Color().copy(light.color).multiplyScalar(light.intensity);
    expect(list.uniforms.uGalleryLampPos.value[k].toArray()).toEqual(position.toArray());
    expect(list.uniforms.uGalleryLampColor.value[k].toArray()).toEqual([colour.r, colour.g, colour.b]);
    expect(list.uniforms.uGalleryLampReach.value[k].toArray()).toEqual([11.5, 1.7]);
    expect(list.uniforms.uGalleryLampPos.value).toHaveLength(GALLERY_LAMP_LIST_MAX);
  });

  it('chooses by the lamps and the stone alone: any camera gives the same list', () => {
    const w = world();
    const list = createGalleryLampList({ fixed: w.uniforms.uGalleryFixed });
    list.box.copy(w.box);
    const seen: string[] = [];
    for (let z = -100; z <= -66; z += 0.5) {
      w.camera.position.set(Math.sin(z) * 3, -1.85, z);
      w.camera.lookAt(0, -1.6, z > -70 ? -60 : -70.3);
      w.camera.updateMatrixWorld(true);
      list.update(w.renderer(), w.scene, w.camera);
      seen.push(list.names().join(','));
    }
    expect(new Set(seen).size).toBe(1);
  });

  it('follows the carried torch: in the list while it burns within reach, out when it is put out or too far', () => {
    const w = world();
    const list = createGalleryLampList({ fixed: w.uniforms.uGalleryFixed });
    list.box.copy(w.box);
    const has = () => {
      w.scene.updateMatrixWorld(true);
      list.update(w.renderer(), w.scene, w.camera);
      return list.names().includes('phase3_carried_torch_light');
    };
    expect(has()).toBe(true);
    w.lamps.carried.position.set(0, -1.9, -70 + 11.4); // 11.4 m before the stone: still reaches
    expect(has()).toBe(true);
    w.lamps.carried.position.set(0, -1.9, -70 + 11.6); // 11.6 m: its falloff is exactly 0 on all the stone
    expect(has()).toBe(false);
    w.lamps.carried.position.set(0.3, -1.9, -74);
    w.lamps.carried.intensity = 0;
    expect(has()).toBe(false);
    w.lamps.carried.intensity = 3.1;
    w.lamps.carried.visible = false;
    expect(has()).toBe(false);
  });

  it('leaves the fixed wall torches out only when asked to', () => {
    const w = world();
    const list = createGalleryLampList({ fixed: w.uniforms.uGalleryFixed, fixedGlint: false });
    list.box.copy(w.box);
    list.update(w.renderer(), w.scene, w.camera);
    expect(list.fixedGlint).toBe(false);
    expect(list.names()).toEqual(['fore_fill', 'phase3_carried_torch_light', 'no_reach_lamp']);
  });

  it('asks a fixedGlint function at every draw, for the fixed torches alone', () => {
    const w = world();
    // as the south end wall does: the glint is kept unless the camera stands before the wall (here: z under -70.6)
    const list = createGalleryLampList({
      fixed: w.uniforms.uGalleryFixed,
      fixedGlint: (camera) => camera.matrixWorld.elements[14] > -70.6,
    });
    list.box.copy(w.box);
    expect(list.fixedGlint).toBe(true); // its programs keep the fixed torches' own lines
    const at = (z: number) => {
      w.camera.position.set(0, -1.85, z);
      w.camera.updateMatrixWorld(true);
      list.update(w.renderer(), w.scene, w.camera);
      return list.names();
    };
    expect(at(-78)).toEqual(['fore_fill', 'phase3_carried_torch_light', 'no_reach_lamp']);
    expect(at(-70.7)).toEqual(['fore_fill', 'phase3_carried_torch_light', 'no_reach_lamp']);
    expect(at(-70.5)).toEqual(['fore_fill', 'fixed_torch_left_2', 'phase3_carried_torch_light', 'no_reach_lamp']);
    expect(at(-69)).toEqual(['fore_fill', 'fixed_torch_left_2', 'phase3_carried_torch_light', 'no_reach_lamp']);
    expect(at(-78)).toEqual(['fore_fill', 'phase3_carried_torch_light', 'no_reach_lamp']);
  });

  it('gives the listed stone its own program and leaves every other program as it was', () => {
    const compile = (mode: 'stock' | 'list' | 'noFixedGlint') => {
      const mat = new THREE.MeshStandardMaterial();
      const uniforms = createGalleryLightUniforms({ bakeLampColor: [1.0, 0.6, 0.27] });
      const lampList =
        mode === 'stock'
          ? undefined
          : createGalleryLampList({ fixed: uniforms.uGalleryFixed, fixedGlint: mode === 'list' });
      applyGalleryFireLight(mat, { uniforms, instanced: true, decodeRgbmPow4: false, mirrorOnlyWhereUsed: true, lampList });
      const fakeShader = {
        uniforms: {} as Record<string, { value: unknown }>,
        vertexShader: '#include <common>\n#include <uv_vertex>\n',
        fragmentShader: '#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>\n',
      };
      mat.onBeforeCompile(fakeShader as never, {} as never);
      const key = mat.customProgramCacheKey();
      mat.dispose();
      return { fragment: fakeShader.fragmentShader, key, uniforms: fakeShader.uniforms, lampList };
    };
    const stock = compile('stock');
    const list = compile('list');
    const noGlint = compile('noFixedGlint');

    // stock: three's own loop over all its point lights, no list uniforms, the key the hall had before
    expect(stock.fragment).toContain('pointLight = pointLights[ i ];');
    expect(stock.fragment).not.toContain('uGalleryLamp');
    expect(stock.uniforms.uGalleryLampCount).toBeUndefined();
    expect(stock.key).toBe('gallery_fire_light_v2_inst_lin_std_lean');

    // list: a real loop over the list, the same lines inside it, the fixed torches' glint rule kept
    expect(list.key).toBe('gallery_fire_light_v2_inst_lin_std_lean_lamps');
    expect(list.fragment).not.toContain('pointLight = pointLights[ i ];');
    expect(list.fragment).toContain('for ( int galleryLamp = 0; galleryLamp < uGalleryLampCount; galleryLamp ++ ) {');
    expect(list.fragment).toContain(`uniform vec3 uGalleryLampPos[ ${GALLERY_LAMP_LIST_MAX} ];`);
    expect(list.fragment).toContain('getPointLightInfo( pointLight, geometryPosition, directLight );');
    expect(list.fragment).toContain('abs( pointLight.distance - uGalleryFixed.x ) < 0.001');
    expect(list.uniforms.uGalleryLampCount).toBe(list.lampList?.uniforms.uGalleryLampCount);
    // the other kinds of light keep three's loops
    expect(list.fragment).toContain('spotLight = spotLights[ i ];');
    expect(list.fragment).toContain('directionalLight = directionalLights[ i ];');

    // no fixed glint: its own program again, and the fixed-torch rule is not in it
    expect(noGlint.key).toBe('gallery_fire_light_v2_inst_lin_std_lean_lampsnofixed');
    expect(noGlint.fragment).toContain('for ( int galleryLamp = 0; galleryLamp < uGalleryLampCount; galleryLamp ++ ) {');
    expect(noGlint.fragment).not.toContain('abs( pointLight.distance - uGalleryFixed.x ) < 0.001');
  });
});
