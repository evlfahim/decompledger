import { describe, it, expect } from 'vitest';
import { loadSampleSeed, parseSeedMarkdown, mergeSeed, SAMPLE_SEED_PATH } from '../src/core/seed';
import { emptyLedger } from '../src/core/types';
import { readFileSync } from 'node:fs';

describe('seed', () => {
  it('parses the bundled sample list', () => {
    const { ledger, added, skipped } = loadSampleSeed();
    expect(added).toBeGreaterThan(0);
    expect(skipped).toBe(0);
    expect(ledger.entries.length).toBe(added);
    expect(ledger.entries.some((e) => e.kind === 'game')).toBe(true);
    expect(ledger.entries.some((e) => e.kind === 'source-port')).toBe(true);
  });
  it('marks checked items done', () => {
    const { ledger } = loadSampleSeed();
    const smb = ledger.entries.find((e) => e.title === 'Super Mario Bros.');
    expect(smb?.status).toBe('done');
  });
  it('mergeSeed dedupes by title', () => {
    const { ledger: seed } = loadSampleSeed();
    const ledger = emptyLedger();
    const r1 = mergeSeed(ledger, seed);
    const r2 = mergeSeed(ledger, seed);
    expect(r1.added).toBe(seed.entries.length);
    expect(r2.added).toBe(0);
    expect(r2.skipped).toBe(seed.entries.length);
  });
  it('parseSeedMarkdown skips blank lines and dedupes', () => {
    const text = '- [ ] **Foo** — game / NES\n- [ ] **Foo** — game / NES\n\n- [x] **Bar** — source-port / SNES\n';
    const { ledger, added, skipped } = parseSeedMarkdown(text);
    expect(added).toBe(2);
    expect(skipped).toBe(1);
    expect(ledger.entries.find((e) => e.title === 'Bar')?.status).toBe('done');
  });
  it('SAMPLE_SEED_PATH exists', () => {
    expect(readFileSync(SAMPLE_SEED_PATH, 'utf8')).toContain('Super Mario Bros.');
  });
});
