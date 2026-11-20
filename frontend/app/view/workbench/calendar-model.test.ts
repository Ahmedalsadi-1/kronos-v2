import { describe, expect, it } from "vitest";
import {
    calendarGridPosition,
    calendarIcs,
    calendarValues,
    calendarWeek,
    calendarZonedMidnight,
    eventOnCalendarDay,
    normalizeCalendarValues,
    shiftCalendarDay,
} from "./calendar-model";

describe("calendar event model", () => {
    it("resolves all-day calendar boundaries in their actual IANA zone across DST", () => {
        expect(new Date(calendarZonedMidnight("2026-03-08", "America/New_York")).toISOString()).toBe(
            "2026-03-08T05:00:00.000Z"
        );
        expect(new Date(calendarZonedMidnight("2026-03-09", "America/New_York")).toISOString()).toBe(
            "2026-03-09T04:00:00.000Z"
        );
    });
    it("preserves civil dates and exclusive all-day ends", () => {
        const event = { id: "all-day", summary: "Away", start: "2026-11-23", end: "2026-11-25", allDay: true };
        expect(eventOnCalendarDay(event, "2026-11-22")).toBe(false);
        expect(eventOnCalendarDay(event, "2026-11-23")).toBe(true);
        expect(eventOnCalendarDay(event, "2026-11-24")).toBe(true);
        expect(eventOnCalendarDay(event, "2026-11-25")).toBe(false);
        expect(normalizeCalendarValues(calendarValues(event))).toMatchObject({
            start: "2026-11-23",
            end: "2026-11-25",
            allDay: true,
        });
        expect(() => normalizeCalendarValues({ ...calendarValues(event), end: "2026-11-22" })).toThrow("end");
    });
    it("includes timed events across midnight and excludes cancelled events", () => {
        const start = new Date("2026-11-23T23:00:00").toISOString(),
            end = new Date("2026-11-24T01:00:00").toISOString();
        const event = { id: "late", summary: "Late", start, end, allDay: false };
        expect(eventOnCalendarDay(event, "2026-11-23")).toBe(true);
        expect(eventOnCalendarDay(event, "2026-11-24")).toBe(true);
        expect(eventOnCalendarDay({ ...event, status: "cancelled" }, "2026-11-24")).toBe(false);
        expect(calendarGridPosition(event, "2026-11-24")).toEqual({ top: "0px", height: "61px" });
    });
    it("exports escaped RFC5545 event text instead of injected calendar fields", () => {
        const ics = calendarIcs({
            id: "real-id",
            summary: "Review, plan; ship\nATTENDEE:bad",
            start: "2026-11-23",
            end: "2026-11-24",
            allDay: true,
        });
        expect(ics).toContain("DTSTART;VALUE=DATE:20261123\r\nDTEND;VALUE=DATE:20261124");
        expect(ics).toContain("SUMMARY:Review\\, plan\\; ship\\nATTENDEE:bad");
        expect(ics).not.toContain("\r\nATTENDEE:");
        expect(calendarWeek("2026-11-23")).toHaveLength(7);
        expect(shiftCalendarDay("2026-12-31", 1)).toBe("2027-01-01");
    });
});
