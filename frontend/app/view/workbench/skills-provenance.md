# Skills source and runtime boundary

Visual source: Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/views/WorkspaceFeaturePage.tsx`: skills scene toolbar, title and instruction rows.
- `apps/marketing/src/features/marketing/views/workspace-feature-page.css`: scene padding, toolbar opacity/spacing, title typography, instruction divider/padding and skills row marker.
- `apps/marketing/src/features/marketing/core/workspace-features.ts`: identifies skills as editable instructions, rather than a separate execution engine.

Those portions are adapted into React with component-scoped styles and KronOS tokens. Macro's original source notices and license terms apply to retained/adapted expression; this note does not relicense that source. The original Macro checkout remains unmodified. The upstream skills scene is a feature demonstration, not a production skills registry or installer.

Runtime data and mutations use KronOS's existing Hermes IPC proxy and the same endpoints as `frontend/hermes/hermes.ts`: profiles, active profile, installed skills, skill contents/toggle, toolsets/toggle and MCP servers/toggle. All capability requests explicitly carry the selected profile. The selector changes this panel's scope and does not change the global active agent profile. Slow responses from a prior profile cannot populate or mutate the newly selected panel scope.

The standalone workbench section has been removed. `SkillsSection` now provides only a compatibility link to the existing `/settings?tab=skills` manager; it does not query or mutate a parallel capability inventory. Macro-derived toolbar and divider improvements now live in `frontend/hermes/app/skills/capability-status-filters.tsx` and `capability-status.css`, rendered inside the existing Settings `SkillsView`. That manager retains its installation, instruction editing, tool configuration, MCP management and profile-scoped stores. The earlier study model and CSS remain as source references, not an additional app navigation destination.
