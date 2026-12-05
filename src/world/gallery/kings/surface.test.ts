// Unit tests for the kings-only surface calibration (src/world/gallery/kings/surface.ts).
import { describe, expect, it } from 'vitest';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import * as THREE from 'three';
import {
  KING_NORMAL_SCALE,
  KING_NORMAL_SCALE_MULTIPLIER,
  KING_SATIN,
  KING_TUNE_DEFAULT,
  applyKingSatinGold,
  kingTuneForSlot,
} from './surface';
import { KING3_DRAMATIC_LEAN, KING3_RUBBLE, king3GravelChips, king3LeanOffVerticalDeg, king3RubbleBlocks } from './spec';
import { IN_WORK_KINGS, KING3_RUBBLE_LIGHT, buildKing3Rubble, setKing3RubbleLit } from './loader';

describe('src/world/gallery/kings/surface (kings-only relief scale)', () => {
  it('multiplies the shared gold relief scale and leaves the shared number alone', () => {
    expect(KING_NORMAL_SCALE).toBeCloseTo(
      GALLERY_LIGHTING_CONFIG.goldNormalScale * KING_NORMAL_SCALE_MULTIPLIER,
      6,
    );
  });

  it('gives the kings crisper relief than the smooth pillar gold, without overshoot', () => {
    expect(KING_NORMAL_SCALE).toBeGreaterThan(GALLERY_LIGHTING_CONFIG.goldNormalScale);
    expect(KING_NORMAL_SCALE).toBeLessThanOrEqual(1.25);
  });
});

