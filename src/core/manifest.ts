/** Plugin manifest for DecompLedger core. No DOM/UI imports. */
import { CORE_VERSION } from './version.js';

export interface PluginCommand {
  name: string;
  description: string;
  args?: string;
}

export interface PluginHook {
  name: string;
  description: string;
  /** Core functions invoked by the hook. */
  handlers: string[];
}

export interface PluginManifest {
  name: string;
  version: string;
  description: string;
  kind: 'library';
  main: string;
  types: string;
  commands: PluginCommand[];
  hooks: PluginHook[];
  core: string[];
}

export const PLUGIN_MANIFEST: PluginManifest = {
  name: 'decompledger',
  version: CORE_VERSION,
  description: 'Local-first decomp/source-port ledger: verified checklist with fidelity scoring.',
  kind: 'library',
  main: 'dist/core/index.js',
  types: 'dist/core/index.d.ts',
  commands: [
    { name: 'add', description: 'Add an entry to the ledger', args: '<title> --kind <kind>' },
    { name: 'list', description: 'List ledger entries' },
    { name: 'next', description: 'Show recommended next action for an entry', args: '<entry-id>' },
    { name: 'verify', description: 'Record a verification for an entry', args: '<entry-id> --status <s> --confidence <c>' },
    { name: 'history', description: 'Show verification history for an entry', args: '<entry-id>' },
    { name: 'review-stale', description: 'List stale/unverified entries' },
    { name: 'report', description: 'Print or write a status report', args: '[file.md|file.csv]' },
    { name: 'import', description: 'Import CSV or awesome-list markdown', args: '<file>' },
    { name: 'export', description: 'Export CSV or awesome-list markdown', args: '<file>' },
    { name: 'seed', description: 'Seed the ledger from a sample list', args: '[file.md]' },
  ],
  hooks: [
    { name: 'onEntryAdded', description: 'Fired when an entry is added', handlers: ['createLedger', 'validateLedger'] },
    { name: 'onVerify', description: 'Fired when a verification is recorded', handlers: ['addVerification', 'verificationSummary'] },
    { name: 'onReport', description: 'Fired when a status report is built', handlers: ['buildStatusReport', 'reviewQueue'] },
    { name: 'onNextAction', description: 'Fired when a next action is recommended', handlers: ['recommendNextAction', 'fidelityScore'] },
  ],
  core: [
    'createLedger', 'validateLedger', 'openStore', 'JsonLedgerStore', 'SqliteLedgerStore',
    'recommendNextAction', 'fidelityScore', 'entryFidelityScore', 'ledgerFidelityAverage',
    'addVerification', 'verificationHistory', 'verificationSummary', 'isStaleEntry',
    'reviewQueue', 'buildStatusReport', 'reportToMarkdown', 'reportToCsv',
    'exportCsv', 'importCsv', 'exportMarkdown', 'importMarkdown',
    'parseSeedMarkdown', 'loadSampleSeed', 'mergeSeed',
  ],
};

export function getManifest(): PluginManifest {
  return { ...PLUGIN_MANIFEST, commands: [...PLUGIN_MANIFEST.commands], hooks: [...PLUGIN_MANIFEST.hooks], core: [...PLUGIN_MANIFEST.core] };
}
