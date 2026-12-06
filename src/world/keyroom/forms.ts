// The key room's large forms, look round 2 (kit/08-BUILD-ORDER.md, Phase 4, step 4: large form first).
//
// What S07 shows of the room's stone and bronze as form, made in code: hewn blocks with broken edges (the
// pedestal, the hanging slab, the shelf under the gear recess), walls laid of large rough blocks with deep
// uneven joints, a close field of long thin spikes on short plain sockets, and a few thin web threads.
// The numbers stand here; the room's place and sizes stay those of world/layout.json (spec.ts).

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { keyroomNoise3 } from './look';

export const KEYROOM_FORMS = {
  /**
   * Spikes under the slab. world/layout.json names them "about 45" (ESTIMATED) and settles no spacing; S07
   * shows about ten across and six deep, close as a comb. The picture is followed: 10 x 6.
   */
  /** Look round 6 (the lead's word, 10:38 PM Dec 4; S07 and the kit): about 45 thick spikes in rows, the wall showing between them: 9 by 5 (round 4 had 17 by 9). */
  /** Look round 6 (S07: torn webs): the share of a web's threads that carry a hanging tatter, and a tatter's length, least and most (m). */
  webTatterShare: 0.6,
  webTatterM: [0.07, 0.26] as readonly [number, number],
  spikesAcross: 9,
  spikesDeep: 5,
  /** world/layout.json: "Spikes 0.5 to 0.7 long". S07's are long: the upper end of that range. */
  spikeLengthM: [0.5, 0.7] as readonly [number, number],
  /** How far a spike may stand off its place in the row (m): rows stay rows. */
  spikeJitterM: 0.028, // the lead's note of 8:21 PM (a comb): 0.014 before
  /** Look round 6: how far alternate rows stand to either side of the field's middle (m): a quarter of the 0.325 m spacing. */
  spikeRowAsideM: 0.052,
  /** Look round 10: how far each row stands aside (m), from the back row to the front: the rows step so that one lane runs down the kit's line of sight from the way in to the far wall's torch (keyroom.test.ts holds it). */
  // look round 14 (set as S07's rows): every other row half a spacing aside (a quarter to either side of 0.147 m)
  spikeRowsAsideM: [-0.024, 0.024, -0.024, 0.024, -0.024] as readonly number[],
  /** Look round 10 (the lead: six to eight sides serve): the sides of one spike; 9 triangles a side. */
  // look round 13 (a round lip): 7 (an eighth side stood 639 triangles over the limit of 35,000)
  // look round 14 (the lead: flat like blades; S07: round tapering spikes): 9, with one ring fewer down the shank (7 triangles a side)
  spikeSides: 8, // look round 16: nine before (slimmer spikes, more of them)
  /** How far a spike may lean from plumb (radians): 2 degrees at most. */
  spikeTiltRad: 0,
  /** A spike's root across (m): an eighth of its mean length of 0.60 m, its socket collar a sixth (S07's spikes measure near a ninth; 0.13 stood beside S07 in clay as too stout). */
  // look round 7 (the lead: slender, lighter, no ring collars): a tenth of the mean length
  // look round 9 (the lead: thin cones with no roots; S07: thick spikes with a collar at the root)
  // look round 11 (the lead: short wide thorns; S07: long thin spikes): a thirteenth of the mean length
  // look round 12 (the lead: thin, sparse; S07: long thick dark spikes in a dense block): an eighth of the mean length
  // look round 13 (the lead: long, thick and dark, a dense block): 0.1 stood beside S07 as stout cones (S07's shanks
  // keep their width down two thirds of their length): the root a little over round 12's, the shank fuller (spikeBellyShare)
  // (the lead's note of 9:01 AM, Dec 5: a fat root and a square block at it; S07: slim cones, 8 to 9 times as long as the root is wide, a thin round lip): 0.64 / 8.5
  // look round 14 (close-set: the gap between two roots no wider than a root): 0.075 before
  // look round 15 (the lead: cones; S07: slim shanks under a flared rim): 0.088 before
  // look round 16 (the lead: short thick cones; S07 at full size: the shank about a tenth of its length wide): 0.08 before
  // the lead's note of 2:06 PM (thin pale needles; S07: heavier): 0.06 before
  spikeRootM: 0.08, // the lead's note of 8:21 PM (a comb: no gap between the roots): 0.086 before // // look round 17 (the lead: heavier): 0.076 before
  /**
   * Look round 13: the lane through the spikes, in plan (x, z): from the kit's keyroom.test camera (world/layout.json,
   * picture P07, p -0.081, -65.749) to the far wall's flame (-1.34, -69.9). Spikes are drawn apart by halfM at the
   * line, fading over fadeM (the line crosses the bank at the spikes' middles, where they are slender).
   */
  spikeLane: { from: [-0.081, -65.749] as readonly [number, number], to: [-1.45, -69.9] as readonly [number, number], halfM: 0.06, fadeM: 0.2 },
  /** Look round 6: the socket collar at a spike's root: its radius as a share of the root's, and its height (of a unit spike: 0.12 of the length). */
  // look round 13 (the lead: a square block at the root; S07: a thin round lip): 1.4 and 0.05 before
  // look round 15 (S07 at full size: a flared round rim at the root, a third wider than the shank): 1.22 and 0.02 before
  // look round 16 (S07 at full size: a thin lip a quarter wider than the shank): 1.36 and 0.032 before
  // look round 16, the lead's note of 1:36 PM (round pegs with thick heads; S07 at full size: a thin lip at the root): 1.3 and 0.022 before
  spikeCollarShare: 1.18,
  spikeCollarM: 0.013,
  /** Look round 6: the shank's radius at a little over half its length, as a share of the root's (0.5 would be a straight cone). */
  // look round 13: 0.56 before
  spikeBellyShare: 0.6,
  /** The walls' facing blocks. */
  wall: {
    /** Look round 3: S07's blocks are smaller than round 2's (courses about 0.45 m, blocks 0.5 to 1 m long). */
    // look round 7 (the lead: blocks of differing sizes, fine joints, chipped edges, no pillows)
    courseM: 0.47,
    // look round 9 (the lead: oversize blocks, thick bevels, plates tilted out; S07: regular coursed ashlar, tight joints)
    // look round 10 (the lead: blocks of unlike sizes with chipped edges, thin soft joints with depth)
    blockM: [0.46, 1.18] as readonly [number, number],
    /** How far a block's face stands before the bottom of its joints (m). */
    // look round 11 (the lead: edges as shape, not as lines): the worn band is a chamfer wide enough to take its own light
    // look round 13 (less stylised: the joints drew as dark ruled lines with a lit edge): shallower (0.028 before)
    // look round 14 (the lead: smooth with thin dark joints, like tiles; S07: deep soft joints): deeper (0.013 before)
    proudM: 0.025, // look round 16 (the lead: soft even joints, S07's deep and dark; S07 at full size: thin dark soft joints): 0.021 before (0.03 tried: 5.77 % of the right wall's pixels darker than their surround against S07's 1.84)
    /** How far one side of a block may stand before the other (m): the faces are not in one plane. */
    tiltM: 0,
    /** Half the width of a joint, least and most (m): joints are uneven. */
    // look round 12 (the lead: crisp pale joints; S07: deep dark joints, worn edges)
    // look round 13 (a joint with its two worn bands drew 5 cm across; S07's joints are thin): 0.004 to 0.009 before
    // look round 14: wider (0.003 to 0.006 before), with a broad worn band so the joint is soft, not a line
    // look round 15 (the lead: drawn dark joints; S07: soft shallow joints between worn blocks): [0.004, 0.009] before
    jointHalfM: [0.002, 0.005] as readonly [number, number],
    /** How far a block's edge wanders in and out along its length (m): no joint is ruled. */
    edgeWanderM: 0.006, // look round 15: 0.003 before
    /** Width of the worn band along a block's edges, least and most (m). */
    // look round 13 (the lead: less stylised; S07: large blocks, thin joints, worn edges): the worn band narrower
    bevelM: [0.013, 0.03] as readonly [number, number], // look round 16: [0.016, 0.036] before // look round 15: [0.01, 0.024] before
    /** Look round 13: how far the worn band's slope is taken toward the face's own (0 none, 1 all). */
    bandSoften: 0.72,
    /** Look round 3: where an edge is broken away, how far the break reaches into the face at most (m). */
    biteM: 0.055, // (look round 16: 0.075 tried: the breaks drew as cut notches) // look round 15 (the lead: no wear or chips): 0.032 before
    /** How far a block's face wanders (m). */
    wanderM: 0.007, // look round 15: 0.004 before
    /** Courses are of unequal height: shares of the mean, taken in turn. */
    courseShares: [1.0, 0.82, 1.16, 0.9, 1.12, 0.86, 1.14] as readonly number[],
    /** Radius of a knocked-off corner, most (m). */
    chipM: 0.045, // look round 15: 0.075 tried: the corners drew round, like tiles
    /** Size of one facet of a block's face (m). */
    cellM: 0.5,
    /** Where the dark bottom of the joints lies before the wall (m); a block's rim dips behind it. */
    jointDepthM: 0.003,
    /**
     * Look round 5: each block its own tone (the darkest block's share below the lightest), a small turn of hue
     * with it (share taken from blue, 0.4 of it from green), the rim that lies in the joint (share of the block's
     * colour left), and the lining of the doorways. All at or under 1: a tone only ever darkens the stone.
     */
    blockToneSpan: 0.5, // look round 16: 0.42 before
    blockHueSpan: 0.12,
    // look round 12: the rim that lies in the joint is in its own shadow (deep dark joints, no pale line)
    rimShade: 0.68, // look round 15: 0.56 before; look round 16 (deep dark joints): 0.85 before
    revealTone: 0.9,
  },
  /** The floor's flagstones: share of the walls' relief, depth of a row and size of a facet (m). */
  // look round 10 (S07: worn flags; the flags worn as form): more of the walls' relief, so each flag lies a little out of level and its edges are broken
  // look round 15 (the lead: large clean tiles; S07: a dark worn floor whose flags hardly part): 0.9 before
  floorRelief: 0.5,
  floorCourseM: 0.72,
  floorCellM: 0.4,
  /** Stone hewn blocks: texture metres per tile for the projected UVs. */
  uvTileM: 1.6,
  /**
   * The shelf under the gear recess: a long block lying on the recess's sill (y -2.7, world/layout.json) and
   * standing 0.26 m out of the left wall (x -2.6), longer than the recess's opening (z -69.5 to -68.5): z -69.95 to -67.85.
   */
  // look round 14 (the lead: a heavy sill): 0.36 m deep (0.24 before), its top where it was
  // look round 17, the lead's note of 8:21 PM (the niche partly hidden by its long sill): 2.1 m long again, its near end
  // at z -67.85 (2.35 m and -67.6 before); its top, depth and stand out of the wall as they were
  shelf: { center: [-2.71, -2.86, -68.9] as readonly [number, number, number], size: [0.74, 0.36, 2.1] as readonly [number, number, number] },
  /**
   * Look round 13 (the lead: S07 shows a deep recess framed by stone posts and a heavy sill; ours showed no recess):
   * two hewn posts beside the opening and a lintel over it, standing on the shelf and before the wall by `proudM`.
   * They stand over the shelf (which reaches 0.26 m into the room), so the walker's path is as it was; the opening
   * itself is the layout's, and no wall moves.
   */
  // the near post stands out less (`nearProudM`): from the doorway a post of 0.11 m hid the gears behind it
  recessFrame: { proudM: 0.08, nearProudM: 0.03, postWidthM: 0.3, lintelHeightM: 0.28 },
  /**
   * Look round 7 (S07: a large torch on a bronze bracket on the right wall, a small one on the far wall): each
   * torch's size, its flame's size and the light it throws as shares, in the order of KEYROOM_TORCHES (far wall, right wall).
   */
  // look round 12 (the lead: bright and even; S07: the niche wall in shade, warm light on what faces a flame): the far
  // wall's small torch throws less on the niche wall, the right wall's large torch more
  // look round 13 (the far torch lowered behind the key: the wall about it burned white at 3.3; S07: a torch that shows, a flame over the key's bow)
  // look round 14 (the lead: a thin torch; S07: the right torch burns large; flame 10.8 % of the frame against 17.0): the right torch and its flame larger
  torch: { sizeShare: [1.3, 0.8] as readonly number[], flameShare: [1.0, 0.95] as readonly number[], lightShare: [1.6, 0.9] as readonly number[] }, // look round 14 (the frame's middle L 37.5 against 46.2, its top far right 42.8 against 35.0): [0.85, 1.05] before
  /**
   * Look round 9 (the lead's rulings). The pedestal is drawn 1.6 times world/layout.json's width and depth (0.8 m),
   * same centre, same top; the slab's drawn thickness grows upward by this much (the layout's 0.45 m, its
   * underside, travel and hit test stay).
   */
  // look round 10 (the lead's ruling: wider only where the walker's path does not come; its smallest clearance no
  // less than the layout's own): the layout's left and front faces stay (the walk cuts the front left corner);
  // the block grows to the right, short of the way out along x 0, and to the back.
  // look round 11 (the lead: the widest the clearance allows): the right face out to x 0.07, where the walker's
  // smallest clearance along the whole recorded path is still the layout's own -0.073 m (at x 0.10 it is -0.100)
  pedestalDrawnM: [1.07, 1.1] as readonly [number, number],
  /** Where the drawn block's middle stands from the layout's centre (x, z; m). */
  pedestalDrawnOffsetM: [0.135, -0.15] as readonly [number, number],
  slabGrowUpM: 0.62,
  /**
   * Look round 11 (the lead's ruling: the way in, seen from the bridge, is gilded bronze with recessed panels; the
   * slab carries two gilded leaves with a seam). The passage through the wall before the room is `passageM` deep from
   * the slab's face (the bridge's wall is 1 m thick, z -65.0 to -66.0); plate and rails' sizes (m), panels per height.
   */
  // (the corridors kit, public/assets/corridors/corridors_hero.glb, lines this doorway in stone 0.05 m inside the
  // opening at the sides and 0.115 m below its top, and shows a 0.05 m lip at the wall's face: read from the file by
  // code. The gilding stands just inside that lining and over that lip: `kitSideM`, `kitTopM`, `lipProudM`.)
  /**
   * The relief on the entry slab's face toward the bridge (look round 17, after S06's far doorway): a gold edge, a
   * lintel field with the sun disc and its rays over a cornice, two plain leaves in a darker recess. Metres.
   */
  entryRelief: {
    edgeM: 0.06,
    edgeProudM: 0.026,
    lintelM: 0.5,
    fieldProudM: 0.007,
    corniceM: 0.06,
    corniceProudM: 0.022,
    discR: 0.125,
    discProudM: 0.024,
    rays: 16,
    rayLongM: 0.1,
    rayShortM: 0.07,
    rayHalfW: 0.026,
    rayProudM: 0.018,
    recessTopM: 0.075,
    recessLineM: 0.04,
    leafProudM: 0.014,
    /** the vertex shade: the recess's ground draws at this share, full gold from shadeDepthM proud of it */
    recessShade: 0.3,
    shadeDepthM: 0.014,
  },
  entryGilt: { passageM: 0.7, plateM: 0.014, proudM: 0.014, railM: 0.075, seamM: 0.016, panels: 3, kitSideM: 0.052, kitTopM: 0.125, lipProudM: 0.004 },
  /** Web threads: radius (m). */
  threadRadiusM: 0.0016,
  /**
   * The opening the slab hangs in (look round 3). world/layout.json: the room's ceiling is at y -0.5 (the
   * bounds' top, the slab's underside at rest), the fixed ceiling's underside at y -0.05, the slab 3.0 x 0.45 x 2.5
   * about [-0.6, -68]. Between the two heights the room is closed by four stone beams around an opening that
   * the slab fills at rest; `clearM` is the slit left around the slab on each side.
   */
  opening: { y0: -0.5, y1: -0.05, clearM: 0.03 },
  /**
   * The two gears as heavy castings (look round 3; sizes and places stay those of world/layout.json): shares
   * of the gear's radius for the tooth's height, the rim's radial width, the hub, its boss and the axle;
   * shares of the rim's thickness for the web between the windows, the hub and the boss.
   */
  gear: {
    /**
     * Look round 7 (the lead: two large cogs): world/layout.json's 0.8 and 0.5 across are taken as the rims the
     * teeth stand on; over the teeth's tips they measure 1.0 and 0.625 (1 / (1 - toothShare)).
     */
    overTeeth: 1.25,
    /** Look round 10 (the lead: fill the niche's height): across over the teeth (m), large and small: 0.89 and 0.51 of the niche's 1.4 m. */
    // look round 12 (the lead: one small gear in a small opening; S07: two big gears): the small gear 0.61 of the niche's height
    // look round 14 (the lead: two gears, no spiral): seen from the doorway the small gear stood before the large
    // one's middle (the sight runs 48.8 degrees off the wall's normal, so 0.19 m of depth shifts a gear 0.22 m along
    // the wall), and what shows of the opening is 0.85 m high (under the spike tips) by 0.8 m: both smaller, apart
    // look round 15 (the lead: the wheel tiny; the recess now 1.25 m wide): [0.95, 0.58] before
    // look round 17 (the lead: nearer and larger, as far as the lining and the plan allow): [1.12, 0.74] before; the
    // large one fills 0.93 of the niche's 1.4 m
    acrossM: [1.3, 0.86] as readonly [number, number],
    // look round 14 (the lead: the spokes must not read as a spiral): the windows were short arcs between a broad
    // rim and a broad hub (0.19 of the radius deep), so the face read as rings; now long windows between plain
    // spokes (0.45 of the radius deep): a narrower rim and hub (0.2, 0.2, 0.3 before)
    toothShare: 0.16,
    rimShare: 0.13,
    hubShare: 0.2,
    bossShare: 0.19,
    axleShare: 0.09,
    webThick: 0.5,
    hubThick: 1.3,
    bossThick: 1.9,
    axleThick: 2.4,
    /** Thickness of the rim (m): large, small. */
    thickM: [0.18, 0.14] as readonly [number, number],
    /** Windows between the spokes: large, small. */
    windows: [6, 5] as readonly [number, number],
    /**
     * Where the two stand (m). S07 shows the large gear nearer the way in, its near part behind the recess's
     * jamb, and the small one before it, farther in: the unit's earlier places (spec.ts, which the mechanism
     * layer's model follows) mirrored about z -68.96. Heights and depths into the wall are unchanged.
     */
    // look round 12: seen from the way in, the recess's near jamb hides all that lies nearer than z -68.79 at the
    // large gear's depth (by the fit camera's line past the jamb). The large gear stands farther in, so its hub and
    // upper half show over the small one; the small one stands whole inside the opening.
    // look round 13 (S07: two big gears side by side in the recess): from the doorway the small gear stood before
    // the large one's middle; the large one stands further along the wall and higher, the small one nearer and lower
    // look round 16 (the lead: small, far; S07: two large cogwheels seen nearly face on): the left wall runs 16.4
    // degrees off the view's axis, so a gear lying in the wall's plane shows 0.28 of its breadth; turned `yawRad`
    // toward the way in about its own upright it shows 0.62. Each stays inside the recess (x -3.1 to -2.6) and turns
    // about its own axle as before.
    // look round 17: [-2.85, -1.98, -69.15], [-2.75, -2.3, -68.66] and 0.384 before (larger wheels, turned a little less so they stay in the recess's depth)
    largeCenter: [-2.85, -2.0, -69.06] as readonly [number, number, number],
    smallCenter: [-2.74, -2.27, -68.72] as readonly [number, number, number],
    yawRad: 0.33,
    /** The chain hangs before the gears (x, m): before the small gear's face. */
    chainX: -2.64,
  },
  /**
   * The key's ring of rays, given depth (look round 3): a round ring and twelve pointed rays standing higher
   * than the model's flat plate, about the model's ring (its centre in the key's own measure, m).
   */
  keyRays: { center: [-0.121, 0.017, 0] as readonly [number, number, number], ringM: 0.05, tubeM: 0.021, count: 12, rootM: 0.056, tipM: 0.112, widthM: 0.034, heightM: 0.04 },
} as const;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A small seeded stream (the same numbers on every machine). */
function stream(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  };
}

