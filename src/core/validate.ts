/** Validation for ledger data. No DOM/UI imports. */
import type { Ledger } from './types.js';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const KINDS = ['game', 'port', 'tileset', 'source-port', 'fidelity-target'];
const STATUSES = ['todo', 'in-progress', 'blocked', 'done'];
const CONFIDENCES = ['low', 'medium', 'high'];
const VSTATUS = ['verified', 'unverified', 'disputed'];

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function checkFidelity(f: unknown, path: string, errors: string[]): void {
  if (!isObj(f)) { errors.push(`${path}: fidelity must be an object`); return; }
  for (const k of ['visual', 'audio', 'input'] as const) {
    const v = f[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) {
      errors.push(`${path}.${k}: must be a number 0-100`);
    }
  }
}

function checkVerification(v: unknown, path: string, errors: string[]): void {
  if (!isObj(v)) { errors.push(`${path}: verification must be an object`); return; }
  if (typeof v.id !== 'string' || !v.id) errors.push(`${path}.id: required`);
  if (typeof v.entryId !== 'string' || !v.entryId) errors.push(`${path}.entryId: required`);
  if (!VSTATUS.includes(v.status as string)) errors.push(`${path}.status: invalid`);
  if (!Array.isArray(v.evidence) || v.evidence.some((e) => typeof e !== 'string')) {
    errors.push(`${path}.evidence: must be an array of strings`);
  }
  if (typeof v.reviewer !== 'string' || !v.reviewer) errors.push(`${path}.reviewer: required`);
  if (typeof v.date !== 'string' || !v.date) errors.push(`${path}.date: required`);
  if (!CONFIDENCES.includes(v.confidence as string)) errors.push(`${path}.confidence: invalid`);
}

export function validateLedger(data: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObj(data)) return { ok: false, errors: ['ledger must be an object'] };
  for (const key of ['games', 'ports', 'tilesets', 'entries'] as const) {
    if (!Array.isArray(data[key])) { errors.push(`${key}: must be an array`); continue; }
  }
  if (errors.length) return { ok: false, errors };

  const ledger = data as unknown as Ledger;
  const gameIds = new Set<string>();
  const portIds = new Set<string>();
  const tilesetIds = new Set<string>();

  for (const g of ledger.games) {
    if (!g || typeof g.id !== 'string' || !g.id) errors.push('game: missing id');
    else { if (gameIds.has(g.id)) errors.push(`duplicate game id ${g.id}`); gameIds.add(g.id); }
    if (!g || typeof g.title !== 'string' || !g.title) errors.push(`game ${g?.id ?? '?'}: missing title`);
  }
  for (const p of ledger.ports) {
    if (!p || typeof p.id !== 'string' || !p.id) errors.push('port: missing id');
    else { if (portIds.has(p.id)) errors.push(`duplicate port id ${p.id}`); portIds.add(p.id); }
    if (p && p.gameId && !gameIds.has(p.gameId)) errors.push(`port ${p.id}: unknown gameId ${p.gameId}`);
  }
  for (const t of ledger.tilesets) {
    if (!t || typeof t.id !== 'string' || !t.id) errors.push('tileset: missing id');
    else { if (tilesetIds.has(t.id)) errors.push(`duplicate tileset id ${t.id}`); tilesetIds.add(t.id); }
    if (t && t.gameId && !gameIds.has(t.gameId)) errors.push(`tileset ${t.id}: unknown gameId ${t.gameId}`);
  }

  const entryIds = new Set<string>();
  for (const e of ledger.entries) {
    const path = `entry ${e?.id ?? '?'}`;
    if (!e || typeof e.id !== 'string' || !e.id) { errors.push('entry: missing id'); continue; }
    if (entryIds.has(e.id)) errors.push(`duplicate entry id ${e.id}`);
    entryIds.add(e.id);
    if (!KINDS.includes(e.kind)) errors.push(`${path}.kind: invalid`);
    if (typeof e.title !== 'string' || !e.title) errors.push(`${path}.title: required`);
    if (!STATUSES.includes(e.status)) errors.push(`${path}.status: invalid`);
    if (e.gameId && !gameIds.has(e.gameId)) errors.push(`${path}: unknown gameId ${e.gameId}`);
    if (e.portId && !portIds.has(e.portId)) errors.push(`${path}: unknown portId ${e.portId}`);
    if (e.tilesetId && !tilesetIds.has(e.tilesetId)) errors.push(`${path}: unknown tilesetId ${e.tilesetId}`);
    if (e.fidelity !== undefined) checkFidelity(e.fidelity, `${path}.fidelity`, errors);
    if (!Array.isArray(e.verifications)) { errors.push(`${path}.verifications: must be an array`); continue; }
    for (const v of e.verifications) {
      checkVerification(v, `${path}.verifications[${v?.id ?? '?'}]`, errors);
      if (v && v.entryId !== e.id) errors.push(`${path}: verification ${v.id} entryId mismatch`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export function assertValidLedger(data: unknown): asserts data is Ledger {
  const r = validateLedger(data);
  if (!r.ok) throw new Error(`Invalid ledger: ${r.errors.join('; ')}`);
}

