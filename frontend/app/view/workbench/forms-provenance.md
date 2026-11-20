# Forms source and integration boundary

The form question, answer controls, response-table and branding/settings presentation adapts actual Macro source at commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/views/ProductFormsPage.tsx`
- `apps/marketing/src/features/marketing/components/forms/form-stories.css`
- `apps/marketing/src/features/marketing/components/forms/FormBookingGraphic.tsx`

The source provides the 30px question-card inset, 26px card geometry, 23px heading, 18px question rhythm, 10px answer radius, coral action and response table's 12px/8px cells. React replaces Solid's `For`; real user-created schemas and responses replace its demonstration records. Scope selectors and colors use KronOS tokens. The component carries its stylesheet inline so it renders in existing OS portals. No production form editor was present in the selected upstream source tree; field configuration, publication lifecycle, validation and persistence are new KronOS integration code, rather than a claim to reproduce an authenticated Macro service.

Upstream notices remain applicable: the repository root is AGPL-3.0 and `apps/web/LICENSE` contains `Copyright 2023 CoParse, Inc. All rights reserved.` This adaptation does not relicense upstream material or resolve redistribution terms. See `docs/macro-source-provenance.md`.

Forms and response records persist through the shared local workbench store. Publishing creates an immutable schema version; editing and saving a draft does not alter that published responder. Responses retain their schema snapshot. Stale-version submissions and submissions after pause/archive are rejected. Request identities prevent repeated clicks from creating duplicate response rows. Archiving retains responses and supports restoration. CSV exports guard spreadsheet formula interpretation.

The guest responder is a functional local view: submitted answers are validated and actually saved, and a confirmation appears only after persistence succeeds. Publication is explicitly local. No public hosting endpoint, public URL, email delivery, remote audience authorization or external response transmission is fabricated.
