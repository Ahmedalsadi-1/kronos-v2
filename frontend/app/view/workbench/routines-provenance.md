# Routines source and runtime

The React presentation is adapted from Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/web/src/features/routines/components/routines-list.tsx`: All/On tabs and counts, list search/create controls, grouped schedule rows, empty and error states.
- `apps/web/src/features/routines/components/routine-row.tsx`: shared five-column geometry (`minmax(14rem,1.6fr) minmax(11rem,1fr) minmax(11rem,1fr) minmax(9rem,12rem) 2.25rem`), narrow layout, title/status and trailing on/off toggle.
- `apps/web/src/features/routines/views/routine-history.tsx`: compact chronological run presentation.

The source checkout remains unchanged. These adapted modules retain this attribution; they are not represented as original Apache-licensed Macro code. Upstream repository and `apps/web/LICENSE` terms apply to the upstream material; see `docs/macro-source-provenance.md` for the repository-level notices and scope.

The service is the existing Hermes scheduler, accessed through the trusted desktop `ElectronApi.hermesApi` bridge. Calls follow the existing Hermes client in `frontend/hermes/hermes.ts`:

- GET `/api/cron/jobs?profile=...` and `/api/cron/jobs/{id}/runs?limit=30`
- POST `/api/cron/jobs` with `name`, `prompt`, `schedule`, `deliver`
- PUT `/api/cron/jobs/{id}` with `{updates}`
- POST `/api/cron/jobs/{id}/pause`, `/resume`, `/trigger`
- DELETE `/api/cron/jobs/{id}`

The selected Hermes profile is sent with every request. Workspace scope is never silently substituted for a Hermes profile. There is no second scheduler, local fake job database, or generated demo history. Scheduling and explicit Run now operate only in the real desktop runtime. Tests mock the API and do not create or trigger actual jobs.

This adapter supports Hermes schedule triggers and its configured delivery targets. Macro event triggers and nested routine programs are not implemented. Script-only jobs keep their existing script; the new form does not turn them into prompt jobs. Run history displays the real returned session metadata and preview rather than invented step outcomes.
