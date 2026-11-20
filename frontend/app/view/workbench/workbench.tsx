// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { ErrorBoundary } from "@/element/errorboundary";
import { ArrowUpRight, LayoutPanelLeft, PanelRight, Search, X } from "lucide-react";
import {
    lazy,
    Suspense,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ComponentType,
} from "react";
import "./workbench-host.css";
import hostStyles from "./workbench-host.css?inline";
import { WorkbenchRecordStateProvider, type WorkbenchRecordState } from "./workbench-record-state";
import {
    resolveWorkbenchSection,
    workbenchSectionInfo,
    WorkbenchSections,
    type WorkbenchPresentation,
    type WorkbenchSection,
} from "./workbench-sections";
import type { WorkbenchSectionProps } from "./workbench-types";
import "./workbench.css";
import coreStyles from "./workbench.css?inline";

const Sections: Record<WorkbenchSection, ComponentType<WorkbenchSectionProps>> = {
    tasks: lazy(async () => ({ default: (await import("./tasks")).TasksSection })),
    projects: lazy(async () => ({ default: (await import("./tasks")).ProjectsSection })),
    mail: lazy(async () => ({ default: (await import("./mail")).MailSection })),
    channels: lazy(async () => ({ default: (await import("./channels")).ChannelsSection })),
    mentions: lazy(async () => ({ default: (await import("./channels")).MentionsSection })),
    documents: lazy(async () => ({ default: (await import("./documents")).DocumentsSection })),
    files: lazy(async () => ({ default: (await import("./documents")).FilesSection })),
    review: lazy(async () => ({ default: (await import("./review")).ReviewSection })),
    routines: lazy(async () => ({ default: (await import("./routines")).RoutinesSection })),
    skills: lazy(async () => ({ default: (await import("./skills")).SkillsSection })),
    calendar: lazy(async () => ({ default: (await import("./calendar")).CalendarSection })),
    calls: lazy(async () => ({ default: (await import("./calls")).CallsSection })),
    crm: lazy(async () => ({ default: (await import("./crm")).CrmSection })),
    databases: lazy(async () => ({ default: (await import("./crm")).DatabasesSection })),
    spreadsheets: lazy(async () => ({ default: (await import("./spreadsheets")).SpreadsheetsSection })),
    forms: lazy(async () => ({ default: (await import("./forms")).FormsSection })),
    booking: lazy(async () => ({ default: (await import("./booking")).BookingSection })),
    sharing: lazy(async () => ({ default: (await import("./sharing")).SharingSection })),
    vault: lazy(async () => ({ default: (await import("./sharing")).VaultSection })),
};

function WorkbenchLoadFailure({ title, retry }: { title: string; retry: () => void; error?: Error }) {
    return (
        <div className="wb-empty" role="alert">
            <h3>Could not open {title.toLowerCase()}</h3>
            <button type="button" onClick={retry}>
                Try again
            </button>
        </div>
    );
}

