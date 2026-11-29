import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    CornerDownLeft,
    LoaderCircle,
    MoreHorizontal,
    MousePointer2,
    RefreshCw,
    Send,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { imageInputPoint } from "../lib/image-input-point";
import type { KronosHostClient } from "../lib/kronos-client";
import type { Surface } from "../types";
import { RemoteTrackpad } from "./remote-trackpad";

export function DesktopWindow({
    surface,
    client,
    onClose,
}: {
    surface: Surface;
    client: KronosHostClient;
    onClose: () => void;
}) {
    const [frame, setFrame] = useState(surface.previewUrl || "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [text, setText] = useState("");
    const [control, setControl] = useState(false);
    const [toolsOpen, setToolsOpen] = useState(false);
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const [fresh, setFresh] = useState(false);
    const [address, setAddress] = useState("");
    const addressEditing = useRef(false);
    const pointerInitialized = useRef(false);
    const [dimensions, setDimensions] = useState<{ width: number; height: number }>();
    const image = useRef<HTMLImageElement>(null);
    const alive = useRef(true);
    const inFlight = useRef(false);
    const pendingAction = useRef<Record<string, unknown> | undefined>(undefined);
    const textInput = useRef<HTMLInputElement>(null);
    const pointer = useRef({ x: 0, y: 0 });
    const [cursor, setCursor] = useState({ x: 0, y: 0 });
    const frameArea = useRef<HTMLDivElement>(null);
    const [imageArea, setImageArea] = useState<{ x: number; y: number; width: number; height: number }>();
    const measureImage = () => {
        const img = image.current,
            parent = frameArea.current;
        if (!img?.naturalWidth || !parent) return;
        const bounds = img.getBoundingClientRect(),
            container = parent.getBoundingClientRect();
        const scale = Math.min(bounds.width / img.naturalWidth, bounds.height / img.naturalHeight);
        const width = img.naturalWidth * scale,
            height = img.naturalHeight * scale;
        setImageArea({
            x: bounds.left - container.left + (bounds.width - width) / 2,
            y: bounds.top - container.top + (bounds.height - height) / 2,
            width,
            height,
        });
    };
    useEffect(() => {
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureImage) : undefined;
        if (frameArea.current) observer?.observe(frameArea.current);
        measureImage();
        return () => observer?.disconnect();
    }, [frame, control, keyboardOpen]);
    const hoverBusy = useRef(false);
    const pendingHover = useRef<{ x: number; y: number } | undefined>(undefined);
    const controlRef = useRef(control);
    controlRef.current = control;
    const hover = async () => {
        if (hoverBusy.current || !pendingHover.current || !controlRef.current || !alive.current) return;
        const point = pendingHover.current;
        pendingHover.current = undefined;
        hoverBusy.current = true;
        try {
            await client.agentApi("/mobile/workspace/input", {
                method: "POST",
                body: JSON.stringify({ action: "hover", blockId: surface.desktopBlockId, ...point }),
            });
        } catch (reason) {
            if (alive.current) setError(reason instanceof Error ? reason.message : String(reason));
        } finally {
            hoverBusy.current = false;
            if (pendingHover.current && controlRef.current && alive.current) void hover();
        }
    };
    useEffect(() => {
        if (!control) {
            setKeyboardOpen(false);
            pendingHover.current = undefined;
        }
    }, [control]);
    useEffect(() => {
        if (keyboardOpen && control) textInput.current?.focus();
    }, [keyboardOpen, control]);
    const act = async (input?: Record<string, unknown>, quiet = false) => {
        if (inFlight.current) {
            if (input) pendingAction.current = input;
            return;
        }
        inFlight.current = true;
        if (!quiet) setBusy(true);
        try {
            const result = await client.agentApi<{ frame: string; width: number; height: number; url?: string }>(
                input
                    ? "/mobile/workspace/input"
                    : `/mobile/workspace/frame?block=${encodeURIComponent(surface.desktopBlockId!)}`,
                input ? { method: "POST", body: JSON.stringify({ ...input, blockId: surface.desktopBlockId }) } : {}
            );
            if (alive.current) {
                setFrame(result.frame);
                setError("");
                setFresh(true);
                setDimensions({ width: result.width, height: result.height });
                if (result.url && !addressEditing.current) setAddress(result.url);
                if (!pointerInitialized.current) {
                    pointerInitialized.current = true;
                    pointer.current = { x: Math.round(result.width / 2), y: Math.round(result.height / 2) };
                    setCursor(pointer.current);
                }
                if (input?.action === "type") setText("");
            }
        } catch (reason) {
            if (alive.current) {
                setError(reason instanceof Error ? reason.message : String(reason));
                setFresh(false);
            }
        } finally {
            inFlight.current = false;
            if (alive.current) setBusy(false);
            const next = pendingAction.current;
            pendingAction.current = undefined;
            if (next && alive.current) void act(next);
        }
    };
    useEffect(() => {
        alive.current = true;
        pointerInitialized.current = false;
        void act();
        const timer = window.setInterval(() => {
            if (!document.hidden && !addressEditing.current) void act(undefined, true);
        }, 2500);
        return () => {
            window.clearInterval(timer);
            pendingAction.current = undefined;
            alive.current = false;
        };
    }, [surface.id, client]);
    return (
        <section className="kronos-desktop-window" role="dialog" aria-modal="true" aria-label={surface.title}>
            <header>
                <button type="button" onClick={onClose} aria-label="Back to canvas">
                    <ArrowLeft />
                </button>
                <strong>{surface.title}</strong>
                <button
                    type="button"
                    aria-expanded={toolsOpen}
                    onClick={() => setToolsOpen(!toolsOpen)}
                    aria-label="Window tools"
                >
                    <MoreHorizontal />
                </button>
            </header>
            {toolsOpen && (
                <div className="kronos-window-tools">
                    <span>{surface.hostLabel}</span>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                            setToolsOpen(false);
                            void act();
                        }}
                    >
                        <RefreshCw />
                        Refresh live view
                    </button>
                </div>
            )}
            <div className="kronos-desktop-mode">
                <span>{surface.hostLabel}</span>
                <button
                    type="button"
                    aria-pressed={control}
                    disabled={!fresh || !dimensions?.width || !dimensions?.height}
                    onClick={() => setControl(!control)}
                >
                    {control ? "Control enabled" : "Take control"}
                </button>
            </div>
            {surface.kind === "browser" && (
                <form
                    className="kronos-browser-bar"
                    onSubmit={(event) => {
                        event.preventDefault();
                        const value = address.trim();
                        if (!value) return;
                        const url = /^https?:\/\//i.test(value)
                            ? value
                            : value.includes(".") && !/\s/.test(value)
                              ? `https://${value}`
                              : `https://www.google.com/search?q=${encodeURIComponent(value)}`;
                        addressEditing.current = false;
                        void act({ action: "navigate", url });
                    }}
                >
                    <button
                        type="button"
                        aria-label="Browser back"
                        disabled={busy}
                        onClick={() => void act({ action: "back" })}
                    >
                        <ArrowLeft />
                    </button>
                    <button
                        type="button"
                        aria-label="Browser forward"
                        disabled={busy}
                        onClick={() => void act({ action: "forward" })}
                    >
                        <ArrowRight />
                    </button>
                    <input
                        aria-label="Browser address"
                        placeholder="Search or enter address"
                        value={address}
                        inputMode="url"
                        autoCapitalize="none"
                        autoCorrect="off"
                        onFocus={() => {
                            addressEditing.current = true;
                        }}
                        onBlur={() => {
                            addressEditing.current = false;
                        }}
                        onChange={(event) => setAddress(event.target.value)}
                    />
                    <button type="submit" disabled={busy || !address.trim()} aria-label="Go to address">
                        <CornerDownLeft />
                    </button>
                    <button
                        type="button"
                        aria-label="Reload page"
                        disabled={busy}
                        onClick={() => void act({ action: "reload" })}
                    >
                        <RefreshCw />
                    </button>
                </form>
            )}
            <div className="kronos-desktop-image" ref={frameArea}>
                {frame && (
                    <img
                        ref={image}
                        src={frame}
                        alt={`Live ${surface.title}`}
                        onLoad={measureImage}
                        onClick={(event) => {
                            if (!control || !fresh || busy || !image.current || !dimensions) return;
                            const bounds = image.current.getBoundingClientRect();
                            const point = imageInputPoint({
                                bounds,
                                naturalWidth: image.current.naturalWidth,
                                naturalHeight: image.current.naturalHeight,
                                ...dimensions,
                                clientX: event.clientX,
                                clientY: event.clientY,
                            });
                            if (point) {
                                pointer.current = point;
                                setCursor(point);
                                void act({ action: "click", ...point });
                            }
                        }}
                    />
                )}
                {control && fresh && imageArea && dimensions && (
                    <MousePointer2
                        className="remote-pointer"
                        aria-hidden="true"
                        style={{
                            left: imageArea.x + (cursor.x / dimensions.width) * imageArea.width,
                            top: imageArea.y + (cursor.y / dimensions.height) * imageArea.height,
                        }}
                    />
                )}
                {busy && (
                    <span role="status">
                        <LoaderCircle className="spin" />
                        Updating live view…
                    </span>
                )}
            </div>
            {error && <p role="alert">{error}</p>}
            {control && (
                <RemoteTrackpad
                    disabled={busy || !fresh}
                    keyboardOpen={keyboardOpen}
                    onInteract={() => setKeyboardOpen(false)}
                    onMove={(dx, dy) => {
                        if (!dimensions) return;
                        pointer.current = {
                            x: Math.max(0, Math.min(dimensions.width - 1, Math.round(pointer.current.x + dx * 2))),
                            y: Math.max(0, Math.min(dimensions.height - 1, Math.round(pointer.current.y + dy * 2))),
                        };
                        pendingHover.current = pointer.current;
                        setCursor(pointer.current);
                        void hover();
                    }}
                    onClick={() => void act({ action: "click", ...pointer.current })}
                    onDoubleClick={() => void act({ action: "click", clickType: "double", ...pointer.current })}
                    onRightClick={() => void act({ action: "click", button: "right", ...pointer.current })}
                    onKeyboard={() => setKeyboardOpen(!keyboardOpen)}
                />
            )}
            <form
                hidden={!control || !keyboardOpen}
                onSubmit={(event) => {
                    event.preventDefault();
                    if (text.trim()) void act({ action: "type", text });
                }}
            >
                <input
                    ref={textInput}
                    aria-label="Type in connected window"
                    placeholder="Type in this window…"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    disabled={!control}
                />
                <button type="submit" disabled={!control || busy || !text.trim()} aria-label="Send text">
                    <Send />
                </button>
            </form>
            <nav aria-label="Window keys" hidden={!control || !keyboardOpen}>
                <button
                    type="button"
                    disabled={!control || busy}
                    onClick={() => void act({ action: "key", key: "Enter" })}
                >
                    <CornerDownLeft />
                    Enter
                </button>
                <button
                    type="button"
                    disabled={!control || busy}
                    onClick={() => void act({ action: "key", key: "Escape" })}
                >
                    Esc
                </button>
                <button
                    type="button"
                    aria-label="Scroll up"
                    disabled={!control || busy}
                    onClick={() => void act({ action: "scroll", amount: -400 })}
                >
                    <ArrowUp />
                </button>
                <button
                    type="button"
                    aria-label="Scroll down"
                    disabled={!control || busy}
                    onClick={() => void act({ action: "scroll", amount: 400 })}
                >
                    <ArrowDown />
                </button>
            </nav>
        </section>
    );
}
