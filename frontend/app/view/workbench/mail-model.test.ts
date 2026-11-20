// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import {
    decodeMailHeader,
    exportEml,
    filterMail,
    makeMailDraft,
    parseEml,
    parseMailArchive,
    type MailMessage,
} from "./mail-model";

const PlainMessage =
    "From: Ada <ada@example.com>\r\nTo: Me <me@example.com>\r\nSubject: Project notes\r\nDate: Thu, 19 Nov 2026 12:00:00 +0000\r\nMessage-ID: <notes@example.com>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nReview the notes.\r\nNext steps.";
const asRecord = (partial: Partial<MailMessage> = {}): MailMessage => ({
    ...parseEml(PlainMessage),
    id: "mail-1",
    createdAt: "2026-11-19T12:00:00Z",
    updatedAt: "2026-11-19T12:00:00Z",
    ...partial,
});

describe("local mail imports", () => {
    it("decodes folded and international subject headers", () => {
        const parsed = parseEml(
            PlainMessage.replace("Subject: Project notes", "Subject: =?UTF-8?B?SGVsbG8g8J+MjQ==?=\r\n continued")
        );
        expect(parsed.subject).toBe("Hello 🌍 continued");
        expect(parsed.body).toBe("Review the notes.\nNext steps.");
        expect(parsed.messageId).toBe("<notes@example.com>");
        expect(parsed.folder).toBe("inbox");
        expect(parsed.unread).toBe(true);
        expect(decodeMailHeader("=?UTF-8?Q?Caf=C3=A9_notes?=")).toBe("Café notes");
    });

    it("selects plain text in multipart mail and exposes attachment names without loading content", () => {
        const parsed = parseEml(
            "From: Ada\nSubject: MIME\nContent-Type: multipart/mixed; boundary=outer\n\n--outer\nContent-Type: multipart/alternative; boundary=inner\n\n--inner\nContent-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: quoted-printable\n\nCaf=C3=A9=\n notes\n--inner\nContent-Type: text/html\n\n<script>bad()</script><b>ignore me</b>\n--inner--\n--outer\nContent-Type: application/pdf; name=notes.pdf\nContent-Disposition: attachment; filename=notes.pdf\nContent-Transfer-Encoding: base64\n\nYWJj\n--outer--"
        );
        expect(parsed.body).toBe("Café notes");
        expect(parsed.attachments).toEqual(["notes.pdf"]);
        expect(parsed.body).not.toContain("script");
    });

    it("rejects html-only mail instead of injecting arbitrary markup", () => {
        expect(() => parseEml("From: Ada\nSubject: Test\nContent-Type: text/html\n\n<script>bad()</script>")).toThrow(
            "plain-text"
        );
        expect(() => parseEml("not mail")).toThrow("headers");
    });

    it("validates archives and strips unrecognized fields and forged identifiers", () => {
        const imported = parseMailArchive(
            JSON.stringify({
                version: 1,
                messages: [{ ...asRecord(), id: "forged", token: "secret", folder: "invalid-folder" }],
            })
        );
        expect(imported[0].folder).toBe("inbox");
        expect(imported[0]).not.toHaveProperty("id");
        expect(imported[0]).not.toHaveProperty("token");
        expect(() => parseMailArchive('{"version":1,"messages":[{"subject":"oops"}]}')).toThrow("Each message");
    });
});

describe("mail draft and archive operations", () => {
    it("creates reply drafts without changing the original or marking anything sent", () => {
        const original = asRecord();
        const reply = makeMailDraft(original);
        expect(reply.subject).toBe("Re: Project notes");
        expect(reply.to).toBe(original.from);
        expect(reply.body).toContain("> Review the notes.");
        expect(reply.inReplyTo).toBe(original.messageId);
        expect(reply.folder).toBe("drafts");
        expect(original.folder).toBe("inbox");
        expect(makeMailDraft({ ...original, subject: "Re: Project notes" }).subject).toBe("Re: Project notes");
    });

    it("exports utf-8 drafts as unsent plain mail and removes header injection", () => {
        const original = asRecord({
            ...makeMailDraft(),
            from: "Me",
            to: "Ada",
            subject: "Café\r\nBcc: injected",
            body: "Hello 🌍\nTwo lines",
        });
        const exported = exportEml(original);
        expect(exported).toContain("X-Unsent: 1\r\n");
        expect(exported).not.toContain("\r\nBcc:");
        const roundTrip = parseEml(exported);
        expect(roundTrip.subject).toBe("Café  Bcc: injected");
        expect(roundTrip.body).toBe(original.body);
    });

    it("filters selected folders and unread messages before sorting newest first", () => {
        const older = asRecord({ id: "old", body: "Project details", unread: true });
        const newer = asRecord({ id: "new", date: "2026-11-20T12:00:00Z", unread: true });
        const archived = asRecord({ id: "archived", folder: "archive" });
        const read = asRecord({ id: "read", unread: false });
        expect(filterMail([older, archived, newer, read], "inbox", " PROJECT ", true).map((row) => row.id)).toEqual([
            "new",
            "old",
        ]);
        expect(filterMail([older, archived], "archive", "", false).map((row) => row.id)).toEqual(["archived"]);
    });
});
