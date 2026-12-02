import { recommendNextAction } from '../src/core/next';
import { verificationHistory, verificationSummary } from '../src/core/verification';
import { fidelityScore, ledgerFidelityAverage } from '../src/core/scoring';
import type { Ledger, LedgerEntry } from '../src/core/types';

const listEl = document.getElementById('list')!;
const summaryEl = document.getElementById('summary')!;
const qEl = document.getElementById('q') as HTMLInputElement;
const kindEl = document.getElementById('kind') as HTMLSelectElement;
const statusEl = document.getElementById('status') as HTMLSelectElement;

let ledger: Ledger = { games: [], ports: [], tilesets: [], entries: [] };

async function load() {
  const res = await fetch('/api/ledger');
  ledger = await res.json();
  populateFilters();
  render();
}

function populateFilters() {
  const kinds = [...new Set(ledger.entries.map((e) => e.kind))].sort();
  const statuses = [...new Set(ledger.entries.map((e) => e.status))].sort();
  kindEl.innerHTML = '<option value="">All kinds</option>' + kinds.map((k) => `<option>${k}</option>`).join('');
  statusEl.innerHTML = '<option value="">All statuses</option>' + statuses.map((s) => `<option>${s}</option>`).join('');
}

function render() {
  const q = qEl.value.toLowerCase();
  const kind = kindEl.value;
  const status = statusEl.value;
  const filtered = ledger.entries.filter((e) =>
    (!q || e.title.toLowerCase().includes(q)) &&
    (!kind || e.kind === kind) &&
    (!status || e.status === status)
  );
  const avg = ledgerFidelityAverage(ledger.entries);
  const verified = ledger.entries.filter((e) => e.verifications.some((v) => v.status === 'verified')).length;
  summaryEl.innerHTML = `
    <div class="stat"><div class="n">${ledger.entries.length}</div><div class="l">Entries</div></div>
    <div class="stat"><div class="n">${verified}</div><div class="l">Verified</div></div>
    <div class="stat"><div class="n">${avg ?? '—'}</div><div class="l">Avg fidelity</div></div>
    <div class="stat"><div class="n">${ledger.games.length}</div><div class="l">Games</div></div>`;

  if (!filtered.length) {
    listEl.innerHTML = '<div class="empty">No entries match.</div>';
    return;
  }
  listEl.innerHTML = filtered.map((e) => entryHtml(e)).join('');
}

function entryHtml(e: LedgerEntry): string {
  const latest = e.verifications[e.verifications.length - 1];
  const next = recommendNextAction(e);
  const score = e.fidelity ? fidelityScore(e.fidelity) : null;
  const fid = score
    ? `<div class="fidelity"><span>vis ${score.visual}</span><span>aud ${score.audio}</span><span>inp ${score.input}</span><span>overall ${score.overall}${score.meetsTarget ? ' ✓' : ''}</span></div>`
    : '';
  const hist = verificationHistory(e);
  const summary = verificationSummary(e);
  const evidence = latest?.evidence?.length
    ? `<div class="evidence">Evidence: ${latest.evidence.map((u) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener">${escapeHtml(u)}</a>`).join(' ')}</div>`
    : '';
  const history = hist.length
    ? `<details class="history"><summary>${hist.length} verification${hist.length === 1 ? '' : 's'} (avg confidence ${summary.avgConfidence?.toFixed(2) ?? '—'}${summary.stale ? ', stale' : ''})</summary><ul>${hist.map((v) => `<li>${v.date} · ${v.status} · ${v.confidence} · ${escapeHtml(v.reviewer)}${v.evidence.length ? ` · ${v.evidence.map((u) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener">${escapeHtml(u)}</a>`).join(' ')}` : ''}${v.notes ? ` — ${escapeHtml(v.notes)}` : ''}</li>`).join('')}</ul></details>`
    : '<div class="meta">No verifications yet.</div>';
  return `<article class="entry">
    <h2><span>${escapeHtml(e.title)}</span><span class="badge ${e.status}">${e.status}</span></h2>
    <div class="meta">${e.kind}${latest ? ` · last verification ${latest.date} (${latest.status}, ${latest.confidence})` : ' · never verified'}</div>
    ${fid}
    ${evidence}
    ${history}
    <div class="next">→ ${escapeHtml(next)}</div>
  </article>`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

qEl.addEventListener('input', render);
kindEl.addEventListener('change', render);
statusEl.addEventListener('change', render);
load();
