// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import { TripoCredentialsChangedEvent } from "@/util/tripo-settings";
import { ListRow, SettingsContent, SettingsSection } from "@hermes/app/settings/primitives";
import { Box } from "lucide-react";
import { useEffect, useState } from "react";

export function TripoSettings() {
    const [status, setStatus] = useState<Awaited<ReturnType<ElectronApi["tripoSettings"]>>>(null);
    const [key, setKey] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        void Promise.resolve()
            .then(() => getApi().tripoSettings({ operation: "status" }))
            .then((next) => {
                if (active) setStatus(next);
            })
            .catch((e) => {
                if (active) setError(e.message);
            });
        return () => {
            active = false;
        };
    }, []);
    async function update(operation: "save" | "remove") {
        setBusy(true);
        setError("");
        setMessage("");
        try {
            setStatus(await getApi().tripoSettings({ operation, ...(operation === "save" ? { key } : {}) }));
            window.dispatchEvent(new Event(TripoCredentialsChangedEvent));
            setKey("");
            setMessage(
                operation === "save" ? "Tripo API key saved. You can generate in Blend now." : "Saved API key removed."
            );
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }
    return (
        <SettingsContent>
            <SettingsSection title="Tripo" icon={Box}>
                <ListRow
                    title="3D model generation"
                    description="Generate a model from a description, then edit it in the same Blend project on your canvas or in the media panel."
                    action={
                        <span className="text-xs text-muted-foreground">
                            {status?.configured ? "Key configured" : "Not connected"}
                        </span>
                    }
                />
                <form
                    className="mt-6 flex max-w-xl flex-col gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void update("save");
                    }}
                >
                    <label htmlFor="tripo-api-key" className="text-sm font-medium">
                        Tripo API key
                    </label>
                    <input
                        id="tripo-api-key"
                        aria-label="Tripo API key"
                        type="password"
                        autoComplete="off"
                        spellCheck={false}
                        value={key}
                        maxLength={4096}
                        placeholder={status?.saved ? "Enter a replacement API key" : "Enter your Tripo API key"}
                        onChange={(event) => setKey(event.target.value)}
                        className="rounded border border-border bg-background px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    />
                    <p className="text-xs leading-5 text-muted-foreground">
                        Encrypted using your operating system’s secure storage. Your key stays in the desktop host.
                        Generation uses your Tripo credits.
                    </p>
                    {status?.environment && (
                        <p className="text-xs text-muted-foreground">
                            A host environment key is also available. A saved key takes priority.
                        </p>
                    )}
                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={busy || !status?.encryptionAvailable || key.trim().length < 8}
                            className="cursor-pointer rounded bg-accent/80 px-3 py-2 text-sm text-primary transition-colors hover:bg-accent disabled:opacity-50"
                        >
                            {busy ? "Saving…" : "Save API key"}
                        </button>
                        {status?.saved && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void update("remove")}
                                className="cursor-pointer rounded px-3 py-2 text-sm hover:bg-accent/10"
                            >
                                Remove saved key
                            </button>
                        )}
                    </div>
                    {status && !status.encryptionAvailable && (
                        <p role="alert" className="text-sm text-destructive">
                            Unlock OS secure storage to save your key.
                        </p>
                    )}
                    {message && (
                        <p role="status" className="text-sm text-muted-foreground">
                            {message}
                        </p>
                    )}
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                </form>
            </SettingsSection>
        </SettingsContent>
    );
}
