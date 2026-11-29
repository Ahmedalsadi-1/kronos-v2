// @vitest-environment jsdom
import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import { $notificationDeliveryPrefs } from "@hermes/store/notification-delivery";
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CalendarSection } from "./calendar";
import type { CalendarEntry } from "./calendar-model";
import { CalendarNextMeeting } from "./calendar-next-meeting";
import { CalendarReminderMonitor, calendarReminderDue } from "./calendar-reminders";
import { CalendarSettings } from "./calendar-settings";
import { getWorkCollectionStore } from "./workbench-store";

const { command, deliver } = vi.hoisted(() => ({ command: vi.fn(), deliver: vi.fn(async (_input: any) => true) }));
vi.mock("./google-workspace", () => ({
    googleWorkspace: command,
    GoogleConnection: ({ onChange }) => {
        useEffect(() => {
            onChange?.({ configured: true, connected: true, email: "calendar@example.com" });
        }, [onChange]);
        return null;
    },
}));
vi.mock("@/store/global", () => ({ getApi: () => ({ onGoogleWorkspaceChanged: () => () => {} }) }));
vi.mock("@hermes/lib/workspace-notifications", () => ({ deliverWorkspaceNotification: deliver }));
vi.mock("@hermes/store/native-notifications", async () => {
    const { atom } = await import("nanostores");
    return { $nativeNotifyPrefs: atom({ enabled: true, kinds: {} }) };
});
vi.mock("@hermes/store/notification-delivery", async () => {
    const { atom } = await import("nanostores");
    const prefs = atom({ workspace: { calendar: true, mail: true, mentions: true } });
    return {
        $notificationDeliveryPrefs: prefs,
        setWorkspaceNotificationEnabled: (kind, enabled) =>
            prefs.set({ ...prefs.get(), workspace: { ...prefs.get().workspace, [kind]: enabled } }),
    };
});

let host: HTMLDivElement, root: ReturnType<typeof createRoot>, scope: string;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    scope = crypto.randomUUID();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    for (const account of ["local", "calendar@example.com"]) {
        const store = getWorkCollectionStore("calendar-preferences", account);
        for (const record of store.snapshot().records) store.remove(record.id);
    }
    const display = getWorkCollectionStore("calendar-display-preferences", "global");
    for (const record of display.snapshot().records) display.remove(record.id);
    $nativeNotifyPrefs.set({ enabled: true, kinds: {} } as any);
    $notificationDeliveryPrefs.set({ workspace: { calendar: true, mail: true, mentions: true } } as any);
    command.mockReset();
    deliver.mockClear();
    command.mockImplementation(async (request) =>
        request.action === "status"
            ? { configured: false, connected: false }
            : request.action === "calendar.list"
              ? {
                    calendars: [
                        { id: "calendar@example.com", summary: "Personal", primary: true },
                        { id: "work-calendar", summary: "Work" },
                    ],
                }
              : { events: [] }
    );
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

function input(label: string) {
    const element = host.querySelector<HTMLInputElement | HTMLSelectElement>(`[aria-label="${label}"]`);
    if (!element) throw new Error(`Missing ${label}`);
    return element;
}
function select(label: string, value: string) {
    const element = input(label);
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(element, value);
    element.dispatchEvent(new Event("change", { bubbles: true }));
}
function event(start: number, title = "Planning session"): Partial<CalendarEntry> {
    return {
        summary: title,
        start: new Date(start).toISOString(),
        end: new Date(start + 1800000).toISOString(),
        allDay: false,
        description: "",
        location: "",
    };
}

it("applies persisted calendar visibility, selected colors and display settings to the live Calendar", async () => {
    const records = getWorkCollectionStore<CalendarEntry>("calendar-events", scope);
    records.upsert(event(Date.now() + 1200000));
    await act(async () =>
        root.render(
            <>
                <CalendarSettings />
                <CalendarSection scope={scope} />
            </>
        )
    );
    const calendar = () => host.querySelector('[aria-label="Calendar workspace"]');
    expect(calendar().querySelector('[aria-label="Next meeting"]').textContent).toContain("Planning session");
    await act(async () => select("Calendar view", "Agenda"));
    await act(async () => select("Color for Local calendar", "#2463c6"));
    expect(
        (calendar().querySelector(".kw-calendar-agenda button") as HTMLElement).style.getPropertyValue(
            "--calendar-event-color"
        )
    ).toBe("#2463c6");
    await act(async () => (input("Show Local calendar") as HTMLInputElement).click());
    expect(calendar().querySelector(".kw-calendar-agenda button")).toBeNull();
    expect(calendar().textContent).toContain("This calendar is hidden");
    await act(async () => (input("Show next meeting countdown") as HTMLInputElement).click());
    expect(calendar().querySelector('[aria-label="Next meeting"]')).toBeNull();
    await act(async () => select("Default calendar view", "Day"));
    expect(input("Calendar view").value).toBe("Day");
    await act(async () => (input("Use Work for availability") as HTMLInputElement).click());
    expect(
        getWorkCollectionStore("calendar-preferences", "calendar@example.com")
            .snapshot()
            .records.find((record) => record.id === "work-calendar").busy
    ).toBe(true);
    expect(command.mock.calls.every(([request]) => !["events.save", "events.delete"].includes(request.action))).toBe(
        true
    );
});

