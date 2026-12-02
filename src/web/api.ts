/** Web UI data path: thin API over the core ledger store. No DOM imports. */
import type { Ledger } from '../core/types.js';
import type { LedgerStore } from '../core/store.js';
import { validateLedger } from '../core/validate.js';

export interface LedgerApi {
  get(): Ledger;
  post(body: unknown): { ok: true; ledger: Ledger } | { ok: false; errors: string[] };
}

export function createLedgerApi(store: LedgerStore): LedgerApi {
  return {
    get() {
      return store.load();
    },
    post(body) {
      const r = validateLedger(body);
      if (!r.ok) return { ok: false, errors: r.errors };
      const ledger = body as Ledger;
      store.save(ledger);
      return { ok: true, ledger };
    },
  };
}
