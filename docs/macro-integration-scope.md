# Selected Macro integration scope

User selection recorded 2026-11-20. This is an implementation specification, not a claim that the features are integrated.

## Presentation contract

Widgets are persistent content surfaces available through KronOS workspace layouts. Side panels are compact, contextual views of the same records. Popups handle short actions, configuration and permission changes. Expanding a panel into a widget preserves record identity, selection, draft and filters. Sidebar icons are launchers, not separate implementations.

Keep KronOS frame, tabs, workspace controls and Hermes conversation behavior. Adapt Macro content components and interactions to those surfaces. Do not install a second global app rail. Canvas work is deferred until the other surfaces work.

| Feature | Primary surface | Companion surface / popup |
| --- | --- | --- |
| Mail | Inbox widget with reading pane | Unread panel; reply/compose draft can expand |
| Mentions and references | Inline mention picker and preview popover | Click or pin opens source record in widget |
| Channels / bot mode | Conversation widget | Channel list panel; thread panel; bot-specific sessions retain their own identity |
| Tasks | List and board widget | Task detail panel; new task popup; full detail can expand |
| Projects and saved views | Project widget | Project navigation panel; save/filter view popup |
| Documents | Editor widget | Outline, comments and version history panel; restore confirmation |
| Drive / files | Library and viewer widgets | Existing file-tree panel; quick-look popover |
| Pull requests / drafts / diffs | Review widget | Existing review panel; create-draft form; submit remains explicit |
| Routines | Automation widget using existing job/run APIs | Upcoming / recent-run panel; trigger editor popup |
| Skills and capabilities | Searchable management popup, like settings | Contextual active-skill panel; optional expanded widget |
| Calendar and scheduling | Calendar widget | Agenda panel; event editor popup |
| Calls and recordings | Recordings / transcript widget | Call controls panel; device and consent configuration popup |
| CRM / pipelines | Pipeline and table widget | Contact/company detail panel; create-record popup |
| Databases and saved table views | KronFlow data widget | Record inspector panel; view configuration popup |
| Spreadsheets | Spreadsheet widget | Formula / cell inspector panel; import/export popup |
| Forms | Builder and responses widget | Field configuration panel; publish / sharing popup; separate responder surface |
| Booking | Availability / bookings widget | Upcoming bookings panel; booking editor popup; separate public booking and confirmation surface |
| Sharing and team access | Settings-style popup | Contextual Share button on each supported object; member management can expand |
| Logins and passwords | Vault management popup with searchable entries | Autofill picker; optional expanded vault widget |
| Canvas | Deferred | Revisit after record types and widget surfaces are stable |

## Suggested navigation

Use a small rail with Inbox, Conversations, Work, Files, Calendar, KronFlow and More. Mentions appear in Inbox. Tasks and projects share Work. Routines, CRM, databases, spreadsheets, forms and booking live under KronFlow. Skills, sharing, vault and settings live under More; context-specific actions remain on the relevant object. Pins let users promote frequently used entries without showing every feature as a permanent icon.

## Existing source to retain

- `frontend/hermes/app/cron/cron-actions.ts`: scheduled-job refresh, trigger and mutation lifecycle. Reuse this before adding a scheduler.
- `frontend/hermes/app/skills/index.tsx`: skills, toolsets and MCP state, content and enablement. Restyle rather than duplicate those stores.
- `frontend/hermes/app/messaging/index.tsx`: existing messaging surface; inspect platform/session semantics before adapting channel presentation.
- `frontend/hermes/app/right-sidebar/index.tsx`: current file panel and preview actions.
- `frontend/hermes/app/right-sidebar/review/index.tsx`: current review UI; retain the repository context.
- `frontend/app/workspace/native-file-workbench.tsx` and `frontend/app/tab/os-pen-editor.tsx`: current file/editor surfaces. Document history requires an actual version model, not a cosmetic list.
- `frontend/hermes/app/workflows/n8n-workflows.tsx`: current KronFlow host exposes credentials, data-tables, users and roles surfaces. Availability of each backend operation must be checked before wiring a new UI.

KronFlow integration credentials are not automatically a personal login vault. Preserve existing credential references and storage; evaluate personal-vault capabilities separately before a replacement decision. A visual reskin alone does not provide password management or safe migration.

## Implementation sequence

1. Common record identity, widget registration, panel-to-widget expansion and saved view state. First vertical slice: tasks list, board, details and projects.
2. Bot conversations, mentions/reference previews, existing skills and review/file/editor presentation.
3. KronFlow records: databases and saved views, CRM pipelines, spreadsheets, forms and responses; adapt existing routines UI.
4. Mail, calendar, scheduling, booking, calls and recordings with real provider and runtime adapters.
5. Sharing, team permissions and vault, with end-to-end enforcement and migration decisions.
6. Canvas integration last.

## Source and service boundaries

Macro source is pinned in `../macro-upstream` at `5cff5f5fc4b2af805ff53a92203245e5be651609`. The adjacent preview imports original modules and labels frozen presentation fixtures, feature demos and production subviews. Those categories have different integration costs; a feature demo is not an implemented service.

Macro uses Solid and KronOS uses React. The review preview isolates them in documents; that iframe arrangement is not the final application architecture. Select an explicit mounting/lifecycle bridge for retained Solid modules, or port the selected components faithfully with source provenance. Keep application records, commands and authorization in KronOS adapters instead of relying on marketing fixtures.

Each slice needs persisted real data, loading/empty/error states, keyboard and focus behavior, narrow layout handling and verification of the actual operation. Forms and booking need externally accessible responder pages; workspace widgets alone cannot provide them. Sharing needs enforced authorization; calendar/mail/calls need provider connections. Preserve original source notices and resolve redistribution terms before shipping retained upstream code.
