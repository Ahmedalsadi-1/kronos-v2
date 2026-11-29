// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendar } from "@/types/google-workspace";
import { useCallback } from "react";
import { getWorkCollectionStore, useWorkRecords } from "./workbench-store";
import type { WorkRecord } from "./workbench-types";

export type CalendarPreference = { visible: boolean; busy: boolean; color: string };
export type CalendarPreferenceRecord = WorkRecord & CalendarPreference & { calendarId: string };
export type CalendarDisplayPreferences = {
    showCountdown: boolean;
    reminderMinutes: number;
    defaultView: "Week" | "Day" | "Agenda";
};
type DisplayRecord = WorkRecord & CalendarDisplayPreferences;

export const DefaultCalendarDisplay: CalendarDisplayPreferences = {
    showCountdown: true,
    reminderMinutes: 10,
    defaultView: "Week",
};
export const CalendarColorChoices = [
    { label: "Theme accent", value: "theme" },
    { label: "Blue", value: "#2463c6" },
    { label: "Green", value: "#247b4a" },
    { label: "Purple", value: "#8954c6" },
    { label: "Orange", value: "#b76b16" },
    { label: "Red", value: "#c84949" },
] as const;

export function calendarAccountScope(email?: string) {
    return email?.trim().toLowerCase() || "local";
}

export function calendarPreferenceId(id: string, calendars: GoogleCalendar[] = []) {
    return id === "primary" ? calendars.find((calendar) => calendar.primary)?.id || "primary" : id;
}

export function calendarPreference(
    records: CalendarPreferenceRecord[],
    calendarId: string,
    calendars: GoogleCalendar[] = []
): CalendarPreference {
    const id = calendarPreferenceId(calendarId, calendars);
    const record =
        records.find((item) => item.calendarId === id || item.id === id) ||
        (calendars.find((calendar) => calendar.id === id)?.primary
            ? records.find((item) => item.calendarId === "primary")
            : undefined);
    return {
        visible: typeof record?.visible === "boolean" ? record.visible : true,
        busy:
            typeof record?.busy === "boolean"
                ? record.busy
                : id === "local" ||
                  id === "primary" ||
                  Boolean(calendars.find((calendar) => calendar.id === id)?.primary),
        color: record?.color === "theme" || /^#[\da-f]{6}$/i.test(record?.color || "") ? record.color : "theme",
    };
}

export function saveCalendarPreference(
    email: string,
    calendarId: string,
    patch: Partial<CalendarPreference>,
    calendars: GoogleCalendar[] = []
) {
    const id = calendarPreferenceId(calendarId, calendars);
    if (!id || id.length > 300) throw new Error("This calendar identifier cannot be saved in preferences.");
    if (patch.color != null && patch.color !== "theme" && !/^#[\da-f]{6}$/i.test(patch.color))
        throw new Error("Choose a valid calendar color.");
    const store = getWorkCollectionStore<CalendarPreferenceRecord>("calendar-preferences", calendarAccountScope(email));
    const current = calendarPreference(store.snapshot().records, id, calendars);
    return store.upsert({ id, calendarId: id, ...current, ...patch });
}

export function useCalendarPreferences(email?: string) {
    const { records, error } = useWorkRecords<CalendarPreferenceRecord>(
        "calendar-preferences",
        calendarAccountScope(email)
    );
    const get = useCallback(
        (id: string, calendars: GoogleCalendar[] = []) => calendarPreference(records, id, calendars),
        [records]
    );
    const set = useCallback(
        (id: string, patch: Partial<CalendarPreference>, calendars: GoogleCalendar[] = []) =>
            saveCalendarPreference(email, id, patch, calendars),
        [email]
    );
    return { records, error, get, set };
}

export function calendarDisplayPreferences(value: Partial<CalendarDisplayPreferences>): CalendarDisplayPreferences {
    return {
        showCountdown:
            typeof value?.showCountdown === "boolean" ? value.showCountdown : DefaultCalendarDisplay.showCountdown,
        reminderMinutes: [5, 10, 15, 30].includes(value?.reminderMinutes)
            ? value.reminderMinutes
            : DefaultCalendarDisplay.reminderMinutes,
        defaultView: ["Week", "Day", "Agenda"].includes(value?.defaultView)
            ? value.defaultView
            : DefaultCalendarDisplay.defaultView,
    };
}

export function useCalendarDisplayPreferences() {
    const { records, upsert, error } = useWorkRecords<DisplayRecord>("calendar-display-preferences", "global");
    const value = calendarDisplayPreferences(records.find((record) => record.id === "display"));
    const set = (patch: Partial<CalendarDisplayPreferences>) => upsert({ id: "display", ...value, ...patch });
    return { value, set, error };
}

export function visibleGoogleCalendars(calendars: GoogleCalendar[], preferences: CalendarPreferenceRecord[]) {
    return calendars.filter((calendar) => calendarPreference(preferences, calendar.id, calendars).visible);
}

export function busyGoogleCalendars(calendars: GoogleCalendar[], preferences: CalendarPreferenceRecord[]) {
    const available = calendars.length ? calendars : [{ id: "primary", summary: "Primary", primary: true }];
    return available.filter((calendar) => calendarPreference(preferences, calendar.id, available).busy);
}
