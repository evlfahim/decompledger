# DecompLedger as a plugin

DecompLedger's core (`src/core`) is a DOM-free TypeScript module. It can be wrapped as a CLI plugin, browser extension, or workshop dashboard plugin.

## Install / consume

```ts
import { createLedger, openStore, recommendNextAction, getManifest } from 'decompledger';
```

The package exports:
- `.` — full core API (types, ledger, scoring, verification, storage, import/export, report, seed)
- `./manifest` — `PLUGIN_MANIFEST` and `getManifest()`

## Manifest

`plugin.json` (also `getManifest()`) describes:
- `name`, `version`, `description`, `kind`
- `commands` — CLI commands the plugin exposes (add, list, next, verify, history, review-stale, report, import, export, seed)
- `hooks` — lifecycle hooks with the core functions they map to (`onEntryAdded`, `onVerify`, `onReport`, `onNextAction`)
- `core` — the exported core function names available to wrappers

## Wrapping as a CLI plugin

The CLI (`src/cli/main.ts`) already consumes the core. To expose DecompLedger as a plugin command, import the core and dispatch on `getManifest().commands`.

## Wrapping as a browser extension / dashboard plugin

Import the core in the extension's background script or dashboard component. Use `openStore(path)` for persistence (JSON or SQLite), `recommendNextAction(entry)` for next-step guidance, and `buildStatusReport(ledger)` for status summaries. No DOM or network access is required in core.

## Hooks

Hooks are declarative — wrappers call the listed core functions when the event fires:

| Hook | Fires when | Core handlers |
|------|-----------|---------------|
| `onEntryAdded` | an entry is added | `createLedger`, `validateLedger` |
| `onVerify` | a verification is recorded | `addVerification`, `verificationSummary` |
| `onReport` | a status report is built | `buildStatusReport`, `reviewQueue` |
| `onNextAction` | a next action is recommended | `recommendNextAction`, `fidelityScore` |

## Versioning

`CORE_VERSION` is exported from the core and mirrored in `plugin.json`. Bump both together.
