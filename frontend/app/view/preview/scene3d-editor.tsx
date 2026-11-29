// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { Scene3dDocument, Scene3dNode } from "@/types/scene3d";
import { makeScene3dDemo, makeScene3dNode } from "@/util/scene3d";
import {
    Box,
    Download,
    Eye,
    EyeOff,
    Focus,
    Grid2X2,
    MessageSquare,
    MousePointer2,
    Move3D,
    Pause,
    Play,
    Plus,
    Redo2,
    Rotate3D,
    Save,
    Scaling,
    SlidersHorizontal,
    Trash2,
    Undo2,
    Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Scene3dRuntime } from "./scene3d-runtime";
import "./scene3d.css";

export type Scene3dEditorProps = {
    presentation?: "editor" | "canvas";
    allowGeneration?: boolean;
    document: Scene3dDocument;
    onChange: (document: Scene3dDocument) => void;
    resolveModel: (path: string) => string;
    onSave?: () => Promise<unknown>;
    onExport?: (bytes: ArrayBuffer, blend: boolean) => Promise<unknown>;
    onImport?: () => void;
    onGenerate?: (prompt: string) => Promise<unknown>;
    onAnnotate?: (node: Scene3dNode, text: string, time: number) => void;
    saved?: string;
    historyEpoch?: number;
    onResumeGeneration?: () => void;
    generation?: { status: string; progress: number; taskId?: string };
};
const Modes = [
    { id: "select", label: "Select (V)", Icon: MousePointer2 },
    { id: "translate", label: "Move (G)", Icon: Move3D },
    { id: "rotate", label: "Rotate (R)", Icon: Rotate3D },
    { id: "scale", label: "Scale (S)", Icon: Scaling },
] as const;

