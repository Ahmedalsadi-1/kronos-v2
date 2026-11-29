// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendarEvent } from "@/types/google-workspace";
import { busyGoogleCalendars, visibleGoogleCalendars, type CalendarPreferenceRecord } from "./calendar-preferences";
import { googleWorkspace } from "./google-workspace";

export type AccountCalendarEvent = GoogleCalendarEvent & { calendarId: string; calendarName: string };

export async function readPreferredGoogleEvents(
    expectedEmail: string,
    timeMin: string,
    timeMax: string,
    preferences: CalendarPreferenceRecord[],
    purpose: "visible" | "busy"
): Promise<AccountCalendarEvent[]> {
    if (!expectedEmail) throw new Error("Connect a Google account before reading calendars.");
    const result = await googleWorkspace({ action: "calendar.list", expectedEmail });
    if (result.nextPageToken)
        throw new Error(
            "This account has too many calendars to check completely. Choose a smaller account calendar set before using availability."
        );
    const calendars =
        purpose === "busy"
            ? busyGoogleCalendars(result.calendars, preferences)
            : visibleGoogleCalendars(result.calendars, preferences);
    const entries = await Promise.all(
        calendars.map(async (calendar) =>
            (await readGoogleCalendarEvents(calendar.id, timeMin, timeMax, expectedEmail)).map((event) => ({
                ...event,
                calendarId: calendar.id,
                calendarName: calendar.summary,
            }))
        )
    );
    return entries.flat();
}

export async function readGoogleCalendarEvents(
    calendarId: string,
    timeMin: string,
    timeMax: string,
    expectedEmail?: string
): Promise<GoogleCalendarEvent[]> {
    const events = new Map<string, GoogleCalendarEvent>();
    const tokens = new Set<string>();
    let pageToken: string;
    for (let page = 0; page < 25; page++) {
        const result = await googleWorkspace({
            action: "events.list",
            calendarId,
            timeMin,
            timeMax,
            pageToken,
            ...(expectedEmail ? { expectedEmail } : {}),
        });
        for (const event of result.events) if (event.status !== "cancelled") events.set(event.id, event);
        if (!result.nextPageToken) return [...events.values()];
        if (tokens.has(result.nextPageToken))
            throw new Error("Google returned a repeated calendar page. Refresh before making changes.");
        tokens.add(result.nextPageToken);
        pageToken = result.nextPageToken;
    }
    throw new Error("This calendar range has too many events. Choose a smaller range.");
}
