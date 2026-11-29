# Macro UI integration into KronOS

Checkpoint: `5f58fac3f`, tagged `checkpoint/pre-macro-integration-20261120`.
Integration branch: `codex/macro-workspace-integration`.

The implementation uses source-derived React adaptations of Macro's components inside KronOS's existing block and workspace system. Feature-specific provenance lives beside each component in `frontend/app/view/workbench/`; the shared source and license record is [macro-source-provenance.md](macro-source-provenance.md). No marketing fixture records are seeded into the application.

## Opening the features

The widget launcher includes Tasks & projects, Mail, Documents, Calendar, CRM, KronFlow data, Spreadsheets, Forms, Booking, Calls & recordings, Routines, Sharing and Credentials. These use the registered `workbench` block view. Its section, workspace scope and record identity are persisted in block metadata. Conversations and the duplicate Skills manager were removed; existing skills shortcuts open Settings → Skills & tools.

The KronOS sidebar owns app navigation, grouped into Inbox, Work, Files, Planning, Automation, KronFlow and Access. Feature content has no separate app navigation rail or repeated shell title. Tasks, Calendar, Routines, Mentions, Library and Access management default to popups capped at 1040 × 740 pixels, shrinking to fit the viewport. Their shared grey frame uses the same theme, opacity, inset, transparency and enable/disable settings as Settings; side panels retain their existing presentation. Other apps open as widgets. KronOS tabs resolve the specific app name, including restored blocks, and reuse only a tab for that same app. The host retains visited editors during navigation and guards popup close/promotion while edits are active. Feature colors inherit the selected KronOS theme. The native canvas and existing Settings implementation are preserved.

The start-page Changes button and Mini Reviews → Changes now open the shared Macro-derived Review tab. The old virtual Changes page and its diff renderer were removed. Existing `view: review` blocks also render the shared Review surface, preserving `review:cwd`, the tab/block connection context and `kronterm:open-review` repository routing.

## Data and service connections

| Area                            | Connection                                                                                                                                                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mail and calendar               | New Google Desktop OAuth provider in Electron main; Gmail read/labels/send and Calendar event CRUD. [Setup guide](../frontend/app/view/workbench/google-workspace-setup.md).                                                                                                                                                         |
| Mentions                        | Existing task/project/document references and bot identity. Conversations remain in the existing KronOS chat surface.                                                                                                                                                                                                                |
| Routines                        | Existing Hermes profile-scoped scheduled jobs and run history; no additional scheduler.                                                                                                                                                                                                                                              |
| Skills                          | Existing Settings → Skills & tools manager, using the Hermes skills, toolsets and MCP APIs with profile selection. Macro-derived toolbar/status filters extend that manager.                                                                                                                                                         |
| Device files and review         | Existing file-list/preview/editor and remote-aware Git review APIs. PR drafts are local; publishing is not offered through an API without draft support.                                                                                                                                                                             |
| Databases                       | Macro-derived table UI over existing authenticated KronFlow table/project/column/row APIs. Connection is headless; legacy table launchers route here without opening KronFlow dialogs. Edits target the actual runtime tables.                                                                                                       |
| Sharing and credentials         | Macro-derived credential list and schema-based create/edit/delete UI over the existing KronFlow encrypted credential backend. Legacy credential launchers route here. Users and project roles retain their existing management handoff; this is workflow access management, not app-wide authorization or a personal password vault. |
| Tasks and projects              | Shared across workspaces in the same local Electron profile, with migration of prior scoped records and saved views. Agent todos and explicit worker goals feed linked planning records; source links open the canonical chat. Planning edits do not control agent execution. No cloud sync or historical backfill is provided.      |
| CRM, documents and spreadsheets | Real user-created records persisted locally per workspace. Documents have version history; spreadsheets have a safe formula parser and CSV/JSON import/export.                                                                                                                                                                       |
| Calls                           | Persisted audio, playback and editable transcripts; imported native files connect to the optional voice engine. Explicit microphone capture has cleanup and an active indicator.                                                                                                                                                     |
| Forms and booking               | Persistent local builder/responder and guest/confirmation workflows. Booking can create local or Google calendar events after conflict checks.                                                                                                                                                                                       |

The user selected **Gmail + Google Calendar**, **local forms and booking**, and **recordings/transcripts rather than a live call provider**. Public hosting and live meeting-provider work are deferred. Canvas work remains last.

Settings → Skills & tools also offers optional **KronOS catch-up** and **KronOS coding workflow** instruction packs adapted from actual pinned Macro runtime skills. They use existing, discovered KronOS tools and install disabled into an explicit profile. Original source and license are retained by the importer. They do not install Macro's SDK or service tools. See [workflow-packs.md](../scripts/workflow-packs.md).

Google credentials stay encrypted in Electron main. Writes bind to the displayed account; changes broadcast to other windows. Send receipts prevent uncertain message retries, and stable event creation IDs prevent duplicate Calendar events after timeouts. No live account sign-in, mail delivery, event creation, microphone capture or runtime data mutation was performed during implementation tests.

Credential editing supports simple inherited provider schemas and preserves stored secrets without exposing them to local persistence. OAuth authorization and complex/dynamic provider fields still require a future native flow; existing credentials of these types support renaming and deletion. Clearing a stored field to an empty value is not currently supported.

Mail omits the redundant mailbox location strip.

## Development and review

```bash
npm run check:ts
npx vitest run frontend/app/view/workbench emain/google-workspace-service.test.ts emain/google-workspace-oauth.test.ts emain/google-workspace-storage.test.ts emain/google-workspace-broadcast.test.ts frontend/app/tab/os-chat-start-page.test.tsx --maxWorkers=4
node integrations/n8n/build-native-editor.mjs
npm run build:dev
node node_modules/vite/bin/vite.js --config frontend/preview/workbench.vite.config.ts
```

The browser review entry is `http://127.0.0.1:7008/workbench.html`. It mounts the actual application components and persists its own local preview records. Electron services are not emulated there; account and runtime operations require the desktop app. The original Macro comparison preview is separate from these application changes.

The checkpoint also records the nested KronFlow repository at `c109eb43`. Source changes from other ongoing work in the shared checkout are excluded from the integration commit.

The initial integration passed 150 tests, the full TypeScript check and a development Electron build. The sidebar/theme consolidation has targeted navigation, editor retention, task migration/source, settings and theme regression coverage. Browser review uses the application components inside the current KronOS source chrome. Live provider authentication and desktop runtime mutations remain unverified.

The consolidation passed 150 tests across 46 files and a full TypeScript check. Both feature and native-chrome preview builds passed. Browser checks opened all 17 sidebar destinations, verified Access popups and the absence of nested app navigation, and confirmed inherited light/dark content colors. Optional instruction-pack import and installer checks are separate; no user profile was installed or enabled during verification.

Settings navigation now groups existing destinations into General, Browser, Workspace, Agent, Integrations and Account. Search includes category names and preserves nested provider and key subpages. Browser menu settings open the native Browser section; Canvas settings open KronCanvas; chat, terminal/file and device surfaces target Chat, Workspace & widgets and Virtual machines respectively. Native desktop checks verified Browser and Canvas entry points.