/** Projects UVs by each triangle's own facing, in metres, and gives every triangle its own flat normal. */
function facet(g: THREE.BufferGeometry, tileM: number, offset: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.computeVertexNormals();
  const pos = flat.getAttribute('position') as THREE.BufferAttribute;
  const nor = flat.getAttribute('normal') as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u: number;
    let v: number;
    if (ay >= ax && ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else if (ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv[i * 2] = u / tileM + offset[0];
    uv[i * 2 + 1] = v / tileM + offset[1];
  }
  flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return flat;
}

export interface HewnBlockOptions {
  readonly seed: number;
  readonly segments: readonly [number, number, number];
  /** How far a face wanders inward (m). */
  readonly wanderM: number;
  /** How far an edge or a corner is broken back at most (m). */
  readonly chipM: number;
  /** Width of the band along an edge that the breaking reaches (m). */
  readonly chipBandM: number;
  /** Noise cells per metre. */
  readonly freq: number;
  /** The top stays a flat plane; only its rim is broken. */
  readonly flatTop?: boolean;
  /** The underside stays flat and uncut. */
  readonly flatBottom?: boolean;
  /** The top is left uncut altogether (it lies against something). */
  readonly plainTop?: boolean;
  /** Worn round: one normal a point, so edges and chips turn softly (a weathered block), not in flat facets. */
  readonly soft?: boolean;
  /** Look round 16: with `flatBottom`, the lower edge of the front face (+z) is broken too; the underside stays in its plane. */
  readonly brokenFront?: boolean;
}

/** Like facet(), but with one normal a point: the form reads worn round. UVs by each triangle's own facing. */
function soften(g: THREE.BufferGeometry, tileM: number, offset: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const merged = mergeVertices(g, 1e-5);
  g.dispose();
  merged.computeVertexNormals();
  const flat = merged.toNonIndexed();
  merged.dispose();
  const pos = flat.getAttribute('position') as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let t = 0; t < pos.count; t += 3) {
    a.fromBufferAttribute(pos, t);
    b.fromBufferAttribute(pos, t + 1);
    c.fromBufferAttribute(pos, t + 2);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const x = pos.getX(t + k);
      const y = pos.getY(t + k);
      const z = pos.getZ(t + k);
      const u = ay >= ax && ay >= az ? x : ax >= az ? z : x;
      const v = ay >= ax && ay >= az ? z : y;
      uv[(t + k) * 2] = u / tileM + offset[0];
      uv[(t + k) * 2 + 1] = v / tileM + offset[1];
    }
  }
  flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return flat;
}

