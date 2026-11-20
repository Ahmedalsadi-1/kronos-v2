# CRM and KronFlow data source mapping

Source revision: `macro-inc/macro` at `5cff5f5fc4b2af805ff53a92203245e5be651609`.

The CRM React surface adapts the actual upstream
`apps/marketing/src/features/marketing/components/workspace/WorkspaceCompanies.tsx`,
`CompanyRecord.tsx`, `workspace-companies.css`, and `dummy-workspace.css`.
The collection toolbar, Customer/Stage/Owner/Revenue/Last Interaction columns,
40px table rows, 224px pipeline lanes, 12px lane gaps, 10px card insets,
stage colors, and detail editor layout follow those modules. Demo people,
photos, companies, account owners and demo mutations were removed.
`CompanyRecord` is a frozen presentation of the app record view, not the live
Macro CRM service. KronOS adds real local company/contact/deal CRUD, record
relationships, saved filters, sorting and stage transitions.

Database toolbar, rounded view controls and 36px row geometry adapt upstream
`components/paper/DatabaseViewsGraphic.tsx` and `database-views-graphic.css`.
That source is a feature demonstration. Its five fictional launch records,
automatic stepper, fixed artboard height and fade masks are not used here.
KronOS uses the real data columns and records instead of simulating a database.

Original upstream notices remain applicable; this adaptation does not relicense
Macro's sources under the host project's license. See
`docs/macro-source-provenance.md` for the root AGPL and separate web notices.

## Runtime boundary

CRM records are empty by default, persisted through the shared local workbench
store in the current workspace scope. They are not silently uploaded to Macro
or converted into shared team records. Deleting a company keeps linked contacts
and deals and removes their company link.

Databases use the existing trusted `ElectronApi.hermesApi` bridge at
`/api/kronterm/n8n/command`. Connect starts/opens the current KronFlow
`data-tables` surface. `editor-request` then uses the same existing
authenticated n8n account and REST routes as the actual KronFlow table editor:

- Read project choices and paged global tables.
- Read/search/sort/paginate table rows.
- Create a table in an existing authorized project.
- Add typed columns.
- Insert/update rows using typed string/number/boolean/date values.
- Delete a row only after a separate confirmation.

Routes and payloads follow the checked-in n8n
`features/core/dataTable/dataTable.api.ts`, not a guessed replacement service.
Authentication, runtime scope and project permissions stay enforced by the
existing main-process proxy and KronFlow backend. No token or cookie enters
the React component. Read-only/project permission errors remain visible.
Saved view preferences are local; changing a view does not duplicate the table.

No runtime data is created, changed or deleted during tests. The tests mock the
bridge responses and verify the exact routes and mutation payloads. No n8n
embedded repository files or main-process command registration were changed.
