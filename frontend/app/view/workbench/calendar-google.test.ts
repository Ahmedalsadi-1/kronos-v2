import { beforeEach, expect, it, vi } from "vitest";
import { readGoogleCalendarEvents, readPreferredGoogleEvents } from "./calendar-google";
const { command } = vi.hoisted(() => ({ command: vi.fn() }));
vi.mock("./google-workspace", () => ({ googleWorkspace: command }));
beforeEach(() => {
    command.mockReset();
});
it("reads every Google page and deduplicates events before availability checks", async () => {
    command
        .mockResolvedValueOnce({ events: [{ id: "one", status: "confirmed" }], nextPageToken: "next" })
        .mockResolvedValueOnce({
            events: [{ id: "one", status: "confirmed" }, { id: "two", status: "cancelled" }, { id: "three" }],
        });
    expect((await readGoogleCalendarEvents("primary", "start", "end")).map((event) => event.id)).toEqual([
        "one",
        "three",
    ]);
    expect(command).toHaveBeenLastCalledWith({
        action: "events.list",
        calendarId: "primary",
        timeMin: "start",
        timeMax: "end",
        pageToken: "next",
    });
});
it("fails closed when pagination repeats instead of treating partial busy data as free", async () => {
    command.mockResolvedValue({ events: [], nextPageToken: "repeat" });
    await expect(readGoogleCalendarEvents("primary", "start", "end")).rejects.toThrow("repeated calendar page");
});

it("pins every availability page to the account selected when the read began", async () => {
    command.mockResolvedValueOnce({ events: [], nextPageToken: "next" }).mockResolvedValueOnce({ events: [] });
    await readGoogleCalendarEvents("primary", "start", "end", "selected@example.com");
    expect(command.mock.calls.map(([request]) => request.expectedEmail)).toEqual([
        "selected@example.com",
        "selected@example.com",
    ]);
});

it("checks independent busy flags on all selected calendars even when a busy calendar is hidden", async () => {
    command.mockImplementation(async (request) =>
        request.action === "calendar.list"
            ? {
                  calendars: [
                      { id: "primary-id", summary: "Personal", primary: true },
                      { id: "work", summary: "Work" },
                      { id: "holidays", summary: "Holidays" },
                  ],
              }
            : { events: [{ id: `event-${request.calendarId}`, status: "confirmed" }] }
    );
    const preferences = [
        { id: "primary-id", calendarId: "primary-id", busy: false, visible: true },
        { id: "work", calendarId: "work", busy: true, visible: false },
    ] as any;
    const busy = await readPreferredGoogleEvents("selected@example.com", "start", "end", preferences, "busy");
    expect(busy.map((event) => event.calendarId)).toEqual(["work"]);
    expect(command.mock.calls.every(([request]) => request.expectedEmail === "selected@example.com")).toBe(true);
    const visible = await readPreferredGoogleEvents("selected@example.com", "start", "end", preferences, "visible");
    expect(visible.map((event) => event.calendarId)).toEqual(["primary-id", "holidays"]);
});

it("fails closed instead of advertising free slots from a partial calendar catalog", async () => {
    command.mockResolvedValue({ calendars: [], nextPageToken: "more-calendars" });
    await expect(readPreferredGoogleEvents("selected@example.com", "start", "end", [], "busy")).rejects.toThrow(
        "too many calendars"
    );
    expect(command).toHaveBeenCalledOnce();
});
