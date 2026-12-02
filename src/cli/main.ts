#!/usr/bin/env node
/** DecompLedger CLI. Shares core logic with the web UI. */
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import { openStore } from '../core/store.js';
import { recommendNextAction } from '../core/next.js';
import { addVerification, verificationSummary, verificationHistory } from '../core/verification.js';
import { reviewQueue, buildStatusReport, reportToMarkdown, reportToCsv } from '../core/report.js';
import { fidelityScore } from '../core/scoring.js';
import { exportCsv, importCsv, exportMarkdown, importMarkdown } from '../core/import-export.js';
import { loadSampleSeed, mergeSeed, SAMPLE_SEED_PATH } from '../core/seed.js';
import { readFileSync, writeFileSync } from 'node:fs';
import type { EntryKind, EntryStatus, Confidence, VerificationStatus, LedgerEntry } from '../core/types.js';

const KINDS: EntryKind[] = ['game', 'port', 'tileset', 'source-port', 'fidelity-target'];
const STATUSES: EntryStatus[] = ['todo', 'in-progress', 'blocked', 'done'];
const CONFIDENCES: Confidence[] = ['low', 'medium', 'high'];
const VSTATUS: VerificationStatus[] = ['verified', 'unverified', 'disputed'];

function now(): string { return new Date().toISOString(); }

function fail(msg: string): never { console.error(`error: ${msg}`); process.exit(2); }

export function matchEntries(ledger: { entries: LedgerEntry[] }, id: string) {
  return ledger.entries.filter((e) => e.id === id || e.id.startsWith(id));
}

export function resolveEntry(ledger: { entries: LedgerEntry[] }, id: string) {
  const matches = matchEntries(ledger, id);
  if (!matches.length) fail(`entry not found: ${id}`);
  if (matches.length > 1) {
    fail(`ambiguous entry id "${id}" matches ${matches.length} entries: ${matches.map((m) => `${m.id.slice(0, 8)} (${m.title})`).join(', ')} — use a longer prefix`);
  }
  return matches[0];
}

