// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { WorkRecord } from "./workbench-types";

export type MailFolder = "inbox" | "drafts" | "archive" | "trash" | "sent";
export type MailImport = {
    subject: string;
    from: string;
    to: string;
    cc: string;
    body: string;
    date: string;
    folder: MailFolder;
    unread: boolean;
    starred: boolean;
    messageId?: string;
    inReplyTo?: string;
    attachments?: string[];
};
export type MailMessage = WorkRecord &
    MailImport & {
        googleId?: string;
        googleThreadId?: string;
        googleAccount?: string;
        sendRequestId?: string;
        deliveryState?: "sending" | "uncertain" | "sent";
    };
const MaxImportBytes = 5 * 1024 * 1024;

function decodeBytes(bytes: Uint8Array, charset = "utf-8"): string {
    try {
        return new TextDecoder(charset).decode(bytes);
    } catch {
        return new TextDecoder().decode(bytes);
    }
}

function base64Bytes(text: string): Uint8Array {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const normalized = text.replace(/\s/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
        throw new Error("The message contains invalid base64 data.");
    }
    const bytes: number[] = [];
    let bits = 0;
    let value = 0;
    for (const character of normalized.replace(/=+$/, "")) {
        value = (value << 6) | alphabet.indexOf(character);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes.push((value >> bits) & 255);
        }
    }
    return new Uint8Array(bytes);
}

function quotedPrintable(text: string, charset?: string): string {
    const encoded = text.replace(/=\r?\n/g, "");
    const bytes: number[] = [];
    for (let index = 0; index < encoded.length; index++) {
        if (encoded[index] === "=" && /^[0-9a-f]{2}$/i.test(encoded.slice(index + 1, index + 3))) {
            bytes.push(Number.parseInt(encoded.slice(index + 1, index + 3), 16));
            index += 2;
        } else {
            bytes.push(...new TextEncoder().encode(encoded[index]));
        }
    }
    return decodeBytes(new Uint8Array(bytes), charset);
}

export function decodeMailHeader(text: string): string {
    return text.replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_match, charset, format, value) => {
        try {
            return format.toLowerCase() === "b"
                ? decodeBytes(base64Bytes(value), charset)
                : quotedPrintable(value.replace(/_/g, " "), charset);
        } catch {
            return value;
        }
    });
}

function splitMessage(text: string): { headers: Map<string, string>; body: string } {
    const split = /\r?\n\r?\n/.exec(text);
    if (!split) throw new Error("This .eml file needs mail headers followed by a blank line.");
    const headers = new Map<string, string>();
    for (const line of text
        .slice(0, split.index)
        .replace(/\r?\n[\t ]+/g, " ")
        .split(/\r?\n/)) {
        const match = /^([^:\s]+):\s*(.*)$/.exec(line);
        if (match) headers.set(match[1].toLowerCase(), match[2]);
    }
    return { headers, body: text.slice(split.index + split[0].length) };
}

function parameter(header: string, key: string): string | undefined {
    const match = new RegExp(`(?:^|;)\\s*${key}=(?:"([^"]*)"|([^;\\s]+))`, "i").exec(header);
    return match?.[1] ?? match?.[2];
}

function extractPlainText(
    headers: Map<string, string>,
    body: string,
    depth = 0
): { body: string; attachments: string[] } {
    if (depth > 8) throw new Error("This message has too many nested MIME parts.");
    const contentType = headers.get("content-type") ?? "text/plain";
    const disposition = headers.get("content-disposition") ?? "";
    const filename = parameter(disposition, "filename") ?? parameter(contentType, "name");
    if (/attachment/i.test(disposition) || filename) {
        return { body: "", attachments: [decodeMailHeader(filename || "Unnamed attachment")] };
    }
    if (/^multipart\//i.test(contentType)) {
        const boundary = parameter(contentType, "boundary");
        if (!boundary) throw new Error("The multipart message is missing its MIME boundary.");
        const marker = `--${boundary}`;
        const parts = body
            .split(marker)
            .slice(1)
            .filter((part) => !part.startsWith("--"));
        const extracted = parts.map((part) => {
            const split = splitMessage(part.replace(/^\r?\n/, "").replace(/\r?\n$/, ""));
            return extractPlainText(split.headers, split.body, depth + 1);
        });
        return {
            body: extracted
                .map((part) => part.body)
                .filter(Boolean)
                .join("\n\n"),
            attachments: extracted.flatMap((part) => part.attachments),
        };
    }
    if (!/^text\/plain(?:;|$)/i.test(contentType)) return { body: "", attachments: [] };
    const charset = parameter(contentType, "charset");
    const encoding = headers.get("content-transfer-encoding")?.toLowerCase();
    const decoded =
        encoding === "base64"
            ? decodeBytes(base64Bytes(body), charset)
            : encoding === "quoted-printable"
              ? quotedPrintable(body, charset)
              : body;
    return { body: decoded.replace(/\r\n/g, "\n").trimEnd(), attachments: [] };
}

