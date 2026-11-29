// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { Button } from "@hermes/components/ui/button";
import type { DesktopGoogleAccountBridge } from "@hermes/global";
import { useEffect, useRef, useState } from "react";

type GoogleWorkspaceStatus = Awaited<ReturnType<DesktopGoogleAccountBridge["status"]>>;

type GoogleAccountAction = "connect" | "disconnect" | "verify" | "status";
export const GoogleAccountConnectorIds = new Set(["gmail", "google-calendar"]);

function googleConnectionError(cause: unknown, fallback: string): string {
    return cause instanceof Error
        ? cause.message.replace(/^Error invoking remote method 'google-workspace': (?:Error: )?/, "")
        : fallback;
}

export function useGoogleAccountConnection() {
    const bridge = window.hermesDesktop?.googleAccount;
    const [status, setStatus] = useState<GoogleWorkspaceStatus>(null);
    const [busy, setBusy] = useState<GoogleAccountAction>(null);
    const [error, setError] = useState("");
    const [verified, setVerified] = useState("");
    const alive = useRef(false);
    const lifecycle = useRef(0);
    const active = useRef(false);
    const revision = useRef(0);

    useEffect(() => {
        alive.current = true;
        lifecycle.current++;
        setStatus(null);
        setError("");
        setVerified("");
        if (!bridge)
            return () => {
                alive.current = false;
                lifecycle.current++;
            };
        const request = ++revision.current;
        void bridge.status().then(
            (value) => {
                if (alive.current && request === revision.current) setStatus(value);
            },
            (cause) => {
                if (alive.current && request === revision.current)
                    setError(googleConnectionError(cause, "Could not load Google connection."));
            }
        );
        const stop = bridge.onChanged((value) => {
            if (!alive.current) return;
            revision.current++;
            setError("");
            setStatus(value);
            setVerified("");
        });
        return () => {
            alive.current = false;
            lifecycle.current++;
            revision.current++;
            stop();
        };
    }, [bridge]);

    const run = async (action: GoogleAccountAction) => {
        if (!bridge || active.current) return;
        active.current = true;
        const current = lifecycle.current;
        const actionRevision = ++revision.current;
        setBusy(action);
        setError("");
        setVerified("");
        const email = status?.email;
        try {
            if (action === "verify") {
                if (!email) throw new Error("Connect your Google account first.");
                await bridge.verify(email);
                if (alive.current && current === lifecycle.current && actionRevision === revision.current)
                    setVerified(`Google Calendar responded successfully for ${email}.`);
            } else {
                if (action === "disconnect" && !email)
                    throw new Error("Refresh your Google connection before disconnecting.");
                const value = action === "disconnect" ? await bridge.disconnect(email) : await bridge[action]();
                if (alive.current && current === lifecycle.current && actionRevision === revision.current)
                    setStatus(value);
            }
        } catch (cause) {
            if (alive.current && current === lifecycle.current) {
                setError(googleConnectionError(cause, "Google connection failed. Try again."));
                // Failed authorization can clear a previous grant; reload the real account state.
                const request = ++revision.current;
                void bridge
                    .status()
                    .then((value) => {
                        if (alive.current && current === lifecycle.current && request === revision.current)
                            setStatus(value);
                    })
                    .catch(() => {});
            }
        } finally {
            active.current = false;
            if (alive.current && current === lifecycle.current) setBusy(null);
        }
    };

    return { available: bridge != null, status, busy, error, verified, run };
}

export function GoogleAccountConnection({
    connection,
    compact = false,
}: {
    connection: ReturnType<typeof useGoogleAccountConnection>;
    compact?: boolean;
}) {
    const { available, status, busy, error, verified, run } = connection;
    return (
        <section
            aria-label="Google account connection"
            className={compact ? "space-y-3" : "mb-5 space-y-3 rounded-md border border-border p-4"}
        >
            <div>
                {!compact && <h3 className="text-sm font-medium">Google · Gmail and Calendar</h3>}
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {status?.connected
                        ? `Connected as ${status.email}`
                        : "Connect your Google account through your system browser."}
                </p>
            </div>
            {!available ? (
                <p className="text-sm text-muted-foreground">
                    Open Settings → Connections in the KronOS desktop app to sign in. This browser preview cannot access
                    your desktop account.
                </p>
            ) : (
                <>
                    <p className="text-xs leading-5 text-muted-foreground">
                        Gmail and Calendar share this connection with the Mail and Calendar apps. Google will request
                        permission to read and modify Gmail, manage Calendar events, and view your calendar list.
                    </p>
                    <p className="text-xs leading-5 text-muted-foreground">
                        Uses the Google sign-in already configured for KronOS onboarding. No API keys or client files
                        are needed.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {status?.connected ? (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="cursor-pointer"
                                    disabled={busy != null}
                                    onClick={() => void run("connect")}
                                >
                                    Reconnect Google
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="cursor-pointer"
                                    disabled={busy != null}
                                    onClick={() => void run("verify")}
                                >
                                    Test Google connection
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="cursor-pointer"
                                    disabled={busy != null}
                                    onClick={() => void run("disconnect")}
                                >
                                    Disconnect Google
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    className="cursor-pointer"
                                    disabled={busy != null || status == null}
                                    onClick={() => void run("connect")}
                                >
                                    Connect Google
                                </Button>
                            </>
                        )}
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="cursor-pointer"
                            disabled={busy != null}
                            onClick={() => void run("status")}
                        >
                            Refresh Google status
                        </Button>
                    </div>
                    {status == null && !error && (
                        <p role="status" className="text-xs text-muted-foreground">
                            Checking Google connection…
                        </p>
                    )}
                    {busy && (
                        <p role="status" className="text-xs text-muted-foreground">
                            {busy === "connect"
                                ? "Finish Google sign-in in your browser…"
                                : busy === "verify"
                                  ? "Testing Google Calendar access…"
                                  : "Updating Google connection…"}
                        </p>
                    )}
                    {verified && (
                        <p role="status" className="text-xs">
                            {verified}
                        </p>
                    )}
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                </>
            )}
        </section>
    );
}