/**
 * One rough-hewn block, centred on the origin, kept inside the box it is given: faces that wander in flat
 * chisel facets, edges broken back in stretches (deep in places, crisp in others), corners knocked off.
 */
export function createHewnBlockGeometry(w: number, h: number, d: number, o: HewnBlockOptions): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, o.segments[0], o.segments[1], o.segments[2]);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const band = Math.max(1e-4, o.chipBandM);
  const near = (half: number, v: number): number => clamp01(1 - (half - Math.abs(v)) / band);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tx = near(hw, x);
    const tz = near(hd, z);
    let ty = near(hh, y);
    let tyZ = ty;
    if (y < 0 && o.flatBottom) {
      tyZ = o.brokenFront && z > 0 ? ty : 0;
      ty = 0;
    }
    if (y > 0 && o.plainTop) ty = 0;
    // where along its edges the block is broken: slow noise, cut off below a threshold
    const slow = keyroomNoise3(x * o.freq * 0.55 + 9.1, y * o.freq * 0.55 - 3.7, z * o.freq * 0.55 + 5.3, o.seed + 11);
    const broken = smooth(-0.2, 0.55, slow);
    const fine = 0.5 + 0.5 * keyroomNoise3(x * o.freq * 2.7, y * o.freq * 2.7, z * o.freq * 2.7, o.seed + 23);
    // crisp where the edge is whole, cut deep where it is broken
    const cut = o.chipM * (0.06 + 0.94 * broken) * (0.5 + 0.5 * fine);
    const eXZ = tx * tz;
    const eXY = tx * ty;
    const eZY = tz * tyZ;
    let nx = x - Math.sign(x) * cut * Math.max(eXZ, eXY);
    let ny = y - Math.sign(y) * cut * 0.85 * Math.max(eXY, eZY);
    let nz = z - Math.sign(z) * cut * Math.max(eXZ, eZY);
    const wander = o.wanderM * (0.5 + 0.5 * keyroomNoise3(x * o.freq + 1.3, y * o.freq + 7.9, z * o.freq - 2.1, o.seed));
    if (Math.abs(x) >= hw - 1e-6) nx -= Math.sign(x) * wander;
    if (Math.abs(z) >= hd - 1e-6) nz -= Math.sign(z) * wander;
    if (y >= hh - 1e-6 && !o.flatTop && !o.plainTop) ny -= wander * 0.6;
    if (y <= -hh + 1e-6 && !o.flatBottom) ny += wander * 0.6;
    if (o.flatBottom && y <= -hh + 1e-6) ny = -hh;
    if (o.plainTop && y >= hh - 1e-6) ny = hh;
    pos.setXYZ(i, nx, ny, nz);
  }
  // the block touches the box it was given on every side (the layout's sizes stay true to the millimetre)
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.count; i++) {
    const v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[k]);
      hi[k] = Math.max(hi[k], v[k]);
    }
  }
  const half = [hw, hh, hd];
  for (let i = 0; i < pos.count; i++) {
    const v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) v[k] = -half[k] + ((v[k] - lo[k]) / (hi[k] - lo[k])) * 2 * half[k];
    pos.setXYZ(i, v[0], v[1], v[2]);
  }
  pos.needsUpdate = true;
  const off: [number, number] = [(o.seed % 17) * 0.137, (o.seed % 23) * 0.091];
  return o.soft ? soften(g, KEYROOM_FORMS.uvTileM, off) : facet(g, KEYROOM_FORMS.uvTileM, off);
}

