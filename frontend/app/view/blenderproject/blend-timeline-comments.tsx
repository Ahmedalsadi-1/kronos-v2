// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type BlendTimelineComment = {
    id: string;
    time: number;
    frame: number;
    trackId?: string;
    clipId?: string;
    text: string;
    x: number;
    y: number;
};
export function BlendTimelineComments({
    document: doc,
    state,
    comments,
    fps,
    startFrame,
    onSave,
    onSend,
}: {
    document: Document;
    state: any;
    comments: BlendTimelineComment[];
    fps: number;
    startFrame: number;
    onSave: (comments: BlendTimelineComment[]) => Promise<void>;
    onSend: (payload: { text: string; context: Record<string, unknown> }) => Promise<void>;
}) {
    const [root, setRoot] = useState<HTMLElement>();
    const [, setGeometryRevision] = useState(0);
    const [draft, setDraft] = useState<BlendTimelineComment>();
    const [text, setText] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (!doc?.body) return;
        const update = () => setRoot(doc.querySelector<HTMLElement>(".scene-timeline .timeline-content"));
        update();
        const observer = new MutationObserver(update);
        observer.observe(doc.body, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [doc]);
    useEffect(() => {
        if (!root) return;
        const update = () => setGeometryRevision((value) => value + 1);
        const ruler = root.querySelector(".timeline-ruler");
        const observer = new MutationObserver(update);
        if (ruler)
            observer.observe(ruler, { attributes: true, childList: true, subtree: true, attributeFilter: ["style"] });
        const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
        resize?.observe(root);
        return () => {
            observer.disconnect();
            resize?.disconnect();
        };
    }, [root]);
    useEffect(() => {
        if (!root) return;
        const annotate = (event: PointerEvent) => {
            const target = event.target as HTMLElement;
            if (target.closest(".blend-timeline-comments")) return;
            const active = doc.querySelector('[data-scene-annotation][aria-pressed="true"]');
            if (!state?.annotation?.enabled && !active) return;
            if (!target.closest(".timeline-track,.timeline-ruler")) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            const ruler = root.querySelector<HTMLElement>(".timeline-ruler");
            const ticks = [...ruler.querySelectorAll<HTMLElement>("[data-time]")];
            const tick = ticks.find((tick) => Number(tick.dataset.time) > 0);
            const bounds = ruler.getBoundingClientRect();
            const scale = tick
                ? (tick.getBoundingClientRect().left - bounds.left) / Number(tick.dataset.time)
                : bounds.width / Math.max(1, state?.playback?.duration || 1);
            const time = Math.max(
                0,
                Math.min(state?.playback?.duration ?? Infinity, (event.clientX - bounds.left) / Math.max(1, scale))
            );
            const content = root.getBoundingClientRect();
            const item = {
                id: crypto.randomUUID(),
                time,
                frame: Math.round(time * fps + startFrame),
                trackId: target.closest<HTMLElement>("[data-track-id]")?.dataset.trackId,
                clipId: target.closest<HTMLElement>("[data-clip-id]")?.dataset.clipId,
                text: "",
                x: event.clientX - content.left,
                y: event.clientY - content.top,
            };
            setDraft(item);
            setText("");
            setError("");
        };
        root.addEventListener("pointerdown", annotate, true);
        return () => root.removeEventListener("pointerdown", annotate, true);
    }, [root, state, doc, fps, startFrame]);
    if (!root) return null;
    const markerPosition = (comment: BlendTimelineComment) => {
        const ruler = root.querySelector<HTMLElement>(".timeline-ruler");
        const ticks = ruler ? [...ruler.querySelectorAll<HTMLElement>("[data-time]")] : [];
        const tick = ticks.find((tick) => Number(tick.dataset.time) > 0);
        const bounds = root.getBoundingClientRect();
        const scale =
            tick && ruler
                ? (tick.getBoundingClientRect().left - ruler.getBoundingClientRect().left) / Number(tick.dataset.time)
                : 0;
        const row = [...root.querySelectorAll<HTMLElement>("[data-track-id]")].find(
            (row) => row.dataset.trackId === comment.trackId
        );
        return {
            left: ruler && scale ? ruler.getBoundingClientRect().left - bounds.left + comment.time * scale : comment.x,
            top: row
                ? row.getBoundingClientRect().top - bounds.top + row.getBoundingClientRect().height / 2
                : comment.y,
        };
    };
    return createPortal(
        <div
            className="blend-timeline-comments"
            style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 8 }}
        >
            <style>{`.timeline-content { position: relative; } .blend-timeline-comments button,.blend-timeline-comments textarea { cursor:pointer; font:inherit; color:inherit; border:1px solid #555; background:#29292c; border-radius:5px; padding:5px 8px; } .blend-timeline-comments button:focus-visible,.blend-timeline-comments textarea:focus-visible { outline:2px solid #8ca9df; } .blend-timeline-comments form { position:sticky; left:8px; top:8px; width:min(280px,calc(100vw - 40px)); pointer-events:auto; background:#222224; color:#e5e5e8; border:1px solid #555; border-radius:8px; padding:10px; display:grid; gap:6px; box-shadow:0 4px 16px #0006; } .blend-timeline-comments textarea { min-height:64px; resize:vertical; width:100%; box-sizing:border-box; } .blend-timeline-comments .timeline-comment-marker { position:absolute; pointer-events:auto; border-color:#8ca9df; transform:translate(-50%,-50%); } .blend-timeline-comments .timeline-comment-actions { display:flex; gap:6px; flex-wrap:wrap; }`}</style>
            {comments?.map((comment) => (
                <button
                    key={comment.id}
                    className="timeline-comment-marker"
                    aria-label={`Timeline comment at ${comment.time.toFixed(2)} seconds: ${comment.text}`}
                    style={markerPosition(comment)}
                    onClick={() => {
                        setDraft(comment);
                        setText(comment.text);
                        setError("");
                    }}
                >
                    ●
                </button>
            ))}
            {draft && (
                <form
                    aria-label="Timeline comment"
                    onSubmit={async (event) => {
                        event.preventDefault();
                        if (!text.trim()) return;
                        setBusy(true);
                        setError("");
                        try {
                            await onSave([
                                ...(comments ?? []).filter((comment) => comment.id !== draft.id),
                                { ...draft, text: text.trim() },
                            ]);
                            setDraft(undefined);
                        } catch (error) {
                            setError(String(error.message || error));
                        } finally {
                            setBusy(false);
                        }
                    }}
                >
                    <strong>
                        Comment · {draft.time.toFixed(2)}s · Frame {draft.frame}
                    </strong>
                    <textarea
                        autoFocus
                        aria-label="Timeline comment text"
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        onKeyDown={(event) => {
                            event.stopPropagation();
                            if (event.key === "Escape") setDraft(undefined);
                        }}
                    />
                    {error && <p role="alert">{error}</p>}
                    <div className="timeline-comment-actions">
                        <button disabled={busy || !text.trim()} type="submit">
                            Save comment
                        </button>
                        <button
                            disabled={busy || !text.trim()}
                            type="button"
                            onClick={async () => {
                                setBusy(true);
                                setError("");
                                try {
                                    await onSend({
                                        text: text.trim(),
                                        context: { kind: "timeline", ...draft, text: text.trim() },
                                    });
                                    setDraft(undefined);
                                } catch (error) {
                                    setError(String(error.message || error));
                                } finally {
                                    setBusy(false);
                                }
                            }}
                        >
                            Add to chat
                        </button>
                        {(comments ?? []).some((comment) => comment.id === draft.id) && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                    setBusy(true);
                                    setError("");
                                    try {
                                        await onSave(comments.filter((comment) => comment.id !== draft.id));
                                        setDraft(undefined);
                                    } catch (error) {
                                        setError(String(error.message || error));
                                    } finally {
                                        setBusy(false);
                                    }
                                }}
                            >
                                Delete comment
                            </button>
                        )}
                        <button type="button" onClick={() => setDraft(undefined)}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </div>,
        root
    );
}