describe('src/world/gallery/kings/surface (burnished antique gold)', () => {
  it('keeps the shared numbers inside the range the gallery-8-r4 fault asks for', () => {
    expect(KING_SATIN.metalness).toBeGreaterThanOrEqual(0.82);
    expect(KING_SATIN.metalness).toBeLessThanOrEqual(0.88);
    // round 8: floor raised a little above the round-4 range (waxy hotspots)
    expect(KING_SATIN.roughnessFloor).toBeGreaterThanOrEqual(0.28);
    expect(KING_SATIN.roughnessFloor).toBeLessThanOrEqual(0.34);
    // round 8: the ram-horned king's purple beard is cut in red toward indigo, with no extra blue
    const beard = kingTuneForSlot('right_2').blueTint as readonly number[];
    expect(beard[0]).toBeLessThan(beard[2]);
    expect(beard[2]).toBeLessThan(1);
    expect(KING_SATIN.mirrorFill).toBeLessThanOrEqual(0.25);
    expect(KING_SATIN.kneeStart).toBeLessThan(KING_SATIN.kneeCeiling);
    expect(KING_SATIN.kneeCeiling).toBeLessThan(1);
  });

  it('balances the king beside the Bay 2 torch down and deepens the blue robe, by place in the hall', () => {
    expect(kingTuneForSlot('left_2').exposure).toBeLessThan(1);
    expect(kingTuneForSlot('right_3').enamelGain).toBeLessThan(KING_TUNE_DEFAULT.enamelGain);
    expect(kingTuneForSlot('right_3').enamelSaturation).toBeGreaterThan(KING_TUNE_DEFAULT.enamelSaturation);
    expect(kingTuneForSlot('right_3').enamelRoughnessCap).toBeLessThan(KING_TUNE_DEFAULT.enamelRoughnessCap);
    // King 1 round 18: the front left statue holds its own finish (polished gold) and its own exposure and contrast; its enamel is the default's
    const k1 = kingTuneForSlot('left_1');
    expect(k1.finish).toBeDefined();
    expect(k1.contrast).toBeGreaterThan(KING_TUNE_DEFAULT.contrast);
    expect(k1.enamelSaturation).toBeLessThan(KING_TUNE_DEFAULT.enamelSaturation); // round 19: the collar's paint calmer than the default's
    // round 19: the contrast is held to the gold alone, and the paint's own gain brings the robe's blue up
    expect(k1.finish?.paintContrast).toBe(0);
    expect(k1.enamelGain).toBeGreaterThan(KING_TUNE_DEFAULT.enamelGain);
    expect(k1.blueLift).toBe(KING_TUNE_DEFAULT.blueLift);
    expect(k1.saturation).toBe(KING_TUNE_DEFAULT.saturation);
    expect(k1.finish?.roughnessFloor).toBeCloseTo(0.32, 5); // round 19: raised to steady the reflections that wandered
    expect(k1.finish?.grainRoughness).toBeCloseTo(0.02, 5); // round 21: half the grain (the lead: a noisy sparkle; T-D: soft, broad highlights)
    expect(k1.finish?.grainColour).toBeCloseTo(0.02, 5);
    for (const slot of ['left_2', 'left_3', 'left_4', 'right_1', 'right_2', 'right_3', 'right_4']) {
      expect(kingTuneForSlot(slot).finish).toBeUndefined();
    }
    expect(KING_TUNE_DEFAULT.finish).toBeUndefined();
    expect(kingTuneForSlot(undefined)).toBe(KING_TUNE_DEFAULT);
    expect(KING_TUNE_DEFAULT.contrast).toBe(1);
    // round 6: the two midground kings that blew out pale are balanced down; King 2's lapis gets the full lift
    expect(kingTuneForSlot('left_3').exposure).toBeLessThan(1);
    expect(kingTuneForSlot('right_3').exposure).toBeLessThan(1);
    expect(kingTuneForSlot('left_2').blueLift).toBe(1);
    expect(KING_SATIN.cavityFloor).toBeGreaterThan(0.4);
    expect(KING_SATIN.cavityFloor).toBeLessThan(1);
    expect(KING_SATIN.outSaturation).toBeLessThan(1);
    expect(kingTuneForSlot('left_2').contrast).toBeGreaterThan(1);
    // round 5: the gold's own tint leans from orange toward yellow-gold (green and blue up against red)
    expect(KING_SATIN.warmTint[1]).toBeGreaterThan(KING_SATIN.warmTint[0]);
    expect(KING_SATIN.warmTint[2]).toBeGreaterThan(KING_SATIN.warmTint[1]);
  });

  it('leaves every other slot\'s shader text and cache key as the main line has them (King 1 round 19)', () => {
    // length and FNV-1a of the fragment text and of the cache key, taken from origin/main's surface.ts (85d53cd0) on the
    // same stub shader; only `left_1` (the front left statue, with its own finish) may differ
    const fnv = (text: string): string => {
      let h = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return `${text.length}:${h.toString(16)}`;
    };
    const run = (slot: string | undefined): [string, string] => {
      const material = new THREE.MeshStandardMaterial();
      material.onBeforeCompile = () => {};
      material.customProgramCacheKey = () => 'fire';
      applyKingSatinGold(material, kingTuneForSlot(slot));
      const shader = {
        uniforms: {},
        fragmentShader:
          '#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <lights_fragment_end>\n#include <opaque_fragment>',
      };
      (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, null);
      return [fnv(shader.fragmentShader), fnv(material.customProgramCacheKey())];
    };
    const shared: [string, string] = ['2810:89ccc27f', '42:5e37dce7'];
    const main: Record<string, [string, string]> = {
      left_2: ['2810:afbe024c', '49:33f67846'],
      left_3: ['2810:efae1b13', '52:f9d99b8e'],
      right_2: ['2810:d144ddbf', '53:87d4635d'],
      right_3: ['2810:c00c424c', '50:5a5cb72'],
    };
    expect(run(undefined)).toEqual(shared);
    for (const side of ['left', 'right']) {
      for (let n = 1; n <= 8; n++) {
        const slot = `${side}_${n}`;
        if (slot === 'left_1') continue;
        expect(run(slot), slot).toEqual(main[slot] ?? shared);
      }
    }
    // the front left statue's own text differs, and holds its contrast to the gold alone
    const k1 = run('left_1');
    expect(k1[0]).not.toBe(shared[0]);
    expect(k1[1]).not.toBe(shared[1]);
  });

  it('chains onto the fire light patch, adds no emissive and no constant light', () => {
    const material = new THREE.MeshStandardMaterial();
    let prevCalled = 0;
    material.onBeforeCompile = () => {
      prevCalled += 1;
    };
    material.customProgramCacheKey = () => 'fire';
    applyKingSatinGold(material, kingTuneForSlot('left_2'));
    const shader = {
      uniforms: {},
      fragmentShader:
        '#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <lights_fragment_end>\n#include <opaque_fragment>',
    };
    (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, null);
    expect(prevCalled).toBe(1);
    expect(material.customProgramCacheKey()).toContain('fire_king_gold_v3_0.36_');
    expect(shader.fragmentShader).toContain('metalnessFactor *= 0.860');
    expect(shader.fragmentShader).toContain('roughnessFactor = max( roughnessFactor, 0.310 )');
    expect(shader.fragmentShader).toContain('outgoingLight *= 0.360');
    // patina: cavities from the map's occlusion channel darken and roughen the gold; no light is added
    expect(shader.fragmentShader).toContain('kingGold *= mix( 1.080, 0.500, kingCavity )');
    expect(shader.fragmentShader).toContain('kingGrain');
    expect(KING_SATIN.cavityFloor).toBeGreaterThanOrEqual(0.48);
    expect(KING_SATIN.cavityFloor).toBeLessThanOrEqual(0.52);
    expect(shader.fragmentShader).toContain('texelMetalness.r');
    // the mirror fill is scaled by the baked fire sheets; the knee and the balance scale light already there
    expect(shader.fragmentShader).toContain('galleryLight * uGalleryGain');
    expect(shader.fragmentShader.indexOf('kingMax')).toBeLessThan(shader.fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(shader.fragmentShader).not.toContain('totalEmissiveRadiance +=');
    expect(material.emissive.getHex()).toBe(0);
  });
});

describe('src/world/gallery/kings/spec (King 3, round 4 lean)', () => {
  it('leans about 20 degrees off the vertical, inward and forward, and steps inward on its plinth', () => {
    expect(king3LeanOffVerticalDeg()).toBeGreaterThan(18);
    expect(king3LeanOffVerticalDeg()).toBeLessThan(23);
    expect(KING3_DRAMATIC_LEAN.inwardDeg).toBeGreaterThan(0);
    expect(KING3_DRAMATIC_LEAN.forwardDeg).toBeGreaterThan(0);
    expect(KING3_DRAMATIC_LEAN.offsetM[0]).toBeGreaterThan(0);
    // the soles stay over the plinth's top (plinth 1.6 m wide, centred 0.4 m inward of the king's slot)
    expect(KING3_DRAMATIC_LEAN.offsetM[0]).toBeLessThanOrEqual(0.8);
  });

  it('is the placement the loader gives King 3 at left 3', () => {
    const king3 = IN_WORK_KINGS.find((k) => k.slot === 'left_3')!;
    expect(king3.localOriginPlacement!.tiltZDeg).toBe(KING3_DRAMATIC_LEAN.forwardDeg);
    expect(king3.localOriginPlacement!.tiltXDeg).toBe(KING3_DRAMATIC_LEAN.inwardDeg);
    expect(king3.localOriginPlacement!.offsetM).toEqual(KING3_DRAMATIC_LEAN.offsetM);
  });

  it('lays a substantial, seeded cluster of broken stone at the leaning base, settled into the sand', () => {
    const a = king3RubbleBlocks();
    expect(a).toEqual(king3RubbleBlocks());
    expect(a.length).toBe(KING3_RUBBLE.chunks.length + KING3_RUBBLE.floorCount + KING3_RUBBLE.wedges.length);
    expect(Math.max(...a.map((b) => Math.max(...b.halfSize)))).toBeGreaterThan(0.3);
    for (const b of a) {
      // inside the hall's aisle side of the left plinths, clear of the walker's line down the middle
      expect(b.position[0]).toBeGreaterThan(-4.3);
      expect(b.position[0] + b.halfSize[0]).toBeLessThan(-1.2);
      // every floor block is partly below the floor line, none wholly
      if (b.baseY === KING3_RUBBLE.floorY) {
        expect(b.position[1] - b.halfSize[1]).toBeLessThan(KING3_RUBBLE.floorY);
        expect(b.position[1] + b.halfSize[1]).toBeGreaterThan(KING3_RUBBLE.floorY);
      }
    }
  });

  it('spreads a dense apron of small sand-dusted chips around the blocks (fault gallery-5-r5)', () => {
    const chips = king3GravelChips();
    expect(chips).toEqual(king3GravelChips());
    expect(chips.length).toBeGreaterThanOrEqual(300);
    for (const c of chips) {
      expect(Math.max(...c.halfSize)).toBeLessThan(0.1);
      expect(c.position[0]).toBeLessThanOrEqual(-1.0);
      expect(c.position[1] - c.halfSize[1]).toBeLessThan(KING3_RUBBLE.floorY);
      expect(c.dust).toBeGreaterThanOrEqual(0.4);
    }
  });

  it('paints the rubble grey-tan limestone, darker at the contact, lit, rough and without gloss or emissive', () => {
    const mesh = buildKing3Rubble();
    expect(mesh.userData.blocks).toBe(king3RubbleBlocks().length);
    expect(mesh.userData.chips).toBe(king3GravelChips().length);
    expect(mesh.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    const mat = mesh.material as THREE.MeshStandardMaterial;
    expect(mat.vertexColors).toBe(true);
    expect(mat.roughness).toBe(1);
    expect(mat.metalness).toBe(0);
    expect(mat.envMapIntensity).toBe(0);
    expect(mat.emissive.getHex()).toBe(0);
    const pos = mesh.geometry.getAttribute('position');
    expect(mesh.geometry.getAttribute('normal').count).toBe(pos.count);
    const col = mesh.geometry.getAttribute('color');
    expect(col.count).toBe(pos.count);
    const sum = [0, 0, 0];
    const low = [0, 0, 0];
    const high = [0, 0, 0];
    let nLow = 0;
    let nHigh = 0;
    for (let i = 0; i < col.count; i++) {
      const rgb = [col.getX(i), col.getY(i), col.getZ(i)];
      for (let k = 0; k < 3; k++) {
        expect(rgb[k]).toBeGreaterThanOrEqual(0);
        expect(rgb[k]).toBeLessThanOrEqual(1);
        sum[k] += rgb[k];
      }
      const y = pos.getY(i);
      if (y < KING3_RUBBLE.floorY + 0.03) {
        nLow += 1;
        low[0] += rgb[0];
      } else if (y > KING3_RUBBLE.floorY + 0.18 && y < KING3_RUBBLE.plinthTopY - 0.1) {
        nHigh += 1;
        high[0] += rgb[0];
      }
    }
    // warm: red over green over blue, and nowhere near grey (linear values)
    // round 7: grey-tan limestone, not ochre: still red over green over blue, but close (linear values)
    expect(sum[0]).toBeGreaterThan(sum[1]);
    expect(sum[1]).toBeGreaterThan(sum[2]);
    expect(sum[0]).toBeLessThan(sum[1] * 2.2); // the ochre of round 5 stood near 3
    expect(nLow).toBeGreaterThan(0);
    expect(nHigh).toBeGreaterThan(0);
    expect(low[0] / nLow).toBeLessThan(high[0] / nHigh);
    mesh.geometry.dispose();
  });

  it('stands the rubble in the floor\'s firelight: a share for every corner, nought with the torches out, and a soft contact shadow', () => {
    const mesh = buildKing3Rubble();
    const pos = mesh.geometry.getAttribute('position');
    const bake = mesh.geometry.getAttribute('aRubbleBake');
    expect(bake.count).toBe(pos.count);
    let least = 1;
    let most = 0;
    for (let i = 0; i < bake.count; i++) {
      least = Math.min(least, bake.getX(i));
      most = Math.max(most, bake.getX(i));
    }
    expect(least).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(1);
    expect(most).toBeGreaterThan(0.8);
    // no light of its own: the floor's light is nought until a torch of the hall is lit
    const light = mesh.userData.floorLight as { value: THREE.Vector3 };
    expect(light.value.length()).toBe(0);
    const flags = new Array<boolean>(16).fill(false);
    setKing3RubbleLit(mesh, flags);
    expect(light.value.length()).toBe(0);
    flags[KING3_RUBBLE_LIGHT.torches[0][0]] = true;
    setKing3RubbleLit(mesh, flags);
    const one = light.value.length();
    expect(one).toBeGreaterThan(0);
    for (const [index] of KING3_RUBBLE_LIGHT.torches) flags[index] = true;
    setKing3RubbleLit(mesh, flags);
    expect(light.value.length()).toBeGreaterThan(one);
    // warm, as the flame: red over green over blue
    expect(light.value.x).toBeGreaterThan(light.value.y);
    expect(light.value.y).toBeGreaterThan(light.value.z);
    expect((mesh.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);
    // the contact shadow: a dark, faded, flat sheet just over the floor, drawn without writing depth
    const shadow = mesh.children.find((c) => c.name === 'gallery_king3_rubble_contact') as THREE.Mesh;
    expect(shadow).toBeInstanceOf(THREE.Mesh);
    const sm = shadow.material as THREE.MeshBasicMaterial;
    expect(sm).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(sm.color.getHex()).toBe(0);
    expect(sm.transparent).toBe(true);
    expect(sm.depthWrite).toBe(false);
    const sp = shadow.geometry.getAttribute('position');
    const sc = shadow.geometry.getAttribute('color');
    expect(sc.itemSize).toBe(4);
    let darkest = 0;
    for (let i = 0; i < sp.count; i++) {
      expect(sp.getY(i)).toBeGreaterThan(KING3_RUBBLE.floorY);
      expect(sp.getY(i)).toBeLessThan(KING3_RUBBLE.floorY + 0.01);
      darkest = Math.max(darkest, sc.getW(i));
    }
    expect(darkest).toBeCloseTo(KING3_RUBBLE_LIGHT.contactOpacity, 5);
    expect(darkest).toBeLessThan(0.6);
    shadow.geometry.dispose();
    sm.dispose();
    mesh.geometry.dispose();
  });
});
