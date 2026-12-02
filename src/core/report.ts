/** Stale/review queue and exportable status report. No DOM/UI imports. */
import type { Ledger, LedgerEntry, EntryStatus, EntryKind } from './types.js';
import { verificationSummary, isStaleEntry } from './verification.js';
import { ledgerFidelityAverage } from './scoring.js';

export interface ReviewItem {
  entry: LedgerEntry;
  reason: 'never-verified' | 'stale' | 'disputed' | 'unverified';
  latestDate?: string;
  staleDays: number;
}

export function reviewQueue(ledger: Ledger, days = 30): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const e of ledger.entries) {
    if (e.status === 'done') continue;
    const s = verificationSummary(e, days);
    if (!s.latest) {
      items.push({ entry: e, reason: 'never-verified', staleDays: days });
      continue;
    }
    if (s.latest.status === 'disputed') {
      items.push({ entry: e, reason: 'disputed', latestDate: s.latest.date, staleDays: days });
      continue;
    }
    if (s.latest.status === 'unverified') {
      items.push({ entry: e, reason: 'unverified', latestDate: s.latest.date, staleDays: days });
      continue;
    }
    if (s.stale) {
      items.push({ entry: e, reason: 'stale', latestDate: s.latest.date, staleDays: days });
    }
  }
  return items;
}

export interface StatusReport {
  generatedAt: string;
  totals: { entries: number; games: number; ports: number; tilesets: number };
  byStatus: Record<EntryStatus, number>;
  byKind: Record<EntryKind, number>;
  verified: number;
  unverified: number;
  disputed: number;
  stale: number;
  avgFidelity: number | null;
  reviewQueue: ReviewItem[];
}

export function buildStatusReport(ledger: Ledger, days = 30): StatusReport {
  const byStatus: Record<EntryStatus, number> = { todo: 0, 'in-progress': 0, blocked: 0, done: 0 };
  const byKind: Record<EntryKind, number> = { game: 0, port: 0, tileset: 0, 'source-port': 0, 'fidelity-target': 0 };
  let verified = 0, unverified = 0, disputed = 0, stale = 0;
  for (const e of ledger.entries) {
    byStatus[e.status] = (byStatus[e.status] ?? 0) + 1;
    byKind[e.kind] = (byKind[e.kind] ?? 0) + 1;
    const s = verificationSummary(e, days);
    if (s.latest?.status === 'verified') verified++;
    else if (s.latest?.status === 'disputed') disputed++;
    else unverified++;
    if (isStaleEntry(e, days)) stale++;
  }
  return {
    generatedAt: new Date().toISOString(),
    totals: { entries: ledger.entries.length, games: ledger.games.length, ports: ledger.ports.length, tilesets: ledger.tilesets.length },
    byStatus, byKind, verified, unverified, disputed, stale,
    avgFidelity: ledgerFidelityAverage(ledger.entries),
    reviewQueue: reviewQueue(ledger, days),
  };
}

export function reportToMarkdown(r: StatusReport): string {
  const lines: string[] = ['# DecompLedger Status Report', '', `Generated: ${r.generatedAt}`, ''];
  lines.push('## Totals');
  lines.push(`- Entries: ${r.totals.entries} (games ${r.totals.games}, ports ${r.totals.ports}, tilesets ${r.totals.tilesets})`);
  lines.push(`- Avg fidelity: ${r.avgFidelity ?? '—'}`);
  lines.push('', '## By status');
  for (const [k, v] of Object.entries(r.byStatus)) lines.push(`- ${k}: ${v}`);
  lines.push('', '## By kind');
  for (const [k, v] of Object.entries(r.byKind)) lines.push(`- ${k}: ${v}`);
  lines.push('', '## Verification');
  lines.push(`- Verified: ${r.verified}  Unverified: ${r.unverified}  Disputed: ${r.disputed}  Stale: ${r.stale}`);
  lines.push('', `## Review queue (${r.reviewQueue.length})`);
  if (!r.reviewQueue.length) lines.push('- (none)');
  for (const item of r.reviewQueue) {
    lines.push(`- [${item.reason}] ${item.entry.title} (${item.entry.id.slice(0, 8)})${item.latestDate ? ` — last ${item.latestDate}` : ''}`);
  }
  return lines.join('\n') + '\n';
}

export function reportToCsv(r: StatusReport): string {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows: string[][] = [['section', 'key', 'value']];
  rows.push(['totals', 'entries', String(r.totals.entries)]);
  rows.push(['totals', 'avgFidelity', r.avgFidelity === null ? 'null' : String(r.avgFidelity)]);
  rows.push(['verification', 'verified', String(r.verified)]);
  rows.push(['verification', 'unverified', String(r.unverified)]);
  rows.push(['verification', 'disputed', String(r.disputed)]);
  rows.push(['verification', 'stale', String(r.stale)]);
  for (const [k, v] of Object.entries(r.byStatus)) rows.push(['status', k, String(v)]);
  for (const [k, v] of Object.entries(r.byKind)) rows.push(['kind', k, String(v)]);
  for (const item of r.reviewQueue) rows.push(['review', item.reason, `${item.entry.title} (${item.entry.id.slice(0, 8)})`]);
  return rows.map((r2) => r2.map(esc).join(',')).join('\n') + '\n';
}
