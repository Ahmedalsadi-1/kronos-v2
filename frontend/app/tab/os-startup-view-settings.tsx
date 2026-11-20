// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { RpcApi } from "@/app/store/wshclientapi";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { getSettingsKeyAtom } from "@/store/global";
import { useAtomValue } from "jotai";
import { useState } from "react";
import { normalizeStartupView } from "./os-startup-view";

export function StartupViewSettings() {
    const value = useAtomValue(getSettingsKeyAtom("app:startupview"));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    async function save(next: string) {
        setSaving(true);
        setError("");
        try {
            await RpcApi.SetConfigCommand(TabRpcClient, { "app:startupview": normalizeStartupView(next) });
        } catch {
            setError("Could not save the startup view. Please try again.");
        } finally {
            setSaving(false);
        }
    }
    return (
        <section className="space-y-2 border-b border-(--ui-stroke-secondary) py-4">
            <div className="flex items-center justify-between gap-6">
                <div>
                    <label htmlFor="kronos-startup-view" className="text-sm font-medium">
                        Open app to
                    </label>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Choose what appears when KronOS opens or refreshes. Your workspace stays saved.
                    </p>
                </div>
                <select
                    id="kronos-startup-view"
                    className="desktop-input-chrome cursor-pointer rounded-md px-3 py-2 text-sm"
                    value={normalizeStartupView(value)}
                    disabled={saving}
                    onChange={(event) => void save(event.target.value)}
                >
                    <option value="chat">Full-screen chat</option>
                    <option value="new-tab">New tab</option>
                    <option value="canvas">Canvas</option>
                </select>
            </div>
            {saving && (
                <p role="status" className="text-xs text-muted-foreground">
                    Saving…
                </p>
            )}
            {error && (
                <p role="alert" className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </section>
    );
}
