// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { ListRow, SettingsContent, SettingsSection } from "@hermes/app/settings/primitives";
import { Mail, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { GoogleConnection } from "./google-workspace";
import { MailSignatureMaxLength, saveMailPreferences, useMailPreferences } from "./mail-preferences";

export function MailPreferencesSettings() {
    const saved = useMailPreferences();
    const [signature, setSignature] = useState(saved.signature);
    const [signatureEdited, setSignatureEdited] = useState(false);
    const [preview, setPreview] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    useEffect(() => {
        if (!signatureEdited) setSignature(saved.signature);
    }, [saved.signature, signatureEdited]);
    const saveSignature = () => {
        try {
            saveMailPreferences({ ...saved, signature });
            setSignatureEdited(false);
            setError("");
            setNotice("Signature saved. It will appear in new drafts and replies.");
        } catch (cause) {
            setError(
                cause instanceof Error ? cause.message : "Could not save your signature. Your changes are still here."
            );
            setNotice("");
        }
    };
    return (
        <SettingsContent>
            <style>{`.kronos-mail-preferences{--wb-edge:var(--ui-stroke-secondary,var(--border));--wb-danger:var(--color-destructive,#e9a3a3)}.kronos-mail-preferences .kw-google-connection{padding:14px 0;border:0;gap:10px}.kronos-mail-preferences .kw-google-connection strong{font-size:13px}.kronos-mail-preferences .mail-row-preview{display:flex;align-items:center;gap:12px;margin:4px 0 14px;padding:14px;border:1px solid var(--wb-edge);border-radius:8px;font-size:12px}.kronos-mail-preferences .mail-row-preview>span:first-child{width:6px;height:6px;border-radius:50%;background:var(--accent-color,#9fba9b)}.kronos-mail-preferences .mail-row-preview>div{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}.kronos-mail-preferences .mail-row-preview small,.kronos-mail-preferences .mail-row-preview>span:last-child{color:var(--ui-text-tertiary);font-size:11px}.kronos-mail-preferences textarea{resize:vertical;min-height:100px;line-height:1.6}.kronos-mail-preferences .mail-signature-preview{white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid var(--wb-edge);padding:14px;border-radius:6px;font-size:13px;line-height:1.6}.kronos-mail-preferences select,.kronos-mail-preferences button{cursor:pointer}.kronos-mail-preferences :is(button,select,textarea):focus-visible{outline:2px solid var(--accent-color,#9fba9b);outline-offset:2px}`}</style>
            <div className="kronos-mail-preferences">
                <p className="mb-6 text-sm text-muted-foreground">
                    Manage your inbox account, reading preferences and signature.
                </p>
                {error && (
                    <p role="alert" className="mb-4 text-sm text-destructive">
                        {error}
                    </p>
                )}
                {notice && (
                    <p role="status" className="mb-4 text-sm text-muted-foreground">
                        {notice}
                    </p>
                )}
                <SettingsSection title="Accounts" icon={Mail}>
                    <ListRow
                        title="Google account"
                        description="Connect Gmail to sync and send mail. The same Google connection is available to Calendar."
                        wide
                        below={<GoogleConnection />}
                    />
                </SettingsSection>
                <SettingsSection title="Display options" icon={Mail}>
                    <ListRow
                        title="Inbox row style"
                        description="Choose how much detail appears in your mail list. Changes apply immediately."
                        action={
                            <select
                                aria-label="Inbox row style"
                                className="desktop-input-chrome rounded-md border border-border bg-background px-3 py-2 text-sm"
                                value={saved.rowStyle}
                                onChange={(event) => {
                                    try {
                                        saveMailPreferences({
                                            ...saved,
                                            rowStyle: event.target.value === "classic" ? "classic" : "minimalist",
                                        });
                                        setError("");
                                        setNotice("Inbox row style saved.");
                                    } catch (cause) {
                                        setError(
                                            cause instanceof Error ? cause.message : "Could not save inbox row style."
                                        );
                                        setNotice("");
                                    }
                                }}
                            >
                                <option value="minimalist">Minimalist</option>
                                <option value="classic">Classic</option>
                            </select>
                        }
                    />
                    <div
                        className="mail-row-preview"
                        aria-label={`${saved.rowStyle === "classic" ? "Classic" : "Minimalist"} inbox row preview`}
                    >
                        <span />
                        <div>
                            <strong>Sender</strong>
                            <span>Subject line</span>
                            {saved.rowStyle === "classic" && (
                                <small>Message preview appears here in Classic view.</small>
                            )}
                        </div>
                        <span>Time</span>
                    </div>
                </SettingsSection>
                <SettingsSection title="Signature" icon={PenLine}>
                    <ListRow
                        title="Default signature"
                        description="Added to new outgoing drafts and replies. Existing drafts and their sending accounts stay unchanged. This preference saves on this desktop."
                        wide
                        below={
                            <div className="space-y-3">
                                <textarea
                                    aria-label="Default signature"
                                    className="desktop-input-chrome w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                                    placeholder="Write your signature…"
                                    rows={4}
                                    maxLength={MailSignatureMaxLength}
                                    value={signature}
                                    onChange={(event) => {
                                        setSignature(event.target.value);
                                        setSignatureEdited(true);
                                        setNotice("");
                                    }}
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        className="rounded-md border border-border px-3 py-2 text-sm hover:bg-muted"
                                        aria-expanded={preview}
                                        onClick={() => setPreview(!preview)}
                                    >
                                        {preview ? "Hide preview" : "Preview signature"}
                                    </button>
                                    <button
                                        type="button"
                                        className="bg-accent/80 text-primary rounded hover:bg-accent transition-colors cursor-pointer px-3 py-2 text-sm"
                                        disabled={!signatureEdited}
                                        onClick={saveSignature}
                                    >
                                        Save signature
                                    </button>
                                    <span className="text-xs text-muted-foreground">
                                        {signatureEdited ? "Unsaved changes" : "Saved"}
                                    </span>
                                </div>
                                {preview && (
                                    <div className="mail-signature-preview" aria-label="Signature preview">
                                        {signature || "Your signature is empty."}
                                    </div>
                                )}
                            </div>
                        }
                    />
                </SettingsSection>
            </div>
        </SettingsContent>
    );
}