export function parseEml(text: string): MailImport {
    if (new TextEncoder().encode(text).length > MaxImportBytes) throw new Error("Import messages smaller than 5 MB.");
    const { headers, body } = splitMessage(text);
    if (!headers.has("from") && !headers.has("subject")) throw new Error("This file has no recognizable mail headers.");
    const extracted = extractPlainText(headers, body);
    if (!extracted.body && /text\/html/i.test(headers.get("content-type") ?? "")) {
        throw new Error("This HTML-only message has no plain-text body. Export it as plain text to import it.");
    }
    if (!extracted.body && /^multipart\//i.test(headers.get("content-type") ?? "")) {
        throw new Error("This multipart message has no plain-text body. Export it as plain text to import it.");
    }
    const date = headers.get("date");
    return {
        subject: decodeMailHeader(headers.get("subject") || "(No subject)"),
        from: decodeMailHeader(headers.get("from") || "Unknown sender"),
        to: decodeMailHeader(headers.get("to") || ""),
        cc: decodeMailHeader(headers.get("cc") || ""),
        body: extracted.body,
        date: date && Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : new Date().toISOString(),
        folder: "inbox",
        unread: true,
        starred: false,
        messageId: headers.get("message-id"),
        inReplyTo: headers.get("in-reply-to"),
        attachments: extracted.attachments,
    };
}

export function parseMailArchive(text: string): MailImport[] {
    if (new TextEncoder().encode(text).length > MaxImportBytes) throw new Error("Import archives smaller than 5 MB.");
    const archive = JSON.parse(text);
    if (archive?.version !== 1 || !Array.isArray(archive.messages) || archive.messages.length > 2000) {
        throw new Error("Choose a KronOS mail archive (version 1, up to 2,000 messages).");
    }
    return archive.messages.map((message: unknown) => {
        if (!message || typeof message !== "object") throw new Error("The archive contains an invalid message.");
        const row = message as Record<string, unknown>;
        if (!["subject", "from", "to", "body"].every((key) => typeof row[key] === "string")) {
            throw new Error("Each message needs subject, from, to, and body text.");
        }
        const date =
            typeof row.date === "string" && Number.isFinite(Date.parse(row.date))
                ? new Date(row.date).toISOString()
                : new Date().toISOString();
        return {
            subject: row.subject as string,
            from: row.from as string,
            to: row.to as string,
            cc: typeof row.cc === "string" ? row.cc : "",
            body: row.body as string,
            date,
            folder: ["inbox", "drafts", "archive", "trash", "sent"].includes(row.folder as string)
                ? (row.folder as MailFolder)
                : "inbox",
            unread: row.unread === true,
            starred: row.starred === true,
            messageId: typeof row.messageId === "string" ? row.messageId : undefined,
            inReplyTo: typeof row.inReplyTo === "string" ? row.inReplyTo : undefined,
            attachments: Array.isArray(row.attachments)
                ? row.attachments.filter((name): name is string => typeof name === "string")
                : [],
        };
    });
}

export function makeMailDraft(reply?: MailMessage): MailImport {
    return {
        subject: reply ? (/^re:/i.test(reply.subject) ? reply.subject : `Re: ${reply.subject}`) : "",
        from: "",
        to: reply?.from ?? "",
        cc: "",
        body: reply
            ? `\n\nOn ${new Date(reply.date).toLocaleString()}, ${reply.from} wrote:\n${reply.body
                  .split("\n")
                  .map((line) => `> ${line}`)
                  .join("\n")}`
            : "",
        date: new Date().toISOString(),
        folder: "drafts",
        unread: false,
        starred: false,
        inReplyTo: reply?.messageId,
    };
}

export function exportEml(message: MailMessage): string {
    const cleanHeader = (value: string) => value.replace(/[\r\n]/g, " ");
    const headers = [
        `From: ${cleanHeader(message.from)}`,
        `To: ${cleanHeader(message.to)}`,
        ...(message.cc ? [`Cc: ${cleanHeader(message.cc)}`] : []),
        `Subject: ${cleanHeader(message.subject)}`,
        `Date: ${new Date(message.date).toUTCString()}`,
        ...(message.inReplyTo ? [`In-Reply-To: ${cleanHeader(message.inReplyTo)}`] : []),
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=utf-8",
        "Content-Transfer-Encoding: 8bit",
        ...(message.folder === "drafts" ? ["X-Unsent: 1"] : []),
    ];
    return `${headers.join("\r\n")}\r\n\r\n${message.body.replace(/\r?\n/g, "\r\n")}\r\n`;
}

export function filterMail(
    records: readonly MailMessage[],
    folder: MailFolder,
    query: string,
    unreadOnly: boolean
): MailMessage[] {
    const normalized = query.trim().toLocaleLowerCase();
    return records
        .filter(
            (message) =>
                message.folder === folder &&
                (!unreadOnly || message.unread) &&
                `${message.from} ${message.to} ${message.subject} ${message.body}`
                    .toLocaleLowerCase()
                    .includes(normalized)
        )
        .sort((left, right) => Date.parse(right.date) - Date.parse(left.date));
}
