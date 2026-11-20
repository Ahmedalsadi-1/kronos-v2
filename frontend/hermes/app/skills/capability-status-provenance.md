# Existing Settings capability controls

The compact toolbar and instruction-row divider treatment are adapted from Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`, `apps/marketing/src/features/marketing/views/WorkspaceFeaturePage.tsx` and `workspace-feature-page.css` (skills scene). Typography and spacing are reduced for KronOS's existing Settings manager; colors use its existing UI tokens. Upstream notices and redistribution terms remain applicable to adapted expression.

The implementation extends `SkillsView` inside the existing `/settings?tab=skills` destination. It does not create a second skills registry, profile selector, tool manager or settings destination. Skills, tools, MCP, installation, instruction editing, configuration and enablement retain their existing profile-scoped Hermes APIs and query caches. Status counts and filters derive only from the backend-reported inventory; the toolbar does not mutate enablement.
