# Google Gmail and Calendar connection

The default product flow uses the same Supabase Google provider as KronOS
onboarding. Open **Settings → Connections → Connect Google**, choose the Google
identity linked to the current KronOS account, and approve Gmail and Calendar
access. No client JSON or personal API key is required. The onboarding flow itself
continues to request only identity scopes.

The additional Google grant uses the existing PKCE/loopback sign-in exchange.
KronOS verifies granted scopes and Google token expiry, then reads the Gmail
profile before showing Connected. Google provider tokens are stored in the existing
encrypted main-process account store, separately from the KronOS session tokens.
Choosing another KronOS identity or signing out during consent rejects the grant.

Automatic refresh for this hosted web OAuth app requires the server-only
`google-token-refresh` function. Source and deployment notes are under
`integrations/supabase/google-token-refresh/`; it is not deployed as part of the
local-only integration. Until it is available, use **Reconnect Google** when access
expires. The web OAuth app secret must never be bundled with the desktop app.

## Legacy Desktop OAuth clients

Existing imported Google Desktop grants keep their original refresh client until
reconnected. The Mail/Calendar advanced import operation remains compatible, but
Connections no longer asks users to import files. When KronOS Auth is not configured,
the original Desktop OAuth fallback requires an application client configured by
the distribution or a locally imported Desktop client JSON.

Google connection status is shared across Mail and Calendar. Local imported messages, drafts and local events remain separate from remote account data. Disconnect removes saved Google tokens from the device; it does not delete Gmail messages or Calendar events. Google's account permissions page can revoke the application's grant.

Gmail sends use a persistent request ID. Successful retries return the original result. An interrupted send is marked uncertain and cannot be automatically resent with the same ID; check Gmail Sent before intentionally sending another message. Send receipts survive reconnecting to the same Google account. Calendar creates use a stable request UUID as Google's explicit event ID, so retrying after a network interruption cannot create a second event; a conflicting existing event is verified before returning it. Calendar writes use `sendUpdates=none` and do not invite attendees.

Remote mutations require the selected account's email, and all requests retain their admitted account generation while queued or paginated. A connection change rejects outstanding work instead of moving it to another Google account. Account status changes are broadcast to every registered desktop/HUD window.

The browser-only component preview does not emulate account access. Live sign-in and service operations require the desktop runtime and a configured OAuth client. Mocked tests cover provider behavior; no live account was connected or used during implementation.

Implementation references: [Google Desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app), [Gmail sending](https://developers.google.com/workspace/gmail/api/guides/sending), [Calendar events](https://developers.google.com/workspace/calendar/api/v3/reference/events).

## Agent access

Both workspace agents discover `workbench_google_read` and `workbench_google_write` through their scoped tool manifest. These tools share this exact service and account binding, keep tokens in main, require the observed account email, and preserve send receipts and Calendar request IDs. They cannot import a client, launch account consent, or disconnect an account. Google consent enables API access; agents still act only on the user's requested task.
