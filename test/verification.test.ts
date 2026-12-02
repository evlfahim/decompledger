import { describe, it, expect } from 'vitest';
import { addVerification, verificationSummary, verificationHistory, isStaleEntry } from '../src/core/verification';
import type { LedgerEntry } from '../src/core/types';

function entry(): LedgerEntry {
  return { id: 'e1', kind: 'source-port', title: 'T', status: 'todo', verifications: [], createdAt: '', updatedAt: '' };
}

describe('verification workflow', () => {
  it('adds a verification with defaults', () => {
    const e = entry();
    const v = addVerification(e, { reviewer: 'alice', evidence: ['https://x'] });
    expect(v.status).toBe('verified');
    expect(v.confidence).toBe('medium');
    expect(v.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(e.verifications).toHaveLength(1);
  });

  it('requires a reviewer', () => {
    expect(() => addVerification(entry(), { reviewer: '' })).toThrow();
  });

  it('summarizes counts and avg confidence', () => {
    const e = entry();
    addVerification(e, { reviewer: 'a', confidence: 'high', date: '2026-01-01' });
    addVerification(e, { reviewer: 'b', confidence: 'low', status: 'disputed', date: '2026-01-02' });
    const s = verificationSummary(e, 365);
    expect(s.count).toBe(2);
    expect(s.verified).toBe(1);
    expect(s.disputed).toBe(1);
    expect(s.avgConfidence).toBeCloseTo(2);
  });

  it('history is sorted by date', () => {
    const e = entry();
    addVerification(e, { reviewer: 'a', date: '2026-02-01' });
    addVerification(e, { reviewer: 'b', date: '2026-01-01' });
    expect(verificationHistory(e).map((v) => v.reviewer)).toEqual(['b', 'a']);
  });

  it('flags stale entries', () => {
    const e = entry();
    expect(isStaleEntry(e, 30)).toBe(true);
    addVerification(e, { reviewer: 'a', date: '2026-01-01' });
    expect(isStaleEntry(e, 30)).toBe(true);
    e.status = 'done';
    expect(isStaleEntry(e, 30)).toBe(false);
  });
});
