/** Web UI data path: thin API over the core ledger store. No DOM imports. */
import type { Ledger } from '../core/types.js';
import type { LedgerStore } from '../core/store.js';
import { validateLedger } from '../core/validate.js';
import { mergeLedger } from '../core/merge.js';

export interface LedgerApi {
  get(): Ledger;
  /**
   * POST semantics: by default the whole ledger is REPLACED.
   * Pass { mode: 'merge' } to merge incoming entries/games/ports/tilesets
   * into the existing ledger by id (incoming wins on conflict).
   */
  post(body: unknown, opts?: { mode?: 'replace' | 'merge' }): { ok: true; ledger: Ledger; mode: 'replace' | 'merge' } | { ok: false; errors: string[] };
}

export function createLedgerApi(store: LedgerStore): LedgerApi {
  return {
    get() {
      return store.load();
    },
    post(body, opts) {
      const r = validateLedger(body);
      if (!r.ok) return { ok: false, errors: r.errors };
      const incoming = body as Ledger;
      const mode = opts?.mode ?? 'replace';
      const ledger = mode === 'merge' ? mergeLedger(store.load(), incoming) : incoming;
      store.save(ledger);
      return { ok: true, ledger, mode };
    },
  };
}