it("uses the same Calendar reminder preference as Notifications settings", async () => {
    await act(async () => root.render(<CalendarSettings />));
    await act(async () => (input("Calendar meeting reminders") as HTMLInputElement).click());
    expect($notificationDeliveryPrefs.get().workspace.calendar).toBe(false);
    await act(async () =>
        $notificationDeliveryPrefs.set({
            ...$notificationDeliveryPrefs.get(),
            workspace: { ...$notificationDeliveryPrefs.get().workspace, calendar: true },
        })
    );
    expect((input("Calendar meeting reminders") as HTMLInputElement).checked).toBe(true);
});

it("renders a real next-meeting countdown that advances each second and ignores all-day events", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T10:00:00Z"));
    const upcoming = event(Date.now() + 1200000) as CalendarEntry;
    upcoming.id = "meeting";
    await act(async () =>
        root.render(
            <CalendarNextMeeting
                account={{ configured: false, connected: false }}
                localEvents={[{ ...upcoming, id: "all-day", allDay: true }, upcoming]}
                onOpen={() => {}}
            />
        )
    );
    expect(host.textContent).toContain("Starts in 20m 0s");
    await act(async () => vi.advanceTimersByTime(1000));
    expect(host.textContent).toContain("Starts in 19m 59s");
});

it("arms future reminders once and skips initial or historical reminder times", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T10:00:00Z"));
    vi.stubGlobal("crypto", { randomUUID: () => "fixed", subtle: { digest: async () => new Uint8Array(32).buffer } });
    getWorkCollectionStore("calendar-display-preferences", "global").upsert({ id: "display", reminderMinutes: 5 });
    const events = getWorkCollectionStore<CalendarEntry>("calendar-events", scope);
    events.upsert({ id: "already-due", ...event(Date.now() + 299000, "Past reminder") });
    events.upsert({ id: "future", ...event(Date.now() + 302000, "Future reminder") });
    await act(async () => root.render(<CalendarReminderMonitor scope={scope} />));
    expect(deliver).not.toHaveBeenCalled();
    await act(async () => {
        await vi.advanceTimersByTimeAsync(2500);
    });
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(deliver.mock.calls[0][0]).toMatchObject({ kind: "calendar", body: "Future reminder" });
    await act(async () => {
        await vi.advanceTimersByTimeAsync(60000);
    });
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(
        calendarReminderDue(
            { ...event(Date.now() - 1000), id: "past" } as CalendarEntry,
            Date.now(),
            Date.now() - 3600000,
            5
        )
    ).toBe(false);
});

it("does not poll or deliver when disabled and does not flood after enabling", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T10:00:00Z"));
    $notificationDeliveryPrefs.set({
        ...$notificationDeliveryPrefs.get(),
        workspace: { ...$notificationDeliveryPrefs.get().workspace, calendar: false },
    });
    const events = getWorkCollectionStore<CalendarEntry>("calendar-events", scope);
    events.upsert({ id: "old", ...event(Date.now() + 601000) });
    await act(async () => root.render(<CalendarReminderMonitor scope={scope} />));
    await act(async () => {
        await vi.advanceTimersByTimeAsync(60000);
    });
    expect(command).not.toHaveBeenCalled();
    expect(deliver).not.toHaveBeenCalled();
    await act(async () =>
        $notificationDeliveryPrefs.set({
            ...$notificationDeliveryPrefs.get(),
            workspace: { ...$notificationDeliveryPrefs.get().workspace, calendar: true },
        })
    );
    await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
    });
    expect(deliver).not.toHaveBeenCalled();
});
