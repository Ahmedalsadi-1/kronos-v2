# Macro component provenance

Upstream: [macro-inc/macro](https://github.com/macro-inc/macro), pinned to commit
`5cff5f5fc4b2af805ff53a92203245e5be651609` for this integration.

The local review checkout is outside the application repository. The workbench
does not load source from a developer's absolute filesystem path at runtime.

## Shared detail presentation

`frontend/app/view/workbench/workbench-ui.tsx` adapts the section, property-grid,
detail-layout and panel-toggle structure from
[`apps/marketing/src/features/marketing/components/workspace/frozen/DetailPanel.tsx`](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/workspace/frozen/DetailPanel.tsx).
Solid JSX and upstream buttons are translated to React and KronOS controls.

`frontend/app/view/workbench/workbench.css` adapts the same source's 96px property
label grid, 28px rows, 360px detail panel, 8px panel inset and 12px sections, plus
the master/detail layout from
[`apps/marketing/src/features/marketing/components/workspace/dummy-workspace.css`](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/workspace/dummy-workspace.css).
Selectors are scoped to KronOS; colors use existing theme tokens. The shared
toolbar and empty states are KronOS integration code, not upstream full screens.

The record store and types are new KronOS code. No Macro fixture data is seeded.
Records are local to a workspace scope and this desktop browser profile. The
store is not a sync service or an authorization boundary; changes are not shared
with teammates. Per-record persistence prevents unrelated cross-window edits
from replacing each other, while concurrent edits of the same field use the last
successful local write. Storage failures remain visible and throw to the caller.
Credentials and secrets must use the existing credential service, never this
content store.

## Original notices

The upstream root [`LICENSE.txt`](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/LICENSE.txt)
contains the GNU Affero General Public License, version 3. The separate
[`apps/web/LICENSE`](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/web/LICENSE)
states: `Copyright 2023 CoParse, Inc. All rights reserved.`

These notices are retained as provenance, not replaced with the host's Apache
notice. This integration does not resolve redistribution terms. Review the
applicable terms before shipping retained or adapted upstream code.

Additional feature-specific source mappings should be recorded with their
implementation files. A frozen presentation module, a marketing feature demo,
and an authenticated production component are different source scopes; none
implies that its provider services are connected in KronOS.
