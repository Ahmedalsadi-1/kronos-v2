// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleCalendar, GoogleWorkspaceStatus } from "@/types/google-workspace";
import { SettingsContent, SettingsSection } from "@hermes/app/settings/primitives";
import { $notificationDeliveryPrefs, setWorkspaceNotificationEnabled } from "@hermes/store/notification-delivery";
import { useStore } from "@nanostores/react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { CalendarTimeZone } from "./calendar-model";
import { CalendarColorChoices, useCalendarDisplayPreferences, useCalendarPreferences } from "./calendar-preferences";
import styles from "./calendar-settings.css?inline";
import { GoogleConnection, googleWorkspace } from "./google-workspace";
import baseStyles from "./workbench.css?inline";

export function CalendarSettings() {
    const [account, setAccount] = useState<GoogleWorkspaceStatus>({ configured: false, connected: false });
    const [calendars, setCalendars] = useState<GoogleCalendar[]>([]);
    const [loading, setLoading] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [error, setError] = useState("");
    const remote = useCalendarPreferences(account.email);
    const local = useCalendarPreferences();
    const display = useCalendarDisplayPreferences();
    const notificationPrefs = useStore($notificationDeliveryPrefs);
    useEffect(() => {
        let current = true;
        setCalendars([]);
        setError("");
        if (!account.connected || !account.email) {
            setLoading(false);
            return;
        }
        setLoading(true);
        void googleWorkspace({ action: "calendar.list", expectedEmail: account.email })
            .then(
                (result) => {
                    if (current) setCalendars(result.calendars);
                },
                (cause) => {
                    if (current) setError(cause instanceof Error ? cause.message : "Could not load calendars.");
                }
            )
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, [account.connected, account.email, attempt]);
    const change = (action: () => unknown) => {
        try {
            action();
            setError("");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not save calendar preferences.");
        }
    };
    const row = (calendar: GoogleCalendar, localCalendar = false) => {
        const preferences = localCalendar ? local : remote;
        const value = preferences.get(calendar.id, calendars);
        return (
            <div className="calendar-settings-calendar" key={calendar.id}>
                <div>
                    <strong>{calendar.summary}</strong>
                    <small>
                        {localCalendar
                            ? "Events saved in this workspace"
                            : calendar.primary
                              ? "Primary Google calendar"
                              : calendar.id}
                    </small>
                </div>
                <label>
                    <input
                        type="checkbox"
                        role="switch"
                        aria-label={`Show ${calendar.summary}`}
                        checked={value.visible}
                        onChange={(event) =>
                            change(() => preferences.set(calendar.id, { visible: event.target.checked }, calendars))
                        }
                    />
                    Show
                </label>
                <label>
                    <input
                        type="checkbox"
                        role="switch"
                        aria-label={`Use ${calendar.summary} for availability`}
                        checked={value.busy}
                        onChange={(event) =>
                            change(() => preferences.set(calendar.id, { busy: event.target.checked }, calendars))
                        }
                    />
                    Block booking times
                </label>
                <label>
                    <span
                        className="calendar-settings-color-dot"
                        style={{ background: value.color === "theme" ? "var(--wb-accent)" : value.color }}
                    />
                    <select
                        aria-label={`Color for ${calendar.summary}`}
                        value={value.color}
                        onChange={(event) =>
                            change(() => preferences.set(calendar.id, { color: event.target.value }, calendars))
                        }
                    >
                        {CalendarColorChoices.map((color) => (
                            <option key={color.value} value={color.value}>
                                {color.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
        );
    };
    return (
        <SettingsContent>
            <div className="kronos-workbench calendar-settings" aria-label="Calendar settings">
                <style>{baseStyles + styles}</style>
                <p>Your calendars, availability, and meeting reminders.</p>
                <SettingsSection title="Connected account" icon={CalendarDays}>
                    <GoogleConnection onChange={setAccount} />
                </SettingsSection>
                <SettingsSection
                    title="Calendars"
                    icon={CalendarDays}
                    aside={
                        account.connected && (
                            <button
                                type="button"
                                aria-label="Refresh calendars"
                                disabled={loading}
                                onClick={() => setAttempt((value) => value + 1)}
                            >
                                <RefreshCw size={14} />
                                Refresh
                            </button>
                        )
                    }
                >
                    <p>
                        Hidden calendars stay out of Calendar. Availability uses only the calendars you choose to block
                        booking times.
                    </p>
                    {row({ id: "local", summary: "Local calendar" }, true)}
                    {loading && <p role="status">Loading your calendars…</p>}
                    {calendars.map((calendar) => row(calendar))}
                    {!account.connected && (
                        <p className="calendar-settings-muted">
                            Connect Google above to choose your account calendars.
                        </p>
                    )}
                </SettingsSection>
                <SettingsSection title="Display" icon={CalendarDays}>
                    <label className="calendar-settings-row">
                        <span>
                            <strong>Next meeting countdown</strong>
                            <small>Show the next meeting and its live countdown in Calendar.</small>
                        </span>
                        <input
                            type="checkbox"
                            role="switch"
                            aria-label="Show next meeting countdown"
                            checked={display.value.showCountdown}
                            onChange={(event) => change(() => display.set({ showCountdown: event.target.checked }))}
                        />
                    </label>
                    <label className="calendar-settings-row">
                        <span>Default calendar view</span>
                        <select
                            aria-label="Default calendar view"
                            value={display.value.defaultView}
                            onChange={(event) =>
                                change(() =>
                                    display.set({ defaultView: event.target.value as "Week" | "Day" | "Agenda" })
                                )
                            }
                        >
                            {["Week", "Day", "Agenda"].map((view) => (
                                <option key={view}>{view}</option>
                            ))}
                        </select>
                    </label>
                    <div className="calendar-settings-row">
                        <span>Display time zone</span>
                        <span className="calendar-settings-muted">{CalendarTimeZone} · system setting</span>
                    </div>
                </SettingsSection>
                <SettingsSection title="Reminders" icon={CalendarDays}>
                    <label className="calendar-settings-row">
                        <span>
                            <strong>Meeting reminders</strong>
                            <small>
                                Notify before timed events on visible calendars while KronOS is running. Global
                                notification and quiet-hour settings still apply.
                            </small>
                        </span>
                        <input
                            type="checkbox"
                            role="switch"
                            aria-label="Calendar meeting reminders"
                            checked={notificationPrefs.workspace.calendar}
                            onChange={(event) =>
                                change(() => setWorkspaceNotificationEnabled("calendar", event.target.checked))
                            }
                        />
                    </label>
                    <label className="calendar-settings-row">
                        <span>Remind me before a meeting</span>
                        <select
                            aria-label="Calendar reminder lead time"
                            disabled={!notificationPrefs.workspace.calendar}
                            value={display.value.reminderMinutes}
                            onChange={(event) =>
                                change(() => display.set({ reminderMinutes: Number(event.target.value) }))
                            }
                        >
                            {[5, 10, 15, 30].map((minutes) => (
                                <option key={minutes} value={minutes}>
                                    {minutes} minutes
                                </option>
                            ))}
                        </select>
                    </label>
                </SettingsSection>
                {(error || remote.error || local.error || display.error) && (
                    <p role="alert" className="calendar-settings-error">
                        {error || remote.error || local.error || display.error}
                    </p>
                )}
            </div>
        </SettingsContent>
    );
}
