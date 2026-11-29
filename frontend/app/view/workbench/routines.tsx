// Presentation adapted from Macro routines-list.tsx and routine-row.tsx; see routines-provenance.md.

import { Clock3, History, Play, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    connectRoutines,
    readRoutineRuns,
    readRoutines,
    routineCommand,
    routineState,
    routineTitle,
    routineValues,
    saveRoutine,
    type CronJob,
    type RoutineBridge,
    type RoutineValues,
    type SessionInfo,
} from "./routines-model";
import styles from "./routines.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import type { WorkbenchSectionProps } from "./workbench-types";

function when(value: string) {
    if (!value) return "Never";
    const parsed = new Date(value);
    return Number.isFinite(parsed.valueOf())
        ? parsed.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
        : value;
}

export function RoutinesSection({ recordId, compact }: WorkbenchSectionProps) {
    const [bridge, setBridge] = useState<RoutineBridge>();
    const [profile, setProfile] = useState("default");
    const [profiles, setProfiles] = useState(["default"]);
    const [jobs, setJobs] = useState<CronJob[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [query, setQuery] = useState("");
    const [onlyOn, setOnlyOn] = useState(false);
    const [selected, setSelected] = useState<string>(recordId);
    const [creating, setCreating] = useState(false);
    const [values, setValues] = useState<RoutineValues>(routineValues());
    const [runs, setRuns] = useState<SessionInfo[]>([]);
    const [historyError, setHistoryError] = useState("");
    const [historyLoading, setHistoryLoading] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [busy, setBusy] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const generation = useRef(0);
    const busyRef = useRef(false);
    const historyGeneration = useRef(0);
    const previousJob = useRef<{ profile: string; id: string; values: RoutineValues }>(undefined);
    const job = jobs.find((item) => item.id === selected);
    const detail = creating || Boolean(job);
    useWorkbenchRecordState(
        selected,
        creating || Boolean(busy) || Boolean(job && JSON.stringify(values) !== JSON.stringify(routineValues(job)))
    );
    const filtered = jobs.filter(
        (item) =>
            (!onlyOn || item.enabled) &&
            `${routineTitle(item)} ${item.prompt || item.script || ""} ${item.schedule?.expr || ""}`
                .toLowerCase()
                .includes(query.trim().toLowerCase())
    );

    useEffect(() => {
        setSelected(recordId);
    }, [recordId]);
    useEffect(() => {
        let current = true;
        void connectRoutines().then(
            async (connected) => {
                if (!current) return;
                setBridge(connected);
                try {
                    const response = await connected.request<{ profiles?: { name: string }[] }>({
                        path: "/api/profiles",
                    });
                    if (current)
                        setProfiles([
                            ...new Set([
                                "default",
                                ...(response.profiles ?? []).map((entry) => entry.name).filter(Boolean),
                            ]),
                        ]);
                } catch {
                    /* The scheduler can still serve the default profile when profile enumeration is unavailable. */
                }
            },
            (reason) => {
                if (current) {
                    setError(String(reason));
                    setLoading(false);
                }
            }
        );
        return () => {
            current = false;
            generation.current++;
            historyGeneration.current++;
        };
    }, []);
    const refresh = async () => {
        if (!bridge || busyRef.current) return;
        const revision = ++generation.current;
        setLoading(true);
        setError("");
        try {
            const next = await readRoutines(bridge, profile);
            if (revision === generation.current) setJobs(next);
        } catch (reason) {
            if (revision === generation.current) setError(String(reason));
        } finally {
            if (revision === generation.current) setLoading(false);
        }
    };
    useEffect(() => {
        if (!bridge) return;
        setJobs([]);
        setCreating(false);
        setSelected(recordId);
        setNotice("");
        setRuns([]);
        setHistoryError("");
        void refresh();
        return () => {
            generation.current++;
            historyGeneration.current++;
        };
    }, [bridge, profile]);
    useEffect(() => {
        if (job) {
            const previous = previousJob.current;
            const next = routineValues(job);
            if (
                previous?.profile !== profile ||
                previous.id !== job.id ||
                JSON.stringify(values) === JSON.stringify(previous.values) ||
                JSON.stringify(values) === JSON.stringify(next)
            )
                setValues(next);
            previousJob.current = { profile, id: job.id, values: next };
        } else previousJob.current = undefined;
        setConfirmDelete(false);
    }, [profile, job]);
    const open = (item: CronJob) => {
        historyGeneration.current++;
        setCreating(false);
        setSelected(item.id);
        setValues(routineValues(item));
        setShowHistory(false);
        setRuns([]);
        setHistoryError("");
        setConfirmDelete(false);
    };
    const create = () => {
        historyGeneration.current++;
        setSelected(undefined);
        setCreating(true);
        setValues(routineValues());
        setShowHistory(false);
        setConfirmDelete(false);
        setError("");
    };
    const history = async (target = job) => {
        if (!target || !bridge) return;
        const revision = ++historyGeneration.current;
        setShowHistory(true);
        setHistoryLoading(true);
        setHistoryError("");
        try {
            const next = await readRoutineRuns(bridge, profile, target.id);
            if (revision === historyGeneration.current) setRuns(next);
        } catch (reason) {
            if (revision === historyGeneration.current) setHistoryError(String(reason));
        } finally {
            if (revision === historyGeneration.current) setHistoryLoading(false);
        }
    };
    const mutate = async (label: string, operation: () => Promise<unknown>, after?: (result: unknown) => void) => {
        if (!bridge || busyRef.current) return;
        busyRef.current = true;
        setBusy(label);
        setError("");
        setNotice("");
        const revision = generation.current;
        try {
            const result = await operation();
            if (revision !== generation.current) return;
            after?.(result);
            setNotice(`${label} completed.`);
            try {
                const next = await readRoutines(bridge, profile);
                if (revision === generation.current) setJobs(next);
            } catch (reason) {
                if (revision === generation.current)
                    setError(
                        `${label} completed, but the updated list could not be loaded. Refresh to check scheduler state. ${String(reason)}`
                    );
            }
        } catch (reason) {
            if (revision === generation.current) setError(String(reason));
        } finally {
            busyRef.current = false;
            setBusy("");
        }
    };
    const setValue = (key: keyof RoutineValues, value: string) =>
        setValues((previous) => ({ ...previous, [key]: value }));
    return (
        <section className="kw-routines" data-compact={compact || undefined} aria-label="Routines workspace">
            <style>{styles}</style>
            <header className="kw-routine-header">
                <h3>Routines</h3>
                <div className="kw-routine-tabs" aria-label="Show routines">
                    <button type="button" aria-pressed={!onlyOn} onClick={() => setOnlyOn(false)}>
                        All <span>{jobs.length}</span>
                    </button>
                    <button type="button" aria-pressed={onlyOn} onClick={() => setOnlyOn(true)}>
                        On <span>{jobs.filter((item) => item.enabled).length}</span>
                    </button>
                </div>
                <div className="kw-routine-actions">
                    <select
                        aria-label="KronOS Agent profile"
                        value={profile}
                        disabled={Boolean(busy)}
                        onChange={(event) => setProfile(event.target.value)}
                    >
                        {profiles.map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>
                    <label className="kw-routine-search">
                        <Search size={14} aria-hidden="true" />
                        <input
                            aria-label="Search routines"
                            placeholder="Search routines"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <button
                        type="button"
                        aria-label="Refresh routines"
                        disabled={loading || Boolean(busy) || !bridge}
                        onClick={() => void refresh()}
                    >
                        <RefreshCw size={14} />
                    </button>
                    <button
                        type="button"
                        aria-label="Create routine"
                        disabled={!bridge || Boolean(busy)}
                        onClick={create}
                    >
                        <Plus size={15} />
                    </button>
                </div>
            </header>
            {error && (
                <div className="kw-routine-error" role="alert">
                    {error}{" "}
                    <button type="button" disabled={!bridge || Boolean(busy)} onClick={() => void refresh()}>
                        Retry
                    </button>
                </div>
            )}
            {(notice || busy) && (
                <div className="kw-routine-notice" role="status">
                    {busy ? `${busy}…` : notice}
                </div>
            )}
            <div className="kw-routine-body" data-detail={detail}>
                <div className="kw-routine-list" role="table" aria-label="Routines" aria-busy={loading}>
                    <div role="rowgroup">
                        <div role="row" className="kw-routine-grid kw-routine-columns">
                            <span role="columnheader">Name</span>
                            <span role="columnheader">Trigger</span>
                            <span role="columnheader">Steps</span>
                            <span role="columnheader">Last run</span>
                            <span role="columnheader">On</span>
                        </div>
                    </div>
                    <div role="rowgroup">
                        {filtered.length > 0 && (
                            <div className="kw-routine-group" role="row">
                                <span role="cell">On a schedule</span>
                                <span role="cell">{filtered.length}</span>
                            </div>
                        )}
                        {filtered.map((item) => (
                            <div
                                key={item.id}
                                role="row"
                                className="kw-routine-grid kw-routine-row"
                                data-selected={item.id === selected}
                                data-enabled={item.enabled}
                            >
                                <div role="cell" className="kw-routine-name-cell">
                                    <Clock3 size={16} aria-hidden="true" />
                                    <div>
                                        <button type="button" className="kw-routine-name" onClick={() => open(item)}>
                                            {routineTitle(item)}
                                        </button>
                                        <span className="kw-routine-state" data-state={routineState(item)}>
                                            {routineState(item)}
                                            {item.next_run_at ? ` · Next ${when(item.next_run_at)}` : ""}
                                        </span>
                                    </div>
                                </div>
                                <span
                                    role="cell"
                                    className="kw-routine-cell kw-routine-trigger"
                                    title={item.schedule?.expr}
                                >
                                    {item.schedule?.display ||
                                        item.schedule_display ||
                                        item.schedule?.expr ||
                                        "No schedule"}
                                </span>
                                <span
                                    role="cell"
                                    className="kw-routine-cell kw-routine-steps"
                                    title={item.prompt || item.script}
                                >
                                    {item.no_agent ? "Run script" : "Run agent"} ·{" "}
                                    {item.prompt || item.script || "No instructions"}
                                </span>
                                <span role="cell" className="kw-routine-cell kw-routine-last">
                                    {when(item.last_run_at)}
                                </span>
                                <span role="cell">
                                    <button
                                        type="button"
                                        role="switch"
                                        className="kw-routine-toggle"
                                        aria-label={`${item.enabled ? "Pause" : "Resume"} ${routineTitle(item)}`}
                                        aria-checked={item.enabled}
                                        disabled={Boolean(busy)}
                                        onClick={() =>
                                            void mutate(item.enabled ? "Pause routine" : "Resume routine", () =>
                                                routineCommand(bridge, profile, item, item.enabled ? "pause" : "resume")
                                            )
                                        }
                                    >
                                        <span />
                                    </button>
                                </span>
                            </div>
                        ))}
                    </div>
                    {loading && (
                        <p className="kw-routine-empty" role="status">
                            Loading routines…
                        </p>
                    )}
                    {!loading && !error && !filtered.length && (
                        <div className="kw-routine-empty">
                            <h4>{jobs.length ? "No matching routines" : "No routines yet"}</h4>
                            <p>
                                {jobs.length
                                    ? "Try another search or show all routines."
                                    : "Create a routine to run an agent on a schedule. Your existing KronOS Agent scheduler runs it and records its history."}
                            </p>
                            <button
                                type="button"
                                className="kw-routine-primary"
                                disabled={!bridge || Boolean(busy)}
                                onClick={create}
                            >
                                <Plus size={14} />
                                Create routine
                            </button>
                        </div>
                    )}
                </div>
                {detail && (
                    <aside className="kw-routine-detail" aria-label="Routine details">
                        <div className="kw-routine-detail-head">
                            <Clock3 size={16} />
                            <h3>{creating ? "Create routine" : routineTitle(job)}</h3>
                            <button
                                type="button"
                                aria-label="Close routine details"
                                disabled={Boolean(busy)}
                                onClick={() => {
                                    setCreating(false);
                                    setSelected(undefined);
                                    historyGeneration.current++;
                                }}
                            >
                                <X size={15} />
                            </button>
                        </div>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                void mutate(
                                    "Save routine",
                                    () => saveRoutine(bridge, profile, values, creating ? undefined : job),
                                    (result) => {
                                        const saved = result as CronJob;
                                        setCreating(false);
                                        setSelected(saved.id);
                                        setValues(routineValues(saved));
                                    }
                                );
                            }}
                        >
                            <label>
                                Name
                                <input
                                    aria-label="Routine name"
                                    maxLength={300}
                                    value={values.name}
                                    disabled={Boolean(busy)}
                                    onChange={(event) => setValue("name", event.target.value)}
                                />
                            </label>
                            <label>
                                Schedule
                                <input
                                    aria-label="Routine schedule"
                                    placeholder="0 9 * * 1-5"
                                    required
                                    maxLength={500}
                                    value={values.schedule}
                                    disabled={Boolean(busy)}
                                    onChange={(event) => setValue("schedule", event.target.value)}
                                />
                                <span>Use a cron expression or a schedule accepted by KronOS Agent.</span>
                            </label>
                            <label>
                                Agent instruction
                                <textarea
                                    aria-label="Routine instruction"
                                    required={!job?.no_agent}
                                    maxLength={100000}
                                    value={values.prompt}
                                    disabled={Boolean(busy)}
                                    onChange={(event) => setValue("prompt", event.target.value)}
                                />
                            </label>
                            {job?.no_agent && (
                                <p>
                                    This is a script-only routine. Its script is preserved and must be edited in the
                                    existing KronOS Agent routine editor.
                                </p>
                            )}
                            <label>
                                Delivery
                                <input
                                    aria-label="Routine delivery"
                                    maxLength={1000}
                                    value={values.deliver}
                                    disabled={Boolean(busy)}
                                    onChange={(event) => setValue("deliver", event.target.value)}
                                />
                                <span>Local or a delivery target already configured in KronOS Agent.</span>
                            </label>
                            <footer>
                                <button
                                    type="submit"
                                    className="kw-routine-primary"
                                    disabled={Boolean(busy) || !bridge}
                                >
                                    Save routine
                                </button>
                                {job && (
                                    <>
                                        <button
                                            type="button"
                                            disabled={Boolean(busy)}
                                            onClick={() =>
                                                void mutate(
                                                    "Run routine",
                                                    () => routineCommand(bridge, profile, job, "trigger"),
                                                    () => {
                                                        void history(job);
                                                    }
                                                )
                                            }
                                        >
                                            <Play size={13} />
                                            Run now
                                        </button>
                                        <button type="button" disabled={Boolean(busy)} onClick={() => void history()}>
                                            <History size={13} />
                                            History
                                        </button>
                                        <button
                                            type="button"
                                            className="kw-routine-delete"
                                            disabled={Boolean(busy)}
                                            onClick={() => setConfirmDelete(true)}
                                        >
                                            <Trash2 size={13} />
                                            Delete
                                        </button>
                                    </>
                                )}
                            </footer>
                        </form>
                        {job?.last_error && <p className="kw-routine-error">Last run: {job.last_error}</p>}
                        {confirmDelete && job && (
                            <div className="kw-routine-confirm">
                                <p>Delete this routine? Future scheduled runs will stop. This cannot be undone.</p>
                                <button
                                    type="button"
                                    className="kw-routine-delete"
                                    disabled={Boolean(busy)}
                                    onClick={() =>
                                        void mutate(
                                            "Delete routine",
                                            () => routineCommand(bridge, profile, job, "delete"),
                                            () => {
                                                setSelected(undefined);
                                                setConfirmDelete(false);
                                            }
                                        )
                                    }
                                >
                                    Delete routine
                                </button>
                                <button type="button" onClick={() => setConfirmDelete(false)}>
                                    Keep routine
                                </button>
                            </div>
                        )}
                        {showHistory && (
                            <section className="kw-routine-history" aria-label="Routine run history">
                                <h4>Run history</h4>
                                {historyLoading && <p role="status">Loading runs…</p>}
                                {historyError && <p role="alert">{historyError}</p>}
                                {!historyLoading && !historyError && !runs.length && <p>No runs recorded yet.</p>}
                                {runs.map((run) => (
                                    <article key={run.id} className="kw-routine-run">
                                        <strong>{run.title || "Routine run"}</strong>
                                        <time>{new Date(run.started_at * 1000).toLocaleString()}</time>
                                        <p>
                                            {run.is_active ? "Running" : run.ended_at ? "Finished" : "Recorded"} ·{" "}
                                            {run.message_count} messages
                                        </p>
                                        {run.preview && <p>{run.preview}</p>}
                                        <small>{run.id}</small>
                                    </article>
                                ))}
                            </section>
                        )}
                    </aside>
                )}
            </div>
        </section>
    );
}