/** An opening in a wall, in the wall's own measure: along it (u, m from its start) and in height (world y). */
export interface WallHole {
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
  /** A doorway: its two sides and its head are lined this deep into the wall (m). */
  readonly revealM?: number;
}

export interface BlockWallSpec {
  /** World place of the wall's start at y = 0 (the wall's plane: the bottom of the joints). */
  readonly origin: readonly [number, number, number];
  /** Unit direction along the wall. */
  readonly along: readonly [number, number, number];
  /** Unit direction out of the wall, into the room. */
  readonly out: readonly [number, number, number];
  readonly lengthM: number;
  readonly y0: number;
  readonly y1: number;
  readonly holes: readonly WallHole[];
  readonly seed: number;
  /** The direction the courses are stacked in (default: straight up). A floor of flagstones lies with `out` up. */
  readonly up?: readonly [number, number, number];
  /** Share of the walls' relief (proud, tilt, wander): flagstones lie nearly flat. Default 1. */
  readonly relief?: number;
  /** Height of a course and size of a facet (m), where they differ from the walls'. */
  readonly courseM?: number;
  readonly cellM?: number;
  /** Share of the walls' worn band along a block's edges. Default 1. */
  readonly bevel?: number;
  /** Share of the walls' block lengths (look round 17: the right wall's blocks are larger, so its joints are fewer). Default 1. */
  readonly blockShare?: number;
}

