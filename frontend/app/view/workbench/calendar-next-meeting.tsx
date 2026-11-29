// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendarEvent, GoogleWorkspaceStatus } from "@/types/google-workspace";
import { useEffect, useState } from "react";
import { readPreferredGoogleEvents, type AccountCalendarEvent } from "./calendar-google";
import type { CalendarEntry } from "./calendar-model";
import { useCalendarPreferences } from "./calendar-preferences";

export function nextCalendarMeeting(events: GoogleCalendarEvent[], now: number) {
    return events
        .filter((event) => !event.allDay && event.status !== "cancelled" && Date.parse(event.end) > now)
        .sort((left, right) => Date.parse(left.start) - Date.parse(right.start))[0];
}

export function calendarCountdown(event: GoogleCalendarEvent, now: number) {
    const ongoing = Date.parse(event.start) <= now;
    const seconds = Math.max(0, Math.ceil(((ongoing ? Date.parse(event.end) : Date.parse(event.start)) - now) / 1000));
    const hours = Math.floor(seconds / 3600),
        minutes = Math.floor((seconds % 3600) / 60),
        remainder = seconds % 60;
    return `${ongoing ? "Ends in" : "Starts in"} ${hours ? `${hours}h ` : ""}${minutes}m ${remainder}s`;
}

export function CalendarNextMeeting({
    account,
    localEvents,
    onOpen,
}: {
    account: GoogleWorkspaceStatus;
    localEvents: CalendarEntry[];
    onOpen: (event: GoogleCalendarEvent & { calendarId?: string }) => void;
}) {
    const preferences = useCalendarPreferences(account.email);
    const localPreferences = useCalendarPreferences();
    const [remote, setRemote] = useState<AccountCalendarEvent[]>([]);
    const [now, setNow] = useState(Date.now);
    const [error, setError] = useState("");
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    useEffect(() => {
        let current = true;
        let request = 0;
        setRemote([]);
        setError("");
        if (!account.connected || !account.email) return;
        const refresh = () => {
            const revision = ++request;
            const started = Date.now();
            void readPreferredGoogleEvents(
                account.email,
                new Date(started).toISOString(),
                new Date(started + 7 * 86400000).toISOString(),
                preferences.records,
                "visible"
            ).then(
                (events) => {
                    if (current && revision === request) {
                        setRemote(events);
                        setError("");
                    }
                },
                () => {
                    if (current && revision === request) {
                        setRemote([]);
                        setError("Upcoming Google meetings could not refresh.");
                    }
                }
            );
        };
        refresh();
        const timer = setInterval(refresh, 60000);
        return () => {
            current = false;
            clearInterval(timer);
        };
    }, [account.connected, account.email, preferences.records]);
    const meeting = nextCalendarMeeting(
        [...(localPreferences.get("local").visible ? localEvents : []), ...remote],
        now
    );
    return (
        <section className="kw-calendar-next" aria-label="Next meeting">
            {meeting ? (
                <button type="button" onClick={() => onOpen(meeting)}>
                    <span>Next meeting</span>
                    <strong>{meeting.summary}</strong>
                    <time dateTime={meeting.start}>{calendarCountdown(meeting, now)}</time>
                </button>
            ) : (
                <p>{error || "No upcoming timed meetings."}</p>
            )}
        </section>
    );
}
