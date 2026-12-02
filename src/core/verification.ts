/** Verification workflow helpers. No DOM/UI imports. */
import { randomUUID } from 'node:crypto';
import type { Confidence, LedgerEntry, Verification, VerificationStatus } from './types.js';

export interface VerificationInput {
  reviewer: string;
  confidence?: Confidence;
  status?: VerificationStatus;
  evidence?: string[];
  notes?: string;
  date?: string; // ISO date, defaults to today
}

export const CONFIDENCE_RANK: Record<Confidence, number> = { low: 1, medium: 2, high: 3 };

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addVerification(entry: LedgerEntry, input: VerificationInput): Verification {
  if (!input.reviewer || !input.reviewer.trim()) throw new Error('reviewer is required');
  const v: Verification = {
    id: randomUUID(),
    entryId: entry.id,
    status: input.status ?? 'verified',
    evidence: input.evidence ?? [],
    reviewer: input.reviewer,
    date: input.date ?? today(),
    confidence: input.confidence ?? 'medium',
    notes: input.notes,
  };
  entry.verifications.push(v);
  entry.updatedAt = new Date().toISOString();
  return v;
}

export function latestVerification(entry: LedgerEntry): Verification | undefined {
  return entry.verifications[entry.verifications.length - 1];
}

export function verificationHistory(entry: LedgerEntry): Verification[] {
  return [...entry.verifications].sort((a, b) => a.date.localeCompare(b.date));
}

export interface VerificationSummary {
  count: number;
  verified: number;
  unverified: number;
  disputed: number;
  latest?: Verification;
  avgConfidence: number | null; // 1-3 scale
  stale: boolean;
}

export function verificationSummary(entry: LedgerEntry, staleDays = 30): VerificationSummary {
  const vs = entry.verifications;
  const verified = vs.filter((v) => v.status === 'verified').length;
  const unverified = vs.filter((v) => v.status === 'unverified').length;
  const disputed = vs.filter((v) => v.status === 'disputed').length;
  const avg = vs.length
    ? vs.reduce((s, v) => s + CONFIDENCE_RANK[v.confidence], 0) / vs.length
    : null;
  const latest = latestVerification(entry);
  const cutoff = Date.now() - staleDays * 24 * 60 * 60 * 1000;
  const stale = !latest || new Date(latest.date).getTime() < cutoff;
  return { count: vs.length, verified, unverified, disputed, latest, avgConfidence: avg, stale };
}

export function isStaleEntry(entry: LedgerEntry, days = 30): boolean {
  if (entry.status === 'done') return false;
  return verificationSummary(entry, days).stale;
}
