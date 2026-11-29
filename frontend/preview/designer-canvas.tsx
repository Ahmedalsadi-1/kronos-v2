// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import {
    ArrowUp,
    Check,
    ChevronDown,
    Group,
    Hand,
    Image,
    Library,
    MessageCircle,
    Minus,
    MousePointer2,
    Pencil,
    Plus,
    SlidersHorizontal,
    Square,
    Type,
    Ungroup,
    Workflow,
    X,
} from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createRoot } from "react-dom/client";
import "./designer-canvas.css";

type Mode = "Sessions" | "KronFlow" | "Designer";
type Tool = "Select" | "Draw" | "Frame" | "Text" | "Hand";
type Item = {
    id: string;
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    kind: string;
    group?: string;
    path?: string;
    url?: string;
};
type ChatMessage = { role: "user" | "assistant"; text: string; agent?: string };
const InitialItems: Item[] = [
    { id: "portrait", name: "Portrait reference", x: 150, y: 160, width: 255, height: 340, kind: "portrait" },
    { id: "frames", name: "Glasses reference", x: 500, y: 235, width: 220, height: 150, kind: "glasses" },
    { id: "note", name: "Drawn direction", x: 485, y: 440, width: 245, height: 75, kind: "note" },
    { id: "sample", name: "Sample result", x: 935, y: 160, width: 255, height: 340, kind: "result" },
];
const Ratios = ["Auto", "1:1", "4:3", "3:4", "16:9", "9:16"];
const RenderSections = ["Media Assets", "Workflows", "Apps", "Job History", "Nodes", "Model Library"];
const Tools = { Select: MousePointer2, Draw: Pencil, Frame: Square, Text: Type, Hand };

function ArtworkContent({ item }: { item: Item }) {
    if (item.url) return <img src={item.url} alt={item.name} draggable={false} />;
    if (item.kind === "portrait" || item.kind === "result")
        return (
            <div
                className={`dc-photo ${item.kind}`}
                role="img"
                aria-label={
                    item.kind === "portrait"
                        ? "Sample portrait without glasses"
                        : "Sample portrait wearing the reference glasses"
                }
            />
        );
    if (item.kind === "glasses")
        return (
            <svg viewBox="0 0 220 150" aria-label="Black cat-eye glasses reference">
                <rect width="220" height="150" fill="#eeeae4" />
                <path
                    d="M24 54 Q62 40 99 57 L93 95 Q60 113 34 91Z M121 57 Q160 40 196 54 L186 91 Q160 113 127 95Z"
                    fill="#dad6ca"
                    fillOpacity=".3"
                    stroke="#151515"
                    strokeWidth="9"
                    strokeLinejoin="round"
                />
                <path
                    d="M97 65 Q110 58 123 65 M21 58L8 47 M198 58L210 47"
                    fill="none"
                    stroke="#151515"
                    strokeWidth="7"
                />
            </svg>
        );
    if (item.kind === "note")
        return (
            <div className="dc-hand-note">
                these frames,
                <br />
                on her
            </div>
        );
    if (item.path)
        return (
            <svg viewBox={`0 0 ${item.width} ${item.height}`}>
                <path d={item.path} fill="none" stroke="#e5796d" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
        );
    return <div className="dc-empty-frame">Layout frame</div>;
}

