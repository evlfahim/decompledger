import { describe, it, expect } from 'vitest';
import { fidelityScore, lowestAxis, ledgerFidelityAverage, DEFAULT_FIDELITY_TARGET } from '../src/core/scoring';
import { recommendNextAction } from '../src/core/next';
import { createLedger } from '../src/core/index';
import type { LedgerEntry } from '../src/core/types';

const entry = (over: Partial<LedgerEntry>): LedgerEntry => ({
  id: 'e1', kind: 'source-port', title: 'T', status: 'in-progress',
  verifications: [{ id: 'v1', entryId: 'e1', status: 'verified', evidence: [], reviewer: 'r', date: '2026-01-01', confidence: 'high' }],
  createdAt: '2026-01-01', updatedAt: '2026-01-01', ...over,
});

describe('fidelity scoring', () => {
  it('computes overall, lowest axis, meetsTarget', () => {
    const s = fidelityScore({ visual: 90, audio: 60, input: 80 });
    expect(s.overall).toBe(77);
    expect(s.lowestAxis).toBe('audio');
    expect(s.lowestValue).toBe(60);
    expect(s.meetsTarget).toBe(false);
    expect(s.target).toBe(DEFAULT_FIDELITY_TARGET);
  });
  it('meetsTarget requires all axes at/above target', () => {
    expect(fidelityScore({ visual: 85, audio: 85, input: 85 }).meetsTarget).toBe(true);
    expect(fidelityScore({ visual: 100, audio: 79, input: 100 }).meetsTarget).toBe(false);
  });
  it('lowestAxis tie-breaks to visual', () => {
    expect(lowestAxis({ visual: 50, audio: 50, input: 90 })).toBe('visual');
  });
  it('ledgerFidelityAverage averages overall', () => {
    const l = createLedger({ entries: [entry({ id: 'a', fidelity: { visual: 90, audio: 90, input: 90 } }), entry({ id: 'b' })] });
    expect(ledgerFidelityAverage(l.entries)).toBe(90);
    expect(ledgerFidelityAverage([])).toBeNull();
  });
});

describe('next action with fidelity', () => {
  it('names the lowest axis', () => {
    const e = entry({ fidelity: { visual: 90, audio: 50, input: 90 } });
    expect(recommendNextAction(e)).toContain('audio');
  });
  it('falls through when fidelity meets target', () => {
    const e = entry({ status: 'todo', fidelity: { visual: 90, audio: 90, input: 90 } });
    expect(recommendNextAction(e)).toContain('Start work');
  });
});