/**
 * Walls laid of large rough blocks: courses of uneven blocks, each a hewn face standing before the wall's
 * plane, worn back toward its edges, its corners knocked off here and there, with joints of uneven width
 * between, and a dark sheet behind them as the bottom of the joints. One geometry each for all the walls given.
 */
export function createBlockWallGeometry(walls: readonly BlockWallSpec[]): {
  geometry: THREE.BufferGeometry;
  joints: THREE.BufferGeometry;
  blocks: number;
} {
  const f = KEYROOM_FORMS.wall;
  const positions: number[] = [];
  // look round 5: each block its own tone (S07), and its rim in the joint darker: a colour a point, never above 1
  const colors: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const backing: number[] = [];
  let blocks = 0;
  for (const wall of walls) {
    const rnd = stream(wall.seed * 7919 + 13);
    const A = new THREE.Vector3(...wall.along);
    const O = new THREE.Vector3(...wall.origin);
    const N = new THREE.Vector3(...wall.out);
    const up = new THREE.Vector3(...(wall.up ?? [0, 1, 0]));
    const relief = wall.relief ?? 1;
    const courseM = wall.courseM ?? f.courseM;
    const cellM = wall.cellM ?? f.cellM;
    // winding: a triangle (u, y) -> (u+, y) -> (u, y+) faces along x up; turn it if that is not `out`
    const flip = new THREE.Vector3().crossVectors(A, up).dot(N) < 0;
    const at = (u: number, y: number, depth: number): THREE.Vector3 =>
      new THREE.Vector3().copy(O).addScaledVector(A, u).addScaledVector(up, y).addScaledVector(N, depth);

    const breaks = new Set<number>([wall.y0, wall.y1]);
    for (const h of wall.holes) {
      if (h.y0 > wall.y0 && h.y0 < wall.y1) breaks.add(h.y0);
      if (h.y1 > wall.y0 && h.y1 < wall.y1) breaks.add(h.y1);
    }
    const ys = [...breaks].sort((a, b) => a - b);
    for (let b = 0; b + 1 < ys.length; b++) {
      const n = Math.max(1, Math.round((ys[b + 1] - ys[b]) / courseM));
      const shares = Array.from({ length: n }, (_, c) => f.courseShares[(c + b * 2 + wall.seed) % f.courseShares.length]);
      const shareSum = shares.reduce((a, v) => a + v, 0);
      let c1 = ys[b];
      for (let c = 0; c < n; c++) {
        const c0 = c1;
        c1 = c === n - 1 ? ys[b + 1] : c0 + ((ys[b + 1] - ys[b]) * shares[c]) / shareSum;
        // what is left of the wall's length in this course
        let spans: Array<[number, number]> = [[0, wall.lengthM]];
        for (const h of wall.holes) {
          if (!(h.y0 < c1 - 1e-4 && h.y1 > c0 + 1e-4)) continue;
          const next: Array<[number, number]> = [];
          for (const [s, e] of spans) {
            if (h.u1 <= s || h.u0 >= e) next.push([s, e]);
            else {
              if (h.u0 - s > 0.05) next.push([s, h.u0]);
              if (e - h.u1 > 0.05) next.push([h.u1, e]);
            }
          }
          spans = next;
        }
        for (const [s, e] of spans) {
          // the bottom of the joints: one dark sheet a hair before the wall, behind this stretch of the course
          const jd = f.jointDepthM * relief;
          const q = [at(s, c0, jd), at(e, c0, jd), at(s, c1, jd), at(e, c1, jd)];
          for (const k of flip ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) backing.push(q[k].x, q[k].y, q[k].z);
          let p = s;
          let first = true;
          while (p < e - 1e-4) {
            let len = (f.blockM[0] + (f.blockM[1] - f.blockM[0]) * rnd()) * (wall.blockShare ?? 1);
            if (first) len *= 0.45 + 0.55 * rnd(); // courses break joint
            first = false;
            if (e - (p + len) < f.blockM[0] * 0.55 * (wall.blockShare ?? 1)) len = e - p;
            emitBlock(p, p + len, c0, c1);
            p += len;
          }
        }
      }
    }

    function emitBlock(u0: number, u1: number, y0: number, y1: number): void {
      blocks++;
      const j = (): number => f.jointHalfM[0] + (f.jointHalfM[1] - f.jointHalfM[0]) * rnd();
      const a0 = u0 + j();
      const a1 = u1 - j();
      const b0 = y0 + j();
      const b1 = y1 - j();
      const lw = a1 - a0;
      const lh = b1 - b0;
      if (lw < 0.03 || lh < 0.03) return;
      const seed = wall.seed * 131 + blocks * 17;
      // the block's own tone, from its number (not from the wall's run of chances, so no block moves)
      const toneA = 0.5 + 0.5 * keyroomNoise3(seed * 0.731, 1.7, 4.3, 977);
      const toneB = 0.5 + 0.5 * keyroomNoise3(2.9, seed * 0.517, 8.1, 1289);
      const tone = 1 - f.blockToneSpan * toneA;
      const toneRgb: [number, number, number] = [tone, tone * (1 - f.blockHueSpan * 0.4 * toneB), tone * (1 - f.blockHueSpan * toneB)];
      const proud = f.proudM * relief * (0.7 + 0.3 * rnd());
      const tiltU = (rnd() - 0.5) * 2 * f.tiltM * relief;
      const tiltV = (rnd() - 0.5) * 2 * f.tiltM * relief;
      // which corners are knocked off, and how far
      const chips = [0, 1, 2, 3].map(() => (rnd() < 0.5 ? f.chipM * (0.4 + 0.6 * rnd()) : 0));
      const corners: Array<[number, number]> = [
        [a0, b0],
        [a1, b0],
        [a0, b1],
        [a1, b1],
      ];
      const offU = rnd() * 7;
      const offV = rnd() * 7;
      // rows of points: the rim (in the joint), the arris (the face's edge), then the face
      const margin = f.edgeWanderM + f.bevelM[1] + f.biteM + 0.02;
      const line = (lo: number, hi: number): number[] => {
        const span = hi - lo;
        if (span < 2 * margin + 0.04) return [lo, lo, (lo + hi) / 2, hi, hi];
        const n = Math.max(1, Math.round((span - 2 * margin) / cellM));
        const out = [lo, lo];
        for (let q = 0; q <= n; q++) out.push(lo + margin + ((span - 2 * margin) * q) / n);
        out.push(hi, hi);
        return out;
      };
      const us = line(a0, a1);
      const vs = line(b0, b1);
      const nu = us.length - 1;
      const nv = vs.length - 1;
      const wob = (u: number, y: number): number => f.edgeWanderM * (0.5 + 0.5 * keyroomNoise3(u * 3.1 + 4.2, y * 3.1 - 1.9, 8.8, seed + 3));
      const bev = (u: number, y: number): number =>
        (wall.bevel ?? 1) *
        (f.bevelM[0] +
          (f.bevelM[1] - f.bevelM[0]) * (0.5 + 0.5 * keyroomNoise3(u * 2.3, y * 2.3, 1.7, seed)) +
          // an edge is whole in stretches and broken away in others (S07): a break is a wide ragged flake
          f.biteM * smooth(0.12, 0.5, keyroomNoise3(u * 3.7 + 2.9, y * 3.7 - 6.4, 6.1, seed + 21)) * (0.45 + 0.55 * (0.5 + 0.5 * keyroomNoise3(u * 13, y * 13, 2.2, seed + 29))));
      const P: THREE.Vector3[][] = [];
      const UV: Array<Array<[number, number]>> = [];
      for (let i = 0; i <= nu; i++) {
        P.push([]);
        UV.push([]);
        for (let k = 0; k <= nv; k++) {
          let u = us[i];
          let y = vs[k];
          const ring = Math.min(i, nu - i, k, nv - k);
          // along each edge the rim and the arris wander in together; the arris stands a bevel's width further in
          const uIn = Math.min(Math.max(u, a0 + margin), a1 - margin);
          const yIn = Math.min(Math.max(y, b0 + margin), b1 - margin);
          const narrow = lw < 2 * margin + 0.04 || lh < 2 * margin + 0.04 ? 0.25 : 1;
          if (i <= 1) u = a0 + narrow * (wob(a0, yIn) + (i === 1 ? bev(a0, yIn) : 0));
          if (i >= nu - 1) u = a1 - narrow * (wob(a1, yIn) + (i === nu - 1 ? bev(a1, yIn) : 0));
          if (k <= 1) y = b0 + narrow * (wob(uIn, b0) + (k === 1 ? bev(uIn, b0) : 0));
          if (k >= nv - 1) y = b1 - narrow * (wob(uIn, b1) + (k === nv - 1 ? bev(uIn, b1) : 0));
          let depth = 0;
          if (ring >= 1) {
            const tilt = tiltU * ((u - a0) / lw - 0.5) + tiltV * ((y - b0) / lh - 0.5);
            const wander = f.wanderM * relief * (0.5 + 0.5 * keyroomNoise3(u * 3.4, y * 3.4, 3.3, seed + 5));
            const fine = ring >= 2 ? f.wanderM * relief * 0.35 * keyroomNoise3(u * 9, y * 9, 5.1, seed + 9) : 0;
            // a face never dips behind the bottom of its own joints
            depth = Math.max((proud + tilt - wander - fine) * (ring === 1 ? 0.9 : 1), f.jointDepthM * relief + 0.003 * relief);
            for (let c = 0; c < 4; c++) {
              if (chips[c] <= 0) continue;
              const cd = Math.hypot(u - corners[c][0], y - corners[c][1]);
              depth *= smooth(chips[c] * 0.4, chips[c] * 1.15, cd);
            }
          }
          P[i].push(at(u, y, depth));
          UV[i].push([u / KEYROOM_FORMS.uvTileM + offU, y / KEYROOM_FORMS.uvTileM + offV]);
        }
      }
      // one normal a point, from its neighbours: a face is one worked surface, its worn edges turn away softly
      const NR: THREE.Vector3[][] = [];
      const du = new THREE.Vector3();
      const dv = new THREE.Vector3();
      for (let i = 0; i <= nu; i++) {
        NR.push([]);
        for (let k = 0; k <= nv; k++) {
          // look round 3: a face point takes its slope from the face alone (never from the rim in the joint), so
          // the face stays flat to its arris and the arris is a crisp line, not a cushion's roll
          const ii = Math.min(Math.max(i, 1), nu - 1);
          const kk = Math.min(Math.max(k, 1), nv - 1);
          du.subVectors(P[Math.min(ii + 1, nu - 1)][kk], P[Math.max(ii - 1, 1)][kk]);
          dv.subVectors(P[ii][Math.min(kk + 1, nv - 1)], P[ii][Math.max(kk - 1, 1)]);
          const nr = new THREE.Vector3().crossVectors(du, dv);
          if (flip) nr.negate();
          if (nr.lengthSq() < 1e-14 || nr.normalize().dot(N) <= 0.02) nr.copy(N);
          NR[i].push(nr);
        }
      }
      const paint = (i: number, k: number): void => {
        const rim = Math.min(i, nu - i, k, nv - k) === 0 ? f.rimShade : 1;
        colors.push(toneRgb[0] * rim, toneRgb[1] * rim, toneRgb[2] * rim);
      };
      const push = (i: number, k: number): void => {
        const v = P[i][k];
        positions.push(v.x, v.y, v.z);
        normals.push(NR[i][k].x, NR[i][k].y, NR[i][k].z);
        uvs.push(UV[i][k][0], UV[i][k][1]);
        paint(i, k);
      };
      for (let i = 0; i < nu; i++) {
        for (let k = 0; k < nv; k++) {
          // the cells' diagonals turn about, so no grain runs across the face
          const turn = (i + k) % 2 === 0;
          const tri: Array<[number, number]> = turn
            ? [
                [i, k],
                [i + 1, k],
                [i, k + 1],
                [i + 1, k],
                [i + 1, k + 1],
                [i, k + 1],
              ]
            : [
                [i, k],
                [i + 1, k],
                [i + 1, k + 1],
                [i, k],
                [i + 1, k + 1],
                [i, k + 1],
              ];
          if (flip) {
            for (let t = 0; t < 6; t += 3) [tri[t + 1], tri[t + 2]] = [tri[t + 2], tri[t + 1]];
          }
          const edgeCell = i === 0 || i === nu - 1 || k === 0 || k === nv - 1;
          if (!edgeCell) {
            for (const [qi, qk] of tri) push(qi, qk);
            continue;
          }
          // the worn band and the breaks along an edge: flat, each triangle by its own slope
          for (let t = 0; t < 6; t += 3) {
            const pa = P[tri[t][0]][tri[t][1]];
            const pb = P[tri[t + 1][0]][tri[t + 1][1]];
            const pc = P[tri[t + 2][0]][tri[t + 2][1]];
            const fn = new THREE.Vector3().subVectors(pb, pa).cross(new THREE.Vector3().subVectors(pc, pa));
            if (fn.lengthSq() < 1e-16) fn.copy(N);
            else fn.normalize();
            if (fn.dot(N) < 0) fn.negate();
            // look round 13 (S07: worn edges that turn away softly, no lit line along a joint): the band's slope taken part way toward the face's
            fn.lerp(N, KEYROOM_FORMS.wall.bandSoften).normalize();
            for (let q = 0; q < 3; q++) {
              const [qi, qk] = tri[t + q];
              const v = P[qi][qk];
              positions.push(v.x, v.y, v.z);
              normals.push(fn.x, fn.y, fn.z);
              uvs.push(UV[qi][qk][0], UV[qi][qk][1]);
              paint(qi, qk);
            }
          }
        }
      }
    }

    // the openings' sides and heads: plain stone a wall's thickness deep, so no opening shows a gap
    for (const h of wall.holes) {
      if (!h.revealM) continue;
      const d = -h.revealM;
      const quads: THREE.Vector3[][] = [
        [at(h.u0, h.y0, f.proudM), at(h.u0, h.y0, d), at(h.u0, h.y1, f.proudM), at(h.u0, h.y1, d)],
        [at(h.u1, h.y0, d), at(h.u1, h.y0, f.proudM), at(h.u1, h.y1, d), at(h.u1, h.y1, f.proudM)],
        [at(h.u0, h.y1, d), at(h.u1, h.y1, d), at(h.u0, h.y1, f.proudM), at(h.u1, h.y1, f.proudM)],
      ];
      for (const q of quads) {
        const order = flip ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
        const qn = new THREE.Vector3()
          .crossVectors(new THREE.Vector3().subVectors(q[order[1]], q[order[0]]), new THREE.Vector3().subVectors(q[order[2]], q[order[0]]))
          .normalize();
        for (const k of order) {
          positions.push(q[k].x, q[k].y, q[k].z);
          normals.push(qn.x, qn.y, qn.z);
          uvs.push((q[k].x + q[k].z) / KEYROOM_FORMS.uvTileM, q[k].y / KEYROOM_FORMS.uvTileM);
          colors.push(f.revealTone, f.revealTone, f.revealTone);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const joints = new THREE.BufferGeometry();
  joints.setAttribute('position', new THREE.Float32BufferAttribute(backing, 3));
  joints.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((backing.length / 3) * 2), 2));
  joints.computeVertexNormals();
  return { geometry, joints, blocks };
}

/**
 * One thick round tapering spike, unit length along -y from y = 0 (scaled in y per instance), as S07 and the kit
 * show them (look round 6): a socket collar at the root, a shoulder, then a shank that tapers to the point with a
 * slight belly. Built with its own smooth normals so it reads round; 9 triangles a side (four bands and a fan).
 */
/**
 * Look round 8 (S07: one massive level rectangular slab with worn rounded edges): a plain box whose edges and
 * corners are rounded to a radius, its faces flat but for a broad shallow wander. Smooth normals over the rounding.
 */
export function createWornSlabGeometry(w: number, h: number, d: number, o: { readonly radiusM: number; readonly wanderM: number; readonly seed: number }): THREE.BufferGeometry {
  const seg: readonly [number, number, number] = [8, 6, 8];
  const g = new THREE.BoxGeometry(w, h, d, seg[0], seg[1], seg[2]);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const nor = g.getAttribute('normal') as THREE.BufferAttribute;
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(o.radiusM, h / 2 - 0.01);
  // the box's even rows are drawn to the edges: two rows within the radius on each side, the rest between
  const place = (v: number, hf: number, n: number): number => {
    const k = Math.round((v / hf + 1) * 0.5 * n); // row 0..n
    const row = (j: number): number => (j === 0 ? -hf : j === 1 ? -hf + r * 0.45 : j === 2 ? -hf + r : j === n - 2 ? hf - r : j === n - 1 ? hf - r * 0.45 : j === n ? hf : -hf + r + ((hf - r) * 2 * (j - 2)) / (n - 4));
    return row(k);
  };
  for (let i = 0; i < pos.count; i++) {
    const p = [place(pos.getX(i), half[0], seg[0]), place(pos.getY(i), half[1], seg[1]), place(pos.getZ(i), half[2], seg[2])];
    const c = p.map((v, a) => Math.max(-(half[a] - r), Math.min(half[a] - r, v)));
    const dv = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const l = Math.hypot(dv[0], dv[1], dv[2]);
    let n = [nor.getX(i), nor.getY(i), nor.getZ(i)];
    if (l > 1e-6) {
      // on the rounding: out from the inner box by the radius (only where two or three faces meet does it turn)
      const outside = dv.filter((v) => Math.abs(v) > 1e-6).length;
      if (outside >= 2) n = [dv[0] / l, dv[1] / l, dv[2] / l];
      const q = [c[0] + (dv[0] / l) * Math.min(l, r), c[1] + (dv[1] / l) * Math.min(l, r), c[2] + (dv[2] / l) * Math.min(l, r)];
      if (outside >= 2) { p[0] = c[0] + (dv[0] / l) * r; p[1] = c[1] + (dv[1] / l) * r; p[2] = c[2] + (dv[2] / l) * r; } else { p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; }
    }
    // worn, not cut: a broad shallow wander, inward only (the same at a point shared by two faces)
    const wv = o.wanderM * (0.5 + 0.5 * keyroomNoise3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3, o.seed));
    pos.setXYZ(i, p[0] - n[0] * wv, p[1] - n[1] * wv, p[2] - n[2] * wv);
    nor.setXYZ(i, n[0], n[1], n[2]);
  }
  // the wear takes nothing from the slab's size: its outermost points stand on the layout's box
  g.computeBoundingBox();
  const bb = g.boundingBox as THREE.Box3;
  const k = [w / (bb.max.x - bb.min.x), h / (bb.max.y - bb.min.y), d / (bb.max.z - bb.min.z)];
  const mid = [(bb.max.x + bb.min.x) / 2, (bb.max.y + bb.min.y) / 2, (bb.max.z + bb.min.z) / 2];
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, (pos.getX(i) - mid[0]) * k[0], (pos.getY(i) - mid[1]) * k[1], (pos.getZ(i) - mid[2]) * k[2]);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  g.computeBoundingBox();
  // no picture is laid over the slab: the stone's look is worked out in its shader, in world space
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
  return g;
}

