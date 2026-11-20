# Macro UI integration into KronOS

Checkpoint: `5f58fac3f`, tagged `checkpoint/pre-macro-integration-20261120`.
Integration branch: `codex/macro-workspace-integration`.

The implementation uses source-derived React adaptations of Macro's components inside KronOS's existing block and workspace system. Feature-specific provenance lives beside each component in `frontend/app/view/workbench/`; the shared source and license record is [macro-source-provenance.md](macro-source-provenance.md). No marketing fixture records are seeded into the application.

## Opening the features

The widget launcher now includes Tasks & projects, Mail, Conversations, Documents, Calendar, CRM, KronFlow data, Spreadsheets, Forms, Booking, Calls & recordings, Routines, Skills, Sharing and Credentials. These use the registered `workbench` block view. Its section, workspace scope and record identity are persisted in block metadata.

Full-screen chat's sidebar has compact app launchers. Inbox, Work and Calendar can open side panels; Skills opens a management popup. Panels can expand into widgets with the selected record. The host retains visited editors during navigation and blocks closing or changing presentation while edits or recording are active. The native canvas and existing Settings implementation are preserved.

## Data and service connections

| Area                                             | Connection                                                                                                                                                                                                                                                                 |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mail and calendar                                | New Google Desktop OAuth provider in Electron main; Gmail read/labels/send and Calendar event CRUD. [Setup guide](../frontend/app/view/workbench/google-workspace-setup.md).                                                                                               |
| Bot conversations                                | Existing bot roster, history, send/interrupt and canonical Hermes conversation identity.                                                                                                                                                                                   |
| Routines                                         | Existing Hermes profile-scoped scheduled jobs and run history; no additional scheduler.                                                                                                                                                                                    |
| Skills                                           | Existing Hermes skills, toolsets and MCP APIs, with explicit profile selection.                                                                                                                                                                                            |
| Device files and review                          | Existing file-list/preview/editor and remote-aware Git review APIs. PR drafts are local; publishing is not offered through an API without draft support.                                                                                                                   |
| Databases                                        | Existing authenticated KronFlow table/project/column/row APIs. Edits target the actual runtime tables.                                                                                                                                                                     |
| Sharing and credentials                          | Existing KronFlow users, project roles and credential metadata, with handoff to its native management UI. This is workflow access management, not app-wide authorization. Existing credentials are retained; no personal password vault or secret migration is introduced. |
| Tasks, projects, CRM, documents and spreadsheets | Real user-created records persisted locally per workspace. Documents have version history; spreadsheets have a safe formula parser and CSV/JSON import/export.                                                                                                             |
| Calls                                            | Persisted audio, playback and editable transcripts; imported native files connect to the optional voice engine. Explicit microphone capture has cleanup and an active indicator.                                                                                           |
| Forms and booking                                | Persistent local builder/responder and guest/confirmation workflows. Booking can create local or Google calendar events after conflict checks.                                                                                                                             |

The user selected **Gmail + Google Calendar**, **local forms and booking**, and **recordings/transcripts rather than a live call provider**. Public hosting and live meeting-provider work are deferred. Canvas work remains last.

Google credentials stay encrypted in Electron main. Writes bind to the displayed account; changes broadcast to other windows. Send receipts prevent uncertain message retries, and stable event creation IDs prevent duplicate Calendar events after timeouts. No live account sign-in, mail delivery, event creation, microphone capture or runtime data mutation was performed during implementation tests.

## Development and review

```bash
npm run check:ts
npx vitest run frontend/app/view/workbench emain/google-workspace-service.test.ts emain/google-workspace-oauth.test.ts emain/google-workspace-storage.test.ts emain/google-workspace-broadcast.test.ts frontend/app/tab/os-chat-start-page.test.tsx --maxWorkers=4
npm run build:dev
node node_modules/vite/bin/vite.js --config frontend/preview/workbench.vite.config.ts
```

The browser review entry is `http://127.0.0.1:7008/workbench.html`. It mounts the actual application components and persists its own local preview records. Electron services are not emulated there; account and runtime operations require the desktop app. The original Macro comparison preview is separate from these application changes.

The checkpoint also records the nested KronFlow repository at `c109eb43`. Source changes from other ongoing work in the shared checkout are excluded from the integration commit.

Validation: 150 tests passed across 40 files, the full TypeScript check passed, and the development Electron build completed. Browser review rendered all 19 sections using the application components inside the current KronOS source chrome. Final editor synchronization fixes have additional multi-view regression coverage. Live provider authentication and desktop runtime mutations remain unverified.
