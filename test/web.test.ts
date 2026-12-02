import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLedgerApi } from '../src/web/api';
import { openStore } from '../src/core/store';
import { createLedger } from '../src/core/index';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'dl-web-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

describe('web data path', () => {
  it('GET returns empty ledger', () => {
    const api = createLedgerApi(openStore(join(dir, 'l.json')));
    expect(api.get()).toEqual({ games: [], ports: [], tilesets: [], entries: [] });
  });
  it('POST persists a valid ledger', () => {
    const api = createLedgerApi(openStore(join(dir, 'l.json')));
    const ledger = createLedger({ entries: [{
      id: 'e1', kind: 'game', title: 'Test Game', status: 'todo', verifications: [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }] });
    const r = api.post(ledger);
    expect(r.ok).toBe(true);
    expect(api.get().entries).toHaveLength(1);
  });
  it('POST rejects invalid ledger', () => {
    const api = createLedgerApi(openStore(join(dir, 'l.json')));
    const r = api.post({ games: [], ports: [], tilesets: [], entries: [{ id: 'x', kind: 'bogus', title: '', status: 'todo', verifications: [] }] });
    expect(r.ok).toBe(false);
  });
});