export function createSocketSpikeParts(radialSegments: number): Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const seg = Math.max(5, radialSegments);
  const root = KEYROOM_FORMS.spikeRootM / 2;
  const collar = root * KEYROOM_FORMS.spikeCollarShare;
  const cy = KEYROOM_FORMS.spikeCollarM;
  // rings from the slab down: [radius, y, slope of the normal in y]
  const rings: Array<[number, number, number]> = [
    // look round 8 (the lead: cones with rounded tops; S07: a plain short socket, flat against the slab)
    [collar, 0, 0],
    [collar, -cy, 0],
    [root, -cy - 0.004, 0.06],
    [root * KEYROOM_FORMS.spikeBellyShare, -0.5, 0.1],
  ];
  const tipY = -1;
  const pos: number[] = [];
  const nor: number[] = [];
  const put = (r: number, y: number, a: number, ny: number): void => {
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    const l = Math.hypot(1, ny);
    nor.push(Math.cos(a) / l, ny / l, Math.sin(a) / l);
  };
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2;
    const a1 = ((i + 1) / seg) * Math.PI * 2;
    for (let b = 0; b < rings.length - 1; b++) {
      const [r0, y0, n0] = rings[b];
      const [r1, y1, n1] = rings[b + 1];
      put(r0, y0, a0, n0); put(r0, y0, a1, n0); put(r1, y1, a0, n1);
      put(r0, y0, a1, n0); put(r1, y1, a1, n1); put(r1, y1, a0, n1);
    }
    const [r2, y2, n2] = rings[rings.length - 1];
    put(r2, y2, a0, n2); put(r2, y2, a1, n2); put(0.0006, tipY, (a0 + a1) / 2, n2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return [{ geometry: g, matrix: new THREE.Matrix4() }];
}