export function Scene3dEditor(props: Scene3dEditorProps) {
    const canvasPresentation = props.presentation === "canvas";
    const doc = props.document;
    const [selected, setSelected] = useState(doc.nodes[0]?.id ?? "");
    const [mode, setMode] = useState<"select" | "translate" | "rotate" | "scale">("select");
    const [inspector, setInspector] = useState(!canvasPresentation);
    const [tab, setTab] = useState<"object" | "scene" | "generate">("object");
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState("");
    const [prompt, setPrompt] = useState("");
    const [feedback, setFeedback] = useState("");
    const [appliedDocument, setAppliedDocument] = useState<Scene3dDocument>(null);
    const [history, setHistory] = useState<{ past: Scene3dDocument[]; future: Scene3dDocument[] }>({
        past: [],
        future: [],
    });
    useEffect(() => {
        setHistory({ past: [], future: [] });
    }, [props.historyEpoch]);
    const canvas = useRef<HTMLCanvasElement>(null);
    const runtime = useRef<Scene3dRuntime>(null);
    const framed = useRef(false);
    const latest = useRef(props);
    const commitRef = useRef<(id: string, patch: Partial<Scene3dNode>) => void>(null);
    latest.current = props;
    const node = doc.nodes.find((n) => n.id === selected);
    const exportReady = appliedDocument === doc && runtime.current != null;
    const change = (next: Scene3dDocument) => {
        setHistory((h) => ({ past: [...h.past.slice(-49), doc], future: [] }));
        props.onChange(next);
    };
    const patch = (id: string, fields: Partial<Scene3dNode>) =>
        change({ ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, ...fields } : n)) });
    commitRef.current = patch;
    const undo = () => {
        if (!history.past.length) return;
        const previous = history.past.at(-1);
        setHistory({ past: history.past.slice(0, -1), future: [doc, ...history.future] });
        props.onChange(previous);
    };
    const redo = () => {
        if (!history.future.length) return;
        setHistory({ past: [...history.past, doc], future: history.future.slice(1) });
        props.onChange(history.future[0]);
    };
    const run = async (label: string, action: () => Promise<unknown>) => {
        setBusy(label);
        setError("");
        try {
            await action();
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        } finally {
            setBusy("");
        }
    };
    useEffect(() => {
        try {
            const view = new Scene3dRuntime(
                canvas.current,
                (p) => latest.current.resolveModel(p),
                setSelected,
                (id, p) => commitRef.current(id, p),
                setTime,
                setError,
                props.presentation
            );
            runtime.current = view;
        } catch (e) {
            setError(`3D editing needs WebGL 2. ${e.message}`);
        }
        return () => {
            runtime.current?.dispose();
            runtime.current = null;
        };
    }, []);
    useEffect(() => {
        let cancelled = false;
        void runtime.current
            ?.update(doc)
            .then((applied) => {
                if (cancelled || !applied) return;
                setAppliedDocument(doc);
                if (!framed.current && doc.nodes.length) {
                    runtime.current?.fit(true);
                    framed.current = true;
                }
            })
            .catch((e) => {
                if (cancelled) return;
                setAppliedDocument(null);
                setError(e.message);
            });
        return () => {
            cancelled = true;
        };
    }, [doc]);
    useEffect(() => {
        runtime.current?.selection(selected);
    }, [selected]);
    useEffect(() => {
        runtime.current?.mode(mode);
    }, [mode]);
    useEffect(() => {
        if (runtime.current) runtime.current.playing = playing;
    }, [playing]);
    const environment = (fields: Partial<Scene3dDocument["environment"]>) =>
        change({ ...doc, environment: { ...doc.environment, ...fields } });
    const field = (
        label: string,
        value: number,
        onChange: (value: number) => void,
        min = -10000,
        max = 10000,
        step = 0.1
    ) => (
        <label key={label} className="scene3d-field">
            <span>{label}</span>
            <input
                aria-label={label}
                type="number"
                min={min}
                max={max}
                step={step}
                value={Number(value.toFixed(3))}
                onChange={(e) => {
                    if (e.target.value !== "" && Number.isFinite(e.target.valueAsNumber))
                        onChange(Math.min(max, Math.max(min, e.target.valueAsNumber)));
                }}
            />
        </label>
    );
    return (
        <section
            className={`scene3d-editor${canvasPresentation ? " scene3d-canvas" : ""}`}
            aria-label="KronOS 3D scene editor"
            onPointerDown={(e) => {
                if (canvasPresentation) e.stopPropagation();
            }}
            onKeyDown={(e) => {
                if (canvasPresentation) e.stopPropagation();
                if ((e.target as HTMLElement).closest("input,textarea,select,button")) return;
                if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
                    e.preventDefault();
                    if (e.shiftKey) redo();
                    else undo();
                    return;
                }
                const key = { v: "select", g: "translate", r: "rotate", s: "scale" }[e.key.toLowerCase()];
                if (!e.metaKey && !e.ctrlKey && key) {
                    setMode(key as typeof mode);
                    e.preventDefault();
                }
                if (e.key.toLowerCase() === "f") runtime.current?.fit();
                if (e.key === "Escape") {
                    setSelected("");
                    if (canvasPresentation) setInspector(false);
                }
            }}
        >
            <header className="scene3d-header">
                <Box size={16} />
                <strong>{doc.name}</strong>
                <span className="scene3d-save-state" role="status">
                    {busy || props.saved || "Scene"}
                </span>
                <span className="scene3d-spacer" />
                {canvasPresentation &&
                    Modes.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            aria-label={label}
                            title={label}
                            aria-pressed={mode === id}
                            onClick={() => setMode(id)}
                        >
                            <Icon size={15} />
                        </button>
                    ))}
                {canvasPresentation && (
                    <button aria-label="Frame scene" onClick={() => runtime.current?.fit()}>
                        <Focus size={15} />
                    </button>
                )}
                <button aria-label="Undo scene edit" disabled={!history.past.length} onClick={undo}>
                    <Undo2 size={15} />
                </button>
                <button aria-label="Redo scene edit" disabled={!history.future.length} onClick={redo}>
                    <Redo2 size={15} />
                </button>
                {props.onSave && (
                    <button aria-label="Save scene" disabled={!!busy} onClick={() => void run("Saving", props.onSave)}>
                        <Save size={15} />
                        <span>Save</span>
                    </button>
                )}
                {props.onExport && (
                    <button
                        disabled={!!busy || !exportReady}
                        onClick={() =>
                            void run("Exporting GLB", async () =>
                                props.onExport(await runtime.current.exportGlb(), false)
                            )
                        }
                    >
                        <Download size={15} />
                        <span>GLB</span>
                    </button>
                )}
                <button
                    aria-label="Toggle scene inspector"
                    aria-pressed={inspector}
                    onClick={() => setInspector(!inspector)}
                >
                    <SlidersHorizontal size={15} />
                </button>
            </header>
            {error && (
                <div className="scene3d-error" role="alert">
                    {error}
                    <button aria-label="Dismiss scene error" onClick={() => setError("")}>
                        Dismiss
                    </button>
                </div>
            )}
            <div className="scene3d-body">
                <div className="scene3d-stage" onWheel={(e) => e.stopPropagation()}>
                    <canvas
                        ref={canvas}
                        tabIndex={0}
                        aria-label="Editable 3D scene. V select, G move, R rotate, S scale, F frame."
                        onPointerDown={(e) => e.stopPropagation()}
                        onDoubleClick={() => runtime.current?.fit()}
                        onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setInspector(true);
                        }}
                    />
                    <nav className="scene3d-tools" aria-label="Scene tools">
                        {Modes.map(({ id, label, Icon }) => (
                            <button
                                key={id}
                                title={label}
                                aria-label={label}
                                aria-pressed={mode === id}
                                onClick={() => setMode(id)}
                            >
                                <Icon size={17} />
                            </button>
                        ))}
                        <hr />
                        <button
                            aria-label="Frame selected object or scene"
                            title="Frame (F)"
                            onClick={() => runtime.current?.fit()}
                        >
                            <Focus size={17} />
                        </button>
                        <button
                            aria-label="Toggle scene grid"
                            aria-pressed={doc.environment.grid}
                            onClick={() => environment({ grid: !doc.environment.grid })}
                        >
                            <Grid2X2 size={17} />
                        </button>
                    </nav>
                    <span className="scene3d-view-label">
                        Perspective <span>· Three.js</span>
                    </span>
                    {!doc.nodes.length && (
                        <div className="scene3d-empty">
                            <button onClick={() => setInspector(true)}>Add a shape or import a model</button>
                            {canvasPresentation && (
                                <button
                                    onClick={() => {
                                        const sample = makeScene3dDemo();
                                        change(sample);
                                        setSelected(sample.nodes[0]?.id ?? "");
                                    }}
                                >
                                    Create sample lamp
                                </button>
                            )}
                        </div>
                    )}
                    <div className="scene3d-stage-footer">
                        <span>{node?.name ?? `${doc.nodes.length} objects`}</span>
                        <span>Drag to orbit · Scroll to zoom</span>
                    </div>
                </div>
                {inspector && (
                    <aside className="scene3d-inspector" aria-label="Scene inspector">
                        <div className="scene3d-tabs" role="tablist" aria-label="Scene inspector sections">
                            {(["object", "scene", "generate"] as const)
                                .filter((id) => id !== "generate" || props.allowGeneration !== false)
                                .map((id) => (
                                    <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                                        {id === "object" ? "Objects" : id === "scene" ? "Scene" : "Tripo"}
                                    </button>
                                ))}
                        </div>
                        {tab === "object" && (
                            <>
                                <div className="scene3d-section-title">
                                    <span>Scene collection</span>
                                    <label className="scene3d-add">
                                        <Plus size={14} />
                                        <select
                                            aria-label="Add scene object"
                                            value=""
                                            onChange={(e) => {
                                                const added = makeScene3dNode(e.target.value as Scene3dNode["kind"]);
                                                change({ ...doc, nodes: [...doc.nodes, added] });
                                                setSelected(added.id);
                                            }}
                                        >
                                            <option value="" disabled>
                                                Add
                                            </option>
                                            {["box", "sphere", "cylinder", "torus", "plane"].map((k) => (
                                                <option key={k}>{k}</option>
                                            ))}
                                        </select>
                                    </label>
                                </div>
                                <div className="scene3d-tree" role="listbox" aria-label="Scene objects">
                                    {doc.nodes.map((n) => (
                                        <div key={n.id} className="scene3d-tree-row" data-selected={selected === n.id}>
                                            <button
                                                role="option"
                                                aria-selected={selected === n.id}
                                                onClick={() => setSelected(n.id)}
                                            >
                                                <Box size={13} />
                                                <span>{n.name}</span>
                                            </button>
                                            <button
                                                aria-label={`${n.visible ? "Hide" : "Show"} ${n.name}`}
                                                onClick={() => patch(n.id, { visible: !n.visible })}
                                            >
                                                {n.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                {props.onImport && (
                                    <button className="scene3d-import" onClick={props.onImport}>
                                        <Upload size={13} /> Import GLB
                                    </button>
                                )}
                                {node ? (
                                    <div className="scene3d-properties">
                                        <label className="scene3d-field">
                                            <span>Name</span>
                                            <input
                                                aria-label="Object name"
                                                value={node.name}
                                                maxLength={256}
                                                onChange={(e) => {
                                                    if (e.target.value.trim()) patch(node.id, { name: e.target.value });
                                                }}
                                            />
                                        </label>
                                        {(["position", "rotation", "scale"] as const).map((key) => (
                                            <fieldset key={key}>
                                                <legend>
                                                    {key === "rotation"
                                                        ? "Rotation · degrees"
                                                        : key === "position"
                                                          ? "Position · metres"
                                                          : "Scale"}
                                                </legend>
                                                <div className="scene3d-vector">
                                                    {["X", "Y", "Z"].map((axis, i) =>
                                                        field(
                                                            `${key} ${axis}`,
                                                            key === "rotation"
                                                                ? (node[key][i] * 180) / Math.PI
                                                                : node[key][i],
                                                            (v) => {
                                                                const vector = [...node[key]] as [
                                                                    number,
                                                                    number,
                                                                    number,
                                                                ];
                                                                vector[i] =
                                                                    key === "rotation" ? (v * Math.PI) / 180 : v;
                                                                if (key !== "scale" || Math.abs(v) >= 0.001)
                                                                    patch(node.id, { [key]: vector });
                                                            }
                                                        )
                                                    )}
                                                </div>
                                            </fieldset>
                                        ))}
                                        <fieldset>
                                            <legend>
                                                Material{" "}
                                                {node.kind === "model" && !node.material ? "· source preserved" : ""}
                                            </legend>
                                            <label className="scene3d-field">
                                                <span>Base color</span>
                                                <input
                                                    aria-label="Material base color"
                                                    type="color"
                                                    value={node.material?.color ?? "#ffffff"}
                                                    onChange={(e) =>
                                                        patch(node.id, {
                                                            material: {
                                                                color: e.target.value,
                                                                roughness: node.material?.roughness ?? 0.5,
                                                                metalness: node.material?.metalness ?? 0,
                                                                opacity: node.material?.opacity ?? 1,
                                                            },
                                                        })
                                                    }
                                                />
                                            </label>
                                            {(["roughness", "metalness", "opacity"] as const).map((key) =>
                                                field(
                                                    key,
                                                    node.material?.[key] ??
                                                        (key === "opacity" ? 1 : key === "roughness" ? 0.5 : 0),
                                                    (v) =>
                                                        patch(node.id, {
                                                            material: {
                                                                color: node.material?.color ?? "#ffffff",
                                                                roughness: 0.5,
                                                                metalness: 0,
                                                                opacity: 1,
                                                                ...node.material,
                                                                [key]: v,
                                                            },
                                                        }),
                                                    0,
                                                    1,
                                                    0.05
                                                )
                                            )}
                                        </fieldset>
                                        <fieldset>
                                            <legend>Animation</legend>
                                            {field(
                                                "Turn speed · rad/s",
                                                node.spin ?? 0,
                                                (spin) => patch(node.id, { spin }),
                                                -10,
                                                10
                                            )}
                                        </fieldset>
                                        {props.onAnnotate && (
                                            <fieldset>
                                                <legend>Ask KronOS Agent</legend>
                                                <textarea
                                                    aria-label="Selected object feedback"
                                                    placeholder={`What should change on ${node.name}?`}
                                                    value={feedback}
                                                    onChange={(e) => setFeedback(e.target.value)}
                                                />
                                                <button
                                                    disabled={!feedback.trim()}
                                                    onClick={() => {
                                                        props.onAnnotate(node, feedback, time);
                                                        setFeedback("");
                                                    }}
                                                >
                                                    <MessageSquare size={13} /> Add object context
                                                </button>
                                            </fieldset>
                                        )}
                                        <button
                                            className="scene3d-delete"
                                            onClick={() => {
                                                change({ ...doc, nodes: doc.nodes.filter((n) => n.id !== node.id) });
                                                setSelected("");
                                            }}
                                        >
                                            <Trash2 size={13} /> Delete object
                                        </button>
                                    </div>
                                ) : (
                                    <p className="scene3d-hint">Select an object to edit its properties.</p>
                                )}
                            </>
                        )}
                        {tab === "scene" && (
                            <div className="scene3d-properties">
                                <fieldset>
                                    <legend>Environment</legend>
                                    <label className="scene3d-field">
                                        <span>Background</span>
                                        <input
                                            aria-label="Scene background"
                                            type="color"
                                            value={doc.environment.background}
                                            onChange={(e) => environment({ background: e.target.value })}
                                        />
                                    </label>
                                    {field(
                                        "Exposure",
                                        doc.environment.exposure,
                                        (exposure) => environment({ exposure }),
                                        0.05,
                                        5,
                                        0.05
                                    )}
                                    {field(
                                        "Key light",
                                        doc.environment.light,
                                        (light) => environment({ light }),
                                        0,
                                        10
                                    )}
                                </fieldset>
                                <fieldset>
                                    <legend>Playback</legend>
                                    {field(
                                        "Duration · seconds",
                                        doc.duration,
                                        (duration) => change({ ...doc, duration }),
                                        1,
                                        600,
                                        1
                                    )}
                                </fieldset>
                                {props.onExport && (
                                    <button
                                        disabled={!!busy || !exportReady}
                                        onClick={() =>
                                            void run("Sending to Blend", async () =>
                                                props.onExport(await runtime.current.exportGlb(), true)
                                            )
                                        }
                                    >
                                        <Box size={14} /> Continue in Blend
                                    </button>
                                )}
                                <p className="scene3d-hint">
                                    Blend opens this scene as a GLB in the existing live project. Procedural source
                                    stays in this scene file.
                                </p>
                            </div>
                        )}
                        {tab === "generate" && (
                            <div className="scene3d-properties">
                                <h3>Generate an asset</h3>
                                <p className="scene3d-hint">
                                    Tripo creates a textured GLB from your description. Generation uses your Tripo
                                    credits.
                                </p>
                                <textarea
                                    aria-label="Tripo model description"
                                    placeholder="Describe one object, its shape, materials and style…"
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    maxLength={1024}
                                />
                                <button
                                    className="scene3d-primary"
                                    disabled={
                                        !props.onGenerate ||
                                        !prompt.trim() ||
                                        !!busy ||
                                        ["queued", "running", "submitting"].includes(props.generation?.status)
                                    }
                                    onClick={() => void run("Submitting to Tripo", () => props.onGenerate(prompt))}
                                >
                                    Generate with Tripo
                                </button>
                                {!props.onGenerate && (
                                    <p className="scene3d-hint">
                                        Connect Tripo in the desktop host with TRIPO_API_KEY.
                                    </p>
                                )}
                                {props.generation && (
                                    <div className="scene3d-generation" role="status">
                                        <span>
                                            {props.generation.status} · {props.generation.progress}%
                                        </span>
                                        <progress max={100} value={props.generation.progress} />
                                        {props.generation.taskId && <small>Task {props.generation.taskId}</small>}
                                    </div>
                                )}
                                {props.generation?.status === "Check task status" && (
                                    <button onClick={props.onResumeGeneration}>Check task again</button>
                                )}
                                <p className="scene3d-hint">
                                    The completed asset is added to this project. Select it to refine its pose and
                                    material, or continue in Blend.
                                </p>
                            </div>
                        )}
                    </aside>
                )}
            </div>
            <footer className="scene3d-timeline" hidden={canvasPresentation && !inspector}>
                <button
                    aria-label={playing ? "Pause scene animation" : "Play scene animation"}
                    aria-pressed={playing}
                    onClick={() => setPlaying(!playing)}
                >
                    {playing ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <output>{time.toFixed(1)}s</output>
                <input
                    aria-label="Animation time"
                    type="range"
                    min={0}
                    max={doc.duration}
                    step={0.01}
                    value={time}
                    onChange={(e) => {
                        setTime(e.target.valueAsNumber);
                        if (runtime.current) runtime.current.time = e.target.valueAsNumber;
                    }}
                />
                <span>{doc.duration}s</span>
                <span className="scene3d-track-label">Turntable</span>
            </footer>
        </section>
    );
}
