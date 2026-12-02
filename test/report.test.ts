import { describe, it, expect } from 'vitest';
import { reviewQueue, buildStatusReport, reportToMarkdown, reportToCsv } from '../src/core/report';
import { emptyLedger, type LedgerEntry } from '../src/core/types';

function entry(over: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'abc12345-0000-0000-0000-000000000000',
    kind: 'source-port',
    title: 'Test',
    status: 'todo',
    verifications: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...over,
  };
}

describe('reviewQueue', () => {
  it('flags never-verified, disputed, unverified, stale, and skips done', () => {
    const ledger = emptyLedger();
    ledger.entries = [
      entry({ id: 'a', title: 'never' }),
      entry({ id: 'b', title: 'disputed', verifications: [{ id: 'v', entryId: 'b', status: 'disputed', evidence: [], reviewer: 'r', date: new Date().toISOString().slice(0,10), confidence: 'high' }] }),
      entry({ id: 'c', title: 'stale', verifications: [{ id: 'v', entryId: 'c', status: 'verified', evidence: [], reviewer: 'r', date: '2020-01-01', confidence: 'medium' }] }),
      entry({ id: 'd', title: 'fresh', verifications: [{ id: 'v', entryId: 'd', status: 'verified', evidence: [], reviewer: 'r', date: new Date().toISOString().slice(0,10), confidence: 'high' }] }),
      entry({ id: 'e', title: 'done', status: 'done' }),
    ];
    const items = reviewQueue(ledger, 30);
    const reasons = items.map((i) => `${i.entry.title}:${i.reason}`).sort();
    expect(reasons).toEqual(['disputed:disputed', 'never:never-verified', 'stale:stale']);
  });
});

describe('buildStatusReport', () => {
  it('aggregates totals and review queue', () => {
    const ledger = emptyLedger();
    ledger.entries = [entry({ id: 'a', title: 'A', status: 'todo' }), entry({ id: 'b', title: 'B', status: 'done' })];
    const r = buildStatusReport(ledger, 30);
    expect(r.totals.entries).toBe(2);
    expect(r.byStatus.todo).toBe(1);
    expect(r.byStatus.done).toBe(1);
    expect(r.reviewQueue.length).toBe(1);
    expect(r.reviewQueue[0].entry.title).toBe('A');
  });
  it('renders markdown and csv', () => {
    const ledger = emptyLedger();
    ledger.entries = [entry({ id: 'a', title: 'A' })];
    const r = buildStatusReport(ledger, 30);
    expect(reportToMarkdown(r)).toContain('# DecompLedger Status Report');
    expect(reportToCsv(r)).toContain('section,key,value');
  });
});

describe('reportToCsv avgFidelity', () => {
  it('emits null (not empty) when no scores exist', () => {
    const ledger = emptyLedger();
    ledger.entries = [entry({ id: 'a', title: 'A' })];
    const r = buildStatusReport(ledger, 30);
    expect(r.avgFidelity).toBeNull();
    const csv = reportToCsv(r);
    expect(csv).toContain('totals,avgFidelity,null');
    expect(csv).not.toContain('totals,avgFidelity,\n');
  });
  it('emits numeric value when scores exist', () => {
    const ledger = emptyLedger();
    ledger.entries = [entry({ id: 'a', title: 'A', fidelity: { visual: 80, audio: 60, input: 100 } })];
    const r = buildStatusReport(ledger, 30);
    expect(r.avgFidelity).not.toBeNull();
    expect(reportToCsv(r)).toContain(`totals,avgFidelity,${r.avgFidelity}`);
  });
});
