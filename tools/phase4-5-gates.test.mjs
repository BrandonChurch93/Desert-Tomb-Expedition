import { describe, it, expect } from 'vitest';
import {
  checkPartsZeroStandins,
  evaluateQualityClock,
  findEscapeTestRecord,
} from './gates/phase-4.mjs';
import {
  evaluateLedgerCsv,
  extractOpenItemsSection,
  hasSoundCreditsLine,
} from './gates/phase-5.mjs';

describe('tools/gates/phase-4.mjs helpers', () => {
  it('checks zero stand-ins across config.units', () => {
    const cfg = { units: { keyroom: {}, burial: {} } };
    expect(
      checkPartsZeroStandins(
        { units: { keyroom: { parts: [{ id: 'k.1', state: 'built' }] }, burial: { parts: [{ id: 'b.1', state: 'built' }] } } },
        cfg,
      ).ok,
    ).toBe(true);
    const bad = checkPartsZeroStandins(
      { units: { keyroom: { parts: [{ id: 'k.1', state: 'stand-in' }] }, burial: { parts: [{ id: 'b.1', state: 'built' }] } } },
      cfg,
    );
    expect(bad.ok).toBe(false);
    expect(bad.standIns).toEqual(['k.1']);
  });

  it('evaluates quality clock usedHours against half of base + added hours', () => {
    const cfg = { quality: { hours: 36 } };
    const over = evaluateQualityClock({ quality: { hours: 36, added: [{ hours: 36 }], usedHours: 50 } }, cfg);
    expect(over.totalHours).toBe(72);
    expect(over.halfHours).toBe(36);
    expect(over.ok).toBe(false);

    const under = evaluateQualityClock({ quality: { hours: 36, added: [{ hours: 36 }], usedHours: 30 } }, cfg);
    expect(under.ok).toBe(true);
  });

  it('detects escape test record with numbers in kit/PROGRESS.md', () => {
    expect(findEscapeTestRecord('- Escape sand falling test: 24 fps, 180 frames.').found).toBe(true);
    expect(findEscapeTestRecord('- Gallery floor check only.').found).toBe(false);
  });
});

describe('tools/gates/phase-5.mjs helpers', () => {
  it('validates audio/LEDGER.csv arithmetic and cap', () => {
    const csv = [
      'time_mt,cue_id,file_num,model,seconds,loop,planned_credits,charged_credits,running_total,note',
      '"12/02/2026, 21:38:54",P09,1,eleven_text_to_sound_v3,1.5,false,17,17,17,price_test',
      '"12/02/2026, 21:39:14",A07,1,eleven_text_to_sound_v3,10,true,110,110,127,model_test',
    ].join('\n');
    const ok = evaluateLedgerCsv(csv, { elevenlabs: { cap: 3000, heldForNotes: 600 } });
    expect(ok.ok).toBe(true);
    expect(ok.totalCharged).toBe(127);

    const overCap = evaluateLedgerCsv(csv, { elevenlabs: { cap: 100, heldForNotes: 20 } });
    expect(overCap.ok).toBe(false);
  });

  it('extracts Open items section and detects sound credit lines', () => {
    const prog = '## Status\n- ok\n## Open items\n- Rows 2-5 and row 6 samplers wait for approval.\n## Done\n- x';
    const sec = extractOpenItemsSection(prog);
    expect(sec.found).toBe(true);
    expect(sec.items.length).toBe(1);

    expect(hasSoundCreditsLine('## Sound\n- ElevenLabs SFX').found).toBe(true);
    expect(hasSoundCreditsLine('## Visuals\n- Poly Haven CC0').found).toBe(false);
  });
});
