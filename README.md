# Bestplorer Brain

A private, per-user Sites workspace, separate from the Bestplorer marketplace. The initial project knowledge is in app/plan.json. The records describe a snapshot of the marketplace. Checking off work never runs commands or changes the marketplace.

## Code and data

- app/workspace.jsx and maps.jsx render the interface and interactive diagrams.
- app/state.js manages local or signed-in progress and imports a saved HTML plan or JSON export. Keep task and phase IDs stable. Existing checklist IDs are derived from phase, group and position so append new items without reordering the original ones.
- app/api/progress/route.ts validates snapshots, requires Sites identity and scopes all queries to the authenticated user. A compare-and-swap revision protects against concurrent changes. For a conflict export the unsaved work, refresh and merge the export.
- db/schema.ts and drizzle/ hold the workspace database definition. It is separate from the proposed PostgreSQL product catalogue.
- scripts/audit.mjs checks project content and backup compatibility. scripts/portable.mjs makes a standalone local-storage edition. The offline file does not connect to the hosted database.

## Development

Use Node 24 and npm. Run npm ci, node scripts/audit.mjs and npm run build before starting local development. For local D1, apply the existing migration once to the disposable database using the generated Wrangler config.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_lame_deathbird.sql
npm run dev -- --hostname 127.0.0.1 --port 4192
```

Use the preview’s sign-in link to activate the simulated local identity. The production Site uses its own owner-only audience and authenticated headers. Never forward local identity headers to production. Preserve the existing Sites binding for updates.

## Portable copy

Run node scripts/portable.mjs with the desired output HTML path. Open the resulting file in a browser. Export local progress in Data & settings before moving browsers. To transfer previous work, open the original plan and choose Save copy, then import the saved file in Data & settings. Notes stay in the imported backup. Keep backups separate from version control.

Use the native Sites workflow for publication. Keep the audience owner-only. Do not include secrets or private work notes in the source tree.

## Building from this repo

The ChatGPT Sites hosting file is not committed. Before `npm ci` and `npm run build`, copy `.openai/hosting.example.json` to `.openai/hosting.json`.
