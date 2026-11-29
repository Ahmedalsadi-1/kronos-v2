// Copyright 2026, KronOS.
import { $compactingSessions } from "@hermes/store/compaction";
import { $sessionStates } from "@hermes/store/session-states";
import type { ContextBreakdown } from "@hermes/types/hermes";
import { useStore } from "@nanostores/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ApprovedContextCompaction } from "./approved-context-compaction";
import styles from "./component-context.css?inline";
import { ComponentSessions } from "./component-lab-approval";
import { nativeBotGateway } from "./os-pen-bot-runtime";

export function ComponentContext({
    editorDocument,
    conversationId,
    running,
    model,
}: {
    editorDocument: Document;
    conversationId?: string;
    running: boolean;
    model: string;
}) {
    const sessions = useStore(ComponentSessions);
    const states = useStore($sessionStates);
    const compacting = useStore($compactingSessions);
    const runtime = sessions[conversationId];
    const usage = runtime ? states[runtime]?.usage : null;
    const [data, setData] = useState<ContextBreakdown>();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [manualBusy, setManualBusy] = useState(false);
    const [open, setOpen] = useState(false);
    const [pinned, setPinned] = useState(false);
    const [position, setPosition] = useState({ left: 0, bottom: 0 });
    const trigger = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout>>(null);
    const generation = useRef(0);
    const busy = manualBusy || Boolean(runtime && compacting[runtime]);
    const refresh = useCallback(async () => {
        if (!runtime) return;
        const current = generation.current;
        setLoading(true);
        try {
            const gateway = await nativeBotGateway();
            const next = await gateway.request<ContextBreakdown>("session.context_breakdown", { session_id: runtime });
            if (generation.current !== current) return;
            setData(next);
            setError("");
        } catch (failure) {
            if (generation.current === current) setError(String(failure));
        } finally {
            if (generation.current === current) setLoading(false);
        }
    }, [runtime]);
    useEffect(() => {
        generation.current += 1;
        setData(undefined);
        setError("");
        setManualBusy(false);
        return () => {
            generation.current += 1;
        };
    }, [runtime]);
    useEffect(() => {
        if (!runtime || running || busy) return;
        void refresh();
    }, [runtime, running, busy, refresh, open, usage?.context_used, usage?.context_max]);
    useEffect(() => () => clearTimeout(closeTimer.current), []);
    useLayoutEffect(() => {
        if (!open) return;
        const measure = () => {
            const rect = trigger.current?.getBoundingClientRect();
            if (rect)
                setPosition({
                    left: Math.max(8, Math.min(rect.right - 370, editorDocument.documentElement.clientWidth - 378)),
                    bottom: editorDocument.documentElement.clientHeight - rect.top + 10,
                });
        };
        measure();
        editorDocument.defaultView.addEventListener("resize", measure);
        const outside = (event: PointerEvent) => {
            if (!panel.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) {
                setOpen(false);
                setPinned(false);
            }
        };
        const keys = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                trigger.current?.focus();
                setOpen(false);
                setPinned(false);
            }
        };
        editorDocument.addEventListener("pointerdown", outside, true);
        editorDocument.addEventListener("keydown", keys);
        return () => {
            editorDocument.defaultView.removeEventListener("resize", measure);
            editorDocument.removeEventListener("pointerdown", outside, true);
            editorDocument.removeEventListener("keydown", keys);
        };
    }, [editorDocument, open]);
    const compact = async () => {
        if (!runtime || busy || running) return;
        setManualBusy(true);
        setError("");
        const current = generation.current;
        try {
            const gateway = await nativeBotGateway();
            const result = await gateway.request<{ compressed?: boolean; message?: string }>(
                "session.compress",
                { session_id: runtime },
                120000
            );
            if (current !== generation.current) return;
            if (result?.compressed === false)
                throw new Error(result.message || "The session could not be compacted yet.");
            await refresh();
        } catch (failure) {
            if (current === generation.current) setError(String(failure));
        } finally {
            if (current === generation.current) setManualBusy(false);
        }
    };
    const used = usage?.context_used ?? data?.context_used;
    const limit = usage?.context_max ?? data?.context_max;
    const available = Number.isFinite(used) && Number.isFinite(limit) && limit > 0;
    const percent = available ? Math.min(100, Math.max(0, (used / limit) * 100)) : null;
    const entries = (data?.categories || []).map((category) => ({
        id: category.id,
        kind:
            category.id === "system_prompt"
                ? "system"
                : ["tool_definitions", "mcp", "subagent_definitions"].includes(category.id)
                  ? "tools"
                  : category.id === "conversation"
                    ? "assistant"
                    : "file",
        label: category.label,
        tokens: category.tokens,
    }));
    const enter = () => {
        clearTimeout(closeTimer.current);
        setOpen(true);
    };
    const leave = () => {
        if (!pinned) closeTimer.current = setTimeout(() => setOpen(false), 180);
    };
    return (
        <>
            <style>{styles}</style>
            <button
                ref={trigger}
                type="button"
                className="component-context-trigger"
                aria-label={percent == null ? "Context usage unavailable" : `Context usage: ${Math.round(percent)}%`}
                aria-haspopup="dialog"
                aria-expanded={open}
                onMouseEnter={enter}
                onMouseLeave={leave}
                onFocus={enter}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                    event.stopPropagation();
                    event.nativeEvent.stopImmediatePropagation();
                    clearTimeout(closeTimer.current);
                    setPinned(!pinned);
                    setOpen(!pinned);
                }}
            >
                <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" opacity=".2" />
                    <circle
                        cx="10"
                        cy="10"
                        r="7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        pathLength="100"
                        strokeDasharray={`${percent ?? 0} 100`}
                        transform="rotate(-90 10 10)"
                    />
                </svg>
            </button>
            {open &&
                createPortal(
                    <div
                        ref={panel}
                        className="component-context-popup"
                        role="dialog"
                        aria-label="Context compaction"
                        style={position}
                        onMouseEnter={enter}
                        onMouseLeave={leave}
                    >
                        <div data-context-unknown={!available || undefined} inert={!available}>
                            <ApprovedContextCompaction
                                className=""
                                entries={entries}
                                limit={available ? limit : 1}
                                model={data?.model || model}
                                title="Context"
                                compacting={busy ? entries.map((entry) => entry.id) : []}
                                rows={5}
                                onCompact={available && !running && !busy && runtime ? compact : undefined}
                            />
                        </div>
                        {!available && (
                            <p className="component-context-note" role="status">
                                {!runtime
                                    ? "Send a message to start tracking this chat’s context."
                                    : loading
                                      ? "Loading context usage…"
                                      : "Context usage is not available yet."}
                            </p>
                        )}
                        {data && (
                            <p className="component-context-note">
                                Context categories are backend estimates; the ring uses measured usage when available.
                            </p>
                        )}
                        {(busy || running) && (
                            <p className="component-context-note" role="status">
                                {busy ? "Compacting context…" : "Compaction is available when this turn finishes."}
                            </p>
                        )}
                        {error && (
                            <div className="component-context-error" role="alert">
                                {error}
                                <button type="button" onClick={() => void refresh()}>
                                    Retry
                                </button>
                            </div>
                        )}
                    </div>,
                    editorDocument.body
                )}
        </>
    );
}