export function WorkbenchSurface({
    section = "tasks",
    scope,
    recordId,
    presentation = "widget",
    onNavigate,
    onPresentation,
    onExpandRecord,
    onCurrentRecord,
    onDirtyChange,
    onClose,
}: {
    section?: WorkbenchSection;
    scope: string;
    recordId?: string;
    presentation?: WorkbenchPresentation;
    onNavigate?: (section: WorkbenchSection, recordId?: string) => void;
    onPresentation?: (presentation: WorkbenchPresentation) => void;
    onExpandRecord?: (section: WorkbenchSection, recordId?: string) => void;
    onCurrentRecord?: (recordId?: string) => void;
    onDirtyChange?: (dirty: boolean) => void;
    onClose?: () => void;
}) {
    const [current, setCurrent] = useState(section);
    const [visited, setVisited] = useState<WorkbenchSection[]>([section]);
    const [selection, setSelection] = useState<Partial<Record<WorkbenchSection, string>>>({ [section]: recordId });
    const [query, setQuery] = useState("");
    const [recording, setRecording] = useState(false);
    const [attempts, setAttempts] = useState<Partial<Record<WorkbenchSection, number>>>({});
    const [reported, setReported] = useState<{
        scope: string;
        values: Partial<Record<WorkbenchSection, WorkbenchRecordState>>;
    }>({ scope, values: {} });
    const recordStates = reported.scope === scope ? reported.values : {};
    const [transitionError, setTransitionError] = useState("");
    const scopeRef = useRef(scope);
    scopeRef.current = scope;
    const reportRecordState = useCallback(
        (id: WorkbenchSection, state: WorkbenchRecordState) => {
            if (scopeRef.current !== scope) return;
            setReported((previous) => {
                const values = previous.scope === scope ? previous.values : {};
                return values[id]?.recordId === state.recordId && values[id]?.dirty === state.dirty
                    ? previous
                    : { scope, values: { ...values, [id]: state } };
            });
        },
        [scope]
    );
    const dirtySections = Object.entries(recordStates)
        .filter(([, state]) => state.dirty)
        .map(([id]) => id as WorkbenchSection);
    const dirty = dirtySections.length > 0;
    const currentRecord = recordStates[current] ? recordStates[current].recordId : selection[current];
    useLayoutEffect(() => {
        onCurrentRecord?.(currentRecord);
    }, [currentRecord, onCurrentRecord]);
    useLayoutEffect(() => {
        onDirtyChange?.(dirty);
        if (!dirty) setTransitionError("");
    }, [dirty, onDirtyChange]);
    const headingId = useId();
    const container = useRef<HTMLDivElement>(null);
    useEffect(() => {
        setCurrent(section);
        setVisited((previous) => (previous.includes(section) ? previous : [...previous, section]));
        if (recordId != null) setSelection((previous) => ({ ...previous, [section]: recordId }));
    }, [section, recordId]);
    useEffect(() => {
        setSelection({ [section]: recordId });
        setVisited([section]);
        setTransitionError("");
    }, [scope]);
    useEffect(() => {
        setRecording(false);
        const update = (event: CustomEvent<{ scope: string; active: boolean }>) => {
            if (event.detail?.scope === scope) setRecording(Boolean(event.detail.active));
        };
        window.addEventListener("kronos:workbench-recording", update);
        return () => window.removeEventListener("kronos:workbench-recording", update);
    }, [scope]);
    const navigate = (next: string, id?: string) => {
        const valid = resolveWorkbenchSection(next);
        if (id && recordStates[valid]?.dirty) {
            setCurrent(valid);
            setTransitionError("Save or cancel your edits before opening another record.");
            return;
        }
        if (presentation === "panel" && valid === current && onExpandRecord) {
            if (dirty) {
                setTransitionError("Save or cancel your edits before expanding this panel.");
                return;
            }
            onExpandRecord(valid, id);
            return;
        }
        setCurrent(valid);
        setVisited((previous) => (previous.includes(valid) ? previous : [...previous, valid]));
        setSelection((previous) => ({ ...previous, [valid]: id }));
        onNavigate?.(valid, id);
    };
    const info = workbenchSectionInfo(current);
    const groups = [...new Set(WorkbenchSections.map((entry) => entry.group))];
    return (
        <div className="kronos-workbench workbench-shell" data-presentation={presentation} ref={container}>
            <style>{coreStyles + hostStyles}</style>
            <header className="workbench-shell-header">
                <LayoutPanelLeft size={16} aria-hidden="true" />
                <h2 id={headingId}>{info.title}</h2>
                <div className="workbench-shell-tools">
                    {dirty && <span className="workbench-unsaved-label">Unsaved edits</span>}
                    {recording && (
                        <button type="button" className="workbench-recording-status" onClick={() => navigate("calls")}>
                            ● Recording · Open controls
                        </button>
                    )}
                    {onPresentation && (
                        <>
                            <button
                                type="button"
                                title={presentation === "panel" ? "Expand to widget" : "Open as side panel"}
                                aria-label={presentation === "panel" ? "Expand to widget" : "Open as side panel"}
                                disabled={dirty}
                                onClick={() => onPresentation(presentation === "panel" ? "widget" : "panel")}
                            >
                                {presentation === "panel" ? <ArrowUpRight size={15} /> : <PanelRight size={15} />}
                            </button>
                            {info.presentation === "popup" && presentation !== "popup" && (
                                <button type="button" disabled={dirty} onClick={() => onPresentation("popup")}>
                                    Open popup
                                </button>
                            )}
                        </>
                    )}
                    {onClose && (
                        <button type="button" aria-label="Close work panel" onClick={onClose}>
                            <X size={16} />
                        </button>
                    )}
                </div>
            </header>
            {transitionError && (
                <p className="workbench-transition-error" role="status">
                    {transitionError}
                </p>
            )}
            <div className="workbench-shell-body">
                <nav aria-label="Workspace apps" className="workbench-shell-nav">
                    <label className="workbench-nav-search">
                        <Search size={13} aria-hidden="true" />
                        <input
                            aria-label="Find workspace app"
                            placeholder="Find an app"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    {groups.map((group) => {
                        const entries = WorkbenchSections.filter(
                            (entry) => entry.group === group && entry.title.toLowerCase().includes(query.toLowerCase())
                        );
                        return (
                            entries.length > 0 && (
                                <div key={group} className="workbench-nav-group">
                                    <span>{group}</span>
                                    {entries.map((entry) => (
                                        <button
                                            key={entry.id}
                                            type="button"
                                            aria-current={current === entry.id ? "page" : undefined}
                                            data-dirty={recordStates[entry.id]?.dirty || undefined}
                                            onClick={() => navigate(entry.id)}
                                        >
                                            <i className={`fa-solid fa-${entry.icon}`} aria-hidden="true" />
                                            <span>
                                                {entry.title}
                                                {recordStates[entry.id]?.dirty ? " · Unsaved" : ""}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )
                        );
                    })}
                    {query &&
                        !WorkbenchSections.some((entry) => entry.title.toLowerCase().includes(query.toLowerCase())) && (
                            <p>No matching apps.</p>
                        )}
                </nav>
                <main className="workbench-shell-content" aria-labelledby={headingId}>
                    {visited.map((id) => {
                        const Section = Sections[id];
                        return (
                            <section
                                key={`${scope}:${id}`}
                                hidden={current !== id}
                                className="workbench-section-host"
                                aria-label={workbenchSectionInfo(id).title}
                            >
                                <ErrorBoundary
                                    key={attempts[id] || 0}
                                    fallback={
                                        <WorkbenchLoadFailure
                                            title={workbenchSectionInfo(id).title}
                                            retry={() =>
                                                setAttempts((previous) => ({
                                                    ...previous,
                                                    [id]: (previous[id] || 0) + 1,
                                                }))
                                            }
                                        />
                                    }
                                >
                                    <Suspense
                                        fallback={
                                            <p role="status">Opening {workbenchSectionInfo(id).title.toLowerCase()}…</p>
                                        }
                                    >
                                        <WorkbenchRecordStateProvider section={id} onState={reportRecordState}>
                                            <Section
                                                scope={scope}
                                                compact={presentation === "panel"}
                                                recordId={selection[id]}
                                                onOpen={navigate}
                                            />
                                        </WorkbenchRecordStateProvider>
                                    </Suspense>
                                </ErrorBoundary>
                            </section>
                        );
                    })}
                </main>
            </div>
        </div>
    );
}
