# DecompLedger

> A local-first checklist ledger that turns decomp/source-port awesome lists into verified, actionable next steps for games, ports, and tilesets.

Task: DecompLedger: local-first decomp/source-port ledger that tracks game, port, tileset fidelity and verified status; better than awesome lists by turning a list into a checklist with next action #game #web _(idea from Jarvis)_

## Why it is better than what exists
- static awesome lists with no state
- spreadsheets with no verification workflow
- issue trackers with no local-first/offline fit
- port trackers that do not score tileset fidelity

## Features
- Local-first JSON/SQLite ledger with no required accounts or paid services
- Entries for game, port, tileset, source-port, and fidelity target
- Verified status with evidence links, reviewer, date, and confidence
- Checklist view with one recommended next action per entry
- Fidelity scoring for tilesets and visual/audio/input parity
- Import/export of awesome-list-style markdown and CSV
- CLI plus local web UI sharing the same core logic
- Stale/review queue for unverified or outdated entries
- Plugin-ready core API and manifest

## Stack
TypeScript/Node with plain web UI (Vite + vanilla TS or lightweight SPA), Vitest, local JSON/SQLite storage; no paid services

## Becoming a plugin
Keep core in src/core (types, ledger, scoring, verification, storage) with no DOM/UI imports; expose a small API and manifest (name, version, commands, hooks) so it can be wrapped as a CLI plugin, browser extension, or workshop dashboard plugin

## Steps
- [x] 1. Initialize npm TypeScript project with Vitest and a failing smoke test
- [x] 2. Define core types: Game, Port, Tileset, Fidelity, Verification, LedgerEntry
- [ ] 3. Implement ledger store with local JSON/SQLite load/save and validation
- [ ] 4. Add CLI commands: add, list, next, verify, review-stale
- [ ] 5. Implement fidelity scoring and next-action recommendation
- [ ] 6. Build local web checklist UI consuming the same core API
- [ ] 7. Add import/export for awesome-list markdown and CSV
- [ ] 8. Add verification workflow with evidence, reviewer, date, and confidence
- [ ] 9. Add stale/review queue and exportable status report
- [ ] 10. Add seed data from a sample decomp/source-port list
- [ ] 11. Write integration tests for CLI and UI data path
- [ ] 12. Package core as a plugin-compatible module with manifest and docs
- [ ] 13. Write README with run instructions and plugin wrapping guide
