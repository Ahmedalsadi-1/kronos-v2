// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendarEvent } from "@/types/google-workspace";
import { calendarDay, CalendarTimeZone, calendarZonedMidnight, shiftCalendarDay } from "./calendar-model";
import type { WorkRecord } from "./workbench-types";

export type BookingAvailability = WorkRecord & {
    title: string;
    description: string;
    duration: number;
    startTime: string;
    endTime: string;
    weekdays: number[];
    buffer: number;
    notice: number;
    timeZone: string;
};
export type BookingRecord = WorkRecord & {
    availabilityId: string;
    title: string;
    name: string;
    email: string;
    start: string;
    end: string;
    status: "pending" | "confirmed" | "uncertain" | "cancelled";
    target: "local" | "google";
    googleId?: string;
    googleAccount?: string;
    calendarId?: string;
};
export const DefaultAvailability = {
    title: "",
    description: "",
    duration: 30,
    startTime: "09:00",
    endTime: "17:00",
    weekdays: [1, 2, 3, 4, 5],
    buffer: 15,
    notice: 4,
    timeZone: CalendarTimeZone,
};
export function normalizeAvailability(input: typeof DefaultAvailability) {
    if (!input.title.trim()) throw new Error("Name this booking page.");
    if (!Number.isInteger(input.duration) || input.duration < 5 || input.duration > 240)
        throw new Error("Choose a duration from 5 to 240 minutes.");
    if (
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.endTime) ||
        input.startTime >= input.endTime
    )
        throw new Error("Choose working hours with an end after the start.");
    if (!input.weekdays.length || input.weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6))
        throw new Error("Choose at least one working day.");
    if (
        !Number.isFinite(input.buffer) ||
        input.buffer < 0 ||
        input.buffer > 240 ||
        !Number.isFinite(input.notice) ||
        input.notice < 0 ||
        input.notice > 720
    )
        throw new Error("Choose valid buffer and notice periods.");
    return {
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        weekdays: [...new Set(input.weekdays)],
        timeZone: CalendarTimeZone,
    };
}
export function eventBusyRange(
    event: Pick<GoogleCalendarEvent, "start" | "end" | "allDay" | "status" | "timeZone">
): [number, number] | undefined {
    if (event.status === "cancelled") return;
    let start: number, end: number;
    try {
        start = event.allDay
            ? calendarZonedMidnight(event.start.slice(0, 10), event.timeZone)
            : Date.parse(event.start);
        end = event.allDay ? calendarZonedMidnight(event.end.slice(0, 10), event.timeZone) : Date.parse(event.end);
    } catch {
        return [-Infinity, Infinity];
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return [-Infinity, Infinity];
    return [start, end];
}
export function bookingSlots(
    settings: Pick<BookingAvailability, keyof typeof DefaultAvailability>,
    day: string,
    busy: Pick<GoogleCalendarEvent, "start" | "end" | "allDay" | "status" | "timeZone">[],
    reservations: BookingRecord[],
    now = Date.now()
) {
    const date = new Date(`${day}T12:00:00`);
    if (
        !Number.isFinite(date.valueOf()) ||
        !settings.weekdays.includes(date.getDay()) ||
        settings.timeZone !== CalendarTimeZone
    )
        return [];
    const opening = new Date(`${day}T${settings.startTime}:00`).valueOf(),
        closing = new Date(`${day}T${settings.endTime}:00`).valueOf();
    const buffer = settings.buffer * 60000,
        duration = settings.duration * 60000;
    const ranges = [
        ...busy.map(eventBusyRange),
        ...reservations
            .filter((item) => item.status !== "cancelled")
            .map((item) => [Date.parse(item.start), Date.parse(item.end)] as [number, number]),
    ].filter(Boolean);
    const slots: { start: string; end: string }[] = [];
    for (let start = opening; start + duration <= closing; start += duration) {
        const end = start + duration;
        if (
            start < now + settings.notice * 3600000 ||
            ranges.some(([from, to]) => start < to + buffer && end > from - buffer)
        )
            continue;
        slots.push({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
    }
    return slots;
}
export function bookingDays(start = calendarDay()) {
    return Array.from({ length: 21 }, (_, index) => shiftCalendarDay(start, index));
}
export function validateBookingGuest(name: string, email: string) {
    if (!name.trim() || name.length > 300) throw new Error("Enter your name.");
    if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new Error("Enter a valid email address.");
    return { name: name.trim(), email: email.trim() };
}
