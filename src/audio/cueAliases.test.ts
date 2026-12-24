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

  it('maps every one of the 27 ungenerated silent cues to an existing packed cue (and leaves U01/U02 silent)', () => {
    const packedIds = new Set(Object.keys(SOUND_PACK_INDEX.cues));
    const ungenerated = cuesSheet.cues
      .map((c) => c.id)
      .filter((id) => !packedIds.has(id) && !SILENT_BY_INTENT.has(id));

    expect(ungenerated).toHaveLength(27);
    expect(Object.keys(CUE_ALIAS_STANDINS)).toHaveLength(27);

    for (const silentId of ungenerated) {
      const target = CUE_ALIAS_STANDINS[silentId];
      expect(target, `missing alias for ${silentId}`).toBeDefined();
      expect(packedIds.has(target), `alias target ${target} for ${silentId} is not packed`).toBe(true);
      expect(resolvePlaybackCue(silentId)).toBe(target);
    }

    for (const intentSilent of SILENT_BY_INTENT) {
      expect(CUE_ALIAS_STANDINS[intentSilent]).toBeUndefined();
      expect(resolvePlaybackCue(intentSilent)).toBe(intentSilent);
      expect(SOUND_PACK_INDEX.cues[resolvePlaybackCue(intentSilent)]).toBeUndefined();
    }
  });

  it('leaves all 147 packed cues unaliased', () => {
    for (const packedId of Object.keys(SOUND_PACK_INDEX.cues)) {
      expect(CUE_ALIAS_STANDINS[packedId]).toBeUndefined();
      expect(resolvePlaybackCue(packedId)).toBe(packedId);
    }
  });

  it('turns off all 27 alias stand-ins when the off switch is flipped', () => {
    expect(isCueAliasStandinsEnabled()).toBe(true);
    setCueAliasStandinsEnabled(false);
    expect(isCueAliasStandinsEnabled()).toBe(false);

    for (const silentId of Object.keys(CUE_ALIAS_STANDINS)) {
      expect(resolvePlaybackCue(silentId)).toBe(silentId);
      expect(SOUND_PACK_INDEX.cues[resolvePlaybackCue(silentId)]).toBeUndefined();
    }
  });
});
