# Bestplorer Brain

This workspace and the public UK marketplace use separate repositories. The downloadable release includes project documents and code. Your private notes and hosted database stay separate.

## Work in the Brain

- Choose Docs, Notebook or Desktop from the left rail or the Bestplorer menu. On a phone, open the menu first.
- Press Ctrl+K or Command+K to search. Type `>` for commands. Use Shift+F for focused reading in Docs and Notebook.
- In Notebook, create folders and notes. Drag an item into a folder or choose Move. Trash is reversible. The file tree belongs to the Brain and has no access to the rest of your computer.
- Write Markdown in a note. Type `/` for blocks and `[[` to link to another note or guide.
- In Desktop, use the dock to open a second page. Drag its title bar to an edge to snap, double-click it to maximise, or choose Windows to arrange several pages. Small screens show one window at a time.
- Use Data & settings to export a private JSON backup before moving between copies. Obsidian export packages Markdown and skips Trash. The Markdown archive shortens long folder names and keeps up to four folder levels. JSON preserves the full hierarchy.

## Project files

- `app/plan.json` holds the roadmap and reference material.
- `app/workspace.jsx` and `app/state.js` share notes and task progress across views.
- `app/studio.jsx`, `app/reader.jsx`, `app/modes.jsx` and `app/doc-tabs.jsx` handle the guide, navigation, graph, preferences and tab groups.
- `app/desktop.jsx`, `app/explorer.jsx` and `app/note-editor.jsx` implement the window manager, file browser and Markdown editor.
- `app/maps.jsx`, `app/palette.jsx` and `app/vault.js` handle diagrams, search and Obsidian export.

## Build and verify the offline edition

From the extracted project folder with Node.js and npm installed, run the following commands.

    npm ci
    node scripts/audit.mjs
    node scripts/check-reader.mjs
    node node_modules/typescript/bin/tsc --noEmit --incremental false
    node scripts/portable.mjs Bestplorer-Brain.html

Open the resulting HTML in a browser that allows storage for local files. The offline edition saves changes locally. The private hosted edition saves workspace data to your signed-in account. Use JSON export and import to transfer changes. Review the totals before merging. Window positions, mode, appearance and tab groups stay in the browser.

The hosted edition needs the Sites runtime, authentication and its database binding. The downloadable source omits the hosted project identifier and live data.
