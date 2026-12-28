import { afterEach, describe, expect, it } from 'vitest';
import cuesSheet from '../../sound/cues.json';
import { SOUND_PACK_INDEX } from './packs';
import {
  CUE_ALIAS_STANDINS,
  isCueAliasStandinsEnabled,
  resolvePlaybackCue,
  setCueAliasStandinsEnabled,
} from './cueAliases';

const SILENT_BY_INTENT = new Set(['U01', 'U02']);

describe('Ruling 538vm / Job 494xx: alias stand-ins for the 27 ungenerated silent cues', () => {
  afterEach(() => {
    setCueAliasStandinsEnabled(true);
  });

  it('maps every one of the 27 legacy alias entries to an existing packed cue while 0 non-U01/U02 cues remain ungenerated (Stop 2)', () => {
    const packedIds = new Set(Object.keys(SOUND_PACK_INDEX.cues));
    const ungenerated = cuesSheet.cues
      .map((c) => c.id)
      .filter((id) => !packedIds.has(id) && !SILENT_BY_INTENT.has(id));

    expect(ungenerated).toHaveLength(0);
    expect(Object.keys(CUE_ALIAS_STANDINS)).toHaveLength(27);

    for (const [legacyId, target] of Object.entries(CUE_ALIAS_STANDINS)) {
      expect(packedIds.has(legacyId), `Stop-2 cue ${legacyId} should now be packed`).toBe(true);
      expect(packedIds.has(target), `alias target ${target} for ${legacyId} is not packed`).toBe(true);
      expect(resolvePlaybackCue(legacyId)).toBe(target);
    }

    for (const intentSilent of SILENT_BY_INTENT) {
      expect(CUE_ALIAS_STANDINS[intentSilent]).toBeUndefined();
      expect(resolvePlaybackCue(intentSilent)).toBe(intentSilent);
      expect(SOUND_PACK_INDEX.cues[resolvePlaybackCue(intentSilent)]).toBeUndefined();
    }
  });

  it('leaves all 147 original non-alias packed cues unaliased (174 packed total)', () => {
    const packedIds = Object.keys(SOUND_PACK_INDEX.cues);
    expect(packedIds).toHaveLength(174);
    let unaliased = 0;
    for (const packedId of packedIds) {
      if (!(packedId in CUE_ALIAS_STANDINS)) {
        expect(CUE_ALIAS_STANDINS[packedId]).toBeUndefined();
        expect(resolvePlaybackCue(packedId)).toBe(packedId);
        unaliased++;
      }
    }
    expect(unaliased).toBe(147);
  });

  it('turns off all 27 alias stand-ins when the off switch is flipped (resolving to their own Stop-2 packed cues)', () => {
    expect(isCueAliasStandinsEnabled()).toBe(true);
    setCueAliasStandinsEnabled(false);
    expect(isCueAliasStandinsEnabled()).toBe(false);

    for (const legacyId of Object.keys(CUE_ALIAS_STANDINS)) {
      expect(resolvePlaybackCue(legacyId)).toBe(legacyId);
      expect(SOUND_PACK_INDEX.cues[resolvePlaybackCue(legacyId)]).toBeDefined();
    }
  });
});
