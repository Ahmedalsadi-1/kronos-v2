// React adaptation of Macro BookingGuestGraphic and booking-link-stories.css; see booking-provenance.md.

import type { GoogleCalendarEvent, GoogleWorkspaceStatus } from "@/types/google-workspace";
import { CalendarDays, Check, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    bookingDays,
    bookingSlots,
    DefaultAvailability,
    normalizeAvailability,
    validateBookingGuest,
    type BookingAvailability,
    type BookingRecord,
} from "./booking-model";
import styles from "./booking.css?inline";
import { readPreferredGoogleEvents } from "./calendar-google";
import {
    calendarDay,
    CalendarTimeZone,
    downloadCalendarIcs,
    shiftCalendarDay,
    type CalendarEntry,
} from "./calendar-model";
import { useCalendarPreferences } from "./calendar-preferences";
import { GoogleConnection, googleWorkspace } from "./google-workspace";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { getWorkCollectionStore, useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps } from "./workbench-types";

export function BookingSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const pages = useWorkRecords<BookingAvailability>("booking-pages", scope),
        bookings = useWorkRecords<BookingRecord>("bookings", scope),
        local = useWorkRecords<CalendarEntry>("calendar-events", scope);
    const [selected, setSelected] = useState<string>(recordId);
    const [editing, setEditing] = useState(false);
    const [deletingPage, setDeletingPage] = useState<string>();
    const [values, setValues] = useState({ ...DefaultAvailability });
    const [mode, setMode] = useState<"pages" | "guest" | "bookings">("pages");
    const [day, setDay] = useState(calendarDay());
    const [slot, setSlot] = useState<string>();
    const [guest, setGuest] = useState({ name: "", email: "" });
    const [account, setAccount] = useState<GoogleWorkspaceStatus>({ configured: false, connected: false });
    const calendarPreferences = useCalendarPreferences(account.email);
    const localCalendarPreferences = useCalendarPreferences();
    const [target, setTarget] = useState<"local" | "google">("local");
    const [remote, setRemote] = useState<GoogleCalendarEvent[]>([]);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [confirmed, setConfirmed] = useState<BookingRecord>();
    const generation = useRef(0),
        busyRef = useRef(false);
    const page = pages.records.find((item) => item.id === selected);
    useWorkbenchRecordState(
        page?.id,
        editing || busy || (mode === "guest" && !confirmed && Boolean(guest.name || guest.email || slot))
    );
    const localBusy = localCalendarPreferences.get("local").busy;
    const slots = page
        ? bookingSlots(page, day, [...(localBusy ? local.records : []), ...remote], bookings.records)
        : [];
    const refreshBusy = async () =>
        readPreferredGoogleEvents(
            account.email,
            new Date(`${day}T00:00:00`).toISOString(),
            new Date(`${shiftCalendarDay(day, 1)}T00:00:00`).toISOString(),
            calendarPreferences.records,
            "busy"
        );
    useEffect(() => {
        setSelected(recordId);
        setConfirmed(undefined);
        setEditing(false);
        setMode("pages");
    }, [recordId, scope]);
    useEffect(() => {
        const revision = ++generation.current;
        setRemote([]);
        setSlot(undefined);
        setError("");
        if (target !== "google") {
            setLoading(false);
            return;
        }
        if (!account.connected) {
            setError("Connect Google before checking availability.");
            setLoading(false);
            return;
        }
        setLoading(true);
        void refreshBusy()
            .then(
                (events) => {
                    if (revision === generation.current) setRemote(events);
                },
                (cause) => {
                    if (revision === generation.current) setError(String(cause.message || cause));
                }
            )
            .finally(() => {
                if (revision === generation.current) setLoading(false);
            });
        return () => {
            generation.current++;
        };
    }, [
        target,
        day,
        account.connected,
        account.email,
        scope,
        calendarPreferences.records,
        localCalendarPreferences.records,
    ]);
    const create = () => {
        setSelected(undefined);
        setValues({ ...DefaultAvailability });
        setEditing(true);
        setConfirmed(undefined);
        setMode("pages");
    };
    const save = () => {
        try {
            const saved = pages.upsert({ ...normalizeAvailability(values), ...(page ? { id: page.id } : {}) });
            setSelected(saved.id);
            setEditing(false);
            setError("");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not save availability.");
        }
    };
    const reserve = async () => {
        if (!page || !slot || busyRef.current || loading) return;
        busyRef.current = true;
        setBusy(true);
        setError("");
        const revision = generation.current;
        let pending: BookingRecord;
        try {
            const person = validateBookingGuest(guest.name, guest.email);
            const latest = target === "google" ? await refreshBusy() : [];
            if (revision !== generation.current) return;
            const existing = getWorkCollectionStore<BookingRecord>("bookings", scope);
            existing.reload();
            const calendar = getWorkCollectionStore<CalendarEntry>("calendar-events", scope);
            calendar.reload();
            const available = bookingSlots(
                page,
                day,
                [...(localBusy ? calendar.snapshot().records : []), ...latest],
                existing.snapshot().records
            ).find((item) => item.start === slot);
            if (!available) throw new Error("That time is no longer available. Choose another time.");
            pending = bookings.upsert({
                availabilityId: page.id,
                title: page.title,
                ...person,
                ...available,
                status: "pending",
                target,
                calendarId: target === "google" ? "primary" : undefined,
                googleAccount: target === "google" ? account.email : undefined,
            });
            const description = [
                page.description,
                `Guest: ${person.name} <${person.email}>`,
                "Booked in the KronOS local booking preview.",
            ]
                .filter(Boolean)
                .join("\n\n");
            if (target === "google") {
                const event = await googleWorkspace({
                    action: "events.save",
                    expectedEmail: account.email,
                    requestId: pending.id,
                    calendarId: "primary",
                    summary: page.title,
                    start: available.start,
                    end: available.end,
                    description,
                    allDay: false,
                    timeZone: CalendarTimeZone,
                });
                const saved = bookings.upsert({ ...pending, status: "confirmed", googleId: event.id });
                if (revision === generation.current) {
                    setConfirmed(saved);
                    setRemote((previous) => [...previous, event]);
                }
            } else {
                local.upsert({
                    id: `booking-${pending.id}`,
                    summary: page.title,
                    start: available.start,
                    end: available.end,
                    allDay: false,
                    description,
                    timeZone: CalendarTimeZone,
                });
                const saved = bookings.upsert({ ...pending, status: "confirmed" });
                setConfirmed(saved);
            }
            setSlot(undefined);
        } catch (cause) {
            if (pending && target === "local") {
                try {
                    local.remove(`booking-${pending.id}`);
                    bookings.remove(pending.id);
                } catch {}
            } else if (pending)
                try {
                    bookings.upsert({ ...pending, status: target === "google" ? "uncertain" : "pending" });
                } catch {}
            if (revision === generation.current)
                setError(
                    `${cause instanceof Error ? cause.message : "Could not complete booking."}${pending && target === "google" ? " Check Google Calendar before trying again; creation was not confirmed." : ""}`
                );
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };
    const cancel = async (record: BookingRecord) => {
        if (busyRef.current) return;
        busyRef.current = true;
        setBusy(true);
        setError("");
        try {
            if (record.googleId)
                await googleWorkspace({
                    action: "events.delete",
                    expectedEmail: record.googleAccount || account.email,
                    calendarId: record.calendarId || "primary",
                    id: record.googleId,
                });
            else if (record.target === "local") local.remove(`booking-${record.id}`);
            bookings.upsert({ ...record, status: "cancelled" });
            if (record.googleId) setRemote((previous) => previous.filter((event) => event.id !== record.googleId));
            if (confirmed?.id === record.id) setConfirmed(undefined);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not cancel booking.");
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };
    return (
        <section className="kw-booking" data-compact={compact || undefined} aria-label="Booking workspace">
            <style>{styles}</style>
            <header className="kw-booking-toolbar">
                <strong>Booking</strong>
                <nav aria-label="Booking views">
                    {(["pages", "bookings"] as const).map((item) => (
                        <button
                            type="button"
                            key={item}
                            aria-pressed={mode === item}
                            onClick={() => {
                                setMode(item);
                                setEditing(false);
                                setConfirmed(undefined);
                            }}
                        >
                            {item === "pages" ? "Availability" : "Bookings"}
                        </button>
                    ))}
                </nav>
                <button type="button" onClick={create}>
                    <Plus size={14} />
                    New availability
                </button>
            </header>
            <div className="kw-booking-connection">
                <GoogleConnection compact onChange={setAccount} />
                <label>
                    Save bookings to
                    <select
                        aria-label="Booking destination"
                        disabled={busy}
                        value={target}
                        onChange={(e) => setTarget(e.target.value as typeof target)}
                    >
                        <option value="local">Local calendar</option>
                        <option value="google" disabled={!account.connected}>
                            Google Calendar · Primary
                        </option>
                    </select>
                </label>
            </div>
            <p className="kw-booking-local">
                Local booking preview. Public booking links and email confirmations require a hosted booking service.
            </p>
            {(error || pages.error || bookings.error || local.error) && (
                <p className="kw-booking-error" role="alert">
                    {error || pages.error || bookings.error || local.error}
                </p>
            )}
            {deletingPage && (
                <div className="kw-booking-local" role="group" aria-label="Delete availability page">
                    <p>Delete this availability page? Existing appointments stay in your calendar.</p>
                    <button
                        type="button"
                        onClick={() => {
                            try {
                                pages.remove(deletingPage);
                                setDeletingPage(undefined);
                                if (selected === deletingPage) {
                                    setSelected(undefined);
                                    setEditing(false);
                                    setMode("pages");
                                }
                            } catch (cause) {
                                setError(cause instanceof Error ? cause.message : "Could not delete availability.");
                            }
                        }}
                    >
                        Confirm delete availability
                    </button>
                    <button type="button" onClick={() => setDeletingPage(undefined)}>
                        Keep page
                    </button>
                </div>
            )}
            {mode === "bookings" ? (
                <div className="kw-booking-rows">
                    {!bookings.records.length && <p>No bookings yet.</p>}
                    {bookings.records.map((record) => (
                        <article key={record.id}>
                            <div>
                                <strong>{record.title}</strong>
                                <span>
                                    {record.name} · {record.email}
                                </span>
                            </div>
                            <time>{new Date(record.start).toLocaleString()}</time>
                            <span>{record.status}</span>
                            {(record.status === "confirmed" ||
                                (record.status === "pending" && record.target === "local")) && (
                                <button type="button" disabled={busy} onClick={() => void cancel(record)}>
                                    Cancel booking
                                </button>
                            )}
                            {record.status === "uncertain" && (
                                <button type="button" onClick={() => onOpen?.("calendar")}>
                                    Check calendar
                                </button>
                            )}
                        </article>
                    ))}
                </div>
            ) : editing ? (
                <form
                    className="kw-booking-editor"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save();
                    }}
                >
                    <h3>{page ? "Edit availability" : "New availability"}</h3>
                    <label>
                        Meeting name
                        <input
                            aria-label="Booking title"
                            required
                            maxLength={300}
                            value={values.title}
                            onChange={(e) => setValues({ ...values, title: e.target.value })}
                        />
                    </label>
                    <label>
                        Description
                        <textarea
                            aria-label="Booking description"
                            rows={3}
                            value={values.description}
                            onChange={(e) => setValues({ ...values, description: e.target.value })}
                        />
                    </label>
                    <div className="kw-booking-inputs">
                        <label>
                            Duration (minutes)
                            <input
                                aria-label="Booking duration"
                                type="number"
                                min={5}
                                max={240}
                                value={values.duration}
                                onChange={(e) => setValues({ ...values, duration: Number(e.target.value) })}
                            />
                        </label>
                        <label>
                            Start time
                            <input
                                aria-label="Availability start"
                                type="time"
                                value={values.startTime}
                                onChange={(e) => setValues({ ...values, startTime: e.target.value })}
                            />
                        </label>
                        <label>
                            End time
                            <input
                                aria-label="Availability end"
                                type="time"
                                value={values.endTime}
                                onChange={(e) => setValues({ ...values, endTime: e.target.value })}
                            />
                        </label>
                    </div>
                    <fieldset>
                        <legend>Working days</legend>
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name, index) => (
                            <label key={name}>
                                <input
                                    type="checkbox"
                                    checked={values.weekdays.includes(index)}
                                    onChange={(e) =>
                                        setValues({
                                            ...values,
                                            weekdays: e.target.checked
                                                ? [...values.weekdays, index]
                                                : values.weekdays.filter((day) => day !== index),
                                        })
                                    }
                                />
                                {name}
                            </label>
                        ))}
                    </fieldset>
                    <div className="kw-booking-inputs">
                        <label>
                            Buffer (minutes)
                            <input
                                aria-label="Booking buffer"
                                type="number"
                                min={0}
                                max={240}
                                value={values.buffer}
                                onChange={(e) => setValues({ ...values, buffer: Number(e.target.value) })}
                            />
                        </label>
                        <label>
                            Notice (hours)
                            <input
                                aria-label="Booking notice"
                                type="number"
                                min={0}
                                max={720}
                                value={values.notice}
                                onChange={(e) => setValues({ ...values, notice: Number(e.target.value) })}
                            />
                        </label>
                    </div>
                    <small>Working hours use this device’s time zone: {CalendarTimeZone}.</small>
                    <footer>
                        <button type="submit">Save availability</button>
                        <button type="button" onClick={() => setEditing(false)}>
                            Cancel
                        </button>
                    </footer>
                </form>
            ) : mode === "guest" && page ? (
                <div className="kw-booking-story-card">
                    <div className="kw-booking-story-topline">
                        KRONOS <span>Guest preview</span>
                        <button
                            type="button"
                            onClick={() => {
                                setMode("pages");
                                setConfirmed(undefined);
                            }}
                        >
                            Back
                        </button>
                    </div>
                    {confirmed ? (
                        <div className="kw-booking-confirmation">
                            <Check size={32} />
                            <h3>You’re booked</h3>
                            <p>
                                {confirmed.title} · {new Date(confirmed.start).toLocaleString()}
                            </p>
                            <p>
                                {confirmed.name} · {confirmed.email}
                            </p>
                            <p>
                                Saved to {confirmed.target === "google" ? "Google Calendar" : "your local calendar"}.
                                This confirmation is shown here; no email was sent.
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    downloadCalendarIcs({
                                        id: confirmed.id,
                                        summary: confirmed.title,
                                        start: confirmed.start,
                                        end: confirmed.end,
                                        allDay: false,
                                        description: page.description,
                                    })
                                }
                            >
                                <Download size={14} />
                                Download calendar event
                            </button>
                        </div>
                    ) : (
                        <div className="kw-booking-story-guest">
                            <div className="kw-booking-story-meeting">
                                <span className="kw-booking-story-kicker">Choose a time</span>
                                <h3>{page.title}</h3>
                                <p>{page.duration} minutes</p>
                                <p>{page.description}</p>
                                <span className="kw-booking-story-zone">{CalendarTimeZone}</span>
                                <small>
                                    Busy calendar events, pending reservations, notice and buffers remove unavailable
                                    times.
                                </small>
                            </div>
                            <div className="kw-booking-story-calendar">
                                <h4>
                                    {new Date(`${day}T12:00:00`).toLocaleDateString(undefined, {
                                        month: "long",
                                        year: "numeric",
                                    })}
                                </h4>
                                <div className="kw-booking-story-days">
                                    {bookingDays().map((date) => (
                                        <button
                                            key={date}
                                            type="button"
                                            aria-label={`Choose booking date ${date}`}
                                            aria-pressed={date === day}
                                            disabled={busy}
                                            onClick={() => setDay(date)}
                                        >
                                            <span>
                                                {new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
                                                    weekday: "short",
                                                })}
                                            </span>
                                            {Number(date.slice(-2))}
                                        </button>
                                    ))}
                                </div>
                                <div className="kw-booking-story-times" aria-label="Available booking times">
                                    {loading ? (
                                        <p role="status">Checking Google availability…</p>
                                    ) : error ? (
                                        <p>Availability could not be confirmed.</p>
                                    ) : slots.length ? (
                                        slots.map((item) => (
                                            <button
                                                type="button"
                                                key={item.start}
                                                aria-pressed={slot === item.start}
                                                disabled={busy}
                                                onClick={() => setSlot(item.start)}
                                            >
                                                {new Date(item.start).toLocaleTimeString(undefined, {
                                                    hour: "numeric",
                                                    minute: "2-digit",
                                                })}
                                            </button>
                                        ))
                                    ) : (
                                        <p>No available times on this day.</p>
                                    )}
                                </div>
                                {slot && (
                                    <form
                                        className="kw-booking-guest-form"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            void reserve();
                                        }}
                                    >
                                        <label>
                                            Name
                                            <input
                                                aria-label="Booking guest name"
                                                required
                                                maxLength={300}
                                                value={guest.name}
                                                disabled={busy}
                                                onChange={(e) => setGuest({ ...guest, name: e.target.value })}
                                            />
                                        </label>
                                        <label>
                                            Email
                                            <input
                                                aria-label="Booking guest email"
                                                type="email"
                                                required
                                                value={guest.email}
                                                disabled={busy}
                                                onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                                            />
                                        </label>
                                        <button type="submit" disabled={busy || loading}>
                                            {busy ? "Confirming…" : "Confirm booking"}
                                        </button>
                                    </form>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="kw-booking-pages">
                    {!pages.records.length ? (
                        <div className="kw-booking-empty">
                            <CalendarDays size={28} />
                            <h3>No availability pages yet</h3>
                            <p>
                                Set your working hours and meeting duration, then try the guest booking and confirmation
                                flow.
                            </p>
                            <button type="button" onClick={create}>
                                Create availability
                            </button>
                        </div>
                    ) : (
                        pages.records.map((item) => (
                            <article key={item.id}>
                                <CalendarDays size={18} />
                                <div>
                                    <h3>{item.title}</h3>
                                    <p>
                                        {item.duration} minutes · {item.startTime}–{item.endTime} · {item.timeZone}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelected(item.id);
                                        setMode("guest");
                                        setConfirmed(undefined);
                                        setSlot(undefined);
                                        setError("");
                                    }}
                                >
                                    Guest preview
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelected(item.id);
                                        setValues({ ...item });
                                        setEditing(true);
                                    }}
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    aria-label={`Delete availability ${item.title}`}
                                    onClick={() => setDeletingPage(item.id)}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </article>
                        ))
                    )}
                </div>
            )}
        </section>
    );
}
