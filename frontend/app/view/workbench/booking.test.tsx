// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BookingSection } from "./booking";
import { DefaultAvailability, type BookingAvailability, type BookingRecord } from "./booking-model";
import { calendarDay, shiftCalendarDay } from "./calendar-model";
import { getWorkCollectionStore, upsertWorkRecord } from "./workbench-store";
const { command } = vi.hoisted(() => ({ command: vi.fn() }));
vi.mock("./google-workspace", () => ({
    googleWorkspace: command,
    GoogleConnection: ({ onChange }) => {
        useEffect(() => {
            onChange?.({ configured: true, connected: true, email: "calendar@example.com" });
        }, [onChange]);
        return null;
    },
}));
let host: HTMLDivElement, root: ReturnType<typeof createRoot>, scope: string;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    scope = crypto.randomUUID();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    command.mockReset();
    command.mockResolvedValue({ events: [] });
    upsertWorkRecord<BookingAvailability>(
        "booking-pages",
        { ...DefaultAvailability, title: "Meet Ada", weekdays: [0, 1, 2, 3, 4, 5, 6], notice: 0 },
        scope
    );
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});
function button(name: string) {
    const found = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (item) => item.getAttribute("aria-label") === name || item.textContent?.trim() === name
    );
    if (!found) throw new Error(`Missing ${name}`);
    return found;
}
function change(label: string, value: string) {
    const element = host.querySelector<HTMLInputElement | HTMLSelectElement>(`[aria-label="${label}"]`);
    const prototype = element.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value);
    element.dispatchEvent(new Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
}
async function guest() {
    await act(async () => button("Guest preview").click());
    await act(async () => button(`Choose booking date ${shiftCalendarDay(calendarDay(), 1)}`).click());
    const slot = host.querySelector<HTMLButtonElement>('[aria-label="Available booking times"] button');
    await act(async () => slot.click());
    await act(async () => {
        change("Booking guest name", "Ada");
        change("Booking guest email", "ada@example.com");
    });
}
it("reserves a slot and shows a persisted local confirmation linked to its actual calendar event", async () => {
    await act(async () => root.render(<BookingSection scope={scope} />));
    await guest();
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(host.textContent).toContain("You’re booked");
    const bookings = getWorkCollectionStore<BookingRecord>("bookings", scope).snapshot().records;
    expect(bookings).toHaveLength(1);
    expect(bookings[0]).toMatchObject({ name: "Ada", status: "confirmed", target: "local" });
    expect(getWorkCollectionStore("calendar-events", scope).snapshot().records[0]).toMatchObject({
        id: `booking-${bookings[0].id}`,
        summary: "Meet Ada",
    });
    expect(command).not.toHaveBeenCalledWith(expect.objectContaining({ action: "events.save" }));
});
it("checks Google availability and keeps an uncertain reservation locked after a failed create", async () => {
    command.mockImplementation(async (request) => {
        if (request.action === "calendar.list") return { calendars: [] };
        if (request.action === "events.list") return { events: [] };
        if (request.action === "events.save") throw new Error("Connection closed");
        throw new Error("Unexpected request");
    });
    await act(async () => root.render(<BookingSection scope={scope} />));
    await act(async () => change("Booking destination", "google"));
    await guest();
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(getWorkCollectionStore<BookingRecord>("bookings", scope).snapshot().records[0].status).toBe("uncertain");
    expect(host.textContent).toContain("Check Google Calendar before trying again");
    expect(command.mock.calls.filter(([request]) => request.action === "events.save")).toHaveLength(1);
    expect(command.mock.calls.filter(([request]) => request.action === "events.list").length).toBeGreaterThanOrEqual(2);
    const pending = getWorkCollectionStore<BookingRecord>("bookings", scope).snapshot().records[0];
    expect(command).toHaveBeenCalledWith(expect.objectContaining({ action: "events.save", requestId: pending.id }));
});

it("rolls back a local pending reservation if its calendar write fails and allows retry", async () => {
    const calendar = getWorkCollectionStore("calendar-events", scope);
    const failedWrite = vi.spyOn(calendar, "upsert").mockImplementationOnce(() => {
        throw new Error("Calendar storage full");
    });
    await act(async () => root.render(<BookingSection scope={scope} />));
    await guest();
    const submit = () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await act(async () => {
        submit();
    });
    expect(host.textContent).toContain("Calendar storage full");
    expect(getWorkCollectionStore<BookingRecord>("bookings", scope).snapshot().records).toHaveLength(0);
    expect(calendar.snapshot().records).toHaveLength(0);
    failedWrite.mockRestore();
    await act(async () => {
        submit();
    });
    expect(getWorkCollectionStore<BookingRecord>("bookings", scope).snapshot().records[0].status).toBe("confirmed");
    expect(calendar.snapshot().records).toHaveLength(1);
    expect(host.textContent).toContain("You’re booked");
});

it("pins cancellation to the Google account that originally created the booking", async () => {
    const records = getWorkCollectionStore<BookingRecord>("bookings", scope);
    const record = records.upsert({
        availabilityId: "page",
        title: "Original-account booking",
        name: "Ada",
        email: "ada@example.com",
        start: new Date().toISOString(),
        end: new Date(Date.now() + 1800000).toISOString(),
        status: "confirmed",
        target: "google",
        googleId: "original-event",
        calendarId: "primary",
        googleAccount: "origin@example.com",
    });
    await act(async () => root.render(<BookingSection scope={scope} />));
    await act(async () => button("Bookings").click());
    await act(async () => button("Cancel booking").click());
    expect(command).toHaveBeenCalledWith({
        action: "events.delete",
        calendarId: "primary",
        id: "original-event",
        expectedEmail: "origin@example.com",
    });
    expect(records.snapshot().records.find((item) => item.id === record.id).status).toBe("cancelled");
});
