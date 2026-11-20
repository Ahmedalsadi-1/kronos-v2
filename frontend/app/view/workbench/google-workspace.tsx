// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { GoogleWorkspaceCommand, GoogleWorkspaceResult, GoogleWorkspaceStatus } from "@/types/google-workspace";
import { useEffect, useRef, useState } from "react";

const GoogleConnectionChanged = "kronos:google-workspace-changed";
let expectedGoogleEmail: string;

function rememberGoogleStatus(status: GoogleWorkspaceStatus) {
    expectedGoogleEmail = status.connected ? status.email : undefined;
}

export async function googleWorkspace<C extends GoogleWorkspaceCommand>(command: C): Promise<GoogleWorkspaceResult<C>> {
    const api = getApi();
    if (!api?.googleWorkspace) throw new Error("Google connections require the KronOS desktop app.");
    const authenticated = !["status", "configure", "connect", "disconnect"].includes(command.action);
    const expectedEmail = ("expectedEmail" in command ? command.expectedEmail : undefined) || expectedGoogleEmail;
    if (["mail.send", "mail.modify", "events.save", "events.delete"].includes(command.action) && !expectedEmail)
        throw new Error("Refresh your Google connection before making changes.");
    const bound = authenticated || command.action === "disconnect" ? { ...command, expectedEmail } : command;
    const result = await api.googleWorkspace(bound as C);
    if (["configure", "connect", "disconnect"].includes(command.action))
        window.dispatchEvent(new Event(GoogleConnectionChanged));
    return result;
}

export function GoogleConnection({
    onChange,
    compact,
}: {
    onChange?: (status: GoogleWorkspaceStatus) => void;
    compact?: boolean;
}) {
    const [status, setStatus] = useState<GoogleWorkspaceStatus>();
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const changed = useRef(onChange);
    changed.current = onChange;
    const alive = useRef(false);
    const apply = (value: GoogleWorkspaceStatus) => {
        if (!alive.current) return;
        rememberGoogleStatus(value);
        setStatus(value);
        changed.current?.(value);
    };
    useEffect(() => {
        alive.current = true;
        let generation = 0;
        const refresh = () => {
            const current = ++generation;
            void googleWorkspace({ action: "status" }).then(
                (value) => {
                    if (alive.current && current === generation) {
                        apply(value);
                        setError("");
                    }
                },
                (cause) => {
                    if (alive.current && current === generation) {
                        setError(String(cause.message || cause));
                        changed.current?.({ configured: false, connected: false });
                    }
                }
            );
        };
        refresh();
        const stop = getApi()?.onGoogleWorkspaceChanged?.((value) => {
            generation++;
            apply(value);
            setError("");
        });
        window.addEventListener(GoogleConnectionChanged, refresh);
        return () => {
            alive.current = false;
            generation++;
            stop?.();
            window.removeEventListener(GoogleConnectionChanged, refresh);
        };
    }, []);
    const act = async (action: "configure" | "connect" | "disconnect") => {
        if (busy) return;
        setBusy(action);
        setError("");
        try {
            apply(
                await googleWorkspace({ action, ...(action === "disconnect" ? { expectedEmail: status?.email } : {}) })
            );
        } catch (cause) {
            if (alive.current) setError(cause instanceof Error ? cause.message : "Google connection failed.");
        } finally {
            if (alive.current) setBusy("");
        }
    };
    return (
        <section
            aria-label="Google account connection"
            className="kw-google-connection"
            data-compact={compact || undefined}
        >
            <style>{`.kw-google-connection{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:9px 12px;border-bottom:1px solid var(--wb-edge);font-size:12px}.kw-google-connection strong{font-size:12px;font-weight:550}.kw-google-connection small{opacity:.65}.kw-google-connection button{cursor:pointer;color:inherit;background:transparent;border:1px solid var(--wb-edge);border-radius:4px;padding:4px 8px}.kw-google-connection button:disabled{opacity:.5}.kw-google-connection [role=alert]{width:100%;color:var(--wb-danger);margin:0}.kw-google-connection[data-compact] small{display:none}`}</style>
            <strong>{status?.connected ? status.email || "Google connected" : "Google Gmail + Calendar"}</strong>
            {!compact && (
                <small>
                    {status?.connected ? "Account sync enabled" : "Local data stays separate from your Google account"}
                </small>
            )}
            {status?.connected ? (
                <button type="button" disabled={Boolean(busy)} onClick={() => void act("disconnect")}>
                    Disconnect
                </button>
            ) : (
                <>
                    <button type="button" disabled={Boolean(busy)} onClick={() => void act("configure")}>
                        {status?.configured ? "Change OAuth client" : "Import OAuth client"}
                    </button>
                    <button
                        type="button"
                        disabled={Boolean(busy) || !status?.configured}
                        onClick={() => void act("connect")}
                    >
                        Connect Google
                    </button>
                </>
            )}
            {busy && (
                <span role="status">
                    {busy === "connect" ? "Finish Google sign-in in your browser…" : "Updating connection…"}
                </span>
            )}
            {error && <p role="alert">{error}</p>}
        </section>
    );
}
