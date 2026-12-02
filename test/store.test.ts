import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLedger, JsonLedgerStore, SqliteLedgerStore, openStore, validateLedger } from '../src/core';
import type { Ledger } from '../src/core';

function sampleLedger(): Ledger {
  const now = new Date().toISOString();
  return createLedger({
    games: [{ id: 'g1', title: 'Test Game', platform: 'NES', createdAt: now, updatedAt: now }],
    ports: [{ id: 'p1', gameId: 'g1', name: 'Test Port', source: 'C', targetPlatform: 'Web', status: 'todo', createdAt: now, updatedAt: now }],
    tilesets: [{ id: 't1', gameId: 'g1', name: 'Test Tileset', source: 'NES', createdAt: now, updatedAt: now }],
    entries: [{
      id: 'e1', kind: 'port', title: 'Port test', gameId: 'g1', portId: 'p1', status: 'todo',
      fidelity: { visual: 80, audio: 60, input: 70 },
      verifications: [{ id: 'v1', entryId: 'e1', status: 'unverified', evidence: [], reviewer: 'tester', date: now, confidence: 'low' }],
      createdAt: now, updatedAt: now,
    }],
  });
}

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'decomp-store-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

describe('validateLedger', () => {
  it('accepts a valid ledger', () => {
    expect(validateLedger(sampleLedger()).ok).toBe(true);
  });
  it('rejects bad fidelity and unknown refs', () => {
    const l = sampleLedger();
    l.entries[0].fidelity = { visual: 120, audio: 50, input: 50 };
    l.entries[0].gameId = 'nope';
    const r = validateLedger(l);
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.includes('visual'))).toBe(true);
    expect(r.errors.some((e) => e.includes('unknown gameId'))).toBe(true);
  });
});

describe('JsonLedgerStore', () => {
  it('round-trips a ledger', () => {
    const path = join(dir, 'ledger.json');
    const store = new JsonLedgerStore(path);
    expect(store.load()).toEqual({ games: [], ports: [], tilesets: [], entries: [] });
    const ledger = sampleLedger();
    store.save(ledger);
    expect(store.load()).toEqual(ledger);
  });
  it('refuses to save invalid ledger', () => {
    const store = new JsonLedgerStore(join(dir, 'ledger.json'));
    const l = sampleLedger();
    l.entries[0].fidelity = { visual: -1, audio: 50, input: 50 };
    expect(() => store.save(l)).toThrow(/invalid/i);
  });
});

describe('SqliteLedgerStore', () => {
  it('round-trips a ledger', () => {
    const path = join(dir, 'ledger.sqlite');
    const store = new SqliteLedgerStore(path);
    expect(store.load()).toEqual({ games: [], ports: [], tilesets: [], entries: [] });
    const ledger = sampleLedger();
    store.save(ledger);
    expect(store.load()).toEqual(ledger);
    store.close();
  });
});

describe('openStore', () => {
  it('picks backend by extension', () => {
    expect(openStore(join(dir, 'a.json'))).toBeInstanceOf(JsonLedgerStore);
    expect(openStore(join(dir, 'a.sqlite'))).toBeInstanceOf(SqliteLedgerStore);
  });
});
