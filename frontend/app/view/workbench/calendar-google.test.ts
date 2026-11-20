import { beforeEach, expect, it, vi } from "vitest";
import { readGoogleCalendarEvents } from "./calendar-google";
const { command } = vi.hoisted(() => ({ command: vi.fn() }));
vi.mock("./google-workspace", () => ({ googleWorkspace: command }));
beforeEach(() => command.mockReset());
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
