// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendarEvent } from "@/types/google-workspace";
import { googleWorkspace } from "./google-workspace";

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
