import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../src/cli/main';
import { createLedgerApi } from '../src/web/api';
import { openStore } from '../src/core/store';

let dir: string;
let db: string;
let logs: string[];
let errs: string[];
let origLog: typeof console.log;
let origErr: typeof console.error;
let origExit: typeof process.exit;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'dl-int-'));
  db = join(dir, 'ledger.json');
  logs = []; errs = [];
  origLog = console.log; origErr = console.error; origExit = process.exit;
  console.log = (...a: unknown[]) => { logs.push(a.join(' ')); };
  console.error = (...a: unknown[]) => { errs.push(a.join(' ')); };
  process.exit = ((code?: number) => { throw new Error(`exit:${code}`); }) as never;
});
afterEach(() => {
  console.log = origLog; console.error = origErr; process.exit = origExit;
  rmSync(dir, { recursive: true, force: true });
});

function cli(...args: string[]): number {
  try { return run(['node', 'cli', ...args, '--db', db]); }
  catch (e) {
    const m = (e as Error).message;
    if (m.startsWith('exit:')) return Number(m.slice(5));
    throw e;
  }
}

describe('CLI <-> web data path integration', () => {
  it('CLI-added entry is visible via web API', () => {
    expect(cli('add', '--kind', 'game', '--title', 'Integration Game')).toBe(0);
    const api = createLedgerApi(openStore(db));
    const ledger = api.get();
    expect(ledger.entries).toHaveLength(1);
    expect(ledger.entries[0].title).toBe('Integration Game');
  });

  it('web-posted ledger is visible via CLI list', () => {
    const api = createLedgerApi(openStore(db));
    const r = api.post({
      games: [], ports: [], tilesets: [],
      entries: [{ id: 'w1', kind: 'tileset', title: 'Web Tileset', status: 'todo', verifications: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
    });
    expect(r.ok).toBe(true);
    logs = [];
    expect(cli('list')).toBe(0);
    expect(logs.join('\n')).toContain('Web Tileset');
  });

  it('CLI verify then web API shows verification', () => {
    expect(cli('add', '--kind', 'source-port', '--title', 'Port X')).toBe(0);
    const id = logs[0].match(/\(([^)]+)\)/)![1];
    expect(cli('verify', id, '--reviewer', 'tester', '--confidence', 'high', '--evidence', 'https://example.com/ev')).toBe(0);
    const api = createLedgerApi(openStore(db));
    const entry = api.get().entries.find(e => e.id === id)!;
    expect(entry.verifications).toHaveLength(1);
    expect(entry.verifications[0].reviewer).toBe('tester');
    expect(entry.status).toBe('todo'); // verify does not change entry status
  });

  it('seed via CLI then web API lists entries', () => {
    expect(cli('seed')).toBe(0);
    const api = createLedgerApi(openStore(db));
    expect(api.get().entries.length).toBeGreaterThan(0);
  });

  it('CLI report reflects web-posted entries', () => {
    const api = createLedgerApi(openStore(db));
    api.post({
      games: [], ports: [], tilesets: [],
      entries: [{ id: 'r1', kind: 'game', title: 'Report Game', status: 'todo', verifications: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
    });
    logs = [];
    expect(cli('report')).toBe(0);
    expect(logs.join('\n')).toContain('Report Game');
  });
});
