/**
 * Alias stand-ins for the 27 ungenerated silent cues (Ruling 538vm / Job 494xx).
 *
 * Each ungenerated cue points to an existing cue already shipped in `audio/packs.json`
 * (0 new pack bytes, 0 edits to `sound/cues.json`). U01 and U02 are intentionally omitted
 * and stay silent by design.
 *
 * Controlled by a single off switch (`setCueAliasStandinsEnabled(false)`).
 */
export const CUE_ALIAS_STANDINS: Readonly<Record<string, string>> = {
  // Beds (1)
  A12: 'A03', // Tall hall roof-hole wind -> Canyon hollow wind

  // Ambient life (7)
  L02: 'L05', // Sand thrown against canvas/rock -> Pebbles & sand down canyon wall
  L03: 'L01', // Canvas snaps in a gust -> Wind gust
  L04: 'H09', // Tent ropes and poles creak -> Crate wood cracks/creaks
  L07: 'C02', // Flies (camp, rare) -> Scarab beetles light clicking
  L11: 'M07', // Draught through a crack -> Tomb breathes out
  L12: 'L09', // Grit falls from the ceiling -> Sand runs from a crack, then stops
  L13: 'L06', // Jackal, far off -> Bird of prey cries far overhead

  // Footsteps & body (2)
  F08: 'P11', // Broken pottery underfoot -> Shards scatter and settle
  F11: 'P29', // Clothes and kit -> Into the satchel (canvas & metal)

  // Hand / tool (5)
  H25: 'H22', // Torch snuffed by sand -> Torch dropped on sand
  H27: 'H26', // Brush on a painted wall -> Brush on stone
  H28: 'L09', // Swept sand runs away -> Sand runs from a crack, then stops
  H29: 'H03', // Brush taken from belt and put back -> Pry bar out of belt loop
  H30: 'H21', // Brush dropped on stone -> Torch dropped on stone

  // Props & treasure (12)
  P03: 'P01', // Packing straw -> Map unrolled and handled
  P05: 'H07', // Sun disc knocks -> Pry bar on gold or bronze
  P06: 'H13', // Bronze dropped on stone -> Pry bar dropped on stone
  P08: 'P07', // Pot set down -> Pot picked up (fired clay, hollow)
  P13: 'P07', // Pot tips over and rolls -> Pot picked up (fired clay, hollow)
  P14: 'H22', // Pot lands on sand -> Torch dropped on sand
  P15: 'P07', // Jar lid lifted -> Pot picked up (fired clay, hollow)
  P20: 'P19', // Gold cup or ornament picked up -> Gold scorpion jewel lifted
  P21: 'P27', // Gold object dropped on stone -> Mask dropped on stone
  P22: 'P16', // Hand through heaped treasure -> Handful of coins picked up
  P23: 'P17', // Treasure pile slides -> Coins poured or dropped
  P28: 'H12', // Metal dropped on sand -> Pry bar dropped on sand
};

let aliasStandinsEnabled = true;

export function isCueAliasStandinsEnabled(): boolean {
  return aliasStandinsEnabled;
}

export function setCueAliasStandinsEnabled(enabled: boolean): void {
  aliasStandinsEnabled = enabled;
}

export function resolvePlaybackCue(
  cueId: string,
  enabled: boolean = aliasStandinsEnabled,
): string {
  if (!enabled) return cueId;
  return CUE_ALIAS_STANDINS[cueId] ?? cueId;
}
