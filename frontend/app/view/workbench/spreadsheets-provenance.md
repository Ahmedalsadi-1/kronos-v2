# Spreadsheet presentation and integration

The React surface adapts Macro source pinned at `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/components/workspace/WorkspaceSpreadsheet.tsx`
- `apps/marketing/src/features/marketing/components/HomepageSpreadsheet.tsx`
- `apps/marketing/src/features/marketing/components/homepage-spreadsheet.css`
- `apps/marketing/src/features/marketing/components/spreadsheets/SheetGrid.tsx`

The upstream source determines the compact toolbar, address and formula bar, sticky 24px letter header, numbered rows, thin cell grid, outlined selection, and footer sheet tabs. Its CSS is retained with the class prefix changed and scoped KronOS color/interaction overrides. The React implementation adds persisted user workbooks, actual editable sparse cells, sheet/workbook management and CSV/JSON exchange. It removes fixture customers, simulated collaborators, decorative formatting controls and demo-only formulas. It does not import the Solid runtime or load a developer checkout at runtime.

Original Macro notices apply to adapted presentation: root `LICENSE.txt` is AGPL-3.0; `apps/web/LICENSE` separately states `Copyright 2023 CoParse, Inc. All rights reserved.` The host's Apache notice is not a replacement for those terms. See `docs/macro-source-provenance.md`.

The model, formula parser and persistence adapters are new KronOS integration code. Formula evaluation uses a tokenized recursive parser, not JavaScript evaluation. Supported operations are arithmetic, parentheses, cell references and same-sheet ranges with SUM, AVERAGE, MIN, MAX and COUNT. Cycles, invalid references, division by zero and unsupported functions show explicit errors. This is not an Excel-compatible formula engine; cross-sheet formulas, formatting, shared cursors and cloud spreadsheet sync are not implemented.

Workbooks start empty and persist through the shared local workspace record store. CSV rows retain the first row as data. Imports are limited to 800 KB, 500 rows and 50 columns per sheet; workbooks support up to 20 sheets. CSV exports preserve raw user formulas intentionally. No external spreadsheet account, remote database, or real user workbook was modified during tests.
