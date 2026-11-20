// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleMailMessage } from "@/types/google-workspace";
import type { MailFolder, MailMessage } from "./mail-model";

export function googleMailRecord(message: GoogleMailMessage, account: string): MailMessage {
    const labels = new Set(message.labelIds);
    const date = Number.isFinite(Date.parse(message.date))
        ? new Date(message.date).toISOString()
        : new Date(0).toISOString();
    return {
        id: `gmail:${encodeURIComponent(account)}:${message.id}`,
        createdAt: date,
        updatedAt: date,
        googleId: message.id,
        googleThreadId: message.threadId,
        googleAccount: account,
        from: message.from,
        to: message.to,
        cc: message.cc || "",
        subject: message.subject,
        body: message.body,
        date,
        messageId: message.messageId,
        folder: labels.has("TRASH")
            ? "trash"
            : labels.has("DRAFT")
              ? "drafts"
              : labels.has("INBOX")
                ? "inbox"
                : labels.has("SENT")
                  ? "sent"
                  : "archive",
        unread: labels.has("UNREAD"),
        starred: labels.has("STARRED"),
    };
}

export function googleMailQuery(folder: MailFolder, query = "") {
    const folders: Record<MailFolder, string> = {
        inbox: "in:inbox",
        drafts: "in:drafts",
        archive: "-in:inbox -in:trash -in:spam -in:sent -in:drafts",
        trash: "in:trash",
        sent: "in:sent",
    };
    return `${folders[folder]} ${query}`.trim();
}

export function googleMailLabels(message: MailMessage, patch: Partial<MailMessage>) {
    const add = new Set<string>();
    const remove = new Set<string>();
    if (patch.unread != null && patch.unread !== message.unread) (patch.unread ? add : remove).add("UNREAD");
    if (patch.starred != null && patch.starred !== message.starred) (patch.starred ? add : remove).add("STARRED");
    if (patch.folder && patch.folder !== message.folder) {
        if (patch.folder === "trash") {
            add.add("TRASH");
            remove.add("INBOX");
        }
        if (patch.folder === "inbox") {
            add.add("INBOX");
            remove.add("TRASH");
        }
        if (patch.folder === "archive") {
            remove.add("INBOX");
            remove.add("TRASH");
        }
    }
    return { addLabelIds: [...add], removeLabelIds: [...remove] };
}
