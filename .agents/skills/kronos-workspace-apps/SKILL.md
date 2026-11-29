---
name: kronos-workspace-apps
description: Operate KronOS workspace apps, including tasks, projects, documents, Gmail, Calendar, CRM, database tables, sheets, forms, booking and routines through the app's shared data and provider tools.
---

# KronOS workspace apps

Discover `workbench_` tools using `tool_search` (`kronterm_tool_search` in KronOS Agent). Pi uses the same manifest and calls additional tools with `call_kronos_tool`. Never assume a tool is available in a restricted child. A coding-only Pi delegate has no workspace-app bridge; the owning agent handles workspace actions.

## App records

`workbench_query` lists compact summaries; use `id` for the full record. Follow `nextOffset`. Scope is the attached workspace; tasks, projects and task-saved-views are app-wide. These are the UI's records, distinct from the older productivity journal.

For `workbench_save`, choose a stable new record ID or use an existing ID with its freshly observed `expectedUpdatedAt`. Supply only changed `fields`; the store merges updates. A conflict requires reading again, not blindly replaying. Verify the result with an exact-ID query. Local mutations do not sync to Google. `workbench_delete` requires the observed revision; linked project/company/form/booking-page and recording deletion uses the UI.

| Collection                                       | Fields and behavior                                                                                                                                                                                                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tasks, projects                                  | title, description, status (Not Started / In Progress / In Review / Completed / Canceled), priority (Urgent / High / Medium / Low / None), assignee, projectId, dueDate (YYYY-MM-DD or empty). Preserve source links.                                                           |
| task-saved-views                                 | name, target (tasks/projects), settings: query, status, priority, assignee, projectId, sort, group and layout. Read an existing view to learn current settings.                                                                                                                 |
| documents                                        | title, body (Markdown/plain text), tags. Saves preserve prior versions automatically. Read versions from the full record.                                                                                                                                                       |
| crm                                              | kind (company/contact/deal), name, domain, email, phone, companyId, owner, stage, value, notes. Read existing record for stage values.                                                                                                                                          |
| crm-views                                        | name, settings from an observed saved CRM view.                                                                                                                                                                                                                                 |
| database-views                                   | name, tableId, query, sortBy. Actual database data uses service tools.                                                                                                                                                                                                          |
| spreadsheets                                     | title, sheets (each: id, name, rows, columns, cells keyed by A1 addresses), activeSheetId. Read the full sheet first and preserve unrelated cells. Limits: 500 rows, 50 columns.                                                                                                |
| calendar-events                                  | summary, start, end, allDay, description, location. Local dates/ISO instants; end must follow start.                                                                                                                                                                            |
| forms                                            | draft: title, description, confirmation, accent (#rrggbb), fields. Field: id, label, type (text/longtext/email/number/select/multiselect/date), required, description, options. Saving a draft preserves the published version. Publish/respond using workbench_form or the UI. |
| booking-pages                                    | title, description, duration (minutes), startTime/endTime (HH:mm), weekdays (0=Sunday), buffer (minutes), notice (hours), timeZone. Guest confirmation goes through Booking UI so conflicts and account bindings are checked.                                                   |
| recordings                                       | Existing imported recording only: title, notes, transcript (segments with id, start/end seconds, speaker, text). Preserve unrelated segments. Import audio through Calls UI. No live calls.                                                                                     |
| review-drafts                                    | title, body, repoPath, baseBranch, headBranch. Saving a draft does not publish a pull request or stage files.                                                                                                                                                                   |
| mail, form-responses, bookings, saved-references | Read-only through record tools; use their actual send/submission/booking/reference workflow for mutations.                                                                                                                                                                      |

`workbench_form` uses id plus operation=publish/pause with expectedUpdatedAt; submit uses the published version, a stable requestId and answers keyed by field ID. Submissions use the same validation and deduplication as the UI. They stay local.

## Google

Call `workbench_google_read` with operation=status first. If not configured/connected, open Mail or Calendar and explain that the user must connect Google through Settings. Agent tools cannot initiate sign-in, configure an OAuth client, or disconnect the account. Never collect or reuse session cookies, passwords, access tokens or refresh tokens.

Use the returned email as `expectedEmail` for reads and writes. Read operations: mail.list (query/pageToken), mail.get (id), calendar.list, events.list (calendarId, timeMin/timeMax, pageToken). Follow provider page tokens.

Write operations use `workbench_google_write`, `expectedEmail` and `parameters`:

- mail.send: requestId (stable UUID), to, subject, body; optional cc/bcc, replyToMessageId/threadId.
- mail.modify: id, addLabelIds/removeLabelIds. Archive removes INBOX; read removes UNREAD.
- events.save: calendarId, summary, start/end; id for update or stable requestId UUID for create; optional allDay, description, location, timeZone.
- events.delete: calendarId, id.

Google consent permits API access, but does not authorize an unrequested send, deletion or invitation. Never repeat an uncertain send with a new requestId. Check Sent first. Calendar writes currently do not invite attendees. Google tokens remain encrypted in Electron main and never enter agent context.

## Connected services

`workbench_service_read`:

- database.projects / database.tables (offset) return KronFlow IDs and schemas. database.rows requires projectId/tableId; supports offset, query, sortBy.
- routines.list uses profile (default if omitted); routines.runs also needs id.
- sharing.users / sharing.roles return team metadata.
- vault.metadata returns credential name/type/access metadata, never secret values.

`workbench_service_write`:

- database.create: projectId, name. database.column: projectId, tableId, name, columnType (string/number/boolean/date).
- database.row.save: projectId, tableId, values (strings for every existing column), rowId for update. Read and merge the existing row first; omitted columns are rejected. database.row.delete also needs rowId. Verify with database.rows. Do not replay uncertain inserts.
- routines.save: profile, routine:{name,schedule,prompt,deliver}; id for update. Other operations: routines.pause/resume/trigger/delete with profile/id. Routine creation and trigger execute instructions, so keep them within the user's requested schedule/action. Inspect routines.list/runs after changing or triggering. Do not replay an uncertain trigger.

Provider failures must remain visible. No mock fallback or local substitute for connected service data.

## UI workflows

`workbench_open` opens the configured tab/popup, optionally at recordId. Inspect the workspace/widget afterward (for a popup without its own widget, observe the KronOS native app using the advertised native-app tools); requested=true only acknowledges dispatch. Use the observed UI for sharing permission changes, password entry, guest booking confirmation, library imports and Review staging/publishing. Do not recreate retired popups or automate account consent. Team grants and secrets should be entered/reviewed by the user in the app. Native Canvas remains a separate surface.
