import {
    FileText,
    FolderOpen,
    Hand,
    Layers,
    Minus,
    MoreHorizontal,
    MousePointer2,
    Plus,
    RotateCcw,
    Search,
    Square,
    StickyNote,
    Trash2,
    Type,
    X,
} from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ClosedSurface, HostRuntimeState, Surface } from "../types";
import type { SurfaceWidget } from "./surface-browser";
import { SurfaceIcon } from "./workspace-surface-card";

type CanvasObject = { id: string; x: number; y: number; type: "note" | "text" | "rectangle"; text: string };
type Point = { x: number; y: number };
const LayoutKey = "kronos.mobile.canvas.v1";

function readLayout(workspaceKey: string): { positions: Record<string, Point>; objects: CanvasObject[] } {
    try {
        const data = JSON.parse(localStorage.getItem(`${LayoutKey}:${workspaceKey}`) || "{}");
        return { positions: data.positions || {}, objects: Array.isArray(data.objects) ? data.objects : [] };
    } catch {
        return { positions: {}, objects: [] };
    }
}

export function KronosCanvas({
    workspaceKey = "iphone:local",
    onMoveSurface,
    surfaces,
    hosts,
    blocked,
    onOpenSurface,
    onOpenChat,
    onOpenHosts,
    onOpenWidget,
    onLocalTools,
    onRefresh,
    closedSurfaces,
    onRestoreSurface,
}: {
    workspaceKey?: string;
    onMoveSurface?: (surface: Surface, position: Point) => Promise<void>;
    surfaces: Surface[];
    hosts: HostRuntimeState[];
    blocked?: boolean;
    refreshing: boolean;
    onOpenSurface: (surface: Surface) => void;
    onOpenChat: () => void;
    onOpenHosts: () => void;
    onOpenWidget: (widget: SurfaceWidget) => Promise<void>;
    onLocalTools: () => void;
    onRefresh: () => Promise<void>;
    closedSurfaces: ClosedSurface[];
    onRestoreSurface: (surface: ClosedSurface) => void;
}) {
    const [layout, setLayout] = useState(() => readLayout(workspaceKey));
    const [viewport, setViewport] = useState({ x: 40, y: 60, zoom: 0.55 });
    const [tool, setTool] = useState("select");
    const [drawingToolsOpen, setDrawingToolsOpen] = useState(false);
    const [menu, setMenu] = useState(false);
    const [layers, setLayers] = useState(false);
    const [error, setError] = useState("");
    const [creating, setCreating] = useState(false);
    const pointers = useRef(new Map<number, Point>());
    const pinch = useRef<{ distance: number; zoom: number; world: Point } | undefined>(undefined);
    const drag = useRef<{ id?: string; start: Point; origin: Point; moved: boolean } | undefined>(undefined);
    const area = useRef<HTMLDivElement>(null);
    useEffect(() => {
        try {
            localStorage.setItem(`${LayoutKey}:${workspaceKey}`, JSON.stringify(layout));
        } catch {
            setError("Canvas changes could not be saved on this device.");
        }
    }, [layout]);
    useEffect(() => {
        const show = () => setLayers((value) => !value);
        document.addEventListener("kronos:canvas-layers", show);
        return () => document.removeEventListener("kronos:canvas-layers", show);
    }, []);
    const windows = surfaces.filter((surface) => surface.kind !== "run");
    const position = (id: string, index: number) =>
        layout.positions[id] ||
        surfaces.find((surface) => surface.id === id)?.worldBounds || {
            x: 45 + (index % 2) * 350,
            y: 80 + Math.floor(index / 2) * 320,
        };
    const point = (event: PointerEvent) => {
        const bounds = area.current!.getBoundingClientRect();
        return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };
    const start = (event: PointerEvent, id?: string, origin?: Point) => {
        if ((event.target as HTMLElement).closest("button,textarea,input")) return;
        const p = point(event);
        pointers.current.set(event.pointerId, p);
        event.currentTarget.setPointerCapture(event.pointerId);
        if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()];
            pinch.current = {
                distance: Math.hypot(a.x - b.x, a.y - b.y),
                zoom: viewport.zoom,
                world: {
                    x: ((a.x + b.x) / 2 - viewport.x) / viewport.zoom,
                    y: ((a.y + b.y) / 2 - viewport.y) / viewport.zoom,
                },
            };
            drag.current = undefined;
            return;
        }
        if (!id && ["note", "text", "rectangle"].includes(tool)) {
            setLayout((current) => ({
                ...current,
                objects: [
                    ...current.objects,
                    {
                        id: crypto.randomUUID(),
                        type: tool as CanvasObject["type"],
                        text: "",
                        x: (p.x - viewport.x) / viewport.zoom,
                        y: (p.y - viewport.y) / viewport.zoom,
                    },
                ],
            }));
            setTool("select");
            return;
        }
        drag.current = {
            id: tool === "hand" ? undefined : id,
            start: p,
            origin: tool === "hand" || !id ? { x: viewport.x, y: viewport.y } : origin!,
            moved: false,
        };
        event.stopPropagation();
    };
    const move = (event: PointerEvent) => {
        if (!pointers.current.has(event.pointerId)) return;
        const p = point(event);
        pointers.current.set(event.pointerId, p);
        if (pointers.current.size === 2 && pinch.current) {
            const [a, b] = [...pointers.current.values()];
            const zoom = Math.min(
                2,
                Math.max(
                    0.2,
                    (pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(1, pinch.current.distance)
                )
            );
            setViewport({
                zoom,
                x: (a.x + b.x) / 2 - pinch.current.world.x * zoom,
                y: (a.y + b.y) / 2 - pinch.current.world.y * zoom,
            });
            return;
        }
        const active = drag.current;
        if (!active) return;
        const dx = p.x - active.start.x,
            dy = p.y - active.start.y;
        if (Math.hypot(dx, dy) > 4) active.moved = true;
        if (active.id)
            setLayout((current) => ({
                ...current,
                positions: {
                    ...current.positions,
                    [active.id!]: { x: active.origin.x + dx / viewport.zoom, y: active.origin.y + dy / viewport.zoom },
                },
            }));
        else setViewport((current) => ({ ...current, x: active.origin.x + dx, y: active.origin.y + dy }));
    };
    const end = (event: PointerEvent) => {
        const active = drag.current;
        const surface = windows.find((surface) => surface.id === active?.id);
        if (event.type !== "pointercancel" && active?.moved && surface?.desktopBlockId && onMoveSurface) {
            const p = point(event);
            const position = {
                x: active.origin.x + (p.x - active.start.x) / viewport.zoom,
                y: active.origin.y + (p.y - active.start.y) / viewport.zoom,
            };
            void onMoveSurface(surface, position)
                .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)))
                .finally(() =>
                    setLayout((current) => {
                        const positions = { ...current.positions };
                        delete positions[surface.id];
                        return { ...current, positions };
                    })
                );
        }
        pointers.current.delete(event.pointerId);
        if (pointers.current.size < 2) pinch.current = undefined;
        drag.current = undefined;
    };
    const zoomBy = (delta: number) =>
        setViewport((current) => {
            const zoom = Math.max(0.2, Math.min(2, current.zoom + delta));
            const w = (area.current?.clientWidth || 390) / 2,
                h = (area.current?.clientHeight || 600) / 2;
            return {
                zoom,
                x: w - ((w - current.x) / current.zoom) * zoom,
                y: h - ((h - current.y) / current.zoom) * zoom,
            };
        });
    const create = async (widget: SurfaceWidget) => {
        setCreating(true);
        setError("");
        try {
            await onOpenWidget(widget);
            setMenu(false);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : String(reason));
        } finally {
            setCreating(false);
        }
    };
    return (
        <section className="kronos-canvas" aria-label="Canvas" inert={blocked}>
            {error && (
                <p className="kronos-canvas-error" role="alert">
                    {error}
                </p>
            )}
            <div
                ref={area}
                className="kronos-canvas-viewport"
                onPointerDown={(event) => start(event)}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                onWheel={(event) => {
                    if (event.ctrlKey) zoomBy(event.deltaY > 0 ? -0.05 : 0.05);
                    else
                        setViewport((current) => ({
                            ...current,
                            x: current.x - event.deltaX,
                            y: current.y - event.deltaY,
                        }));
                }}
            >
                <div
                    className="kronos-canvas-world"
                    style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}
                >
                    {windows.map((surface, index) => {
                        const pos = position(surface.id, index);
                        return (
                            <article
                                key={surface.id}
                                className={`kronos-canvas-window kind-${surface.kind}`}
                                style={{ left: pos.x, top: pos.y }}
                            >
                                <header onPointerDown={(event) => start(event, surface.id, pos)}>
                                    <span>{surface.title}</span>
                                </header>
                                <button
                                    className="kronos-canvas-window-content"
                                    type="button"
                                    aria-label={`Focus ${surface.title}`}
                                    onClick={() => onOpenSurface(surface)}
                                >
                                    {surface.previewUrl ? (
                                        <img src={surface.previewUrl} alt={surface.title} draggable={false} />
                                    ) : surface.previewText ? (
                                        <pre>{surface.previewText}</pre>
                                    ) : (
                                        <div>
                                            <SurfaceIcon surface={surface} />
                                            <span>{surface.title}</span>
                                            <small>{surface.subtitle || "Tap to open live view"}</small>
                                        </div>
                                    )}
                                </button>
                            </article>
                        );
                    })}
                    {layout.objects.map((object) => {
                        const pos = layout.positions[object.id] || object;
                        return (
                            <article
                                key={object.id}
                                className={`kronos-canvas-object type-${object.type}`}
                                style={{ left: pos.x, top: pos.y }}
                            >
                                <header onPointerDown={(event) => start(event, object.id, pos)}>
                                    <span>
                                        {object.type === "note"
                                            ? "Note · iPhone"
                                            : object.type === "text"
                                              ? "Text · iPhone"
                                              : "Shape · iPhone"}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label={`Delete ${object.type}`}
                                        onClick={() =>
                                            setLayout((current) => ({
                                                ...current,
                                                objects: current.objects.filter((item) => item.id !== object.id),
                                            }))
                                        }
                                    >
                                        <Trash2 />
                                    </button>
                                </header>
                                {object.type !== "rectangle" && (
                                    <textarea
                                        aria-label="Canvas note"
                                        placeholder="Write something…"
                                        value={object.text}
                                        onChange={(event) =>
                                            setLayout((current) => ({
                                                ...current,
                                                objects: current.objects.map((item) =>
                                                    item.id === object.id ? { ...item, text: event.target.value } : item
                                                ),
                                            }))
                                        }
                                    />
                                )}
                            </article>
                        );
                    })}
                </div>
            </div>
            {!windows.length && !layout.objects.length && (
                <div className="kronos-canvas-empty">
                    <p>Your canvas is ready</p>
                    <span>Open a tool, or connect your computer.</span>
                    <button type="button" onClick={() => setMenu(true)}>
                        Open a tool
                    </button>
                </div>
            )}
            <nav className="kronos-drawing-rail" aria-label="Canvas tools">
                {(
                    [
                        ["select", "Select", MousePointer2],
                        ["rectangle", "Draw rectangle", Square],
                        ["note", "Sticky note", StickyNote],
                        ["text", "Add text", Type],
                        ["hand", "Pan canvas", Hand],
                    ] as const
                )
                    .filter(([id]) => drawingToolsOpen || id === "select" || id === "hand")
                    .map(([id, label, Icon]) => (
                        <button
                            type="button"
                            key={id}
                            aria-label={label}
                            aria-pressed={tool === id}
                            onClick={() => setTool(id)}
                        >
                            <Icon />
                        </button>
                    ))}
                {drawingToolsOpen && (
                    <button type="button" aria-label="Find windows" onClick={() => setLayers(!layers)}>
                        <Search />
                    </button>
                )}
                <button type="button" aria-label="Add tool" onClick={() => setMenu(!menu)}>
                    <Plus />
                </button>
                {drawingToolsOpen && (
                    <button
                        type="button"
                        aria-label="Reset canvas view"
                        onClick={() => setViewport({ x: 40, y: 60, zoom: 0.55 })}
                    >
                        <RotateCcw />
                    </button>
                )}
                <button
                    type="button"
                    aria-label="More canvas options"
                    aria-expanded={drawingToolsOpen}
                    onClick={() => setDrawingToolsOpen(!drawingToolsOpen)}
                >
                    <MoreHorizontal />
                </button>
            </nav>
            {layers && (
                <div className="kronos-canvas-layers">
                    <header>
                        Layers
                        <button type="button" aria-label="Close layers" onClick={() => setLayers(false)}>
                            <X />
                        </button>
                    </header>
                    {windows.map((surface) => (
                        <button type="button" key={surface.id} onClick={() => onOpenSurface(surface)}>
                            <SurfaceIcon surface={surface} />
                            {surface.title}
                        </button>
                    ))}
                    {!windows.length && <p>No windows open</p>}
                    <button
                        type="button"
                        onClick={() => {
                            setLayers(false);
                            setMenu(true);
                        }}
                    >
                        <Plus />
                        Open a tool
                    </button>
                </div>
            )}
            {menu && (
                <div className="kronos-canvas-menu" role="dialog" aria-label="Open canvas tool">
                    <header>
                        <strong>Open a tool</strong>
                        <button type="button" aria-label="Close tools" onClick={() => setMenu(false)}>
                            <X />
                        </button>
                    </header>
                    {(
                        [
                            ["browser", "Web"],
                            ["terminal", "Terminal"],
                            ["file", "Files"],
                            ["sandbox", "Devices / Sandbox"],
                        ] as const
                    ).map(([id, label]) => (
                        <button type="button" key={id} disabled={creating} onClick={() => void create(id)}>
                            {label}
                        </button>
                    ))}
                    <button type="button" onClick={onOpenHosts}>
                        Connect computer
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMenu(false);
                            void onRefresh();
                        }}
                    >
                        Refresh connected tools
                    </button>
                    {closedSurfaces.map((closed) => (
                        <button type="button" key={closed.surface.id} onClick={() => onRestoreSurface(closed)}>
                            Restore {closed.surface.title}
                        </button>
                    ))}
                    <small>{hosts.filter((host) => host.connection === "online").length} computers connected</small>
                    {error && <p role="alert">{error}</p>}
                </div>
            )}
            <div className="kronos-canvas-footer">
                <div>
                    <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-0.1)}>
                        <Minus />
                    </button>
                    <button
                        type="button"
                        aria-label="Reset zoom"
                        onClick={() => setViewport({ x: 40, y: 60, zoom: 0.55 })}
                    >
                        {Math.round(viewport.zoom * 100)}%
                    </button>
                    <button type="button" aria-label="Zoom in" onClick={() => zoomBy(0.1)}>
                        <Plus />
                    </button>
                </div>
                <button type="button" aria-label="Open files" onClick={onLocalTools}>
                    <FolderOpen />
                </button>
            </div>
            <button className="kronos-canvas-chat-entry" type="button" onClick={onOpenChat}>
                <span>Create, plan or research… @ to attach, / for skills</span>
                <div>
                    <Plus />
                    <span />
                    <FileText />
                    <MonitorIcon />
                    <span className="kronos-send-symbol">↑</span>
                </div>
            </button>
        </section>
    );
}

function MonitorIcon() {
    return <Layers />;
}
