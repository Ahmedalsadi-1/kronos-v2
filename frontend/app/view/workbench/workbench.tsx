// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { ErrorBoundary } from "@/element/errorboundary";
import { ArrowUpRight, X } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import "./workbench-host.css";
import hostStyles from "./workbench-host.css?inline";
import { WorkbenchRecordStateProvider, type WorkbenchRecordState } from "./workbench-record-state";
import {
    resolveWorkbenchSection,
    workbenchSectionInfo,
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
    mentions: lazy(async () => ({ default: (await import("./channels")).MentionsSection })),
    documents: lazy(async () => ({ default: (await import("./documents")).DocumentsSection })),
    files: lazy(async () => ({ default: (await import("./documents")).FilesSection })),
    review: lazy(async () => ({ default: (await import("./review")).ReviewSection })),
    routines: lazy(async () => ({ default: (await import("./routines")).RoutinesSection })),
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
    repoPath,
    reviewContext,
    credentialIntent,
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
    repoPath?: string;
    reviewContext?: WorkbenchSectionProps["reviewContext"];
    credentialIntent?: WorkbenchSectionProps["credentialIntent"];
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
    return (
        <div className="kronos-workbench workbench-shell" data-presentation={presentation} ref={container}>
            <style>{coreStyles + hostStyles}</style>
            {(dirty || recording || onClose || (onPresentation && presentation !== "widget")) && (
                <div className="workbench-surface-actions">
                    {dirty && <span className="workbench-unsaved-label">Unsaved edits</span>}
                    {recording && (
                        <button type="button" className="workbench-recording-status" onClick={() => navigate("calls")}>
                            ● Recording · Open controls
                        </button>
                    )}
                    {onPresentation && presentation !== "widget" && (
                        <button
                            type="button"
                            title="Expand to widget"
                            aria-label="Expand to widget"
                            disabled={dirty}
                            onClick={() => onPresentation("widget")}
                        >
                            <ArrowUpRight size={15} />
                        </button>
                    )}
                    {onClose && (
                        <button type="button" aria-label="Close work panel" onClick={onClose}>
                            <X size={16} />
                        </button>
                    )}
                </div>
            )}
            {transitionError && (
                <p className="workbench-transition-error" role="status">
                    {transitionError}
                </p>
            )}
            <div className="workbench-shell-body">
                <main className="workbench-shell-content" aria-label={info.title}>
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
                                                repoPath={id === "review" ? repoPath : undefined}
                                                reviewContext={id === "review" ? reviewContext : undefined}
                                                credentialIntent={id === "vault" ? credentialIntent : undefined}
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
