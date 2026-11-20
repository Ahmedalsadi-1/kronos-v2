# Google Gmail and Calendar connection

The desktop app uses Google's installed-app OAuth flow through the system browser, with a loopback callback on `127.0.0.1`, fresh state and PKCE. Tokens remain in Electron main and are encrypted with Electron `safeStorage`; plaintext fallback is rejected.

1. Enable the Gmail API and Google Calendar API in your Google Cloud project.
2. Configure its OAuth consent screen and add your account as a test user when the project is in testing mode.
3. Create an OAuth client with application type **Desktop app**, then download its client JSON.
4. In the Mail or Calendar widget, choose **Import OAuth client**, select that JSON, then choose **Connect Google** and finish Google's consent flow in your system browser.

KronOS requests Gmail modify, Calendar events and Calendar list read access. This supports inbox reading and labels, explicit mail sends, calendar selection and event CRUD. The application does not request your Google password. A web-client OAuth JSON cannot replace the Desktop client.

Google connection status is shared across Mail and Calendar. Local imported messages, drafts and local events remain separate from remote account data. Disconnect removes saved Google tokens from the device; it does not delete Gmail messages or Calendar events. Google's account permissions page can revoke the application's grant.

Gmail sends use a persistent request ID. Successful retries return the original result. An interrupted send is marked uncertain and cannot be automatically resent with the same ID; check Gmail Sent before intentionally sending another message. Send receipts survive reconnecting to the same Google account. Calendar creates use a stable request UUID as Google's explicit event ID, so retrying after a network interruption cannot create a second event; a conflicting existing event is verified before returning it. Calendar writes use `sendUpdates=none` and do not invite attendees.

Remote mutations require the selected account's email, and all requests retain their admitted account generation while queued or paginated. A connection change rejects outstanding work instead of moving it to another Google account. Account status changes are broadcast to every registered desktop/HUD window.

The browser-only component preview does not emulate account access. Live sign-in and service operations require the desktop runtime and a configured OAuth client. Mocked tests cover provider behavior; no live account was connected or used during implementation.

Implementation references: [Google Desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app), [Gmail sending](https://developers.google.com/workspace/gmail/api/guides/sending), [Calendar events](https://developers.google.com/workspace/calendar/api/v3/reference/events).
