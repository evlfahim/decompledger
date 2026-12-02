/** Next-action recommendation heuristic. No DOM/UI imports. */
import type { LedgerEntry } from './types.js';
import { fidelityScore, DEFAULT_FIDELITY_TARGET } from './scoring.js';

export function recommendNextAction(entry: LedgerEntry, target: number = DEFAULT_FIDELITY_TARGET): string {
  if (entry.status === 'done') return 'No action needed — entry is done.';
  const latest = entry.verifications[entry.verifications.length - 1];
  if (!latest) return 'Verify this entry: add evidence, reviewer, date and confidence.';
  if (latest.status !== 'verified') return `Resolve ${latest.status} verification: re-check evidence and re-verify.`;
  if (entry.status === 'blocked') return 'Unblock: investigate blocker and update status.';
  if (entry.fidelity) {
    const s = fidelityScore(entry.fidelity, target);
    if (!s.meetsTarget) {
      return `Improve fidelity: raise ${s.lowestAxis} parity (${s.lowestValue}) toward ${target}+ (overall ${s.overall}).`;
    }
  }
  if (entry.status === 'todo') return 'Start work: move entry to in-progress and open a task.';
  return 'Review progress and mark done when complete.';
}
