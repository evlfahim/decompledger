/** Seed data loader for the sample decomp/source-port list. No DOM/UI imports. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { emptyLedger, type Ledger, type LedgerEntry, type EntryKind, type EntryStatus } from './types.js';

const here = dirname(fileURLToPath(import.meta.url));
/** Default sample seed file shipped with the repo (seeds/sample-decomp-list.md). */
export const SAMPLE_SEED_PATH = join(here, '..', '..', 'seeds', 'sample-decomp-list.md');

const KINDS: EntryKind[] = ['game', 'port', 'tileset', 'source-port', 'fidelity-target'];

function now(): string { return new Date().toISOString(); }

/** Parse the sample seed markdown into ledger entries.
 *  Lines look like: `- [x] **Title** — kind / platform — notes (url)` */
export function parseSeedMarkdown(text: string): { ledger: Ledger; added: number; skipped: number } {
  const ledger = emptyLedger();
  let added = 0, skipped = 0;
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const m = line.match(/^[-*]\s*(?:\[( |x|X)\]\s*)?(.*)$/);
    if (!m) continue;
    const done = m[1] !== undefined && m[1].toLowerCase() === 'x';
    let body = m[2].trim();
    if (!body) { skipped++; continue; }
    let notes = '';
    const urlMatch = body.match(/\((https?:\/\/[^)]+)\)\s*$/);
    if (urlMatch) { notes = urlMatch[1]; body = body.slice(0, body.length - urlMatch[0].length).trim(); }
    const dash = body.match(/\s+[—–-]\s+/);
    let title = body;
    let kind: EntryKind = 'game';
    let platform = '';
    if (dash && dash.index !== undefined) {
      title = body.slice(0, dash.index).trim();
      const rest = body.slice(dash.index + dash[0].length).trim();
      const segs = rest.split(/\s+[—–-]\s+|\s*\/\s*/).map((s) => s.trim()).filter(Boolean);
      const k = segs[0] as EntryKind;
      if (KINDS.includes(k)) kind = k;
      platform = segs[1] ?? '';
      const extra = segs.slice(2).join(' ');
      notes = [extra, platform, notes].filter(Boolean).join(' ');
    }
    title = title.replace(/^\*\*(.*)\*\*$/, '$1').replace(/^\*(.*)\*$/, '$1').trim();
    if (!title) { skipped++; continue; }
    const key = title.toLowerCase();
    if (seen.has(key)) { skipped++; continue; }
    seen.add(key);
    const status: EntryStatus = done ? 'done' : 'todo';
    const entry: LedgerEntry = {
      id: randomUUID(), kind, title, status,
      verifications: [], notes: notes || undefined,
      createdAt: now(), updatedAt: now(),
    };
    ledger.entries.push(entry);
    added++;
  }
  return { ledger, added, skipped };
}

export function loadSampleSeed(path: string = SAMPLE_SEED_PATH): { ledger: Ledger; added: number; skipped: number } {
  return parseSeedMarkdown(readFileSync(path, 'utf8'));
}

/** Merge seed entries into an existing ledger, skipping titles already present. */
export function mergeSeed(ledger: Ledger, seed: Ledger): { added: number; skipped: number } {
  const existing = new Set(ledger.entries.map((e) => e.title.toLowerCase()));
  let added = 0, skipped = 0;
  for (const e of seed.entries) {
    if (existing.has(e.title.toLowerCase())) { skipped++; continue; }
    ledger.entries.push(e); added++;
  }
  return { added, skipped };
}
