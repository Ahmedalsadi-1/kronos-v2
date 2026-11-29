// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { useSyncExternalStore } from "react";
import { makeMailDraft, type MailMessage } from "./mail-model";

export const MailPreferencesStorageKey = "kronos:mail-preferences:v1";
const ChangeEvent = "kronos:mail-preferences-changed";
export const MailSignatureMaxLength = 8000;
export type MailPreferences = { rowStyle: "minimalist" | "classic"; signature: string };

export function normalizeMailPreferences(value?: unknown): MailPreferences {
    const input = value && typeof value === "object" ? (value as Partial<MailPreferences>) : {};
    return {
        rowStyle: input.rowStyle === "classic" ? "classic" : "minimalist",
        signature:
            typeof input.signature === "string"
                ? input.signature.replace(/\r\n?/g, "\n").slice(0, MailSignatureMaxLength)
                : "",
    };
}

export function readMailPreferences(value: string): MailPreferences {
    try {
        return normalizeMailPreferences(JSON.parse(value));
    } catch {
        return normalizeMailPreferences();
    }
}

function snapshot(): string {
    try {
        return window.localStorage.getItem(MailPreferencesStorageKey) ?? "";
    } catch {
        return "";
    }
}

function subscribe(listener: () => void): () => void {
    const storage = (event: StorageEvent) => {
        if (event.key === MailPreferencesStorageKey || event.key == null) listener();
    };
    window.addEventListener(ChangeEvent, listener);
    window.addEventListener("storage", storage);
    return () => {
        window.removeEventListener(ChangeEvent, listener);
        window.removeEventListener("storage", storage);
    };
}

export function useMailPreferences(): MailPreferences {
    return readMailPreferences(useSyncExternalStore(subscribe, snapshot, () => ""));
}

export function saveMailPreferences(value: MailPreferences): void {
    if (value.signature.length > MailSignatureMaxLength) {
        throw new Error(`Keep the signature under ${MailSignatureMaxLength.toLocaleString()} characters.`);
    }
    window.localStorage.setItem(MailPreferencesStorageKey, JSON.stringify(normalizeMailPreferences(value)));
    window.dispatchEvent(new Event(ChangeEvent));
}

export function makePreferredMailDraft(preferences: MailPreferences, reply?: MailMessage) {
    const draft = makeMailDraft(reply);
    const signature = preferences.signature.trim();
    if (!signature) return draft;
    // Insert once at creation: preference/account changes must never rewrite an existing draft.
    return { ...draft, body: `\n\n-- \n${signature}${reply ? draft.body : ""}` };
}

export function mailDraftAccountMatches(draft: MailMessage, connectedEmail?: string): boolean {
    return (
        !draft.googleAccount ||
        Boolean(connectedEmail && draft.googleAccount.toLowerCase() === connectedEmail.toLowerCase())
    );
}
