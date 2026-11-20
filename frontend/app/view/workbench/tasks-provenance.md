# Tasks and projects source provenance

The task table, grouped headings, board columns/cards, property controls, search toolbar and detail editing layout are adapted from the Macro source at commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/components/tasks/TasksWorkspace.tsx` (TasksGrid and task/project presentation).
- `apps/marketing/src/features/marketing/components/tasks/TasksWorkspaceControls.tsx` (layout, grouping, sorting, filtering and search presentation).
- `apps/marketing/src/features/marketing/components/tasks/tasks-workspace.css` (frozen task presentation stylesheet).

`tasks.css` retains the upstream frozen stylesheet and adds scoped KronOS token mappings, form styles and panel sizing. `tasks.tsx` ports the list/group/card markup to React rather than importing Solid JSX into the React renderer. Property controls use native accessible selects rather than Macro's Solid menu primitives. The original presentation is retained; the seeded marketing controller and people are not used.

`tasks-model.ts` and the persistence commands are KronOS integration code. Records start empty, are created by the user and persist through the shared workspace store. List and board operate on the same task IDs. Saved views retain filters, sort order, grouping and layout. Projects are editable records in the same scope, and task assignments reference their IDs. No external task service, team directory or agent execution is implied by an assignee string.

The retained upstream stylesheet remains subject to the Macro repository license and original source terms. This provenance file does not relicense upstream material. Verify redistribution terms before shipping retained source.
