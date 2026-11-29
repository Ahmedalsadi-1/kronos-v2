// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { persistString, storedString } from "@hermes/lib/storage";
import { atom } from "nanostores";

export type WorkspaceNotificationKind = "mail" | "calendar" | "mentions";
export type NotificationDeliveryPrefs = {
    volume: number;
    quietHours: { enabled: boolean; start: string; end: string };
    workspace: Record<WorkspaceNotificationKind, boolean>;
};

const StorageKey = "kronos.notifications.delivery.v1";
const DefaultPrefs: NotificationDeliveryPrefs = {
    volume: 100,
    quietHours: { enabled: false, start: "22:00", end: "07:00" },
    workspace: { mail: true, calendar: true, mentions: true },
};

function validTime(value: unknown): value is string {
    return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function resolveNotificationDeliveryPrefs(value: unknown): NotificationDeliveryPrefs {
    const input = value && typeof value === "object" ? (value as Partial<NotificationDeliveryPrefs>) : {};
    const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
    return {
        volume:
            typeof input.volume === "number" && Number.isFinite(input.volume)
                ? Math.round(Math.max(0, Math.min(100, input.volume)))
                : DefaultPrefs.volume,
        quietHours: {
            enabled: bool(input.quietHours?.enabled, DefaultPrefs.quietHours.enabled),
            start: validTime(input.quietHours?.start) ? input.quietHours.start : DefaultPrefs.quietHours.start,
            end: validTime(input.quietHours?.end) ? input.quietHours.end : DefaultPrefs.quietHours.end,
        },
        workspace: {
            mail: bool(input.workspace?.mail, true),
            calendar: bool(input.workspace?.calendar, true),
            mentions: bool(input.workspace?.mentions, true),
        },
    };
}

export function readNotificationDeliveryPrefs(): NotificationDeliveryPrefs {
    try {
        return resolveNotificationDeliveryPrefs(JSON.parse(storedString(StorageKey) || "null"));
    } catch {
        return resolveNotificationDeliveryPrefs(null);
    }
}

export const $notificationDeliveryPrefs = atom<NotificationDeliveryPrefs>(readNotificationDeliveryPrefs());

function save(next: NotificationDeliveryPrefs) {
    const valid = resolveNotificationDeliveryPrefs(next);
    persistString(StorageKey, JSON.stringify(valid));
    $notificationDeliveryPrefs.set(valid);
}

export function setNotificationVolume(volume: number) {
    save({ ...$notificationDeliveryPrefs.get(), volume });
}

export function setQuietHours(quietHours: Partial<NotificationDeliveryPrefs["quietHours"]>) {
    const current = $notificationDeliveryPrefs.get();
    save({ ...current, quietHours: { ...current.quietHours, ...quietHours } });
}

export function setWorkspaceNotificationEnabled(kind: WorkspaceNotificationKind, enabled: boolean) {
    const current = $notificationDeliveryPrefs.get();
    save({ ...current, workspace: { ...current.workspace, [kind]: enabled } });
}

export function isWithinQuietHours(prefs = $notificationDeliveryPrefs.get(), now = new Date()): boolean {
    if (!prefs.quietHours.enabled) return false;
    const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
    const current = now.getHours() * 60 + now.getMinutes();
    const start = minutes(prefs.quietHours.start);
    const end = minutes(prefs.quietHours.end);
    return start === end || (start < end ? current >= start && current < end : current >= start || current < end);
}

export function notificationSoundLevel(options: { preview?: boolean; now?: Date } = {}): number {
    const prefs = $notificationDeliveryPrefs.get();
    if (!options.preview && isWithinQuietHours(prefs, options.now)) return 0;
    return prefs.volume / 100;
}

if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
        if (event.key === StorageKey || event.key == null)
            $notificationDeliveryPrefs.set(readNotificationDeliveryPrefs());
    });
}
