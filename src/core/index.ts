export * from './types.js';
import { emptyLedger, type Ledger } from './types.js';

export { CORE_VERSION } from './version.js';

export function createLedger(initial?: Partial<Ledger>): Ledger {
  const base = emptyLedger();
  return {
    games: initial?.games ?? base.games,
    ports: initial?.ports ?? base.ports,
    tilesets: initial?.tilesets ?? base.tilesets,
    entries: initial?.entries ?? base.entries,
  };
}
export * from './validate.js';
export * from './store.js';
export * from './next.js';
export * from './scoring.js';
export * from './import-export.js';
export * from './verification.js';
export * from './report.js';
export * from './seed.js';
export * from './manifest.js';
export * from './merge.js';
