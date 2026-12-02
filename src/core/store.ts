/** Local ledger storage: JSON file and SQLite backends. No DOM/UI imports. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { emptyLedger, type Ledger } from './types.js';
import { validateLedger } from './validate.js';

export interface LedgerStore {
  load(): Ledger;
  save(ledger: Ledger): void;
}

function assertValid(ledger: Ledger): void {
  const r = validateLedger(ledger);
  if (!r.ok) throw new Error(`Refusing to save invalid ledger: ${r.errors.join('; ')}`);
}

export class JsonLedgerStore implements LedgerStore {
  constructor(public readonly path: string) {}

  load(): Ledger {
    if (!existsSync(this.path)) return emptyLedger();
    const raw = readFileSync(this.path, 'utf8');
    if (!raw.trim()) return emptyLedger();
    const data = JSON.parse(raw);
    const r = validateLedger(data);
    if (!r.ok) throw new Error(`Invalid ledger file ${this.path}: ${r.errors.join('; ')}`);
    return data as Ledger;
  }

  save(ledger: Ledger): void {
    assertValid(ledger);
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(ledger, null, 2) + '\n', 'utf8');
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ports (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tilesets (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY, data TEXT NOT NULL);
`;

export class SqliteLedgerStore implements LedgerStore {
  private db: DatabaseSync;

  constructor(public readonly path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(SCHEMA);
  }

  load(): Ledger {
    const read = (table: string): unknown[] => {
      const rows = this.db.prepare(`SELECT data FROM ${table}`).all() as { data: string }[];
      return rows.map((r) => JSON.parse(r.data));
    };
    const ledger: Ledger = {
      games: read('games') as Ledger['games'],
      ports: read('ports') as Ledger['ports'],
      tilesets: read('tilesets') as Ledger['tilesets'],
      entries: read('entries') as Ledger['entries'],
    };
    const r = validateLedger(ledger);
    if (!r.ok) throw new Error(`Invalid ledger in ${this.path}: ${r.errors.join('; ')}`);
    return ledger;
  }

  save(ledger: Ledger): void {
    assertValid(ledger);
    const tx = this.db.prepare('BEGIN');
    tx.run();
    try {
      const del = (t: string) => this.db.prepare(`DELETE FROM ${t}`).run();
      const ins = (t: string) => this.db.prepare(`INSERT INTO ${t} (id, data) VALUES (?, ?)`);
      for (const t of ['games', 'ports', 'tilesets', 'entries']) del(t);
      const insert = (t: string, items: { id: string }[]) => {
        const stmt = ins(t);
        for (const item of items) stmt.run(item.id, JSON.stringify(item));
      };
      insert('games', ledger.games);
      insert('ports', ledger.ports);
      insert('tilesets', ledger.tilesets);
      insert('entries', ledger.entries);
      this.db.prepare('COMMIT').run();
    } catch (err) {
      this.db.prepare('ROLLBACK').run();
      throw err;
    }
  }

  close(): void {
    this.db.close();
  }
}

export function openStore(path: string): LedgerStore {
  return path.endsWith('.sqlite') || path.endsWith('.db')
    ? new SqliteLedgerStore(path)
    : new JsonLedgerStore(path);
}
