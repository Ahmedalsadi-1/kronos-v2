import { subscribeAgentActivityStream } from "@/types/agent-activity";
import { mountAgentCursor } from "@/util/agent-cursor-feedback";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./component-lab-cursors.css?inline";
import { KronOSV2AgentPointerEvent, type KronOSV2AgentPointerDetail } from "./os-kronos-v2-agent-pointer-event";
import pointerStyles from "./os-kronos-v2-agent-pointer.css?inline";

type Sample = {
    x: number;
    y: number;
    action: string;
    label: string;
    kind: string;
    existingLabel?: string;
    received: number;
    sequence: number;
};

export function ComponentLabCursors() {
    const [open, setOpen] = useState(false);
    const [sample, setSample] = useState<Sample>();
    const [paint, setPaint] = useState(0);
    const browserHost = useRef<HTMLDivElement>(null);
    const browser = useRef<ReturnType<typeof mountAgentCursor>>(null);
    const count = useRef(0);
    useEffect(() => {
        let expiry: ReturnType<typeof setTimeout>;
        const receive = (point: { x: number; y: number }, action: string, label: string, kind: string) => {
            if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
            clearTimeout(expiry);
            setSample({
                x: Math.max(0, Math.min(1, point.x)),
                y: Math.max(0, Math.min(1, point.y)),
                action,
                label,
                kind,
                received: performance.now(),
                sequence: ++count.current,
            });
            expiry = setTimeout(() => setSample(undefined), 3000);
        };
        const design = (event: Event) => {
            const detail = (event as CustomEvent<KronOSV2AgentPointerDetail>).detail;
            if (!detail?.point) return;
            receive(
                { x: detail.point.x / innerWidth, y: detail.point.y / innerHeight },
                detail.action,
                "Design agent",
                "Design · exact workspace pointer"
            );
        };
        const unsubscribe = subscribeAgentActivityStream((activity) => {
            if (!activity.point || !["running", "verifying"].includes(activity.phase)) return;
            const root = activity.blockid
                ? document.querySelector<HTMLElement>(`[data-live-blockid="${CSS.escape(activity.blockid)}"]`)
                : undefined;
            const surface = root?.querySelector<HTMLElement>("webview") ?? root;
            if (!surface?.clientWidth || !surface.clientHeight) return;
            receive(
                { x: activity.point.x / surface.clientWidth, y: activity.point.y / surface.clientHeight },
                activity.action,
                String(activity.source),
                `${activity.surface} · activity point`
            );
        });
        const toggle = () => setOpen(true);
        window.addEventListener(KronOSV2AgentPointerEvent, design);
        window.addEventListener("kronos:cursor-comparison", toggle);
        return () => {
            clearTimeout(expiry);
            unsubscribe();
            window.removeEventListener(KronOSV2AgentPointerEvent, design);
            window.removeEventListener("kronos:cursor-comparison", toggle);
        };
    }, []);
    useEffect(() => {
        if (!open || !browserHost.current) return;
        browser.current = mountAgentCursor(browserHost.current);
        return () => {
            browser.current?.destroy();
            browser.current = undefined;
        };
    }, [open]);
    useEffect(() => {
        if (!sample) {
            browser.current?.clear();
            return;
        }
        const host = browserHost.current;
        if (host && !sample.kind.startsWith("Design"))
            browser.current?.update(
                { x: 28 + sample.x * (host.clientWidth - 150), y: 36 + sample.y * (host.clientHeight - 110) },
                `${sample.label} · ${sample.action}`,
                ["click", "doubleClick"].includes(sample.action)
            );
        if (sample.kind.startsWith("Design")) browser.current?.clear();
        const frame = requestAnimationFrame(() => {
            setPaint(Math.round((performance.now() - sample.received) * 10) / 10);
            const name = document.querySelector(".kronos-v2-agent-indicator .kronos-v2-agent-name")?.firstChild
                ?.textContent;
            if (name && sample.kind.startsWith("Design") && sample.existingLabel !== name)
                setSample((current) =>
                    current?.sequence === sample.sequence ? { ...current, existingLabel: name } : current
                );
        });
        return () => cancelAnimationFrame(frame);
    }, [sample, open]);
    return createPortal(
        <>
            <style>
                {pointerStyles}
                {styles}
            </style>
            <button className="cursor-lab-launch" onClick={() => setOpen(true)}>
                Compare agent cursors
            </button>
            {open && (
                <section className="cursor-lab" aria-label="Live agent cursor comparison">
                    <header>
                        <div>
                            <strong>Agent cursors · live comparison</strong>
                            <p>Both sides receive the same real activity. No simulated movement.</p>
                        </div>
                        <button onClick={() => setOpen(false)} aria-label="Close cursor comparison">
                            Close
                        </button>
                    </header>
                    <div className="cursor-lab-columns">
                        {[false, true].map((proposed) => (
                            <article key={String(proposed)}>
                                <h2>{proposed ? "Component · proposed" : "Current KronOS · existing"}</h2>
                                <p>
                                    {proposed
                                        ? "Direct position updates · agent + action label"
                                        : "Design: 150 ms easing · Browser: existing spring renderer"}
                                </p>
                                <div className="cursor-lab-stage" ref={!proposed ? browserHost : undefined}>
                                    {!sample && (
                                        <span className="cursor-lab-wait">
                                            Waiting for real agent activity…
                                            <small>Run a design or browser task in this Component Lab.</small>
                                        </span>
                                    )}
                                    {sample && (proposed || sample.kind.startsWith("Design")) && (
                                        <div
                                            className={proposed ? "cursor-lab-proposed" : "kronos-v2-agent-pointer"}
                                            style={
                                                {
                                                    left: `calc(28px + ${sample.x} * (100% - 150px))`,
                                                    top: `calc(36px + ${sample.y} * (100% - 110px))`,
                                                    position: "absolute",
                                                    "--agent-indicator-color": "#49d9c9",
                                                } as React.CSSProperties
                                            }
                                        >
                                            <svg width="25" height="29" viewBox="0 0 19 22">
                                                <path d="M2 2 16.5 10 10.2 11.2 7.2 18.6 2 2Z" />
                                            </svg>
                                            <span className={proposed ? "cursor-lab-label" : "kronos-v2-agent-name"}>
                                                {proposed ? sample.label : sample.existingLabel || "Design agent"}
                                                {proposed && <small>{sample.action}</small>}
                                            </span>
                                            {["click", "doubleClick"].includes(sample.action) && (
                                                <i key={sample.sequence} className="kronos-v2-agent-action" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                    <footer>
                        {sample
                            ? `${sample.kind} · ${sample.action} · event → next frame ${paint} ms`
                            : "Idle · no active pointer coordinates"}
                        <p>
                            Recommendation: retain design identity and target feedback; test direct motion for precise
                            actions. This frame timing excludes backend and capture latency.
                        </p>
                    </footer>
                </section>
            )}
        </>,
        document.body
    );
}
