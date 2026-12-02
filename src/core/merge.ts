import type { Ledger } from './types.js';

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map(existing.map((x) => [x.id, x]));
  for (const x of incoming) map.set(x.id, x);
  return [...map.values()];
}

/** Merge incoming ledger into existing by id; incoming wins on conflict. */
export function mergeLedger(existing: Ledger, incoming: Ledger): Ledger {
  return {
    games: mergeById(existing.games, incoming.games),
    ports: mergeById(existing.ports, incoming.ports),
    tilesets: mergeById(existing.tilesets, incoming.tilesets),
    entries: mergeById(existing.entries, incoming.entries),
  };
}