/**
 * A gear as a heavy casting, its axis along +x, centred on the origin: a thick rim with deep square teeth, a
 * thinner web with windows between broad spokes, a thick hub with a boss and the axle's end.
 */
export function createCastGearParts(
  diameterM: number,
  thicknessM: number,
  teeth: number,
  windows: number,
): Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const f = KEYROOM_FORMS.gear;
  const R = diameterM / 2;
  const rootR = R * (1 - f.toothShare);
  const rimInnerR = rootR - R * f.rimShare;
  const hubR = R * f.hubShare;
  const pitch = (Math.PI * 2) / teeth;
  const at = (r: number, a: number): THREE.Vector2 => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  // the rim and its teeth: square teeth as deep as they are wide, a little narrower at the tip (a casting's draft)
  const rim = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * pitch;
    const pts = [at(rootR, a - pitch * 0.27), at(R, a - pitch * 0.215), at(R, a + pitch * 0.215), at(rootR, a + pitch * 0.27)];
    for (let k = 0; k < pts.length; k++) {
      if (i === 0 && k === 0) rim.moveTo(pts[k].x, pts[k].y);
      else rim.lineTo(pts[k].x, pts[k].y);
    }
  }
  rim.closePath();
  const bore = new THREE.Path();
  const boreSeg = Math.max(18, teeth);
  for (let i = 0; i <= boreSeg; i++) {
    const v = at(rimInnerR, -(i / boreSeg) * Math.PI * 2);
    if (i === 0) bore.moveTo(v.x, v.y);
    else bore.lineTo(v.x, v.y);
  }
  rim.holes.push(bore);
  // the web: a disc with windows, broad spokes left between them
  const web = new THREE.Shape();
  const webSeg = 20;
  for (let i = 0; i <= webSeg; i++) {
    const v = at(rimInnerR + R * 0.02, (i / webSeg) * Math.PI * 2);
    if (i === 0) web.moveTo(v.x, v.y);
    else web.lineTo(v.x, v.y);
  }
  const step = (Math.PI * 2) / windows;
  const inR = hubR * 1.15;
  const outR = rimInnerR * 0.96;
  for (let w = 0; w < windows; w++) {
    const mid = (w + 0.5) * step;
    const hole = new THREE.Path();
    const outer = [-0.38, -0.19, 0, 0.19, 0.38].map((t) => at(outR, mid + t * step));
    const inner = [0.27, 0, -0.27].map((t) => at(inR, mid + t * step));
    const ring = [...outer, ...inner];
    // clockwise, as a hole wants
    for (let k = ring.length - 1; k >= 0; k--) {
      if (k === ring.length - 1) hole.moveTo(ring[k].x, ring[k].y);
      else hole.lineTo(ring[k].x, ring[k].y);
    }
    hole.closePath();
    web.holes.push(hole);
  }
  // extruded along +z about the origin, then the axis turned to +x
  const flat = (shape: THREE.Shape, depth: number): THREE.BufferGeometry => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const toX = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  const alongX = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
  return [
    { geometry: flat(rim, thicknessM), matrix: toX },
    { geometry: flat(web, thicknessM * f.webThick), matrix: toX },
    { geometry: new THREE.CylinderGeometry(hubR, hubR * 1.05, thicknessM * f.hubThick, 14, 1), matrix: alongX },
    { geometry: new THREE.CylinderGeometry(R * f.bossShare * 0.88, R * f.bossShare, thicknessM * f.bossThick, 12, 1), matrix: alongX },
    { geometry: new THREE.CylinderGeometry(R * f.axleShare, R * f.axleShare, thicknessM * f.axleThick, 6, 1), matrix: alongX },
  ];
}

