// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CalendarSection } from "./calendar";
import { calendarDay, type CalendarEntry } from "./calendar-model";
import { getWorkCollectionStore } from "./workbench-store";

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
    command.mockImplementation(async (request) =>
        request.action === "calendar.list" ? { calendars: [] } : { events: [] }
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
it("creates, edits, and deletes the canonical persisted local event", async () => {
    await act(async () => root.render(<CalendarSection scope={scope} />));
    await act(async () => button("New event").click());
    await act(async () => change("Event title", "Planning session"));
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    const store = getWorkCollectionStore<CalendarEntry>("calendar-events", scope);
    expect(store.snapshot().records).toHaveLength(1);
    const id = store.snapshot().records[0].id;
    await act(async () => change("Event title", "Planning revised"));
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(store.snapshot().records[0]).toMatchObject({ id, summary: "Planning revised" });
    await act(async () => button("Delete").click());
    await act(async () => button("Confirm delete event").click());
    expect(store.snapshot().records).toHaveLength(0);
});
it("loads Google events and sends edits to Google rather than a local lookalike", async () => {
    const start = new Date(`${calendarDay()}T09:00:00`).toISOString(),
        end = new Date(`${calendarDay()}T09:30:00`).toISOString();
    const event = { id: "google-event", summary: "Remote meeting", start, end, allDay: false };
    command.mockImplementation(async (request) => {
        if (request.action === "calendar.list") return { calendars: [] };
        if (request.action === "events.list") return { events: [event] };
        if (request.action === "events.save") return { ...event, summary: request.summary };
        throw new Error("Unexpected request");
    });
    await act(async () => root.render(<CalendarSection scope={scope} />));
    await act(async () => change("Calendar source", "primary"));
    await act(async () => button("Remote meeting9:00 AM").click());
    await act(async () => change("Event title", "Remote revised"));
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(command).toHaveBeenCalledWith(
        expect.objectContaining({
            action: "events.save",
            calendarId: "primary",
            id: "google-event",
            expectedEmail: "calendar@example.com",
            summary: "Remote revised",
        })
    );
    expect(getWorkCollectionStore("calendar-events", scope).snapshot().records).toHaveLength(0);
});

it("reuses the create request identity when Google committed an event before a timeout", async () => {
    const committed = new Map<string, any>();
    let first = true;
    command.mockImplementation(async (request) => {
        if (request.action === "calendar.list") return { calendars: [] };
        if (request.action === "events.list") return { events: [] };
        if (request.action === "events.save") {
            expect(request.id).toBeUndefined();
            expect(request.expectedEmail).toBe("calendar@example.com");
            expect(request.requestId).toMatch(/^[a-f0-9-]{36}$/);
            const id = request.requestId.replaceAll("-", "");
            if (!committed.has(id)) committed.set(id, { ...request, id });
            if (first) {
                first = false;
                throw new Error("Response timed out after creation");
            }
            return committed.get(id);
        }
        throw new Error("Unexpected request");
    });
    await act(async () => root.render(<CalendarSection scope={scope} />));
    await act(async () => change("Calendar source", "primary"));
    await act(async () => button("New event").click());
    await act(async () => change("Event title", "One remote event"));
    const submit = () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await act(async () => {
        submit();
    });
    expect(host.textContent).toContain("Response timed out");
    await act(async () => {
        submit();
    });
    const requests = command.mock.calls
        .map(([request]) => request)
        .filter((request) => request.action === "events.save");
    expect(requests).toHaveLength(2);
    expect(requests[0].requestId).toBe(requests[1].requestId);
    expect(committed.size).toBe(1);
    expect(host.textContent).toContain("One remote event");
});
