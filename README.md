# DecompLedger

A local-first checklist ledger that turns decomp/source-port awesome lists into verified, actionable next steps for games, ports, and tilesets.

> Static awesome lists have no state; spreadsheets have no verification workflow; issue trackers have no local-first/offline fit. DecompLedger keeps a JSON/SQLite ledger with verified status, evidence links, fidelity scoring, and a recommended next action per entry — with a CLI and a local web UI sharing the same core logic.

## Screenshots

No screenshots yet — the web UI is served locally via `npm run dev` (see [Run](#run)). Screenshots will be added to `docs/screenshots/` as the UI matures.

## Why it is better than the alternatives

| Alternative | Limitation | DecompLedger |
|-------------|-----------|--------------|
| Awesome lists (static markdown) | No state, no verification, no next action | Verified status, evidence links, confidence, and a recommended next action per entry |
| Spreadsheets | No verification workflow, no scoring | Verification workflow with reviewer/date/confidence + fidelity scoring |
| Issue trackers | No local-first/offline fit, heavyweight | Local-first JSON/SQLite ledger, no accounts or paid services |
| Port trackers | No tileset fidelity scoring | Fidelity scoring for tilesets and visual/audio/input parity |

## Features

- Local-first JSON/SQLite ledger (no accounts, no paid services)
- Entries for games, ports, tilesets, source-ports, and fidelity targets
- Verified status with evidence links, reviewer, date, and confidence
- Checklist view with one recommended next action per entry
- Fidelity scoring for tilesets and visual/audio/input parity
- Import/export of awesome-list-style markdown and CSV
- CLI plus local web UI sharing the same core API
- Stale/review queue for unverified or outdated entries
- Plugin-ready core API and manifest (`plugin.json`, `docs/plugin.md`)

## Requirements

- Node.js 22+
- npm

## Install

```sh
npm install
```

## Run

### CLI

```sh
npm run cli -- --help
npm run cli -- seed                 # seed from bundled sample list (ledger.json)
npm run cli -- list
npm run cli -- next <entry-id>
npm run cli -- verify <entry-id> --reviewer <name> --confidence high --evidence <url>
npm run cli -- history <entry-id>
npm run cli -- review-stale --days 30
npm run cli -- report report.md
npm run cli -- export ledger.csv
```

The CLI uses `--db <path>` (default `ledger.json`); the flag may appear before or after the subcommand (`--db path list` and `list --db path` are equivalent, as is `--db=path`). Set `LEDGER_DB` for the web UI.

### Web UI

```sh
npm run dev
```

The web UI reads/writes the same ledger file via a local `/api/ledger` endpoint provided by the Vite plugin (`vite.config.ts`). Set `LEDGER_DB` to point at a different file.

**POST /api/ledger semantics:** by default the request body **replaces the entire ledger** (games, ports, tilesets, entries). To merge instead of replace, append `?mode=merge` — incoming records are merged into the existing ledger by `id` (incoming wins on conflict). Example: `POST /api/ledger?mode=merge`.

### Tests & checks

```sh
npm test           # vitest
npm run typecheck  # tsc --noEmit
npm run build      # tsc + vite build
```

## CLI commands

| Command | Description |
|---------|-------------|
| `add --kind <kind> --title <t>` | Add an entry |
| `list [--kind k] [--status s]` | List entries |
| `next [entry-id]` | Recommended next action |
| `verify <entry-id> --reviewer <name>` | Record a verification |
| `history <entry-id>` | Verification history + summary |
| `review-stale [--days N]` | Stale/unverified queue |
| `report [file.md\|file.csv] [--days N]` | Status report |
| `import <file.csv\|.md>` | Import CSV or awesome-list markdown |
| `export <file.csv\|.md>` | Export CSV or markdown |
| `seed [file.md]` | Seed from a sample list (defaults to bundled sample) |

## Data model

A ledger holds `games`, `ports`, `tilesets`, and `entries`. Each entry has a kind (`game`, `port`, `tileset`, `source-port`, `fidelity-target`), status (`todo`, `in-progress`, `blocked`, `done`), optional linked game/port/tileset ids, notes, fidelity scores (visual/audio/input), and a verification history.

## Plugin wrapping

The core (`src/core`) is a DOM-free TypeScript module. See [docs/plugin.md](docs/plugin.md) for the full guide. In short:

```ts
import { createLedger, openStore, recommendNextAction, getManifest } from 'decompledger';
```

- `plugin.json` (and `getManifest()`) declares commands, hooks, and the core function list.
- `CORE_VERSION` is exported and mirrored in `plugin.json` — bump both together.
- Wrappers (CLI plugin, browser extension, workshop dashboard) call the core functions directly; no DOM or network access is required.

## Project layout

```
src/core/     DOM-free core: types, store, scoring, verification, report, seed, import/export
src/cli/      CLI entry (shares core)
src/web/      Web API (thin wrapper over core store)
web/          Vite + vanilla TS UI
seeds/        Sample decomp/source-port list
docs/         Plugin wrapping guide
test/         Vitest suites (unit + integration)
```

## License

MIT
