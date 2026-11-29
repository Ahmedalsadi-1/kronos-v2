// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Sizes = { tree: number; camera?: number };
type Layout = {
    root: HTMLElement;
    tree: HTMLElement;
    camera: HTMLElement;
    treeHandle: HTMLElement;
    cameraHandle: HTMLElement;
    key: string;
};
const DefaultTreeHeight = 184;
const StorageKey = "kronos.blend.inspector.sizes";

export function BlendInspectorResizer({ container }: { container: HTMLElement }) {
    const [layout, setLayout] = useState<Layout>();
    const [sizes, setSizes] = useState<Sizes>({ tree: DefaultTreeHeight });
    const preferred = useRef<Sizes>({ tree: DefaultTreeHeight });
    const drag = useRef<{
        kind: keyof Sizes;
        y: number;
        height: number;
        previous: Sizes;
        select: string;
        cursor: string;
    }>(undefined);
    useEffect(() => {
        const root = container.closest<HTMLElement>(".scene-properties");
        const tree = root?.querySelector<HTMLElement>(":scope > .blend-scene-outline, :scope > .tree-section");
        const camera = root?.querySelector<HTMLElement>(":scope > .blend-scene-details, :scope > .property-section");
        if (!root || !tree || !camera) return;
        const key = root.id === "blend-unified-inspector" ? "media" : "canvas";
        const treeHandle = root.ownerDocument.createElement("div");
        const cameraHandle = root.ownerDocument.createElement("div");
        treeHandle.className = cameraHandle.className = "blend-inspector-resize-host";
        root.insertBefore(treeHandle, camera);
        root.insertBefore(cameraHandle, container);
        try {
            const saved = JSON.parse(root.ownerDocument.defaultView.localStorage.getItem(StorageKey) || "{}")[key];
            if (saved && Number.isFinite(saved.tree))
                preferred.current = {
                    tree: saved.tree,
                    ...(Number.isFinite(saved.camera) ? { camera: saved.camera } : {}),
                };
        } catch {
            /* Storage is optional for view preferences. */
        }
        setLayout({ root, tree, camera, treeHandle, cameraHandle, key });
        return () => {
            treeHandle.remove();
            cameraHandle.remove();
            root.style.removeProperty("--blend-tree-height");
            root.style.removeProperty("--blend-camera-height");
            delete root.dataset.blendCameraResized;
            if (drag.current) {
                root.ownerDocument.documentElement.style.userSelect = drag.current.select;
                root.ownerDocument.documentElement.style.cursor = drag.current.cursor;
                drag.current = undefined;
            }
        };
    }, [container]);
    useEffect(() => {
        if (!layout) return;
        apply(preferred.current);
        const observer = new ResizeObserver(() => apply(preferred.current));
        observer.observe(layout.root);
        return () => observer.disconnect();
    }, [layout]);
    function bounds(kind: keyof Sizes) {
        const height = layout.root.getBoundingClientRect().height || layout.root.clientHeight;
        const minimum = Math.min(kind === "tree" ? 80 : 64, height * 0.2);
        const other = (kind === "tree" ? layout.camera : layout.tree).getBoundingClientRect().height;
        const tools = Math.min(80, height * 0.25);
        return { min: Math.round(minimum), max: Math.round(Math.max(minimum, height - other - tools - 12)) };
    }
    function apply(next: Sizes) {
        if (!layout) return;
        const treeBounds = bounds("tree");
        const tree = Math.max(treeBounds.min, Math.min(treeBounds.max, next.tree));
        layout.root.style.setProperty("--blend-tree-height", `${tree}px`);
        let camera: number;
        if (next.camera != null) {
            const cameraBounds = bounds("camera");
            camera = Math.max(cameraBounds.min, Math.min(cameraBounds.max, next.camera));
            layout.root.dataset.blendCameraResized = "";
            layout.root.style.setProperty("--blend-camera-height", `${camera}px`);
        } else {
            delete layout.root.dataset.blendCameraResized;
            layout.root.style.removeProperty("--blend-camera-height");
        }
        setSizes((previous) => (previous.tree === tree && previous.camera === camera ? previous : { tree, camera }));
    }
    function persist() {
        try {
            const storage = layout.root.ownerDocument.defaultView.localStorage;
            const all = JSON.parse(storage.getItem(StorageKey) || "{}");
            storage.setItem(StorageKey, JSON.stringify({ ...all, [layout.key]: preferred.current }));
        } catch {
            /* Resizing still works when storage is unavailable. */
        }
    }
    function resize(kind: keyof Sizes, value: number) {
        const limits = bounds(kind);
        preferred.current = { ...preferred.current, [kind]: Math.max(limits.min, Math.min(limits.max, value)) };
        apply(preferred.current);
    }
    function finish(cancel = false) {
        const current = drag.current;
        if (!current) return;
        const doc = layout.root.ownerDocument.documentElement;
        doc.style.userSelect = current.select;
        doc.style.cursor = current.cursor;
        drag.current = undefined;
        if (cancel) {
            preferred.current = current.previous;
            apply(current.previous);
        } else persist();
    }
    if (!layout) return null;
    return (
        <>
            {(["tree", "camera"] as const).map((kind) => {
                const limits = bounds(kind);
                const label = kind === "tree" ? "Resize scene tree" : "Resize camera and Blend tools";
                return createPortal(
                    <div
                        className="blend-inspector-resizer"
                        role="separator"
                        tabIndex={0}
                        aria-orientation="horizontal"
                        aria-label={label}
                        aria-valuemin={limits.min}
                        aria-valuemax={limits.max}
                        aria-valuenow={Math.round(sizes[kind] ?? layout.camera.getBoundingClientRect().height)}
                        title="Drag up or down to resize. Use arrow keys to adjust; double-click to reset."
                        onPointerDown={(event) => {
                            if (event.button !== 0) return;
                            event.preventDefault();
                            event.stopPropagation();
                            const doc = layout.root.ownerDocument.documentElement;
                            drag.current = {
                                kind,
                                y: event.clientY,
                                height: (kind === "tree" ? layout.tree : layout.camera).getBoundingClientRect().height,
                                previous: { ...preferred.current },
                                select: doc.style.userSelect,
                                cursor: doc.style.cursor,
                            };
                            doc.style.userSelect = "none";
                            doc.style.cursor = "row-resize";
                            event.currentTarget.focus({ preventScroll: true });
                            event.currentTarget.setPointerCapture(event.pointerId);
                        }}
                        onPointerMove={(event) => {
                            if (drag.current?.kind === kind)
                                resize(kind, drag.current.height + event.clientY - drag.current.y);
                        }}
                        onPointerUp={() => finish()}
                        onPointerCancel={() => finish(true)}
                        onLostPointerCapture={() => finish()}
                        onDoubleClick={() => {
                            preferred.current =
                                kind === "tree"
                                    ? { ...preferred.current, tree: DefaultTreeHeight }
                                    : { tree: preferred.current.tree };
                            apply(preferred.current);
                            persist();
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                event.preventDefault();
                                event.stopPropagation();
                                finish(true);
                                return;
                            }
                            if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
                            event.preventDefault();
                            event.stopPropagation();
                            const current = (kind === "tree" ? layout.tree : layout.camera).getBoundingClientRect()
                                .height;
                            resize(
                                kind,
                                event.key === "Home"
                                    ? limits.min
                                    : event.key === "End"
                                      ? limits.max
                                      : current + (event.key === "ArrowDown" ? 1 : -1) * (event.shiftKey ? 32 : 8)
                            );
                            persist();
                        }}
                    >
                        <span aria-hidden="true" />
                    </div>,
                    kind === "tree" ? layout.treeHandle : layout.cameraHandle,
                    kind
                );
            })}
        </>
    );
}
