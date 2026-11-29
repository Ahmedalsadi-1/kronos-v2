# Google grant refresh (not deployed)

Local function source for the `google-token-refresh` endpoint used by the desktop
Google connection. No hosted changes have been made. The initial Connect Google
flow works through the existing onboarding provider without this endpoint. Until
it is deployed, expired Google access requires **Reconnect Google** in Connections.

Deploy these two files as a Supabase Edge Function named `google-token-refresh` in
the existing KronOS Auth project. Set the server-only secrets
`KRONOS_GOOGLE_WEB_CLIENT_ID` and `KRONOS_GOOGLE_WEB_CLIENT_SECRET` to the **same
Google web OAuth app used by that project's Google Auth provider**. Do not put
that secret in the desktop app, renderer, repository or a publishable environment
variable. The function uses the standard `SUPABASE_URL` and `SUPABASE_ANON_KEY`
environment values for verifying the caller through Auth.

The gateway may use `verify_jwt=false` to support projects using current signing
keys; the handler always validates the bearer session against `/auth/v1/user`
itself. It rejects requests without a verified session and a Google identity.
After refreshing a grant it verifies the returned Google subject against that
user's provider identities before returning an access token. It does not trust
editable user metadata, store grants, accept a client-supplied user ID or log
credentials. Request sizes are bounded and responses are not cacheable.

Automated handler tests use fixture tokens and mocked network responses. Live
configuration, Google API enablement/consent, deployment and a user-authorized
Google sign-in still need verification with the hosted project.
