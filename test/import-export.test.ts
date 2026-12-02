import { describe, it, expect } from 'vitest';
import { exportCsv, importCsv, exportMarkdown, importMarkdown } from '../src/core/import-export';
import { createLedger } from '../src/core/index';
import type { LedgerEntry } from '../src/core/types';

const entry: LedgerEntry = {
  id: 'abc123', kind: 'game', title: 'Zelda', status: 'todo',
  fidelity: { visual: 80, audio: 70, input: 90 },
  verifications: [], createdAt: '2026-01-01', updatedAt: '2026-01-01',
};

describe('CSV import/export', () => {
  it('round-trips entries', () => {
    const ledger = createLedger({ entries: [entry] });
    const csv = exportCsv(ledger);
    const { ledger: back, added } = importCsv(csv);
    expect(added).toBe(1);
    expect(back.entries[0].title).toBe('Zelda');
    expect(back.entries[0].fidelity).toEqual({ visual: 80, audio: 70, input: 90 });
  });
  it('handles quoted commas and skips empty titles', () => {
    const csv = 'id,kind,title,status,visual,audio,input\n1,game,"Foo, Bar",todo,10,20,30\n2,game,"",todo,\n';
    const { ledger, added, skipped } = importCsv(csv);
    expect(added).toBe(1);
    expect(skipped).toBe(1);
    expect(ledger.entries[0].title).toBe('Foo, Bar');
  });
});

describe('Markdown import/export', () => {
  it('parses awesome-list style lines', () => {
    const md = '- [x] **Zelda** — done (https://example.com)\n- [ ] Mega Man — todo\n';
    const { ledger, added } = importMarkdown(md, { kind: 'game' });
    expect(added).toBe(2);
    expect(ledger.entries[0].status).toBe('done');
    expect(ledger.entries[0].title).toBe('Zelda');
    expect(ledger.entries[1].status).toBe('todo');
  });
  it('export produces checklist lines', () => {
    const ledger = createLedger({ entries: [entry] });
    const md = exportMarkdown(ledger);
    expect(md).toContain('- [ ] **Zelda**');
  });
});
