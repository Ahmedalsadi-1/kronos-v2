# Mail source and integration boundary

The React mail surface is a source-derived adaptation of Macro's `WorkspaceEmail.tsx` and `email/frozen/EmailRows.tsx` from macro-inc/macro at commit `5cff5f5fc4b2af805ff53a92203245e5be651609`.

Original files:

- `apps/marketing/src/features/marketing/components/workspace/WorkspaceEmail.tsx`
- `apps/marketing/src/features/marketing/components/email/frozen/EmailRows.tsx`
- `apps/marketing/src/features/marketing/components/email/frozen/EmailThread.tsx`
- `apps/marketing/src/features/marketing/components/HomepageEmailCompose.tsx`

The source determines the collection toolbar, searchable mail list, envelope/read indicator, sender/title/snippet/time slots, wide-to-narrow row projection, reader/message-card structure, metadata side panel and compose/reply interaction. The adaptation removes demo people, fake account avatars and fixture `sendEmail` mutations. It uses KronOS workspace scope and the shared persistent work-record store. Original source is under its upstream repository's applicable notices and license; this file does not relicense those sources. No Macro runtime, account API, or marketing fixture records are embedded.

The local archive uses imported `.eml` messages or KronOS JSON archives, with search, read/unread, stars, archive, restore and persistent compose/reply drafts. Drafts export as `X-Unsent` plain-text `.eml`.

The new Google adapter connects the same source-derived presentation to Gmail through Electron main. Users explicitly import a Desktop OAuth client and connect their account. Gmail pagination, message reading, labels and explicit sending use Google's API; remote inbox data stays separate from the local archive. Successful sends move the local draft to Sent only after Google confirms the request. Persisted request identities and delivery states prevent automatic retries after an uncertain send. Mailbox/folder preferences and draft identities survive presentation changes. See `google-workspace-setup.md` for setup and provider boundaries.

MIME import supports plain text, base64/quoted-printable, folded/international headers and nested multipart structures; HTML-only messages are rejected. HTML is never rendered. Attachment names are retained, but bytes are not loaded or claimed to be available. Input is capped at 5 MB and archive imports at 2,000 records. Imported identifiers and unknown fields are discarded; Message-ID is used only to skip duplicates.

Local data lives in the shared workbench persistence store and inherits its local-device scope and storage guarantees. Google credentials remain encrypted in Electron main and are never saved in that content store. Imported HTML-only `.eml` files remain unsupported; the Google adapter converts HTML-only Gmail bodies to inert text without fetching remote resources. Provider behavior is covered with mocked requests; no live account was connected or used during implementation.
