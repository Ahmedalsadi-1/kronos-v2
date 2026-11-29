// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import {
    $notificationDeliveryPrefs,
    isWithinQuietHours,
    notificationSoundLevel,
    readNotificationDeliveryPrefs,
    resolveNotificationDeliveryPrefs,
    setNotificationVolume,
    setQuietHours,
    setWorkspaceNotificationEnabled,
} from "./notification-delivery";

afterEach(() => {
    localStorage.clear();
    $notificationDeliveryPrefs.set(resolveNotificationDeliveryPrefs(null));
});

describe("notification delivery preferences", () => {
    it("persists controls and syncs the same preferences from another window", () => {
        setNotificationVolume(35);
        setQuietHours({ enabled: true, start: "23:30", end: "06:15" });
        setWorkspaceNotificationEnabled("mail", false);
        expect(readNotificationDeliveryPrefs()).toEqual({
            volume: 35,
            quietHours: { enabled: true, start: "23:30", end: "06:15" },
            workspace: { mail: false, calendar: true, mentions: true },
        });
        const key = "kronos.notifications.delivery.v1";
        localStorage.setItem(key, JSON.stringify({ volume: 20, workspace: { calendar: false } }));
        window.dispatchEvent(new StorageEvent("storage", { key }));
        expect($notificationDeliveryPrefs.get().volume).toBe(20);
        expect($notificationDeliveryPrefs.get().workspace.calendar).toBe(false);
    });

    it("handles same-day, overnight and all-day quiet hours with end-exclusive local time", () => {
        const prefs = resolveNotificationDeliveryPrefs({ quietHours: { enabled: true, start: "22:00", end: "07:00" } });
        const at = (hour: number, minute = 0) => new Date(2026, 10, 20, hour, minute);
        expect(isWithinQuietHours(prefs, at(21, 59))).toBe(false);
        expect(isWithinQuietHours(prefs, at(22))).toBe(true);
        expect(isWithinQuietHours(prefs, at(6, 59))).toBe(true);
        expect(isWithinQuietHours(prefs, at(7))).toBe(false);
        prefs.quietHours = { enabled: true, start: "09:00", end: "17:00" };
        expect(isWithinQuietHours(prefs, at(12))).toBe(true);
        expect(isWithinQuietHours(prefs, at(19))).toBe(false);
        prefs.quietHours.end = "09:00";
        expect(isWithinQuietHours(prefs, at(3))).toBe(true);
    });

    it("scales sound independently of banners and permits an explicit preview during quiet hours", () => {
        setNotificationVolume(45);
        setQuietHours({ enabled: true, start: "00:00", end: "00:00" });
        expect(notificationSoundLevel()).toBe(0);
        expect(notificationSoundLevel({ preview: true })).toBe(0.45);
        expect($notificationDeliveryPrefs.get().workspace.mail).toBe(true);
        setNotificationVolume(0);
        expect(notificationSoundLevel({ preview: true })).toBe(0);
    });

    it("rejects malformed stored time values and clamps volume", () => {
        expect(
            resolveNotificationDeliveryPrefs({
                volume: 150,
                quietHours: { enabled: true, start: "99:00", end: "07:99" },
            })
        ).toMatchObject({ volume: 100, quietHours: { enabled: true, start: "22:00", end: "07:00" } });
        expect(resolveNotificationDeliveryPrefs({ volume: -20 })).toMatchObject({ volume: 0 });
        localStorage.setItem("kronos.notifications.delivery.v1", "{bad json");
        expect(readNotificationDeliveryPrefs().volume).toBe(100);
    });
});