export function run(argv: string[]): number {
  const args = argv.slice(2);
  // Allow --db in any position: extract it before parsing.
  let dbFlag: string | undefined;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--db') { dbFlag = args[i + 1]; i++; continue; }
    if (a.startsWith('--db=')) { dbFlag = a.slice(5); continue; }
    rest.push(a);
  }
  const cmd = rest[0];
  const restArgs = rest.slice(1);
  let parsed;
  try {
    parsed = parseArgs({
      args: restArgs,
      options: {
        db: { type: 'string', default: 'ledger.json' },
        kind: { type: 'string' },
        title: { type: 'string' },
        'game-id': { type: 'string' },
        'port-id': { type: 'string' },
        'tileset-id': { type: 'string' },
        status: { type: 'string' },
        reviewer: { type: 'string' },
        confidence: { type: 'string' },
        evidence: { type: 'string', multiple: true },
        notes: { type: 'string' },
        visual: { type: 'string' },
        audio: { type: 'string' },
        input: { type: 'string' },
        days: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
      allowPositionals: true,
    });
  } catch (e) { fail((e as Error).message); }
  const { values, positionals } = parsed!;
  const db = dbFlag ?? values.db!;
  const store = openStore(db);
  const ledger = store.load();

  const save = () => { store.save(ledger); };

  switch (cmd) {
    case 'add': {
      const kind = (values.kind ?? 'source-port') as EntryKind;
      if (!KINDS.includes(kind)) fail(`invalid kind ${kind}`);
      const title = values.title ?? positionals[0];
      if (!title) fail('add requires --title or a positional title');
      const status = (values.status ?? 'todo') as EntryStatus;
      if (!STATUSES.includes(status)) fail(`invalid status ${status}`);
      const entry: LedgerEntry = {
        id: randomUUID(),
        kind,
        title,
        gameId: values['game-id'],
        portId: values['port-id'],
        tilesetId: values['tileset-id'],
        status,
        verifications: [],
        notes: values.notes,
        createdAt: now(),
        updatedAt: now(),
      };
      const v = values.visual !== undefined ? Number(values.visual) : undefined;
      const a = values.audio !== undefined ? Number(values.audio) : undefined;
      const i = values.input !== undefined ? Number(values.input) : undefined;
      if (v !== undefined || a !== undefined || i !== undefined) {
        for (const [n, x] of [['visual', v], ['audio', a], ['input', i]] as const) {
          if (x !== undefined && (!Number.isFinite(x) || x < 0 || x > 100)) fail(`--${n} must be 0-100`);
        }
        entry.fidelity = { visual: v ?? 0, audio: a ?? 0, input: i ?? 0 };
      }
      ledger.entries.push(entry);
      save();
      console.log(`added ${kind} "${title}" (${entry.id})`);
      return 0;
    }
    case 'list': {
      const kind = values.kind as EntryKind | undefined;
      const status = values.status as EntryStatus | undefined;
      const filtered = ledger.entries.filter((e) =>
        (!kind || e.kind === kind) && (!status || e.status === status));
      if (!filtered.length) { console.log('(no entries)'); return 0; }
      for (const e of filtered) {
        console.log(`${e.id.slice(0, 8)}  [${e.status.padEnd(11)}] ${e.kind.padEnd(16)} ${e.title}`);
      }
      return 0;
    }
    case 'next': {
      const id = positionals[0];
      let targets;
      if (id) {
        targets = matchEntries(ledger, id);
        if (!targets.length) fail(`no entry matching ${id}`);
        if (targets.length > 1) {
          fail(`ambiguous entry id "${id}" matches ${targets.length} entries: ${targets.map((t) => `${t.id.slice(0, 8)} (${t.title})`).join(', ')} — use a longer prefix`);
        }
      } else {
        targets = ledger.entries;
      }
      for (const e of targets) {
        console.log(`${e.id.slice(0, 8)}  ${e.title}`);
        if (e.fidelity) {
          const sc = fidelityScore(e.fidelity);
          console.log(`  fidelity: overall ${sc.overall} (visual ${sc.visual} / audio ${sc.audio} / input ${sc.input}) — lowest: ${sc.lowestAxis}`);
        }
        console.log(`  next: ${recommendNextAction(e)}`);
      }
      return 0;
    }
    case 'verify': {
      const id = positionals[0];
      if (!id) fail('verify requires an entry id');
      const entry = resolveEntry(ledger, id);
      const reviewer = values.reviewer;
      if (!reviewer) fail('verify requires --reviewer');
      const confidence = (values.confidence ?? 'medium') as Confidence;
      if (!CONFIDENCES.includes(confidence)) fail(`invalid confidence ${confidence}`);
      const vstatus = (values.status ?? 'verified') as VerificationStatus;
      if (!VSTATUS.includes(vstatus)) fail(`invalid verification status ${vstatus}`);
      addVerification(entry, {
        reviewer,
        confidence,
        status: vstatus,
        evidence: values.evidence ?? [],
        notes: values.notes,
      });
      save();
      console.log(`verified "${entry.title}" by ${reviewer} (${confidence})`);
      return 0;
    }
    case 'history': {
      const id = positionals[0];
      if (!id) fail('history requires an entry id');
      const entry = resolveEntry(ledger, id);
      const hist = verificationHistory(entry);
      if (!hist.length) { console.log('(no verifications)'); return 0; }
      for (const v of hist) {
        console.log(`${v.date}  ${v.status.padEnd(11)} ${v.confidence.padEnd(6)} ${v.reviewer}  evidence: ${v.evidence.length ? v.evidence.join(', ') : '(none)'}${v.notes ? `  — ${v.notes}` : ''}`);
      }
      const s = verificationSummary(entry);
      console.log(`summary: ${s.count} verifications (${s.verified} verified, ${s.disputed} disputed, ${s.unverified} unverified), avg confidence ${s.avgConfidence?.toFixed(2) ?? '—'}, stale: ${s.stale}`);
      return 0;
    }
    case 'review-stale': {
      const days = Number(values.days ?? '30');
      if (!Number.isFinite(days) || days < 0) fail('--days must be a non-negative number');
      const items = reviewQueue(ledger, days);
      if (!items.length) { console.log('(nothing stale)'); return 0; }
      for (const item of items) {
        console.log(`${item.entry.id.slice(0, 8)}  [${item.reason}] ${item.entry.title}${item.latestDate ? `  (last ${item.latestDate})` : '  (never verified)'}`);
      }
      return 0;
    }
    case 'report': {
      const days = Number(values.days ?? '30');
      if (!Number.isFinite(days) || days < 0) fail('--days must be a non-negative number');
      const file = positionals[0];
      const r = buildStatusReport(ledger, days);
      if (file) {
        const text = file.endsWith('.csv') ? reportToCsv(r) : reportToMarkdown(r);
        writeFileSync(file, text, 'utf8');
        console.log(`wrote status report to ${file}`);
      } else {
        console.log(reportToMarkdown(r));
      }
      return 0;
    }
    case 'import': {
      const file = positionals[0];
      if (!file) fail('import requires a file path');
      const text = readFileSync(file, 'utf8');
      const kind = values.kind as EntryKind | undefined;
      const fmt = file.endsWith('.csv') ? 'csv' : file.endsWith('.md') || file.endsWith('.markdown') ? 'md' : 'auto';
      const result = fmt === 'csv' ? importCsv(text, { kind }) : importMarkdown(text, { kind });
      const existing = new Set(ledger.entries.map((e) => e.title.toLowerCase()));
      let added = 0;
      for (const e of result.ledger.entries) {
        if (existing.has(e.title.toLowerCase())) continue;
        ledger.entries.push(e); added++;
      }
      save();
      console.log(`imported ${added} entries from ${file} (${result.skipped} skipped)`);
      return 0;
    }
    case 'export': {
      const file = positionals[0];
      if (!file) fail('export requires a file path');
      const fmt = file.endsWith('.csv') ? 'csv' : 'md';
      const text = fmt === 'csv' ? exportCsv(ledger) : exportMarkdown(ledger);
      writeFileSync(file, text, 'utf8');
      console.log(`exported ${ledger.entries.length} entries to ${file}`);
      return 0;
    }
    case 'seed': {
      const file = positionals[0] ?? SAMPLE_SEED_PATH;
      const result = loadSampleSeed(file);
      const { added, skipped } = mergeSeed(ledger, result.ledger);
      save();
      console.log(`seeded ${added} entries from ${file} (${skipped} skipped as duplicates)`);
      return 0;
    }
    case 'help':
    case '--help':
    case '-h':
    case undefined: {
      console.log(`DecompLedger CLI
Usage:
  cli add --kind <kind> --title <t> [--status s] [--game-id id] [--port-id id] [--tileset-id id] [--notes n]
  cli list [--kind k] [--status s]
  cli next [entry-id]
  cli verify <entry-id> --reviewer <name> [--confidence low|medium|high] [--status verified|unverified|disputed] [--evidence url]... [--notes n]
  cli history <entry-id>
  cli review-stale [--days N]
  cli report [file.md|file.csv] [--days N]
  cli import <file.csv|.md> [--kind k]
  cli seed [file.md]   (default: bundled sample list)
  cli export <file.csv|.md>
Options: --db <path> (default ledger.json)`);
      return cmd === undefined ? 2 : 0;
    }
    default:
      fail(`unknown command ${cmd}`);
  }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  try { process.exit(run(process.argv)); }
  catch (e) { console.error(`error: ${(e as Error).message}`); process.exit(1); }
}
