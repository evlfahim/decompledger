export * from './types';
import { emptyLedger, type Ledger } from './types';

export const CORE_VERSION = '0.1.0';

export function createLedger(initial?: Partial<Ledger>): Ledger {
  const base = emptyLedger();
  return {
    games: initial?.games ?? base.games,
    ports: initial?.ports ?? base.ports,
    tilesets: initial?.tilesets ?? base.tilesets,
    entries: initial?.entries ?? base.entries,
  };
}
export * from './validate';
export * from './store';
export * from './next';
export * from './scoring';
export * from './import-export';
export * from './verification';
export * from './report';
export * from './seed';
