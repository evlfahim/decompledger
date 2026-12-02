/** Fidelity scoring. No DOM/UI imports. */
import type { Fidelity, LedgerEntry } from './types.js';
import { fidelityOverall } from './types.js';

export type FidelityAxis = 'visual' | 'audio' | 'input';

export interface FidelityScore {
  visual: number;
  audio: number;
  input: number;
  overall: number;
  lowestAxis: FidelityAxis;
  lowestValue: number;
  meetsTarget: boolean;
  target: number;
}

export const DEFAULT_FIDELITY_TARGET = 80;

export function lowestAxis(f: Fidelity): FidelityAxis {
  if (f.visual <= f.audio && f.visual <= f.input) return 'visual';
  if (f.audio <= f.input) return 'audio';
  return 'input';
}

export function fidelityScore(f: Fidelity, target: number = DEFAULT_FIDELITY_TARGET): FidelityScore {
  const axis = lowestAxis(f);
  const overall = fidelityOverall(f);
  return {
    visual: f.visual,
    audio: f.audio,
    input: f.input,
    overall,
    lowestAxis: axis,
    lowestValue: f[axis],
    meetsTarget: overall >= target && f.visual >= target && f.audio >= target && f.input >= target,
    target,
  };
}

export function entryFidelityScore(entry: LedgerEntry, target?: number): FidelityScore | null {
  if (!entry.fidelity) return null;
  return fidelityScore(entry.fidelity, target);
}

/** Overall ledger health: average fidelity overall across entries that have fidelity. */
export function ledgerFidelityAverage(entries: LedgerEntry[]): number | null {
  const scored = entries.filter((e) => e.fidelity);
  if (!scored.length) return null;
  const sum = scored.reduce((acc, e) => acc + fidelityOverall(e.fidelity!), 0);
  return Math.round(sum / scored.length);
}
