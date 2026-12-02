# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-02

Initial release.

### Added
- Local-first JSON/SQLite ledger (no accounts, no paid services)
- Entries for games, ports, tilesets, source-ports, and fidelity targets
- Verified status with evidence links, reviewer, date, and confidence
- Checklist view with one recommended next action per entry
- Fidelity scoring for tilesets and visual/audio/input parity
- Import/export of awesome-list-style markdown and CSV
- CLI (`add`, `list`, `next`, `verify`, `history`, `review-stale`, `report`, `import`, `export`, `seed`) plus local web UI sharing the same core API
- Stale/review queue for unverified or outdated entries
- Plugin-ready core API and manifest (`plugin.json`, `docs/plugin.md`)
- Seed data from a sample decomp/source-port list
- `--db` flag works in any position; ambiguous entry-id prefixes fail loudly
- Web `POST /api/ledger` replaces the whole ledger by default; `?mode=merge` merges by id
- Report CSV emits `null` for avgFidelity when no scores exist
