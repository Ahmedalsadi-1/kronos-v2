# Workspace app access for KronOS agents

KronOS Agent and the workspace Pi agent share nine `workbench_` tools in the native tool manifest. Hermes registers that manifest through its existing plugin. Pi exposes discovery and shared-skill reading directly, then calls additional tools through `call_kronos_tool`. The separate coding-only Pi delegate retains its existing scope without workspace tools.

| Tool                                                | Connected implementation                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| workbench_query / workbench_save / workbench_delete | Existing workbench collection stores and UI validators; workspace scoping, app-wide tasks/projects, document history, revision checks |
| workbench_open                                      | Existing app launch event and configured tab/popup presentation                                                                       |
| workbench_form                                      | Existing versioned local publisher/responder; stable response identity                                                                |
| workbench_google_read / workbench_google_write      | Existing Electron-main Google provider, account binding, encrypted token storage, send receipts and event IDs                         |
| workbench_service_read / workbench_service_write    | Existing KronFlow database adapters, scheduler API and normalized team/credential metadata                                            |

The packaged `kronos-workspace-apps` shared skill documents record fields, provider workflows, scope and recovery. Both runtimes are instructed to discover and read it on relevant requests. Automatic loading of arbitrary local Pi skills stays disabled; shared skills are explicitly read through the existing catalog.

Local form responses, bookings, imported mail and saved references are not writable through generic record CRUD. The dedicated responder, Google send or existing UI owns those transitions. Linked project/company/form/booking-page and recording deletion uses the existing UI. Credential tools return metadata only; secrets and team permission changes remain in their existing UI flows. Library imports, guest booking confirmation and Review staging/publishing also use the existing UI plus the already available interaction tools. Native Canvas is unaffected.

Tools are classified under productivity and retain the existing capability policy: sandbox-only delegates, widget-only delegates and ungranted web surfaces cannot discover or execute these workspace app tools. No tool grants itself permission. Provider errors remain errors, and open requests acknowledge dispatch rather than claiming a rendered result. Main restart/new agent sessions are required to refresh an already running manifest.

Google account setup is described in [the connection guide](../frontend/app/view/workbench/google-workspace-setup.md). Live Google, scheduler and KronFlow permissions depend on a configured provider and the user's grants. Tests use provider fakes and do not send mail or modify real calendars, database rows or routines.
