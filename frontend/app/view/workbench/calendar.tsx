// React adaptation of Macro WorkspaceCalendar.tsx and original grid CSS; see calendar-provenance.md.

import { SystemCenterOpenEvent } from "@/app/workspace/command-center-events";
import type { GoogleCalendar, GoogleCalendarEvent, GoogleWorkspaceStatus } from "@/types/google-workspace";
import { ChevronLeft, ChevronRight, Download, Plus, RefreshCw, Settings2, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { readGoogleCalendarEvents } from "./calendar-google";
import {
    calendarDay,
    calendarGridPosition,
    CalendarTimeZone,
    calendarValues,
    calendarWeek,
    downloadCalendarIcs,
    eventOnCalendarDay,
    normalizeCalendarValues,
    shiftCalendarDay,
    type CalendarEntry,
    type CalendarValues,
} from "./calendar-model";
import { CalendarNextMeeting } from "./calendar-next-meeting";
import { useCalendarDisplayPreferences, useCalendarPreferences } from "./calendar-preferences";
import styles from "./calendar.css?inline";
import { GoogleConnection, googleWorkspace } from "./google-workspace";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps } from "./workbench-types";

export function CalendarSection({ scope, compact, recordId }: WorkbenchSectionProps) {
    const local = useWorkRecords<CalendarEntry>("calendar-events", scope);
    const [source, setSource] = useState("local");
    const [account, setAccount] = useState<GoogleWorkspaceStatus>({ configured: false, connected: false });
    const [calendars, setCalendars] = useState<GoogleCalendar[]>([]);
    const [remote, setRemote] = useState<GoogleCalendarEvent[]>([]);
    const preferences = useCalendarPreferences(account.email);
    const localPreferences = useCalendarPreferences();
    const displayPreferences = useCalendarDisplayPreferences();
    const [day, setDay] = useState(calendarDay());
    const [mode, setMode] = useState<"Week" | "Day" | "Agenda">(
        compact ? "Agenda" : displayPreferences.value.defaultView
    );
    const [selected, setSelected] = useState<string>(recordId);
    const [creating, setCreating] = useState(false);
    const [values, setValues] = useState<CalendarValues>(calendarValues());
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const generation = useRef(0),
        busyRef = useRef(false);
    const createRequestId = useRef<string>(undefined);
    const scroll = useRef<HTMLDivElement>(null);
    const pendingMeeting = useRef<{ source: string; id: string }>(undefined);
    const dates = mode === "Day" ? [day] : calendarWeek(day);
    const events: GoogleCalendarEvent[] = source === "local" ? local.records : remote;
    const event = events.find((item) => item.id === selected);
    const preference = source === "local" ? localPreferences.get("local") : preferences.get(source, calendars);
    const eventColor = {
        "--calendar-event-color": preference.color === "theme" ? "var(--wb-accent)" : preference.color,
    } as CSSProperties;
    useEffect(() => {
        setMode(compact ? "Agenda" : displayPreferences.value.defaultView);
    }, [compact, displayPreferences.value.defaultView]);
    useWorkbenchRecordState(
        selected,
        creating || busy || Boolean(event && JSON.stringify(values) !== JSON.stringify(calendarValues(event)))
    );
    const readOnly =
        source !== "local" &&
        ["reader", "freeBusyReader"].includes(calendars.find((item) => item.id === source)?.accessRole || "");
    const refresh = async () => {
        if (source === "local" || !account.connected) return;
        const revision = ++generation.current;
        setLoading(true);
        setError("");
        try {
            const next = await readGoogleCalendarEvents(
                source,
                new Date(`${dates[0]}T00:00:00`).toISOString(),
                new Date(`${shiftCalendarDay(dates[dates.length - 1], 1)}T00:00:00`).toISOString(),
                account.email
            );
            if (revision === generation.current) setRemote(next);
        } catch (cause) {
            if (revision === generation.current)
                setError(cause instanceof Error ? cause.message : "Could not load Google Calendar.");
        } finally {
            if (revision === generation.current) setLoading(false);
        }
    };
    useEffect(() => {
        let current = true;
        setCalendars([]);
        if (account.connected)
            void googleWorkspace({ action: "calendar.list", expectedEmail: account.email }).then(
                (result) => {
                    if (current) setCalendars(result.calendars);
                },
                (cause) => {
                    if (current) setError(String(cause.message || cause));
                }
            );
        else if (source !== "local") setSource("local");
        return () => {
            current = false;
        };
    }, [account.connected, account.email]);
    useEffect(() => {
        generation.current++;
        setRemote([]);
        setSelected(undefined);
        setCreating(false);
        setError("");
        setConfirmDelete(false);
        createRequestId.current = undefined;
        if (source !== "local") void refresh();
        else setLoading(false);
        return () => {
            generation.current++;
        };
    }, [source, day, mode, account.email, scope]);
    useEffect(() => {
        if (recordId) {
            if (recordId.startsWith("gcal:")) {
                try {
                    const [, calendarId, eventId, targetDay] = recordId.split(":");
                    pendingMeeting.current = {
                        source: decodeURIComponent(calendarId),
                        id: decodeURIComponent(eventId),
                    };
                    setSource(pendingMeeting.current.source);
                    if (/^\d{4}-\d{2}-\d{2}$/.test(targetDay || "")) setDay(targetDay);
                } catch {
                    setError("This calendar reference is invalid.");
                }
            } else setSelected(recordId);
            setCreating(false);
        }
    }, [recordId, scope]);
    useEffect(() => {
        const pending = pendingMeeting.current;
        if (!pending || pending.source !== source) return;
        const meeting = events.find((item) => item.id === pending.id);
        if (meeting) {
            pendingMeeting.current = undefined;
            open(meeting);
        }
    }, [source, remote, local.records]);
    useEffect(() => {
        if (event) setValues(calendarValues(event));
    }, [event?.id, event?.start, event?.end, event?.summary]);
    useEffect(() => {
        if (mode !== "Agenda" && scroll.current) scroll.current.scrollTop = 7 * 64;
    }, [mode]);
    const open = (entry: GoogleCalendarEvent) => {
        createRequestId.current = undefined;
        setSelected(entry.id);
        setCreating(false);
        setValues(calendarValues(entry));
        setConfirmDelete(false);
    };
    const create = () => {
        createRequestId.current = crypto.randomUUID();
        setSelected(undefined);
        setCreating(true);
        setValues(calendarValues(undefined, day));
        setConfirmDelete(false);
    };
    const save = async () => {
        if (busyRef.current || readOnly) return;
        busyRef.current = true;
        setBusy(true);
        setError("");
        const revision = generation.current;
        try {
            const data = normalizeCalendarValues(values);
            if (source === "local") {
                const saved = local.upsert({ ...data, ...(event ? { id: event.id } : {}) });
                setSelected(saved.id);
                setCreating(false);
            } else {
                const saved = await googleWorkspace({
                    action: "events.save",
                    expectedEmail: account.email,
                    calendarId: source,
                    ...data,
                    ...(event ? { id: event.id } : { requestId: (createRequestId.current ??= crypto.randomUUID()) }),
                });
                if (revision === generation.current) {
                    setRemote((previous) => [...previous.filter((item) => item.id !== saved.id), saved]);
                    setSelected(saved.id);
                    setCreating(false);
                }
            }
        } catch (cause) {
            if (revision === generation.current)
                setError(cause instanceof Error ? cause.message : "Could not save event.");
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };
    const remove = async () => {
        if (!event || busyRef.current || readOnly) return;
        busyRef.current = true;
        setBusy(true);
        setError("");
        const revision = generation.current;
        try {
            if (source === "local") local.remove(event.id);
            else
                await googleWorkspace({
                    action: "events.delete",
                    calendarId: source,
                    id: event.id,
                    expectedEmail: account.email,
                });
            if (revision === generation.current) {
                setRemote((previous) => previous.filter((item) => item.id !== event.id));
                setSelected(undefined);
                setConfirmDelete(false);
            }
        } catch (cause) {
            if (revision === generation.current)
                setError(cause instanceof Error ? cause.message : "Could not delete event.");
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };
    const visible = events
        .filter((item) => preference.visible && dates.some((date) => eventOnCalendarDay(item, date)))
        .sort((left, right) => left.start.localeCompare(right.start));
    return (
        <section className="kw-calendar" data-compact={compact || undefined} aria-label="Calendar workspace">
            <style>{styles}</style>
            <header className="kw-calendar-topbar">
                <strong>
                    {new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                </strong>
                <GoogleConnection compact onChange={setAccount} />
                <button
                    type="button"
                    aria-label="Calendar settings"
                    onClick={() =>
                        window.dispatchEvent(
                            new CustomEvent(SystemCenterOpenEvent, {
                                detail: { center: "control", section: "calendar" },
                            })
                        )
                    }
                >
                    <Settings2 size={15} />
                </button>
            </header>
            {displayPreferences.value.showCountdown && (
                <CalendarNextMeeting
                    account={account}
                    localEvents={local.records}
                    onOpen={(meeting) => {
                        const target = meeting.calendarId || "local";
                        const meetingDay = calendarDay(new Date(meeting.start));
                        if (target === source && meetingDay === day) open(meeting);
                        else {
                            pendingMeeting.current = { source: target, id: meeting.id };
                            setDay(meetingDay);
                            setSource(target);
                        }
                    }}
                />
            )}
            <div className="kw-calendar-toolbar">
                <select
                    aria-label="Calendar source"
                    value={source}
                    disabled={busy}
                    onChange={(e) => setSource(e.target.value)}
                >
                    <option value="local">
                        Local calendar{localPreferences.get("local").visible ? "" : " · hidden"}
                    </option>
                    {account.connected && (!calendars.some((item) => item.primary) || source === "primary") && (
                        <option value="primary" disabled={!preferences.get("primary", calendars).visible}>
                            Google · Primary{preferences.get("primary", calendars).visible ? "" : " · hidden"}
                        </option>
                    )}
                    {calendars
                        .filter((item) => item.id !== "primary")
                        .map((item) => (
                            <option
                                key={item.id}
                                value={item.id}
                                disabled={!preferences.get(item.id, calendars).visible}
                            >
                                Google · {item.summary}
                                {preferences.get(item.id, calendars).visible ? "" : " · hidden"}
                            </option>
                        ))}
                </select>
                <span className="kw-calendar-zone">{CalendarTimeZone}</span>
                <button type="button" onClick={() => setDay(calendarDay())}>
                    Today
                </button>
                <button
                    type="button"
                    aria-label="Previous calendar period"
                    onClick={() => setDay(shiftCalendarDay(day, mode === "Day" ? -1 : -7))}
                >
                    <ChevronLeft size={15} />
                </button>
                <button
                    type="button"
                    aria-label="Next calendar period"
                    onClick={() => setDay(shiftCalendarDay(day, mode === "Day" ? 1 : 7))}
                >
                    <ChevronRight size={15} />
                </button>
                <input
                    type="date"
                    aria-label="Calendar date"
                    value={day}
                    onChange={(e) => {
                        if (e.target.value) setDay(e.target.value);
                    }}
                />
                <select
                    aria-label="Calendar view"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as typeof mode)}
                >
                    {["Week", "Day", "Agenda"].map((item) => (
                        <option key={item}>{item}</option>
                    ))}
                </select>
                {source !== "local" && (
                    <button
                        type="button"
                        aria-label="Refresh calendar"
                        disabled={loading || busy || !preference.visible}
                        onClick={() => void refresh()}
                    >
                        <RefreshCw size={14} />
                    </button>
                )}
                <button type="button" disabled={busy || readOnly || !preference.visible} onClick={create}>
                    <Plus size={14} />
                    New event
                </button>
            </div>
            {!preference.visible && (
                <p className="kw-calendar-hidden-notice">
                    This calendar is hidden. Show it in Calendar settings to display its events.
                </p>
            )}
            {(error || local.error) && (
                <p className="kw-calendar-error" role="alert">
                    {error || local.error}
                </p>
            )}
            {loading && <p role="status">Loading Google Calendar…</p>}
            <div className="kw-calendar-body" data-detail={creating || Boolean(event)}>
                <div className="kw-calendar-scroll" ref={scroll}>
                    {mode === "Agenda" ? (
                        <div className="kw-calendar-agenda">
                            {visible.length ? (
                                visible.map((item) => (
                                    <button type="button" key={item.id} style={eventColor} onClick={() => open(item)}>
                                        <time>{item.allDay ? item.start : new Date(item.start).toLocaleString()}</time>
                                        <strong>{item.summary}</strong>
                                        <span>{item.location}</span>
                                    </button>
                                ))
                            ) : (
                                <p>
                                    {loading
                                        ? "Loading events…"
                                        : "No events this week. Create an event to get started."}
                                </p>
                            )}
                        </div>
                    ) : (
                        <>
                            <div
                                className="kw-calendar-head"
                                style={{ gridTemplateColumns: `48px repeat(${dates.length},minmax(96px,1fr))` }}
                            >
                                <span />
                                {dates.map((date) => (
                                    <div key={date} data-today={date === calendarDay()}>
                                        <span>
                                            {new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
                                                weekday: "short",
                                            })}
                                        </span>
                                        <strong>{Number(date.slice(-2))}</strong>
                                        {visible
                                            .filter((item) => item.allDay && eventOnCalendarDay(item, date))
                                            .map((item) => (
                                                <button
                                                    type="button"
                                                    key={item.id}
                                                    className="kw-calendar-allday"
                                                    style={eventColor}
                                                    onClick={() => open(item)}
                                                >
                                                    {item.summary}
                                                </button>
                                            ))}
                                    </div>
                                ))}
                            </div>
                            <div
                                className="kw-calendar-grid"
                                style={{ gridTemplateColumns: `48px repeat(${dates.length},minmax(96px,1fr))` }}
                            >
                                <div className="kw-time-labels">
                                    {Array.from({ length: 24 }, (_, hour) => (
                                        <span key={hour}>{`${hour % 12 || 12}${hour >= 12 ? "pm" : "am"}`}</span>
                                    ))}
                                </div>
                                {dates.map((date) => (
                                    <div key={date} className="kw-calendar-day" aria-label={`Events on ${date}`}>
                                        {visible
                                            .filter((item) => !item.allDay && eventOnCalendarDay(item, date))
                                            .map((item) => (
                                                <button
                                                    type="button"
                                                    key={item.id}
                                                    className="kw-calendar-event"
                                                    style={{ ...calendarGridPosition(item, date), ...eventColor }}
                                                    data-personal={source === "local"}
                                                    onClick={() => open(item)}
                                                >
                                                    <strong>{item.summary}</strong>
                                                    <span>
                                                        {new Date(item.start).toLocaleTimeString(undefined, {
                                                            hour: "numeric",
                                                            minute: "2-digit",
                                                        })}
                                                    </span>
                                                </button>
                                            ))}
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
                {(creating || event) && (
                    <aside className="kw-calendar-detail" aria-label="Event details">
                        <header>
                            <strong>{creating ? "New event" : event.summary}</strong>
                            <button
                                type="button"
                                aria-label="Close event details"
                                disabled={busy}
                                onClick={() => {
                                    setCreating(false);
                                    setSelected(undefined);
                                }}
                            >
                                <X size={16} />
                            </button>
                        </header>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                void save();
                            }}
                        >
                            <label>
                                Title
                                <input
                                    aria-label="Event title"
                                    required
                                    maxLength={1000}
                                    value={values.summary}
                                    disabled={busy || readOnly}
                                    onChange={(e) => setValues({ ...values, summary: e.target.value })}
                                />
                            </label>
                            <label className="kw-calendar-check">
                                <input
                                    type="checkbox"
                                    checked={values.allDay}
                                    disabled={busy || readOnly}
                                    onChange={(e) => {
                                        const allDay = e.target.checked;
                                        setValues({
                                            ...values,
                                            allDay,
                                            start: allDay
                                                ? values.start.slice(0, 10)
                                                : `${values.start.slice(0, 10)}T09:00`,
                                            end: allDay
                                                ? shiftCalendarDay(values.start.slice(0, 10), 1)
                                                : `${values.start.slice(0, 10)}T09:30`,
                                        });
                                    }}
                                />
                                All day
                            </label>
                            {(["start", "end"] as const).map((field) => (
                                <label key={field}>
                                    {field === "start" ? "Starts" : "Ends"}
                                    <input
                                        aria-label={`Event ${field}`}
                                        type={values.allDay ? "date" : "datetime-local"}
                                        required
                                        value={values[field]}
                                        disabled={busy || readOnly}
                                        onChange={(e) => setValues({ ...values, [field]: e.target.value })}
                                    />
                                </label>
                            ))}
                            {values.allDay && <small>All-day end dates are exclusive.</small>}
                            <label>
                                Location
                                <input
                                    aria-label="Event location"
                                    value={values.location}
                                    disabled={busy || readOnly}
                                    onChange={(e) => setValues({ ...values, location: e.target.value })}
                                />
                            </label>
                            <label>
                                Description
                                <textarea
                                    aria-label="Event description"
                                    rows={5}
                                    value={values.description}
                                    disabled={busy || readOnly}
                                    onChange={(e) => setValues({ ...values, description: e.target.value })}
                                />
                            </label>
                            <small>
                                Times shown in {CalendarTimeZone}.{" "}
                                {source === "local" ? "Saved on this device." : "Changes save to Google Calendar."}
                            </small>
                            <footer>
                                <button type="submit" disabled={busy || readOnly}>
                                    {busy ? "Saving…" : "Save event"}
                                </button>
                                {event && (
                                    <>
                                        <button type="button" onClick={() => downloadCalendarIcs(event)}>
                                            <Download size={14} />
                                            Export .ics
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busy || readOnly}
                                            onClick={() => setConfirmDelete(true)}
                                        >
                                            <Trash2 size={14} />
                                            Delete
                                        </button>
                                    </>
                                )}
                            </footer>
                        </form>
                        {confirmDelete && (
                            <div role="group" aria-label="Confirm event deletion">
                                <p>
                                    {source === "local"
                                        ? "Delete this local event?"
                                        : "Delete this event from Google Calendar?"}
                                </p>
                                <button type="button" disabled={busy} onClick={() => void remove()}>
                                    Confirm delete event
                                </button>
                                <button type="button" onClick={() => setConfirmDelete(false)}>
                                    Keep event
                                </button>
                            </div>
                        )}
                    </aside>
                )}
            </div>
        </section>
    );
}
