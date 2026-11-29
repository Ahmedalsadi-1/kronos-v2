// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { BlenderFrame } from "@/types/blender";
import { useEffect, useRef, useState } from "react";
import { blenderKey, blenderPointer } from "./blender-editor-input";
import { BlenderSurfaceControls } from "./blender-surface-controls";

export function BlenderEditor({
    windowId,
    areaId,
    regionId,
    descriptor,
    sectionId,
    inline = false,
}: {
    inline?: boolean;
    windowId: string;
    areaId?: string;
    regionId?: string;
    descriptor?: Record<string, unknown>;
    sectionId?: string;
}) {
    const [wholeWindow, setWholeWindow] = useState(!areaId && !regionId);
    const [snapshots, setSnapshots] = useState(false);
    const [frame, setFrame] = useState<BlenderFrame>();
    const [error, setError] = useState("");
    const [visible, setVisible] = useState(true);
    const image = useRef<HTMLImageElement>(null);
    const surface = useRef<HTMLDivElement>(null);
    const inputQueue = useRef(Promise.resolve());
    const point = useRef({ x: 0.5, y: 0.5 });
    const buttons = useRef(new Set<number>());
    const keys = useRef(new Set<string>());
    const lastMotion = useRef(0);
    const tablet = useRef<Record<string, unknown>>({});
    const focusNative = (active: boolean) =>
        void getApi()
            .blenderWorkspace({
                operation: "focus",
                payload: { active, sectionId: sectionId || `${windowId}:${areaId}:${regionId}` },
            })
            .catch((error) => setError(String(error.message || error)));
    useEffect(
        () => () => {
            void getApi()
                .blenderWorkspace({
                    operation: "focus",
                    payload: { active: false, sectionId: sectionId || `${windowId}:${areaId}:${regionId}` },
                })
                .catch(() => {});
        },
        [windowId, areaId, regionId, sectionId]
    );
    useEffect(() => {
        let intersects = true;
        const update = () => setVisible(intersects && !document.hidden);
        const observer = new IntersectionObserver(([entry]) => {
            intersects = entry.isIntersecting;
            update();
        });
        if (surface.current) observer.observe(surface.current);
        document.addEventListener("visibilitychange", update);
        update();
        return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", update);
        };
    }, []);
    useEffect(() => {
        if (!visible) return;
        let disposed = false;
        let timer: ReturnType<typeof setTimeout>;
        const capture = async () => {
            try {
                const next = (await getApi().blenderWorkspace({
                    operation: "frame",
                    payload: {
                        windowId,
                        areaId,
                        regionId,
                        descriptor,
                        sectionId,
                        scope: wholeWindow ? "window" : "section",
                        capture: snapshots ? "snapshot" : "native",
                    },
                })) as BlenderFrame;
                if (!disposed) {
                    setFrame(next);
                    setError("");
                }
            } catch (error) {
                if (!disposed) setError(error instanceof Error ? error.message : String(error));
            } finally {
                if (!disposed) timer = setTimeout(capture, 100);
            }
        };
        void capture();
        return () => {
            disposed = true;
            clearTimeout(timer);
        };
    }, [windowId, areaId, regionId, descriptor, sectionId, wholeWindow, snapshots, visible]);
    const send = (payload: Record<string, unknown>) => {
        const request = {
            windowId: frame?.target?.windowId || windowId,
            descriptor,
            sectionId,
            areaId: wholeWindow ? undefined : frame?.target?.areaId || areaId,
            regionId: wholeWindow ? undefined : frame?.target?.regionId || regionId,
            target: wholeWindow ? "window" : regionId && !areaId ? "global" : undefined,
            ...point.current,
            ...payload,
        };
        inputQueue.current = inputQueue.current
            .catch(() => {})
            .then(async () => {
                await getApi().blenderWorkspace({ operation: "input", payload: request });
            })
            .catch((error) => setError(error instanceof Error ? error.message : String(error)));
    };
    const pointer = (event: React.MouseEvent) => {
        if (image.current)
            point.current = blenderPointer(event.clientX, event.clientY, image.current.getBoundingClientRect());
        const pen = event as React.PointerEvent;
        tablet.current =
            pen.pointerType === "pen"
                ? {
                      pointerType: "pen",
                      pressure: pen.pressure,
                      tiltX: pen.tiltX,
                      tiltY: pen.tiltY,
                      buttons: pen.buttons,
                  }
                : {};
        return {
            shift: event.shiftKey,
            ctrl: event.ctrlKey,
            alt: event.altKey,
            oskey: event.metaKey,
            ...tablet.current,
        };
    };
    const release = () => {
        for (const button of buttons.current)
            send({
                type: ["LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"][button],
                value: "RELEASE",
                ...tablet.current,
                pressure: 0,
                buttons: 0,
            });
        buttons.current.clear();
        for (const type of keys.current) send({ type, value: "RELEASE" });
        keys.current.clear();
    };
    return (
        <div
            ref={surface}
            className={
                inline
                    ? "flex w-full min-w-0 flex-col bg-[#202020] text-white"
                    : "flex h-full flex-col bg-[#202020] text-white"
            }
        >
            {!inline && (
                <BlenderSurfaceControls
                    windowId={frame?.target?.windowId || windowId}
                    areaId={frame?.target?.areaId || areaId}
                    regionId={regionId}
                    wholeWindow={wholeWindow}
                    onScope={() => setWholeWindow(!wholeWindow)}
                />
            )}
            {!inline && (
                <div className="flex items-center gap-2 px-2 py-1 text-xs">
                    <span>
                        {frame?.capture === "native-window"
                            ? "Native Blender · menus and popups included"
                            : "Connecting native Blender"}
                    </span>
                    <label className="ml-auto flex items-center gap-1">
                        <input
                            type="checkbox"
                            checked={snapshots}
                            onChange={(event) => setSnapshots(event.target.checked)}
                        />
                        Snapshot fallback
                    </label>
                </div>
            )}
            {error && (
                <p role="alert" className="px-3 py-2 text-sm text-red-300">
                    {error}
                </p>
            )}
            <div
                tabIndex={frame ? 0 : -1}
                role="application"
                aria-label="Native Blender editor"
                className="flex min-h-0 flex-1 items-center justify-center overflow-hidden outline-offset-[-2px] focus:outline-2 focus:outline-blue-400"
                onContextMenu={(event) => event.preventDefault()}
                onFocus={() => focusNative(true)}
                onBlur={() => {
                    release();
                    focusNative(false);
                }}
                onPointerDown={(event) => {
                    if (event.button > 2 || !frame) return;
                    event.preventDefault();
                    event.currentTarget.focus({ preventScroll: true });
                    event.currentTarget.setPointerCapture(event.pointerId);
                    const flags = pointer(event);
                    send({ type: "MOUSEMOVE", value: "NOTHING", ...flags });
                    buttons.current.add(event.button);
                    send({ type: ["LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"][event.button], value: "PRESS", ...flags });
                }}
                onPointerMove={(event) => {
                    if (!frame || performance.now() - lastMotion.current < 40) return;
                    lastMotion.current = performance.now();
                    send({ type: "MOUSEMOVE", value: "NOTHING", ...pointer(event) });
                }}
                onPointerUp={(event) => {
                    if (!buttons.current.delete(event.button)) return;
                    send({
                        type: ["LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"][event.button],
                        value: "RELEASE",
                        ...pointer(event),
                    });
                    event.currentTarget.releasePointerCapture(event.pointerId);
                    if (!inline && regionId && !wholeWindow) setWholeWindow(true);
                }}
                onPointerCancel={release}
                onWheel={(event) => {
                    if (!frame) return;
                    event.preventDefault();
                    pointer(event);
                    send({
                        type: event.deltaY < 0 ? "WHEELUPMOUSE" : "WHEELDOWNMOUSE",
                        value: "PRESS",
                        shift: event.shiftKey,
                        ctrl: event.ctrlKey,
                        alt: event.altKey,
                        oskey: event.metaKey,
                    });
                }}
                onKeyDown={(event) => {
                    const type = blenderKey(event.code);
                    if (!frame || !type || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    event.stopPropagation();
                    keys.current.add(type);
                    send({
                        type,
                        value: "PRESS",
                        unicode: event.key.length === 1 && !event.ctrlKey && !event.metaKey ? event.key : "",
                        shift: event.shiftKey,
                        ctrl: event.ctrlKey,
                        alt: event.altKey,
                        oskey: event.metaKey,
                    });
                }}
                onKeyUp={(event) => {
                    const type = blenderKey(event.code);
                    if (!type) return;
                    event.preventDefault();
                    event.stopPropagation();
                    keys.current.delete(type);
                    send({
                        type,
                        value: "RELEASE",
                        shift: event.shiftKey,
                        ctrl: event.ctrlKey,
                        alt: event.altKey,
                        oskey: event.metaKey,
                    });
                }}
            >
                {frame ? (
                    <img
                        ref={image}
                        draggable={false}
                        src={frame.dataUrl}
                        alt="Actual Blender editor pixels"
                        className={
                            inline
                                ? "w-full max-w-full select-none object-contain"
                                : "max-h-full max-w-full select-none object-contain"
                        }
                    />
                ) : (
                    <p role="status">Waiting for Blender editor…</p>
                )}
            </div>
        </div>
    );
}
