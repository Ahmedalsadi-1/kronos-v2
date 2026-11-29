// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { currentDocumentAgentRange, DocumentAgentRangeEvent, type DocumentAgentRange } from "@/types/agent-text-range";
import { useLayoutEffect, useRef, useState, type CSSProperties, type TextareaHTMLAttributes } from "react";
import "./agent-text-ranges.css";

function ReferenceTextLabel({ label }: { label: string }) {
    const [name, ...doing] = label.split(" · ");
    return (
        <>
            <span className="kronos-agent-text-label-name">{name}</span>
            {doing.length > 0 && <span className="kronos-agent-text-label-doing">{doing.join(" · ")}</span>}
        </>
    );
}

export function useDocumentAgentRange(agentRangeKey: string, content: string) {
    const [activity, setActivity] = useState<DocumentAgentRange>();
    useLayoutEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const accept = (next?: DocumentAgentRange) => {
            if (next?.key !== agentRangeKey) return;
            clearTimeout(timer);
            setActivity(next);
            timer = setTimeout(() => setActivity(undefined), Math.max(0, 5000 - (Date.now() - next.at)));
        };
        accept(currentDocumentAgentRange(agentRangeKey));
        const receive = (event: Event) => accept((event as CustomEvent<DocumentAgentRange>).detail);
        window.addEventListener(DocumentAgentRangeEvent, receive);
        return () => {
            clearTimeout(timer);
            window.removeEventListener(DocumentAgentRangeEvent, receive);
        };
    }, [agentRangeKey]);
    return activity?.key === agentRangeKey && activity.content === content ? activity : undefined;
}

export function AgentRangeText({
    text,
    offset,
    activity,
}: {
    text: string;
    offset: number;
    activity?: DocumentAgentRange;
}) {
    if (!activity) return <>{text}</>;
    const start = Math.max(0, activity.span.start - offset),
        end = Math.min(text.length, activity.span.end - offset);
    const caret = activity.span.end >= offset && activity.span.end <= offset + text.length;
    if (end < start || end < 0 || start > text.length) return <>{text}</>;
    return (
        <>
            {text.slice(0, start)}
            <mark className="kronos-agent-text-selection" style={{ color: "inherit" }}>
                {text.slice(start, end)}
            </mark>
            {caret && (
                <span className="kronos-agent-text-caret" style={{ position: "relative" }}>
                    <span
                        className="kronos-agent-text-label"
                        style={{ position: "absolute", top: "calc(100% + 13px)", left: 15 }}
                    >
                        <ReferenceTextLabel label={activity.label} />
                    </span>
                </span>
            )}
            {text.slice(end)}
        </>
    );
}

export function AgentTextarea({
    agentRangeKey,
    ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { agentRangeKey: string }) {
    const activity = useDocumentAgentRange(agentRangeKey, String(props.value ?? ""));
    const [mirrorStyle, setMirrorStyle] = useState<CSSProperties>({});
    const textarea = useRef<HTMLTextAreaElement>(null);
    const mirror = useRef<HTMLDivElement>(null);
    const value = String(props.value ?? "");
    useLayoutEffect(() => {
        const input = textarea.current;
        if (!input) return;
        let disposed = false;
        const sync = () => {
            if (disposed) return;
            const computed = getComputedStyle(input);
            setMirrorStyle({
                font: computed.font,
                letterSpacing: computed.letterSpacing,
                lineHeight: computed.lineHeight,
                padding: computed.padding,
                border: computed.border,
                boxSizing: computed.boxSizing as CSSProperties["boxSizing"],
                width: input.clientWidth || input.offsetWidth,
                height: input.offsetHeight,
                tabSize: computed.tabSize,
                overflowWrap: computed.overflowWrap as CSSProperties["overflowWrap"],
                wordBreak: computed.wordBreak as CSSProperties["wordBreak"],
            });
            if (mirror.current) {
                mirror.current.scrollTop = input.scrollTop;
                mirror.current.scrollLeft = input.scrollLeft;
            }
        };
        const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : undefined;
        resize?.observe(input);
        input.addEventListener("scroll", sync);
        sync();
        document.fonts?.ready.then(sync);
        return () => {
            disposed = true;
            resize?.disconnect();
            input.removeEventListener("scroll", sync);
        };
    }, [value]);
    const span = activity?.content === value ? activity.span : undefined;
    return (
        <div style={{ position: "relative", minWidth: 0, width: "100%" }}>
            <textarea
                {...props}
                ref={textarea}
                style={{ ...props.style, width: "100%", position: "relative", backgroundColor: "transparent" }}
            />
            {span && (
                <div
                    ref={mirror}
                    aria-hidden="true"
                    style={{
                        ...mirrorStyle,
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        whiteSpace: "pre-wrap",
                        overflow: "hidden",
                        color: "transparent",
                        borderColor: "transparent",
                    }}
                >
                    {value.slice(0, span.start)}
                    <mark style={{ color: "transparent", background: "rgba(228,228,231,.16)", outline: "none" }}>
                        {value.slice(span.start, span.end)}
                    </mark>
                    <span style={{ position: "relative", borderLeft: "1.5px solid #e4e4e7", marginLeft: -1.5 }}>
                        <span
                            className="kronos-agent-text-label"
                            style={{
                                position: "absolute",
                                top: "calc(100% + 13px)",
                                left: 15,
                            }}
                        >
                            <ReferenceTextLabel label={activity.label} />
                        </span>
                    </span>
                    {value.slice(span.end) || "\u200b"}
                </div>
            )}
        </div>
    );
}
