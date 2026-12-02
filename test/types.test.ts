import { describe, it, expect } from 'vitest';
import { createLedger, fidelityOverall, emptyLedger } from '../src/core/index';

describe('core types', () => {
  it('creates an empty ledger', () => {
    const l = createLedger();
    expect(l).toEqual(emptyLedger());
  });
  it('computes fidelity overall', () => {
    expect(fidelityOverall({ visual: 90, audio: 60, input: 30 })).toBe(60);
  });
});
