# Skills source and runtime boundary

Visual source: Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/views/WorkspaceFeaturePage.tsx`: skills scene toolbar, title and instruction rows.
- `apps/marketing/src/features/marketing/views/workspace-feature-page.css`: scene padding, toolbar opacity/spacing, title typography, instruction divider/padding and skills row marker.
- `apps/marketing/src/features/marketing/core/workspace-features.ts`: identifies skills as editable instructions, rather than a separate execution engine.

Those portions are adapted into React with component-scoped styles and KronOS tokens. Macro's original source notices and license terms apply to retained/adapted expression; this note does not relicense that source. The original Macro checkout remains unmodified. The upstream skills scene is a feature demonstration, not a production skills registry or installer.

Runtime data and mutations use KronOS's existing Hermes IPC proxy and the same endpoints as `frontend/hermes/hermes.ts`: profiles, active profile, installed skills, skill contents/toggle, toolsets/toggle and MCP servers/toggle. All capability requests explicitly carry the selected profile. The selector changes this panel's scope and does not change the global active agent profile. Slow responses from a prior profile cannot populate or mutate the newly selected panel scope.

No sample registry is supplied. The view does not install skills or servers and does not store a parallel list. It displays backend-reported installed capabilities, exposes read failures, and enables/disables only after a user action. Actual MCP server connection setup and Skills Hub installation remain in the existing Hermes management surfaces.
