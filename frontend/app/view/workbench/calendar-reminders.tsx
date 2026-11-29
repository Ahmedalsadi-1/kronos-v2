// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { GoogleCalendarEvent, GoogleWorkspaceStatus } from "@/types/google-workspace";
import { deliverWorkspaceNotification } from "@hermes/lib/workspace-notifications";
import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import { $notificationDeliveryPrefs } from "@hermes/store/notification-delivery";
import { useStore } from "@nanostores/react";
import { useEffect, useRef, useState } from "react";
import { readPreferredGoogleEvents, type AccountCalendarEvent } from "./calendar-google";
import { calendarDay, type CalendarEntry } from "./calendar-model";
import { useCalendarDisplayPreferences, useCalendarPreferences } from "./calendar-preferences";
import { googleWorkspace } from "./google-workspace";
import { requestWorkbench } from "./workbench-sections";
import { useWorkRecords } from "./workbench-store";

export function calendarReminderDue(event: GoogleCalendarEvent, now: number, armedAt: number, leadMinutes: number) {
    if (event.allDay || event.status === "cancelled") return false;
    const start = Date.parse(event.start),
        trigger = start - leadMinutes * 60000;
    return Number.isFinite(start) && start > now && trigger > armedAt && trigger <= now && now - trigger < 120000;
}

export async function calendarReminderId(key: string) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
    return `calendar:${Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("")}`;
}

export function CalendarReminderMonitor({ scope = "default" }: { scope?: string }) {
    const display = useCalendarDisplayPreferences();
    const notificationPrefs = useStore($notificationDeliveryPrefs);
    const nativePrefs = useStore($nativeNotifyPrefs);
    const enabled = nativePrefs.enabled && notificationPrefs.workspace.calendar;
    const local = useWorkRecords<CalendarEntry>("calendar-events", scope);
    const [account, setAccount] = useState<GoogleWorkspaceStatus>({ configured: false, connected: false });
    const [remote, setRemote] = useState<AccountCalendarEvent[]>([]);
    const preferences = useCalendarPreferences(account.email);
    const localPreferences = useCalendarPreferences();
    const armedAt = useRef(Date.now()),
        lastTick = useRef(Date.now()),
        generation = useRef(0);
    const attempted = useRef(new Set<string>());
    useEffect(() => {
        if (!enabled) return;
        let current = true;
        let revision = 0;
        const refresh = () => {
            const request = ++revision;
            void googleWorkspace({ action: "status" }).then(
                (status) => {
                    if (current && request === revision) setAccount(status);
                },
                () => {
                    if (current && request === revision) setAccount({ configured: false, connected: false });
                }
            );
        };
        refresh();
        const stop = getApi()?.onGoogleWorkspaceChanged?.((status) => {
            revision++;
            if (current) setAccount(status);
        });
        return () => {
            current = false;
            revision++;
            stop?.();
        };
    }, [enabled]);
    useEffect(() => {
        let current = true;
        let request = 0;
        setRemote([]);
        if (!enabled || !account.connected || !account.email) return;
        const refresh = () => {
            const revision = ++request,
                now = Date.now();
            void readPreferredGoogleEvents(
                account.email,
                new Date(now).toISOString(),
                new Date(now + 2 * 86400000).toISOString(),
                preferences.records,
                "visible"
            ).then(
                (events) => {
                    if (current && revision === request) setRemote(events);
                },
                () => {
                    if (current && revision === request) setRemote([]);
                }
            );
        };
        refresh();
        const timer = setInterval(refresh, 60000);
        return () => {
            current = false;
            request++;
            clearInterval(timer);
        };
    }, [enabled, account.connected, account.email, preferences.records]);
    useEffect(() => {
        armedAt.current = Date.now();
        lastTick.current = Date.now();
        attempted.current.clear();
        generation.current++;
    }, [scope, account.email, enabled, display.value.reminderMinutes, preferences.records, localPreferences.records]);
    useEffect(() => {
        if (!enabled) return;
        const events: (GoogleCalendarEvent & { calendarId?: string })[] = [
            ...(localPreferences.get("local").visible ? local.records : []),
            ...remote,
        ];
        const tick = () => {
            const now = Date.now();
            if (now - lastTick.current > 120000) armedAt.current = now;
            lastTick.current = now;
            for (const event of events) {
                if (!calendarReminderDue(event, now, armedAt.current, display.value.reminderMinutes)) continue;
                const calendarId = event.calendarId || "local";
                const owner = event.calendarId ? account.email : `local:${scope}`;
                const key = [owner, calendarId, event.id, event.start, display.value.reminderMinutes].join("\n");
                if (attempted.current.has(key)) continue;
                attempted.current.add(key);
                const revision = generation.current;
                void calendarReminderId(key)
                    .then((id) => {
                        if (revision !== generation.current) return;
                        const recordId = event.calendarId
                            ? `gcal:${encodeURIComponent(calendarId)}:${encodeURIComponent(event.id)}:${calendarDay(new Date(event.start))}`
                            : event.id;
                        return deliverWorkspaceNotification({
                            kind: "calendar",
                            id,
                            title: `Meeting in ${Math.max(1, Math.ceil((Date.parse(event.start) - now) / 60000))} minutes`,
                            body: event.summary,
                            onOpen: () => requestWorkbench({ section: "calendar", recordId, presentation: "widget" }),
                        });
                    })
                    .catch(() => {});
            }
        };
        tick();
        const timer = setInterval(tick, 1000);
        return () => {
            clearInterval(timer);
        };
    }, [scope, local.records, remote, account.email, enabled, display.value.reminderMinutes, localPreferences.records]);
    useEffect(
        () => () => {
            generation.current++;
        },
        []
    );
    return null;
}