export function DesignerCanvasPreview() {
    const [mode, setMode] = useState<Mode>("Designer");
    const [agent, setAgent] = useState("KronOS");
    const [tool, setTool] = useState<Tool>("Select");
    const [items, setItems] = useState(InitialItems);
    const [selected, setSelected] = useState<string[]>([]);
    const [references, setReferences] = useState<Item[]>([]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [draft, setDraft] = useState("");
    const [ratio, setRatio] = useState("Auto");
    const [quantity, setQuantity] = useState(1);
    const [sidebarTab, setSidebarTab] = useState<"chat" | "canvas" | "render">("canvas");
    const [sidebarWidth, setSidebarWidth] = useState(360);
    const [popup, setPopup] = useState<"ratio" | "run" | "agent" | "library" | null>(null);
    const [busy, setBusy] = useState(false);
    const [zoom, setZoom] = useState(100);
    const [notice, setNotice] = useState("");
    const [marquee, setMarquee] = useState<{ x: number; y: number; width: number; height: number }>();
    const [drawing, setDrawing] = useState("");
    const board = useRef<HTMLDivElement>(null);
    const file = useRef<HTMLInputElement>(null);
    const libraryFrame = useRef<HTMLIFrameElement>(null);
    const sidebarDrag = useRef<{ x: number; width: number }>(undefined);
    const serial = useRef(0);
    const timer = useRef<ReturnType<typeof setTimeout>>(null);
    const localUrls = useRef<string[]>([]);
    const gesture = useRef<{
        x: number;
        y: number;
        point: { x: number; y: number };
        ids: string[];
        initial: Item[];
        path?: string;
        empty: boolean;
        pan?: { left: number; top: number; x: number; y: number };
    }>(undefined);
    const chosen = items.filter((i) => selected.includes(i.id));
    const grouped = chosen.length > 1 && chosen.every((i) => i.group && i.group === chosen[0].group);
    const bounds = chosen.length
        ? {
              x: Math.min(...chosen.map((i) => i.x)),
              y: Math.min(...chosen.map((i) => i.y)),
              right: Math.max(...chosen.map((i) => i.x + i.width)),
              bottom: Math.max(...chosen.map((i) => i.y + i.height)),
          }
        : null;
    const changeMode = (next: Mode) => {
        setMode(next);
        setPopup(null);
        setSidebarTab(next === "Sessions" ? "chat" : "canvas");
    };
    const attach = () => {
        setReferences(chosen);
        setNotice(`${chosen.length} objects attached to ${agent}.`);
    };
    const group = () => {
        const id = `group-${++serial.current}`;
        setItems((all) => all.map((i) => (selected.includes(i.id) ? { ...i, group: grouped ? undefined : id } : i)));
    };
    const point = (event: PointerEvent) => {
        const rect = board.current.getBoundingClientRect();
        return {
            x: (event.clientX - rect.left + board.current.scrollLeft) / (zoom / 100),
            y: (event.clientY - rect.top + board.current.scrollTop) / (zoom / 100),
        };
    };
    const start = (event: PointerEvent, item?: Item) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        const p = point(event);
        let ids = item ? (item.group ? items.filter((i) => i.group === item.group).map((i) => i.id) : [item.id]) : [];
        if (item && selected.includes(item.id) && !event.shiftKey) ids = selected;
        if (event.shiftKey && item)
            ids = selected.includes(item.id)
                ? selected.filter((id) => id !== item.id)
                : [...new Set([...selected, ...ids])];
        gesture.current = { ...p, point: p, ids, initial: items, empty: !item };
        if (tool === "Hand") {
            gesture.current.pan = {
                left: board.current.scrollLeft,
                top: board.current.scrollTop,
                x: event.clientX,
                y: event.clientY,
            };
            return;
        }
        setSelected(ids);
        if (tool === "Draw" && !item) {
            gesture.current.path = `M${p.x},${p.y}`;
            setDrawing(gesture.current.path);
        }
    };
    const move = (event: PointerEvent) => {
        const g = gesture.current;
        if (!g) return;
        if (g.pan) {
            board.current.scrollLeft = g.pan.left + g.pan.x - event.clientX;
            board.current.scrollTop = g.pan.top + g.pan.y - event.clientY;
            return;
        }
        const p = point(event);
        g.point = p;
        if (g.path) {
            g.path += ` L${p.x},${p.y}`;
            setDrawing(g.path);
            return;
        }
        if (g.empty) {
            setMarquee({
                x: Math.min(g.x, p.x),
                y: Math.min(g.y, p.y),
                width: Math.abs(g.x - p.x),
                height: Math.abs(g.y - p.y),
            });
            return;
        }
        setItems(
            g.initial.map((i) =>
                g.ids.includes(i.id) ? { ...i, x: Math.max(0, i.x + p.x - g.x), y: Math.max(30, i.y + p.y - g.y) } : i
            )
        );
    };
    const end = () => {
        const g = gesture.current;
        if (!g) return;
        if (g.path) {
            const points = [...g.path.matchAll(/[ML]([\d.-]+),([\d.-]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
            const x = Math.min(...points.map((p) => p[0])) - 4,
                y = Math.min(...points.map((p) => p[1])) - 4;
            const id = `drawing-${++serial.current}`;
            const path = g.path.replace(
                /([ML])([\d.-]+),([\d.-]+)/g,
                (_, c, px, py) => `${c}${Number(px) - x},${Number(py) - y}`
            );
            setItems((all) => [
                ...all,
                {
                    id,
                    name: "Drawn annotation",
                    kind: "drawing",
                    x,
                    y,
                    width: Math.max(8, Math.max(...points.map((p) => p[0])) - x + 4),
                    height: Math.max(8, Math.max(...points.map((p) => p[1])) - y + 4),
                    path,
                },
            ]);
            setSelected([id]);
            setTool("Select");
        } else if (g.empty && !g.pan) {
            const x = Math.min(g.x, g.point.x),
                y = Math.min(g.y, g.point.y),
                width = Math.abs(g.x - g.point.x),
                height = Math.abs(g.y - g.point.y);
            if ((tool === "Frame" || tool === "Text") && width > 8) {
                const id = `frame-${++serial.current}`;
                setItems((all) => [
                    ...all,
                    {
                        id,
                        name: tool === "Text" ? "Composition note" : "Layout frame",
                        kind: tool === "Text" ? "note" : "frame",
                        x,
                        y,
                        width: Math.max(width, 100),
                        height: Math.max(height, 70),
                    },
                ]);
                setSelected([id]);
            } else
                setSelected(
                    items
                        .filter((i) => i.x < x + width && i.x + i.width > x && i.y < y + height && i.y + i.height > y)
                        .map((i) => i.id)
                );
        }
        gesture.current = undefined;
        setMarquee(undefined);
        setDrawing("");
    };
    const generate = () => {
        if (busy) {
            clearTimeout(timer.current);
            setBusy(false);
            setNotice("Preview cancelled.");
            return;
        }
        if (!draft.trim() && !references.length && !selected.length) return;
        setMessages((all) => [
            ...all,
            { role: "user", text: draft || "Put these glasses on her." },
            {
                role: "assistant",
                agent,
                text: "The sample shows how the selected references and drawn direction become one visual brief. Live generation is disconnected in this preview.",
            },
        ]);
        setDraft("");
        setBusy(true);
        setNotice("Preparing sample output…");
        timer.current = setTimeout(() => {
            setItems((all) => [
                ...all.filter((i) => i.id !== "sample"),
                ...Array.from({ length: quantity }, (_, n) => ({
                    id: `result-${++serial.current}`,
                    name: `Sample result${quantity > 1 ? ` ${n + 1}` : ""}`,
                    kind: "result",
                    x: 935 + (n % 3) * 285,
                    y: 160 + Math.floor(n / 3) * 390,
                    width: 255,
                    height:
                        ratio === "Auto"
                            ? 340
                            : Math.round((255 * Number(ratio.split(":")[1])) / Number(ratio.split(":")[0])),
                })),
            ]);
            setBusy(false);
            setNotice("Sample output placed on canvas. Generation is simulated.");
        }, 550);
    };
    useEffect(() => {
        const key = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                if (popup) setPopup(null);
                else setSelected([]);
            }
            if ((event.metaKey || event.ctrlKey) && event.key === "g" && selected.length > 1) {
                event.preventDefault();
                group();
            }
        };
        window.addEventListener("keydown", key);
        return () => window.removeEventListener("keydown", key);
    }, [selected, grouped, popup]);
    useEffect(() => {
        if (!popup) return;
        const previous = document.activeElement as HTMLElement;
        const dialog = document.querySelector<HTMLElement>('.dc-preview [role="dialog"]');
        const controls = () => [...(dialog?.querySelectorAll<HTMLElement>("button,input") ?? [])];
        controls()[0]?.focus();
        const key = (e: KeyboardEvent) => {
            const all = controls();
            if (e.key === "Tab" && e.shiftKey && document.activeElement === all[0]) {
                e.preventDefault();
                all.at(-1)?.focus();
            } else if (e.key === "Tab" && !e.shiftKey && document.activeElement === all.at(-1)) {
                e.preventDefault();
                all[0]?.focus();
            }
        };
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("keydown", key);
            previous?.focus();
        };
    }, [popup]);
    useEffect(
        () => () => {
            clearTimeout(timer.current);
            localUrls.current.forEach((url) => URL.revokeObjectURL(url));
        },
        []
    );
    useEffect(() => {
        const receive = (event: MessageEvent) => {
            if (event.origin !== "http://127.0.0.1:7018" || event.source !== libraryFrame.current?.contentWindow)
                return;
            if (event.data?.type === "designer:library-closed") setPopup(null);
        };
        window.addEventListener("message", receive);
        return () => window.removeEventListener("message", receive);
    }, []);
    const icon = (label: string, Icon: typeof Plus, action: () => void, active = false) => (
        <button type="button" title={label} aria-label={label} aria-pressed={active} onClick={action}>
            <Icon size={15} />
        </button>
    );
    return (
        <main className="dc-preview">
            <div className="dc-preview-label">
                <span>Interaction preview · sample artwork, simulated generation</span>
                <a href="/designer-canvas.html">Reset</a>
            </div>
            <div className="dc-window">
                <header className="dc-titlebar">
                    <div className="dc-lights">
                        <i />
                        <i />
                        <i />
                    </div>
                    <span className="dc-document">Untitled.pen</span>
                    <nav aria-label="Workspace mode">
                        {(["Sessions", "KronFlow", "Designer"] as Mode[]).map((m) => (
                            <button key={m} aria-pressed={mode === m} onClick={() => changeMode(m)}>
                                {m}
                            </button>
                        ))}
                    </nav>
                    <span className="dc-spacer" />
                    {icon("Open Library", Library, () => setPopup("library"))}
                    <button className="dc-render-trigger" onClick={() => setSidebarTab("render")}>
                        <Image size={14} />
                        KronRender
                        <ChevronDown size={11} />
                    </button>
                    {icon("Show conversation", MessageCircle, () => setSidebarTab("chat"), sidebarTab === "chat")}
                </header>
                <div className="dc-body" data-mode={mode}>
                    <section className="dc-canvas" aria-label="Design canvas">
                        <div className="dc-toolrail">
                            {Object.entries(Tools).map(([name, Icon]) =>
                                icon(name, Icon, () => setTool(name as Tool), tool === name)
                            )}
                        </div>
                        <div
                            className="dc-board"
                            ref={board}
                            onPointerDown={(e) => start(e)}
                            onPointerMove={move}
                            onPointerUp={end}
                            onPointerCancel={end}
                        >
                            <div className="dc-world" style={{ transform: `scale(${zoom / 100})` }}>
                                {items.map((item) => (
                                    <div
                                        key={item.id}
                                        className={`dc-object ${selected.includes(item.id) ? "selected" : ""}`}
                                        style={{ left: item.x, top: item.y, width: item.width, height: item.height }}
                                        role="button"
                                        tabIndex={0}
                                        aria-label={`Canvas object: ${item.name}`}
                                        aria-pressed={selected.includes(item.id)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                setSelected(
                                                    e.shiftKey ? [...new Set([...selected, item.id])] : [item.id]
                                                );
                                            }
                                        }}
                                        onPointerDown={(e) => start(e, item)}
                                    >
                                        <span className="dc-object-name">{item.name}</span>
                                        <ArtworkContent item={item} />
                                    </div>
                                ))}
                                <svg className="dc-guide-marks" width="1400" height="750" aria-hidden="true">
                                    <path d="M438 293l35 2 M456 277l-1 34 M758 303q69-22 118 1 M858 285l19 19-22 14 M610 425q-12-24-18-34" />
                                    <path d="M577 408l15-18 13 15" />
                                </svg>
                                {drawing && (
                                    <svg className="dc-live-drawing" width="2200" height="1800">
                                        <path d={drawing} />
                                    </svg>
                                )}
                                {bounds && (
                                    <div
                                        className="dc-selection-bound"
                                        style={{
                                            left: bounds.x - 8,
                                            top: bounds.y - 8,
                                            width: bounds.right - bounds.x + 16,
                                            height: bounds.bottom - bounds.y + 16,
                                        }}
                                    >
                                        <div
                                            className="dc-selection-actions"
                                            role="toolbar"
                                            aria-label="Selection actions"
                                            onPointerDown={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                aria-label={grouped ? "Ungroup objects" : "Group objects"}
                                                title={grouped ? "Ungroup objects" : "Group objects"}
                                                disabled={chosen.length < 2}
                                                onClick={group}
                                            >
                                                {grouped ? <Ungroup size={16} /> : <Group size={16} />}
                                            </button>
                                            {icon("Add to chat", MessageCircle, attach)}
                                            <span />
                                            {icon("Generate from selection", Image, () => {
                                                attach();
                                                setDraft(
                                                    "Generate an asset from this composition. Follow the drawn direction."
                                                );
                                            })}
                                            {icon("Edit with references", Pencil, () => {
                                                attach();
                                                setDraft("Edit this image using the attached references.");
                                            })}
                                            {icon("Use a workflow", Workflow, () => {
                                                attach();
                                                changeMode("KronFlow");
                                            })}
                                        </div>
                                    </div>
                                )}
                                {marquee && (
                                    <div
                                        className="dc-marquee"
                                        style={{
                                            left: marquee.x,
                                            top: marquee.y,
                                            width: marquee.width,
                                            height: marquee.height,
                                        }}
                                    />
                                )}
                                {mode === "KronFlow" && (
                                    <div className="dc-canvas-workflow">
                                        <span>
                                            <Workflow size={15} />
                                            Visual brief
                                        </span>
                                        <i />
                                        <span>{agent}</span>
                                        <i />
                                        <span>KronRender</span>
                                        <i />
                                        <span>Canvas output</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="dc-zoom">
                            {icon("Zoom out", Minus, () => setZoom(Math.max(50, zoom - 10)))}
                            <span>{zoom}%</span>
                            {icon("Zoom in", Plus, () => setZoom(Math.min(150, zoom + 10)))}
                        </div>
                    </section>
                    <aside className="dc-chat-column" style={{ width: sidebarWidth }}>
                        <section className="dc-chat-panel">
                            <nav className="dc-sidebar-tabs" aria-label="Canvas sidebar section">
                                <button aria-pressed={sidebarTab === "chat"} onClick={() => setSidebarTab("chat")}>
                                    <MessageCircle size={15} />
                                    Chat
                                </button>
                                <button aria-pressed={sidebarTab === "canvas"} onClick={() => setSidebarTab("canvas")}>
                                    <MousePointer2 size={15} />
                                    Canvas
                                </button>
                                <button aria-pressed={sidebarTab === "render"} onClick={() => setSidebarTab("render")}>
                                    <Image size={15} />
                                    KronRender
                                </button>
                            </nav>
                            <header className="dc-sidebar-heading">
                                {sidebarTab === "canvas" ? "Designer" : sidebarTab === "render" ? "KronRender" : agent}
                            </header>
                            <div className="dc-chat-content">
                                {sidebarTab === "render" ? (
                                    <div className="dc-sidebar-render">
                                        {RenderSections.map((name) => (
                                            <button
                                                key={name}
                                                onClick={() =>
                                                    setNotice(
                                                        `${name}: existing KronRender surface. Live verification is documented separately.`
                                                    )
                                                }
                                            >
                                                {name}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <>
                                        {!messages.length && (
                                            <p className="dc-empty-chat">
                                                Select references on the canvas, or tell {agent} what to change.
                                            </p>
                                        )}
                                        {messages.map((m, n) => (
                                            <article key={n} className={`dc-message ${m.role}`}>
                                                <strong>{m.role === "user" ? "You" : m.agent}</strong>
                                                <p>{m.text}</p>
                                            </article>
                                        ))}
                                    </>
                                )}
                            </div>
                        </section>
                        <section className="dc-composer" aria-label="KronOS canvas chat">
                            {references.length > 0 && (
                                <div className="dc-attachments">
                                    {references.map((item) => (
                                        <div className="dc-reference" key={item.id} title={item.name}>
                                            <ArtworkContent item={item} />
                                            <button
                                                aria-label={`Remove ${item.name}`}
                                                onClick={() =>
                                                    setReferences((all) => all.filter((i) => i.id !== item.id))
                                                }
                                            >
                                                <X size={10} />
                                            </button>
                                        </div>
                                    ))}
                                    <small>{references.length} references</small>
                                </div>
                            )}
                            <textarea
                                aria-label="Message your agent"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                placeholder={
                                    mode === "Designer" ? "What would you like to create?" : "Create, plan or research…"
                                }
                            />
                            <div className="dc-composer-controls">
                                {icon("Upload reference images", Plus, () => file.current.click())}
                                <button
                                    className="dc-agent-trigger"
                                    onClick={() => setPopup(popup === "agent" ? null : "agent")}
                                >
                                    {agent}
                                    <ChevronDown size={10} />
                                </button>
                                <span className="dc-spacer" />
                                {mode === "Designer" && (
                                    <button
                                        className="dc-ratio-button"
                                        aria-label="Aspect ratio"
                                        onClick={() => setPopup(popup === "ratio" ? null : "ratio")}
                                    >
                                        <Square size={12} />
                                        {ratio}
                                    </button>
                                )}
                                {icon("Run settings", SlidersHorizontal, () =>
                                    setPopup(popup === "run" ? null : "run")
                                )}
                                <button
                                    className="dc-send"
                                    aria-label={busy ? "Cancel preview generation" : "Send message"}
                                    disabled={!busy && !draft.trim() && !references.length && !selected.length}
                                    onClick={generate}
                                >
                                    {busy ? <Square size={12} /> : <ArrowUp size={15} />}
                                </button>
                            </div>
                            {popup === "agent" && (
                                <div className="dc-popover dc-agents" role="dialog" aria-label="Choose agent">
                                    {["KronOS", "KronOS Pi"].map((a) => (
                                        <button
                                            key={a}
                                            onClick={() => {
                                                setAgent(a);
                                                setPopup(null);
                                            }}
                                        >
                                            {a}
                                            {a === agent && <Check size={13} />}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {popup === "ratio" && (
                                <div className="dc-popover dc-ratios" role="dialog" aria-label="Aspect ratio">
                                    <strong>Aspect ratio</strong>
                                    {Ratios.map((r) => (
                                        <button
                                            key={r}
                                            onClick={() => {
                                                setRatio(r);
                                                setPopup(null);
                                            }}
                                        >
                                            {r}
                                            {r === ratio && <Check size={13} />}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {popup === "run" && (
                                <div className="dc-popover" role="dialog" aria-label="Run settings">
                                    <strong>Run settings</strong>
                                    <label>
                                        Parallel agents<span>1</span>
                                    </label>
                                    <label>
                                        Variations<span>0</span>
                                    </label>
                                    {mode === "Designer" && (
                                        <>
                                            <hr />
                                            <label htmlFor="dc-quantity">
                                                Generation quantity<output>{quantity}</output>
                                            </label>
                                            <input
                                                id="dc-quantity"
                                                type="range"
                                                min="1"
                                                max="30"
                                                value={quantity}
                                                onChange={(e) => setQuantity(Number(e.target.value))}
                                            />
                                        </>
                                    )}
                                </div>
                            )}
                        </section>
                    </aside>
                    <div
                        className="dc-sidebar-resize"
                        role="separator"
                        tabIndex={0}
                        aria-label="Sidebar width"
                        aria-orientation="vertical"
                        aria-valuemin={320}
                        aria-valuemax={520}
                        aria-valuenow={sidebarWidth}
                        style={{ left: sidebarWidth + 8 }}
                        onKeyDown={(e) => {
                            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                                e.preventDefault();
                                setSidebarWidth((width) =>
                                    Math.max(320, Math.min(520, width + (e.key === "ArrowRight" ? 20 : -20)))
                                );
                            }
                        }}
                        onPointerDown={(e) => {
                            sidebarDrag.current = { x: e.clientX, width: sidebarWidth };
                            e.currentTarget.setPointerCapture(e.pointerId);
                        }}
                        onPointerMove={(e) => {
                            if (sidebarDrag.current)
                                setSidebarWidth(
                                    Math.max(
                                        320,
                                        Math.min(520, sidebarDrag.current.width + e.clientX - sidebarDrag.current.x)
                                    )
                                );
                        }}
                        onPointerUp={() => {
                            sidebarDrag.current = undefined;
                        }}
                        onPointerCancel={() => {
                            sidebarDrag.current = undefined;
                        }}
                    />
                </div>
            </div>
            <footer className="dc-status" role="status">
                {notice || "Drag to compose. Shift-click to select. Draw to explain."}
            </footer>
            <input
                hidden
                ref={file}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                    const added = Array.from(e.target.files ?? []).map((f) => {
                        const url = URL.createObjectURL(f);
                        localUrls.current.push(url);
                        return {
                            id: `upload-${++serial.current}`,
                            name: f.name,
                            kind: "image",
                            url,
                            x: 150,
                            y: 550,
                            width: 220,
                            height: 180,
                        };
                    });
                    setReferences((all) => [...all, ...added]);
                    setItems((all) => [...all, ...added]);
                    e.target.value = "";
                }}
            />
            {popup === "library" && (
                <iframe
                    ref={libraryFrame}
                    className="dc-library-frame"
                    title="Macro Library popup"
                    src="http://127.0.0.1:7018/designer-library.html"
                />
            )}
        </main>
    );
}

createRoot(document.getElementById("root")!).render(<DesignerCanvasPreview />);
