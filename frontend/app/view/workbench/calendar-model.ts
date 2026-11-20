// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendarEvent } from "@/types/google-workspace";
import type { WorkRecord } from "./workbench-types";

export type CalendarEntry = WorkRecord & GoogleCalendarEvent;
export type CalendarValues = {
    summary: string;
    start: string;
    end: string;
    allDay: boolean;
    description: string;
    location: string;
};
export const CalendarTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export function calendarDay(date = new Date()): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function shiftCalendarDay(day: string, amount: number): string {
    const date = new Date(`${day}T12:00:00`);
    date.setDate(date.getDate() + amount);
    return calendarDay(date);
}
export function calendarWeek(day: string): string[] {
    const date = new Date(`${day}T12:00:00`);
    return Array.from({ length: 7 }, (_, index) => shiftCalendarDay(day, index - date.getDay()));
}
export function calendarInput(iso: string): string {
    const date = new Date(iso);
    if (!Number.isFinite(date.valueOf())) return "";
    return `${calendarDay(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
export function calendarZonedMidnight(day: string, timeZone = CalendarTimeZone): number {
    const [year, month, date] = day.split("-").map(Number);
    const target = Date.UTC(year, month - 1, date);
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    });
    let instant = target;
    for (let pass = 0; pass < 4; pass++) {
        const parts = Object.fromEntries(
            formatter.formatToParts(new Date(instant)).map((part) => [part.type, part.value])
        );
        const represented = Date.UTC(
            Number(parts.year),
            Number(parts.month) - 1,
            Number(parts.day),
            Number(parts.hour),
            Number(parts.minute),
            Number(parts.second)
        );
        const next = target - (represented - instant);
        if (next === instant) return instant;
        instant = next;
    }
    return instant;
}
export function calendarValues(event?: GoogleCalendarEvent, day = calendarDay()): CalendarValues {
    return {
        summary: event?.summary || "",
        start: event ? (event.allDay ? event.start.slice(0, 10) : calendarInput(event.start)) : `${day}T09:00`,
        end: event ? (event.allDay ? event.end.slice(0, 10) : calendarInput(event.end)) : `${day}T09:30`,
        allDay: !!event?.allDay,
        description: event?.description || "",
        location: event?.location || "",
    };
}
export function normalizeCalendarValues(values: CalendarValues) {
    if (!values.summary.trim()) throw new Error("Enter an event title.");
    if (!values.start || !values.end) throw new Error("Choose a start and end time.");
    const start = values.allDay ? values.start.slice(0, 10) : new Date(values.start).toISOString();
    const end = values.allDay ? values.end.slice(0, 10) : new Date(values.end).toISOString();
    if (!Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end)) || end <= start)
        throw new Error("The end must be after the start.");
    if (
        values.allDay &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(start) ||
            new Date(start).toISOString().slice(0, 10) !== start ||
            new Date(end).toISOString().slice(0, 10) !== end)
    )
        throw new Error("Choose valid event dates.");
    return {
        summary: values.summary.trim(),
        start,
        end,
        allDay: values.allDay,
        description: values.description,
        location: values.location,
        timeZone: CalendarTimeZone,
    };
}
export function eventOnCalendarDay(event: GoogleCalendarEvent, day: string): boolean {
    if (event.status === "cancelled") return false;
    if (event.allDay) return event.start.slice(0, 10) <= day && event.end.slice(0, 10) > day;
    return (
        Date.parse(event.start) < new Date(`${shiftCalendarDay(day, 1)}T00:00:00`).valueOf() &&
        Date.parse(event.end) > new Date(`${day}T00:00:00`).valueOf()
    );
}
export function calendarGridPosition(event: GoogleCalendarEvent, day: string) {
    const start = new Date(event.start),
        end = new Date(event.end);
    const startMinutes = calendarDay(start) < day ? 0 : start.getHours() * 60 + start.getMinutes();
    const endMinutes =
        end.valueOf() >= new Date(`${shiftCalendarDay(day, 1)}T00:00:00`).valueOf()
            ? 1440
            : Math.max(startMinutes + 15, end.getHours() * 60 + end.getMinutes());
    return {
        top: `${(startMinutes / 60) * 64}px`,
        height: `${Math.max(24, ((endMinutes - startMinutes) / 60) * 64 - 3)}px`,
    };
}
export function calendarIcs(
    event: Pick<GoogleCalendarEvent, "id" | "summary" | "start" | "end" | "allDay" | "description" | "location">
) {
    const escape = (value: string) =>
        value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const stamp = (value: string) =>
        new Date(value)
            .toISOString()
            .replace(/[-:]/g, "")
            .replace(/\.\d{3}Z$/, "Z");
    return [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//KronOS//Calendar//EN",
        "BEGIN:VEVENT",
        `UID:${escape(event.id)}@kronos`,
        `DTSTAMP:${stamp(new Date().toISOString())}`,
        event.allDay ? `DTSTART;VALUE=DATE:${event.start.replace(/-/g, "")}` : `DTSTART:${stamp(event.start)}`,
        event.allDay ? `DTEND;VALUE=DATE:${event.end.replace(/-/g, "")}` : `DTEND:${stamp(event.end)}`,
        `SUMMARY:${escape(event.summary)}`,
        `DESCRIPTION:${escape(event.description || "")}`,
        `LOCATION:${escape(event.location || "")}`,
        "END:VEVENT",
        "END:VCALENDAR",
        "",
    ].join("\r\n");
}
export function downloadCalendarIcs(event: Parameters<typeof calendarIcs>[0]) {
    const url = URL.createObjectURL(new Blob([calendarIcs(event)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "meeting.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
