# Activepieces connector catalog

KronOS Settings → Connections includes a bundled snapshot of the MIT community
connector catalog from Activepieces. The existing agent-source registry remains
below the app catalog.

The catalog supports search, authentication filters, pagination, connector details,
and links to the exact upstream source. It does not install or execute Activepieces
pieces. The Gmail and Google Calendar entries use the existing native KronOS Google
Workspace service for real account connections; all other catalog entries remain
browsable and explicitly unavailable for connecting.

## Provenance and updates

- Upstream: https://github.com/activepieces/activepieces
- Revision: `b541150a7d071d22a8d1ba9116b64ad638e38239`
- Input: `packages/pieces/community/*/src/index.ts` and locally imported auth definitions.
- Output: `frontend/hermes/app/settings/connection-catalog.json` (749 connectors).
- License: [LICENSE](./LICENSE), copied verbatim from that revision. Enterprise
  directories, embedding SDK, and server code are not imported.

Run `node integrations/activepieces/update-catalog.mjs` from the repository root
with dependencies installed. The script pins a revision, checks the entire tree,
parses TypeScript without executing upstream code, and fails instead of writing a
partial catalog if a connector cannot be read. Cached source files are stored in
the system temporary directory. Change the pinned revision deliberately when
upgrading. Authentication expressions that cannot be statically resolved remain
`unknown`; they are not guessed from an app name. Some connectors support several
methods, so filter totals overlap.

Names and descriptions are preserved as upstream text. Logos load lazily from the
Activepieces CDN only, without a referrer; failed/offline images fall back to
initials. The catalog itself is bundled and needs no cloud account or network.
Provider names and marks belong to their respective owners.

## Test the interface

Run `npx vite --config frontend/preview/settings.vite.config.ts --port 7010` and open
http://127.0.0.1:7010/connections.html. This preview renders the same app catalog
component as Settings → Connections, with light and dark appearances. It does not
mock a successful account connection.

## Test a real Google connection

Use **Settings → Connections** in the running KronOS desktop app, not the localhost
catalog preview. The Google section and the Gmail / Google Calendar detail dialogs
share the same account controls:

1. Choose **Connect Google**. It uses the existing KronOS onboarding Google
   provider in Supabase. No Desktop OAuth client, JSON import, or personal API key
   is required. Choose the Google identity linked to the current KronOS account.
2. Approve the Gmail and Calendar permissions in the system browser. The UI shows
   the connected email only after verifying the granted scopes, Google's actual
   token expiry and the Gmail profile. Normal onboarding still requests only its
   original identity scopes; the service permissions are requested from Connections.
3. Choose **Test Google connection** to perform a real, read-only Calendar API
   request bound to the displayed account. **Disconnect Google** removes local
   saved tokens for both Mail and Calendar; it does not delete provider data.
4. **Reconnect Google** repeats consent without requiring a client file. It is also
   the fallback after access expires while server-side refresh is not deployed.

This reuses onboarding's Supabase PKCE exchange and loopback callback and the
Google Workspace service's encrypted `safeStorage` account store. The Google
provider access/refresh tokens remain separate from the KronOS session tokens.
Connections cannot silently switch the KronOS account, and neither type of token
is returned to the renderer. Google scopes are verified through Google's token-info
endpoint using a POST body, not tokens embedded in URLs.

The Google web OAuth app secret stays server-side. Local source for the authenticated
refresh endpoint is in `integrations/supabase/google-token-refresh/`. It has **not
been deployed**. The user requested local changes only while the connected Supabase
plugin requires reauthentication. Initial consent uses the already configured
provider; automatic refresh needs the endpoint and that same provider's server-side
client credentials. Until then, expired access requires **Reconnect Google**.

The legacy Google Desktop flow remains available to existing imported grants until
they reconnect; new connections use onboarding whenever KronOS Auth is configured.
Gmail modify, Calendar events and Calendar-list scopes are requested together.
Google Drive/Sheets/other entries do not inherit a Connected state from this grant.

Targeted tests cover no-import UI, callback/PKCE exchange, account binding, scope
and expiry checks, encrypted storage, grant migration and refresh authorization.
Live Google consent and hosted API/consent configuration still require verification.

## Next integration boundary

For providers beyond the existing Google Workspace connection, implement a
provider registration/configuration layer, state/PKCE and callback handling, token
refresh/revocation, and action execution. Keep secrets outside renderer state and
agent prompts. Activepieces' hosted OAuth apps must not be assumed available to
an extracted implementation. Provider apps may need approval before distribution.
