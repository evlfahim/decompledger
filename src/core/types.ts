/** Core domain types for DecompLedger. No DOM/UI imports allowed here. */

export type Confidence = 'low' | 'medium' | 'high';
export type VerificationStatus = 'verified' | 'unverified' | 'disputed';
export type EntryKind = 'game' | 'port' | 'tileset' | 'source-port' | 'fidelity-target';
export type EntryStatus = 'todo' | 'in-progress' | 'blocked' | 'done';

export interface Game {
  id: string;
  title: string;
  platform: string;
  genre?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Port {
  id: string;
  gameId: string;
  name: string;
  source: string; // e.g. "C", "C++", "Rust", "JS"
  targetPlatform: string;
  status: EntryStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tileset {
  id: string;
  gameId?: string;
  name: string;
  source: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/** 0-100 parity scores per axis. */
export interface Fidelity {
  visual: number;
  audio: number;
  input: number;
}

export function fidelityOverall(f: Fidelity): number {
  return Math.round((f.visual + f.audio + f.input) / 3);
}

export interface Verification {
  id: string;
  entryId: string;
  status: VerificationStatus;
  evidence: string[]; // URLs / references
  reviewer: string;
  date: string; // ISO date
  confidence: Confidence;
  notes?: string;
}

export interface LedgerEntry {
  id: string;
  kind: EntryKind;
  title: string;
  gameId?: string;
  portId?: string;
  tilesetId?: string;
  status: EntryStatus;
  fidelity?: Fidelity;
  verifications: Verification[];
  nextAction?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Ledger {
  games: Game[];
  ports: Port[];
  tilesets: Tileset[];
  entries: LedgerEntry[];
}

export function emptyLedger(): Ledger {
  return { games: [], ports: [], tilesets: [], entries: [] };
}
