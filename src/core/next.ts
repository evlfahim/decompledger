/** Next-action recommendation heuristic. No DOM/UI imports. */
import type { LedgerEntry } from './types';

export function recommendNextAction(entry: LedgerEntry): string {
  if (entry.status === 'done') return 'No action needed — entry is done.';
  const latest = entry.verifications[entry.verifications.length - 1];
  if (!latest) return 'Verify this entry: add evidence, reviewer, date and confidence.';
  if (latest.status !== 'verified') return `Resolve ${latest.status} verification: re-check evidence and re-verify.`;
  if (entry.status === 'blocked') return 'Unblock: investigate blocker and update status.';
  if (entry.fidelity && (entry.fidelity.visual < 80 || entry.fidelity.audio < 80 || entry.fidelity.input < 80)) {
    return 'Improve fidelity: raise the lowest parity axis toward 80+.';
  }
  if (entry.status === 'todo') return 'Start work: move entry to in-progress and open a task.';
  return 'Review progress and mark done when complete.';
}
