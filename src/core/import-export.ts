/** Import/export for awesome-list markdown and CSV. No DOM/UI imports. */
import { randomUUID } from 'node:crypto';
import { emptyLedger, type Ledger, type LedgerEntry, type EntryKind, type EntryStatus, type Fidelity } from './types.js';

const KINDS: EntryKind[] = ['game', 'port', 'tileset', 'source-port', 'fidelity-target'];
const STATUSES: EntryStatus[] = ['todo', 'in-progress', 'blocked', 'done'];

function now(): string { return new Date().toISOString(); }

// ---------- CSV ----------

function csvEscape(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function exportCsv(ledger: Ledger): string {
  const header = ['id', 'kind', 'title', 'status', 'gameId', 'portId', 'tilesetId', 'visual', 'audio', 'input', 'notes'];
  const rows = ledger.entries.map((e) => [
    e.id, e.kind, e.title, e.status, e.gameId ?? '', e.portId ?? '', e.tilesetId ?? '',
    e.fidelity?.visual?.toString() ?? '', e.fidelity?.audio?.toString() ?? '', e.fidelity?.input?.toString() ?? '',
    e.notes ?? '',
  ]);
  return [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n') + '\n';
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = false;
      } else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

export function importCsv(text: string, opts: { kind?: EntryKind } = {}): { ledger: Ledger; added: number; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { ledger: emptyLedger(), added: 0, skipped: 0 };
  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const iId = idx('id'), iKind = idx('kind'), iTitle = idx('title'), iStatus = idx('status');
  const iGame = idx('gameid'), iPort = idx('portid'), iTile = idx('tilesetid');
  const iV = idx('visual'), iA = idx('audio'), iI = idx('input'), iNotes = idx('notes');
  if (iTitle < 0) throw new Error('CSV missing required column: title');
  const ledger = emptyLedger();
  let added = 0, skipped = 0;
  const seen = new Set<string>();
  for (const line of lines.slice(1)) {
    const cols = parseCsvLine(line);
    const get = (i: number) => (i >= 0 ? (cols[i] ?? '').trim() : '');
    const title = get(iTitle);
    if (!title) { skipped++; continue; }
    const id = get(iId) || randomUUID();
    if (seen.has(id)) { skipped++; continue; }
    seen.add(id);
    const kindRaw = get(iKind) || opts.kind || 'game';
    const kind = (KINDS.includes(kindRaw as EntryKind) ? kindRaw : 'game') as EntryKind;
    const statusRaw = get(iStatus) || 'todo';
    const status = (STATUSES.includes(statusRaw as EntryStatus) ? statusRaw : 'todo') as EntryStatus;
    const num = (s: string) => { const n = Number(s); return s && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : undefined; };
    const v = num(get(iV)), a = num(get(iA)), i = num(get(iI));
    const fidelity: Fidelity | undefined = (v !== undefined || a !== undefined || i !== undefined)
      ? { visual: v ?? 0, audio: a ?? 0, input: i ?? 0 } : undefined;
    const entry: LedgerEntry = {
      id, kind, title, status,
      gameId: get(iGame) || undefined, portId: get(iPort) || undefined, tilesetId: get(iTile) || undefined,
      fidelity, verifications: [], notes: get(iNotes) || undefined,
      createdAt: now(), updatedAt: now(),
    };
    ledger.entries.push(entry);
    added++;
  }
  return { ledger, added, skipped };
}

// ---------- Markdown (awesome-list style) ----------

/** Parse lines like: - [ ] **Title** — notes (url)  or  - [x] Title */
export function importMarkdown(text: string, opts: { kind?: EntryKind } = {}): { ledger: Ledger; added: number; skipped: number } {
  const ledger = emptyLedger();
  let added = 0, skipped = 0;
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const m = line.match(/^[-*]\s*(?:\[( |x|X)\]\s*)?(.*)$/);
    if (!m) continue;
    let body = m[2].trim();
    if (!body) { skipped++; continue; }
    const done = m[1] !== undefined && m[1].toLowerCase() === 'x';
    // strip trailing (url)
    let notes = '';
    const urlMatch = body.match(/\((https?:\/\/[^)]+)\)\s*$/);
    if (urlMatch) { notes = urlMatch[1]; body = body.slice(0, body.length - urlMatch[0].length).trim(); }
    // split title/notes on em/en dash
    const dash = body.match(/\s+[—–-]\s+/);
    let title = body;
    if (dash && dash.index !== undefined) {
      title = body.slice(0, dash.index).trim();
      const rest = body.slice(dash.index + dash[0].length).trim();
      notes = [rest, notes].filter(Boolean).join(' ');
    }
    title = title.replace(/^\*\*(.*)\*\*$/, '$1').replace(/^\*(.*)\*$/, '$1').replace(/^\[(.*)\]\([^)]+\)$/, '$1').trim();
    if (!title) { skipped++; continue; }
    const id = randomUUID();
    if (seen.has(title.toLowerCase())) { skipped++; continue; }
    seen.add(title.toLowerCase());
    const entry: LedgerEntry = {
      id,
      kind: opts.kind ?? 'game',
      title,
      status: done ? 'done' : 'todo',
      verifications: [],
      notes: notes || undefined,
      createdAt: now(), updatedAt: now(),
    };
    ledger.entries.push(entry);
    added++;
  }
  return { ledger, added, skipped };
}

export function exportMarkdown(ledger: Ledger): string {
  const lines = ['# DecompLedger — awesome list export', ''];
  for (const e of ledger.entries) {
    const box = e.status === 'done' ? 'x' : ' ';
    const ref = e.gameId ? ` (game:${e.gameId})` : '';
    lines.push(`- [${box}] **${e.title}** — ${e.kind} / ${e.status}${ref}`);
  }
  return lines.join('\n') + '\n';
}
