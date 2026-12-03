import { describe, expect, it } from 'vitest';
import { joined, resultOf } from './emulator-join.mjs';

const part = (n, ok) => `emulator | line of part ${n}\nemulator | result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${ok ? 3 : 2} of 3 checks passed; the lines marked MISSING are not passed\n`;

describe('the whole emulator record joined from its three parts', () => {
  it('reads a part\'s count of checks from its last line', () => {
    expect(resultOf(part(1, true))).toEqual({ passed: 3, of: 3, ok: true });
    expect(resultOf(part(1, false))).toEqual({ passed: 2, of: 3, ok: false });
    expect(resultOf('emulator | no result here\n')).toBeNull();
  });
  it('sums the checks, keeps every line, and names the emulator', () => {
    const j = joined('rooms', [1, 2, 3].map((n) => ({ name: `p${n}`, text: part(n, true) })));
    expect(j.ok).toBe(true);
    expect([j.passed, j.of]).toEqual([9, 9]);
    expect(j.lines[0]).toContain('emulator');
    expect(j.lines.filter((l) => l.startsWith('line of part')).length).toBe(3);
  });
  it('is not whole when a part is missing, was stopped or failed', () => {
    expect(joined('draw', [{ name: 'p1', text: part(1, true) }, { name: 'p2', text: null }, { name: 'p3', text: part(3, true) }]).ok).toBe(false);
    expect(joined('draw', [1, 2, 3].map((n) => ({ name: `p${n}`, text: part(n, n !== 2) }))).ok).toBe(false);
  });
});
