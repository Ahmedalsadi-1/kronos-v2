// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
    busyGoogleCalendars,
    calendarDisplayPreferences,
    calendarPreference,
    saveCalendarPreference,
    visibleGoogleCalendars,
    type CalendarPreferenceRecord,
} from "./calendar-preferences";
import { getWorkCollectionStore } from "./workbench-store";

const Calendars = [
    { id: "owner@example.com", summary: "Personal", primary: true },
    { id: "work-calendar", summary: "Work" },
];
describe("Calendar preferences", () => {
    it("persists visibility/color/availability per account and canonical calendar identity", () => {
        const first = `first-${crypto.randomUUID()}@example.com`,
            second = `second-${crypto.randomUUID()}@example.com`;
        saveCalendarPreference(first, "primary", { visible: false, color: "#2463c6" }, Calendars);
        saveCalendarPreference(first, "work-calendar", { busy: true }, Calendars);
        const store = getWorkCollectionStore<CalendarPreferenceRecord>("calendar-preferences", first);
        store.reload();
        expect(calendarPreference(store.snapshot().records, "primary", Calendars)).toEqual({
            visible: false,
            busy: true,
            color: "#2463c6",
        });
        expect(visibleGoogleCalendars(Calendars, store.snapshot().records).map((item) => item.id)).toEqual([
            "work-calendar",
        ]);
        expect(busyGoogleCalendars(Calendars, store.snapshot().records).map((item) => item.id)).toEqual([
            "owner@example.com",
            "work-calendar",
        ]);
        expect(getWorkCollectionStore("calendar-preferences", second).snapshot().records).toEqual([]);
    });
    it("uses the primary calendar by default for booking and rejects invalid colors", () => {
        expect(busyGoogleCalendars(Calendars, []).map((item) => item.id)).toEqual(["owner@example.com"]);
        expect(calendarPreference([], "local").busy).toBe(true);
        expect(() => saveCalendarPreference("owner@example.com", "work-calendar", { color: "url(evil)" })).toThrow(
            "valid calendar color"
        );
        expect(calendarDisplayPreferences({ defaultView: "broken" as any, reminderMinutes: -1 })).toEqual({
            showCountdown: true,
            defaultView: "Week",
            reminderMinutes: 10,
        });
    });
});
