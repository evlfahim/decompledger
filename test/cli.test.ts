import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../src/cli/main';

let dir: string;
let db: string;
let logs: string[];
let errs: string[];
let origLog: typeof console.log;
let origErr: typeof console.error;
let origExit: typeof process.exit;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'decomp-cli-'));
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

describe('CLI', () => {
  it('add + list + next + verify + review-stale', () => {
    expect(cli('add', '--kind', 'source-port', '--title', 'Test Port')).toBe(0);
    expect(logs.join('\n')).toContain('added source-port');
    logs = [];
    expect(cli('list')).toBe(0);
    expect(logs.join('\n')).toContain('Test Port');
    const id = logs[0].split(' ')[0];
    logs = [];
    expect(cli('next', id)).toBe(0);
    expect(logs.join('\n')).toContain('next:');
    logs = [];
    expect(cli('verify', id, '--reviewer', 'sentry', '--confidence', 'high', '--evidence', 'https://example.com')).toBe(0);
    expect(logs.join('\n')).toContain('verified');
    logs = [];
    expect(cli('review-stale', '--days', '30')).toBe(0);
    expect(logs.join('\n')).toContain('nothing stale');
  });

  it('review-stale flags never-verified entries', () => {
    cli('add', '--kind', 'game', '--title', 'Unverified Game');
    logs = [];
    expect(cli('review-stale', '--days', '30')).toBe(0);
    expect(logs.join('\n')).toContain('Unverified Game');
    expect(logs.join('\n')).toContain('never verified');
  });

  it('add requires a title', () => {
    expect(cli('add', '--kind', 'game')).toBe(2);
  });
});

describe('CLI --db flag position', () => {
  it('accepts --db before the subcommand', () => {
    expect(run(['node', 'cli', '--db', db, 'add', '--kind', 'game', '--title', 'PreFlag'])).toBe(0);
    expect(logs.join('\n')).toContain('added game');
  });
  it('accepts --db after the subcommand', () => {
    expect(run(['node', 'cli', 'add', '--kind', 'game', '--title', 'PostFlag', '--db', db])).toBe(0);
    expect(logs.join('\n')).toContain('added game');
  });
  it('accepts --db=path form in any position', () => {
    expect(run(['node', 'cli', '--db=' + db, 'list'])).toBe(0);
  });
});

describe('ambiguous id prefix', () => {
  it('next and verify fail loudly on ambiguous prefix', async () => {
    const { matchEntries, resolveEntry } = await import('../src/cli/main');
    const ledger = { entries: [{ id: 'abcd1234-1111', title: 'A' }, { id: 'abcd9999-2222', title: 'B' }] as any };
    expect(matchEntries(ledger, 'abcd')).toHaveLength(2);
    expect(() => resolveEntry(ledger, 'abcd')).toThrow(/exit:2/);
    expect(errs.join('\n')).toContain('ambiguous');
    expect(resolveEntry(ledger, 'abcd1234').title).toBe('A');
  });

  it('next with ambiguous prefix exits 2', () => {
    cli('add', '--kind', 'game', '--title', 'Ambiguous One');
    cli('add', '--kind', 'game', '--title', 'Ambiguous Two');
    // read ids from the ledger file
    const { readFileSync } = require('node:fs');
    const data = JSON.parse(readFileSync(db, 'utf8'));
    const ids = data.entries.map((e: { id: string }) => e.id);
    // find a common prefix of length >= 1
    let prefix = '';
    for (let i = 0; i < ids[0].length; i++) {
      if (ids.every((id: string) => id[i] === ids[0][i])) prefix += ids[0][i];
      else break;
    }
    if (prefix.length >= 1) {
      expect(cli('next', prefix)).toBe(2);
      expect(errs.join('\n')).toContain('ambiguous');
    }
  });
});
