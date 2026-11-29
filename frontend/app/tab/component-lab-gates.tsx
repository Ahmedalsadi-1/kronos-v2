// Copyright 2026, KronOS.
import { $gateway } from "@hermes/store/gateway";
import { registerApprovalInlineAnchor, sessionApprovalRequest } from "@hermes/store/prompts";
import { useStore } from "@nanostores/react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ComponentSessions, decideComponentGate, gateChoices, type GateChoice } from "./component-lab-approval";
import styles from "./component-lab.css?inline";

export function ComponentLabGates({ editorDocument }: { editorDocument: Document }) {
    const [anchor, setAnchor] = useState<HTMLElement>();
    const [conversation, setConversation] = useState("");
    const [view, setView] = useState(() => sessionStorage.getItem("kronos-component-lab-view") || "all");
    const sessions = useStore(ComponentSessions);
    const runtime = sessions[conversation];
    const store = useMemo(() => sessionApprovalRequest(runtime ?? "__component_no_session__"), [runtime]);
    const request = useStore(store);
    const gateway = useStore($gateway);
    const [busy, setBusy] = useState<GateChoice>();
    const [error, setError] = useState("");
    const [expanded, setExpanded] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [result, setResult] = useState("");
    const [opened, setOpened] = useState(false);
    useEffect(() => {
        const open = () => setOpened(value => !value);
        const view = editorDocument.defaultView;
        view.addEventListener("kronos:open-approval-gates", open);
        return () => view.removeEventListener("kronos:open-approval-gates", open);
    }, [editorDocument]);
    useEffect(() => {
        setBusy(undefined);
        setError("");
        setConfirm(false);
        setResult("");
    }, [request?.requestId, conversation]);
    useEffect(
        () => (request ? registerApprovalInlineAnchor(request.sessionId) : undefined),
        [request?.sessionId, request?.requestId]
    );
    useLayoutEffect(() => {
        const host = editorDocument.createElement("div");
        host.dataset.componentGateHost = "true";
        host.style.cssText = "position:fixed;z-index:165;pointer-events:auto";
        editorDocument.body.append(host);
        setAnchor(host);
        let frame: number;
        let group: HTMLElement;
        let lastBounds: DOMRect;
        let padding = "";
        const position = () => {
            const controls = editorDocument.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]");
            const composer = controls?.closest<HTMLElement>("[data-kronos-pen-island-bar]");
            const id = controls?.getAttribute("data-kronos-pen-composer-controls") ?? "";
            setConversation((previous) => (previous === id ? previous : id));
            const nextGroup = composer?.parentElement;
            if (group !== nextGroup) {
                if (group) group.style.paddingTop = padding;
                group = nextGroup;
                padding = group?.style.paddingTop || "";
            }
            const bounds = composer?.getBoundingClientRect();
            if (bounds?.width) lastBounds = bounds;
            const isolated = editorDocument.documentElement.dataset.componentLabView === "approval";
            const width = Math.min(lastBounds?.width || 720, editorDocument.documentElement.clientWidth - 32);
            host.style.width = `${width}px`;
            host.style.left = `${lastBounds?.left ?? (editorDocument.documentElement.clientWidth - width) / 2}px`;
            host.style.top = `${isolated ? editorDocument.documentElement.clientHeight - host.offsetHeight - 20 : (lastBounds?.top || editorDocument.documentElement.clientHeight - 24) - host.offsetHeight - 10}px`;
            if (group)
                group.style.paddingTop = host.offsetHeight && !isolated ? `${host.offsetHeight + 10}px` : padding;
            frame = requestAnimationFrame(position);
        };
        position();
        return () => {
            cancelAnimationFrame(frame);
            if (group) group.style.paddingTop = padding;
            host.remove();
        };
    }, [editorDocument]);
    useEffect(() => {
        sessionStorage.setItem("kronos-component-lab-view", view);
        editorDocument.documentElement.dataset.componentLabView = view;
        return () => {
            delete editorDocument.documentElement.dataset.componentLabView;
        };
    }, [editorDocument, view]);
    const decide = async (choice: GateChoice) => {
        if (busy || !request) return;
        setBusy(choice);
        setError("");
        try {
            await decideComponentGate(gateway, request, choice);
            setResult(choice === "deny" ? "Rejected" : "Approved");
            setConfirm(false);
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            setBusy(undefined);
        }
    };
    return (
        <>
            {createPortal(
                <>
                    <style>{styles}</style>
                    <label className="component-lab-selector">
                        Component{" "}
                        <select
                            aria-label="Component selection"
                            value={view}
                            onChange={(event) => {
                                setView(event.target.value);
                                if (event.target.value === "cursors")
                                    window.dispatchEvent(new Event("kronos:cursor-comparison"));
                            }}
                        >
                            <option value="all">All added components</option>
                            <option value="composer">Chat Composer only</option>
                            <option value="approval">Approval Gates only</option>
                            <option value="cursors">Agent Cursors only</option>
                        </select>
                    </label>
                </>,
                editorDocument.body
            )}
            {anchor &&
                createPortal(
                    <section
                        className="component-gates"
                        aria-label="Approval Gates"
                        hidden={
                            !opened && (view === "cursors" || view === "composer" || (!request && view !== "approval" && !result))
                        }
                    >
                        <header>
                            <span className="component-gate-dot" />
                            <strong>Approval gates</strong>
                            {opened && <button type="button" aria-label="Close approval gates" onClick={() => setOpened(false)}>×</button>}
                            <span>{request ? "1 waiting" : result || "No pending requests"}</span>
                        </header>
                        {request ? (
                            <>
                                <div className="component-gate-agent">
                                    KronOS Agent <span>· permission required</span>
                                </div>
                                <p>{request.description || "Review this action before the agent continues."}</p>
                                <button
                                    className="component-gate-details"
                                    aria-expanded={expanded}
                                    onClick={() => setExpanded(!expanded)}
                                >
                                    {expanded ? "Hide details" : "Review action"}
                                </button>
                                {expanded && <pre>{request.command}</pre>}
                                {!gateway && (
                                    <p role="status">
                                        Agent disconnected. Decisions will be available after reconnecting.
                                    </p>
                                )}
                                {error && (
                                    <p className="component-gate-error" role="alert">
                                        {error}
                                    </p>
                                )}
                                {confirm ? (
                                    <div className="component-gate-confirm">
                                        <p>
                                            Always allow this action? This saves a permanent rule in the agent
                                            configuration.
                                        </p>
                                        <button disabled={!!busy} onClick={() => setConfirm(false)}>
                                            Cancel
                                        </button>
                                        <button disabled={!!busy || !gateway} onClick={() => void decide("always")}>
                                            {busy ? "Saving…" : "Always allow"}
                                        </button>
                                    </div>
                                ) : (
                                    <footer>
                                        {gateChoices(request).map((choice) => (
                                            <button
                                                key={choice}
                                                disabled={!!busy || !gateway}
                                                data-primary={choice === "once" || undefined}
                                                onClick={() =>
                                                    choice === "always" ? setConfirm(true) : void decide(choice)
                                                }
                                            >
                                                {busy === choice
                                                    ? "Submitting…"
                                                    : {
                                                          once: "Approve once",
                                                          session: "Allow this session",
                                                          always: "Always allow",
                                                          deny: "Reject",
                                                      }[choice]}
                                            </button>
                                        ))}
                                    </footer>
                                )}
                            </>
                        ) : (
                            <p role="status">
                                {result
                                    ? `${result}. The agent can continue according to your decision.`
                                    : "Real requests from this conversation appear here when the agent needs permission."}
                            </p>
                        )}
                    </section>,
                    anchor
                )}
        </>
    );
}
