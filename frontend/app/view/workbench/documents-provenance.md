# Documents and file library source

This React adaptation follows macro-inc/macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/components/workspace/WorkspaceDocuments.tsx`: document collection toolbar, searchable file rows, document header and detail sidebar.
- `apps/marketing/src/features/marketing/components/documents/DocumentFrame.tsx`: centered page, editable title, tags and body layout.
- `apps/marketing/src/features/marketing/components/documents/document-stories.css`: page width, vertical rhythm, title/body typography and narrow detail-panel behavior. Those rules are adapted into scoped `kw-document-*` selectors.
- `apps/marketing/src/features/marketing/components/DemoMarkdown.tsx`: the small, text-safe Markdown block and inline presentation adapted from Solid to React. This retains headings, bold, inline code and lists without rendering HTML.

These source-derived presentation files retain the upstream source's applicable notices and licensing; they are not relicensed as Apache integration code. Demo users, simulated shared ownership and seeded content are removed.

`documents-model.ts` is new KronOS integration code. User-created documents persist in the shared local workspace store. Edits save explicitly; each changed save retains the preceding document state, named snapshots are supported, and restoring a version first retains the current state. Up to 20 snapshots are kept, subject to the shared record size limit. Imports and exports are actual Markdown/plain text; neither cloud sync nor collaborative editing is claimed.

`FilesSection` separates this local document library from actual device files. Device files are listed through the existing `RpcApi.FileListCommand` with local remote URI formatting. Opening a file creates the existing `preview` widget, whose native file workbench provides its established viewer/editor handling. No browser-only fake filesystem or fixture listing is substituted. A standalone preview without the KronOS RPC service reports the connection failure.