/**
 * The key's ring of rays with depth, in the key's own measure (the key lies along x, its ring at -x): a round
 * ring and pointed rays, each a low pyramid with a ridge, standing higher than the model's flat plate.
 */
export function createKeyRayParts(): Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const k = KEYROOM_FORMS.keyRays;
  const [cx, cy, cz] = k.center;
  const parts: Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> = [
    {
      geometry: new THREE.TorusGeometry(k.ringM, k.tubeM, 6, 18),
      matrix: new THREE.Matrix4().makeTranslation(cx, cy, cz).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)),
    },
  ];
  const len = k.tipM - k.rootM;
  for (let i = 0; i < k.count; i++) {
    const a = (i / k.count) * Math.PI * 2;
    // a four-sided pyramid, its tip outward: the cone's axis (+y) laid along the ray, flattened to the ray's height
    const ray = new THREE.ConeGeometry(k.widthM / 2, len, 4, 1);
    ray.rotateY(Math.PI / 4);
    ray.scale(1, 1, k.heightM / k.widthM);
    // the cone's own x lies along the ring, its y outward, its z up
    const m = new THREE.Matrix4()
      .makeBasis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), new THREE.Vector3(0, 1, 0))
      .setPosition(cx + Math.cos(a) * (k.rootM + len / 2), cy, cz + Math.sin(a) * (k.rootM + len / 2));
    parts.push({ geometry: ray, matrix: m });
  }
  return parts;
}

/**
 * A thin web thread from one point to another, hanging a little: a few straight pieces along a shallow sag.
 * Returns the matrices for a unit cylinder (its axis +y, height 1).
 */
export function threadMatrices(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  sagM: number,
  pieces = 5,
): THREE.Matrix4[] {
  const out: THREE.Matrix4[] = [];
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const pt = (t: number): THREE.Vector3 => new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sagM * 4 * t * (1 - t), 0));
  const yAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pieces; i++) {
    const p0 = pt(i / pieces);
    const p1 = pt((i + 1) / pieces);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();
    if (len < 1e-5) continue;
    const q = new THREE.Quaternion().setFromUnitVectors(yAxis, dir.clone().divideScalar(len));
    out.push(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5), q, new THREE.Vector3(1, len, 1)));
  }
  return out;
}
