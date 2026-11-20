import { describe, expect, it } from "vitest";
import {
    bookingSlots,
    DefaultAvailability,
    normalizeAvailability,
    validateBookingGuest,
    type BookingRecord,
} from "./booking-model";

describe("booking availability", () => {
    const day = "2026-11-23";
    const now = new Date("2026-11-22T00:00:00").valueOf();
    const settings = {
        ...DefaultAvailability,
        title: "Planning",
        startTime: "09:00",
        endTime: "11:00",
        buffer: 15,
        notice: 0,
    };
    it("removes busy times with buffers and pending reservations before offering slots", () => {
        const events = [
            {
                start: new Date(`${day}T09:30:00`).toISOString(),
                end: new Date(`${day}T10:00:00`).toISOString(),
                allDay: false,
            },
        ];
        const slots = bookingSlots(settings, day, events, [], now);
        expect(slots.map((item) => new Date(item.start).getHours() + ":" + new Date(item.start).getMinutes())).toEqual([
            "10:30",
        ]);
        const held = {
            id: "reservation",
            start: slots[0].start,
            end: slots[0].end,
            status: "pending",
        } as BookingRecord;
        expect(bookingSlots(settings, day, events, [held], now)).toEqual([]);
        expect(bookingSlots(settings, day, events, [{ ...held, status: "cancelled" }], now)).toHaveLength(1);
    });
    it("blocks all-day events, minimum notice, non-working days and mismatched host zones", () => {
        expect(bookingSlots(settings, day, [{ start: day, end: "2026-11-24", allDay: true }], [], now)).toEqual([]);
        expect(bookingSlots({ ...settings, notice: 48 }, day, [], [], now)).toEqual([]);
        expect(bookingSlots(settings, "2026-11-22", [], [], now)).toEqual([]);
        expect(bookingSlots({ ...settings, timeZone: "not-this-device" }, day, [], [], now)).toEqual([]);
    });
    it("validates saved hours and guest identity", () => {
        expect(normalizeAvailability(settings).title).toBe("Planning");
        expect(() => normalizeAvailability({ ...settings, endTime: "08:00" })).toThrow("working hours");
        expect(() => normalizeAvailability({ ...settings, duration: 0 })).toThrow("duration");
        expect(() => validateBookingGuest("Guest", "bad")).toThrow("email");
        expect(validateBookingGuest(" Ada ", "ada@example.com")).toEqual({ name: "Ada", email: "ada@example.com" });
    });
});
