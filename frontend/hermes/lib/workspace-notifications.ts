// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { playCompletionSound } from "@hermes/lib/completion-sound";
import { readJson, writeJson } from "@hermes/lib/storage";
import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import { $notificationDeliveryPrefs, type WorkspaceNotificationKind } from "@hermes/store/notification-delivery";
import { notify } from "@hermes/store/notifications";

export type WorkspaceNotificationInput = {
    kind: WorkspaceNotificationKind;
    id: string;
    title: string;
    body?: string;
    onOpen?: () => void;
};

const LedgerKey = "kronos.notifications.delivered.v1";
const RetentionMs = 7 * 24 * 60 * 60 * 1000;
const InFlight = new Set<string>();

function ledger(now: number): Record<string, number> {
    const saved = readJson<unknown>(LedgerKey);
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
        Object.entries(saved)
            .filter(([, at]) => typeof at === "number" && at <= now && now - at < RetentionMs)
            .sort((a, b) => Number(b[1]) - Number(a[1]))
            .slice(0, 500)
    ) as Record<string, number>;
}

async function claim(key: string): Promise<boolean> {
    const api = (window as unknown as { api?: Pick<ElectronApi, "claimNotificationCue"> }).api;
    if (api?.claimNotificationCue) return api.claimNotificationCue(key);
    if (window.hermesDesktop?.claimAmbientCue) return window.hermesDesktop.claimAmbientCue(key);
    return true;
}

async function showNative(input: WorkspaceNotificationInput): Promise<void> {
    if (typeof Notification !== "undefined" && Notification.permission !== "granted") return;
    if (window.hermesDesktop?.notify) {
        await window.hermesDesktop.notify({
            kind: `workspace:${input.kind}`,
            tag: input.id,
            title: input.title,
            body: input.body,
            silent: true,
        });
        return;
    }
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const notification = new Notification(input.title, {
        body: input.body,
        tag: `${input.kind}:${input.id}`,
        silent: true,
    });
    notification.onclick = () => {
        window.focus();
        input.onOpen?.();
        notification.close();
    };
}

export async function deliverWorkspaceNotification(input: WorkspaceNotificationInput): Promise<boolean> {
    if (!$nativeNotifyPrefs.get().enabled || !$notificationDeliveryPrefs.get().workspace[input.kind]) return false;
    if (!input.id || input.id.length > 1500 || !input.title.trim()) return false;
    const key = `${input.kind}:${input.id}`;
    if (InFlight.has(key) || Object.prototype.hasOwnProperty.call(ledger(Date.now()), key)) return false;
    InFlight.add(key);
    try {
        if (!(await claim(`workspace-notification:${key}`))) return false;
        if (!$nativeNotifyPrefs.get().enabled || !$notificationDeliveryPrefs.get().workspace[input.kind]) return false;
        const now = Date.now();
        const delivered = ledger(now);
        if (Object.prototype.hasOwnProperty.call(delivered, key)) return false;
        notify({
            id: `workspace:${key}`,
            kind: "info",
            title: input.title,
            message: input.body || input.title,
            ...(input.onOpen ? { action: { label: "Open", onClick: input.onOpen } } : {}),
        });
        try {
            await showNative(input);
        } catch {
            /* In-app delivery remains available when the operating system rejects a banner. */
        }
        delivered[key] = now;
        writeJson(
            LedgerKey,
            Object.fromEntries(
                Object.entries(delivered)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 500)
            )
        );
        if ($nativeNotifyPrefs.get().enabled && $notificationDeliveryPrefs.get().workspace[input.kind]) {
            playCompletionSound(`workspace-notification:${key}`);
        }
        return true;
    } catch {
        return false;
    } finally {
        InFlight.delete(key);
    }
}
