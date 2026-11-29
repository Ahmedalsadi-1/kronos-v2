// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { BlenderObject } from "@/types/blender";
import { useAtom, useAtomValue } from "jotai";
import {
    ArrowUpRight,
    Box,
    Camera,
    ChevronDown,
    Crosshair,
    Download,
    Hand,
    KeyRound,
    Lightbulb,
    Lock,
    MessageCircle,
    MousePointer2,
    Move,
    Pause,
    Pencil,
    Play,
    Redo2,
    Rotate3D,
    RotateCcw,
    Scaling,
    SlidersHorizontal,
    Square,
    Undo2,
    X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import "./blend-scene-controls.css";
import { BlenderSceneModel } from "./blender-scene-model";

const Model = BlenderSceneModel.getInstance();
export type BlendSceneMode = "modeling" | "annotation" | "animation";
export function SceneButton({
    label,
    children,
    onClick,
    pressed,
    disabled,
}: {
    label: string;
    children: ReactNode;
    onClick: () => void;
    pressed?: boolean;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            className="blend-scene-button"
            aria-label={label}
            title={label}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </button>
    );
}

export function BlendSceneInspector({ canvas = false }: { canvas?: boolean }) {
    const scene = useAtomValue(Model.scene);
    const inspectorOpen = useAtomValue(Model.sceneInspectorOpen);
    const selected = scene?.objects.find((object) => object.id === scene.activeObjectId);
    const [proportional, setProportional] = useState(true);
    const position = new Vector3(),
        quaternion = new Quaternion(),
        scale = new Vector3();
    if (selected) new Matrix4().fromArray(selected.matrixWorld).decompose(position, quaternion, scale);
    const rotation = new Euler().setFromQuaternion(quaternion);
    const groups = [
        ["Models", Box, (object: BlenderObject) => !["CAMERA", "LIGHT"].includes(object.type)],
        ["Cameras", Camera, (object: BlenderObject) => object.type === "CAMERA"],
        ["Lights", Lightbulb, (object: BlenderObject) => object.type === "LIGHT"],
    ] as const;
    function change(kind: string, axis: number, raw: string) {
        const value = Number(raw);
        if (!selected || selected.instance || !Number.isFinite(value) || !raw.trim()) return;
        if (kind === "Position") position.setComponent(axis, value);
        if (kind === "Rotation")
            rotation.setFromVector3(
                new Vector3(rotation.x, rotation.y, rotation.z).setComponent(axis, (value * Math.PI) / 180)
            );
        if (kind === "Scale") {
            if (proportional && scale.getComponent(axis) !== 0) scale.multiplyScalar(value / scale.getComponent(axis));
            else scale.setComponent(axis, value);
        }
        if (kind === "Rotation") quaternion.setFromEuler(rotation);
        void Model.transform(selected, new Matrix4().compose(position, quaternion, scale).toArray(), true);
    }
    if (canvas && !inspectorOpen) return null;
    return (
        <section className={`blend-scene-inspector${canvas ? " is-canvas" : ""}`} aria-label="Scene settings">
            <details open>
                <summary>
                    <ChevronDown size={14} />
                    Scene tree
                </summary>
                <div className="blend-scene-tree" role="tree" aria-label="Scene tree">
                    <button className="blend-scene-button" type="button" disabled>
                        <Box size={14} />
                        {scene?.sceneName || "Scene"}
                    </button>
                    {groups.map(([name, Icon, matches]) => (
                        <details key={name} open>
                            <summary>
                                <Icon size={14} />
                                {name}
                            </summary>
                            <div role="group" aria-label={name}>
                                {scene?.objects.filter(matches).map((object) => (
                                    <div role="treeitem" aria-selected={object.id === selected?.id} key={object.id}>
                                        <button
                                            className="blend-scene-button"
                                            type="button"
                                            onClick={() => void Model.select(object)}
                                        >
                                            <Icon size={14} />
                                            {object.name}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </details>
                    ))}
                </div>
            </details>
            {selected && (
                <div className="blend-scene-properties">
                    <strong>{selected.name}</strong>
                    {[
                        ["Position", position.toArray()],
                        ["Rotation", [rotation.x, rotation.y, rotation.z].map((value) => (value * 180) / Math.PI)],
                        ["Scale", scale.toArray()],
                    ].map(([label, values]: [string, number[]]) => (
                        <div key={label}>
                            {label}
                            {label === "Rotation" ? " (degrees)" : ""}
                            {label === "Scale" && (
                                <SceneButton
                                    label="Proportional scale"
                                    pressed={proportional}
                                    onClick={() => setProportional((value) => !value)}
                                >
                                    <Lock size={13} />
                                </SceneButton>
                            )}
                            <div className="blend-scene-vector" role="group" aria-label={label}>
                                {values.map((value, axis) => (
                                    <label key={axis}>
                                        {"XYZ"[axis]}
                                        <input
                                            key={`${selected.id}:${value}`}
                                            aria-label={`${label} ${"XYZ"[axis]}`}
                                            type="number"
                                            step="0.1"
                                            disabled={selected.instance}
                                            defaultValue={Number(value.toFixed(3))}
                                            onBlur={(event) => change(label, axis, event.currentTarget.value)}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") event.currentTarget.blur();
                                            }}
                                        />
                                    </label>
                                ))}
                            </div>
                        </div>
                    ))}
                    <label>
                        <input
                            type="checkbox"
                            checked={selected.visible}
                            disabled={selected.instance}
                            onChange={(event) =>
                                void Model.edit("visibility", selected, { visible: event.target.checked })
                            }
                        />{" "}
                        Visible
                    </label>
                    {!!selected.geometry?.materials.length && (
                        <label>
                            Material{" "}
                            <input
                                aria-label="Material color"
                                type="color"
                                value={new Color()
                                    .setRGB(
                                        ...(selected.geometry.materials[0].color.slice(0, 3) as [
                                            number,
                                            number,
                                            number,
                                        ])
                                    )
                                    .getHexString()
                                    .replace(/^/, "#")}
                                onChange={(event) => {
                                    const c = new Color(event.target.value);
                                    void Model.edit("material", selected, {
                                        color: [c.r, c.g, c.b, selected.geometry.materials[0].color[3] ?? 1],
                                    });
                                }}
                            />
                        </label>
                    )}
                </div>
            )}
        </section>
    );
}

export function BlendSceneTools({
    media,
    mode,
    setMode,
    fit,
    view,
    pan,
    setPan,
    inspector,
    setInspector,
    exportModel,
    ratio,
    setRatio,
}: {
    media: boolean;
    mode: BlendSceneMode;
    setMode: (mode: BlendSceneMode) => void;
    fit: () => void;
    view: (axis: string) => void;
    pan: boolean;
    setPan: (value: boolean) => void;
    inspector: boolean;
    setInspector: (value: boolean) => void;
    exportModel: () => void;
    ratio: string;
    setRatio: (value: string) => void;
}) {
    const scene = useAtomValue(Model.scene);
    const [transform, setTransform] = useAtom(Model.transformMode);
    const hasAssets = scene?.objects.some((object) => object.geometry);
    if (!hasAssets) return null;
    return (
        <>
            <div className="blend-scene-rail" role="toolbar" aria-label="Scene transform tools">
                <div>
                    <SceneButton label="Selection mode" pressed={!pan} onClick={() => setPan(false)}>
                        <MousePointer2 size={18} />
                    </SceneButton>
                    <SceneButton label="Pan" pressed={pan} onClick={() => setPan(true)}>
                        <Hand size={18} />
                    </SceneButton>
                    <SceneButton label="Frame scene" onClick={fit}>
                        <Crosshair size={18} />
                    </SceneButton>
                </div>
                <div>
                    {(
                        [
                            ["translate", Move, "Move"],
                            ["rotate", Rotate3D, "Rotate"],
                            ["scale", Scaling, "Scale"],
                        ] as const
                    ).map(([key, Icon, label]) => (
                        <SceneButton
                            key={key}
                            label={label}
                            pressed={transform === key}
                            onClick={() => {
                                setPan(false);
                                setTransform(key);
                            }}
                        >
                            <Icon size={18} />
                        </SceneButton>
                    ))}
                    <SceneButton label="Properties" pressed={inspector} onClick={() => setInspector(!inspector)}>
                        <SlidersHorizontal size={18} />
                    </SceneButton>
                    <hr />
                    <SceneButton label="Undo" onClick={() => void Model.edit("undo")}>
                        <Undo2 size={18} />
                    </SceneButton>
                    <SceneButton label="Redo" onClick={() => void Model.edit("redo")}>
                        <Redo2 size={18} />
                    </SceneButton>
                </div>
            </div>
            <div className="blend-scene-axis" aria-label="View orientation">
                {["X", "Y", "Z"].map((axis) => (
                    <button type="button" key={axis} aria-label={`${axis} view`} onClick={() => view(axis)}>
                        {axis}
                    </button>
                ))}
            </div>
            {mode === "modeling" && (
                <div className="blend-scene-bottom" role="toolbar" aria-label="Scene tools">
                    <select aria-label="Aspect ratio" value={ratio} onChange={(event) => setRatio(event.target.value)}>
                        <option value="auto">Auto</option>
                        <option value="1">1:1</option>
                        <option value="1.7777778">16:9</option>
                        <option value="0.5625">9:16</option>
                    </select>
                    {media && (
                        <SceneButton label="Animation editing" onClick={() => setMode("animation")}>
                            <KeyRound size={18} />
                        </SceneButton>
                    )}
                    <SceneButton label="Annotate" onClick={() => setMode("annotation")}>
                        <Pencil size={18} />
                    </SceneButton>
                    <SceneButton label="Reset view" onClick={fit}>
                        <RotateCcw size={18} />
                    </SceneButton>
                    <SceneButton label="Export GLB" onClick={exportModel}>
                        <Download size={18} />
                    </SceneButton>
                </div>
            )}
        </>
    );
}

export function BlendSceneTimeline() {
    const scene = useAtomValue(Model.scene);
    const animation = scene?.animation;
    if (!animation)
        return (
            <div className="blend-scene-timeline" role="status">
                Animation requires the updated Blend runtime. Reopen Blend after updating the app.
            </div>
        );
    const range = Math.max(1, animation.end - animation.start);
    return (
        <section className="blend-scene-timeline" aria-label="Animation timeline">
            <div className="blend-scene-transport">
                <SceneButton
                    label={animation.playing ? "Pause animation" : "Play animation"}
                    onClick={() => void Model.animate(animation.playing ? "pause" : "play")}
                >
                    {animation.playing ? <Pause size={16} /> : <Play size={16} />}
                </SceneButton>
                <span>{(animation.frame / animation.fps).toFixed(2)} s</span>
                <input
                    aria-label="Animation frame"
                    type="range"
                    min={animation.start}
                    max={animation.end}
                    value={animation.frame}
                    onChange={(event) => void Model.animate("seek", Number(event.target.value))}
                />
                <SceneButton
                    label="Add transform keyframe"
                    disabled={!scene.activeObjectId}
                    onClick={() => void Model.animate("keyframe")}
                >
                    <KeyRound size={16} />
                </SceneButton>
            </div>
            {animation.tracks.length ? (
                animation.tracks.map((track) => (
                    <div className="blend-scene-track" key={track.objectId}>
                        <button
                            onClick={() => {
                                const object = scene.objects.find((object) => object.id === track.objectId);
                                if (object) void Model.select(object);
                            }}
                        >
                            {track.name} · {track.action}
                        </button>
                        <div className="blend-scene-track-keys">
                            {track.frames.map((frame) => (
                                <button
                                    key={frame}
                                    title={`Frame ${frame}`}
                                    aria-label={`${track.name} frame ${frame}`}
                                    style={{ left: `${(100 * (frame - animation.start)) / range}%` }}
                                    onClick={() => void Model.animate("seek", frame)}
                                />
                            ))}
                        </div>
                    </div>
                ))
            ) : (
                <p className="px-4 text-xs opacity-60">Select an object and add transform keyframes to animate it.</p>
            )}
        </section>
    );
}

type Mark = { id: string; tool: string; points: number[][]; text: string; color: string; objectId?: string };
export function BlendSceneAnnotations({ capture, exit }: { capture: () => string; exit: () => void }) {
    const scene = useAtomValue(Model.scene);
    const [marks, setMarks] = useState<Mark[]>([]),
        [draft, setDraft] = useState<Mark>(),
        [tool, setTool] = useState("note"),
        [color, setColor] = useState("#70aaff"),
        [editing, setEditing] = useState<string>(),
        [notice, setNotice] = useState("");
    useEffect(() => {
        try {
            setMarks(
                JSON.parse(localStorage.getItem(`blend-annotations:${scene?.sessionId}:${scene?.sceneName}`) || "[]")
            );
        } catch {
            setMarks([]);
        }
    }, [scene?.sessionId, scene?.sceneName]);
    function save(next: Mark[]) {
        setMarks(next);
        localStorage.setItem(`blend-annotations:${scene?.sessionId}:${scene?.sceneName}`, JSON.stringify(next));
    }
    function point(event: React.PointerEvent<HTMLElement>) {
        const r = event.currentTarget.getBoundingClientRect();
        return [
            Math.max(0, Math.min(1, (event.clientX - r.left) / r.width)),
            Math.max(0, Math.min(1, (event.clientY - r.top) / r.height)),
        ];
    }
    async function attach() {
        const { addComposerAttachment } = await import("@hermes/store/composer");
        addComposerAttachment({
            id: crypto.randomUUID(),
            kind: "review",
            label: `${scene?.sceneName || "Blend"} annotations`,
            imageDataUrl: capture(),
            refText: JSON.stringify(
                {
                    scene: scene?.sceneName,
                    sessionId: scene?.sessionId,
                    coordinateSystem: "normalized-viewport",
                    marks,
                },
                null,
                2
            ),
        });
        setNotice("Added to chat draft");
    }
    const note = marks.find((mark) => mark.id === editing);
    function shape(mark: Mark) {
        const a = mark.points[0],
            b = mark.points.at(-1);
        if (mark.tool === "note")
            return (
                <g key={mark.id} onPointerDown={(event) => event.stopPropagation()} onClick={() => setEditing(mark.id)}>
                    <circle cx={a[0] * 1000} cy={a[1] * 1000} r="10" fill={mark.color} />
                    <text x={a[0] * 1000} y={a[1] * 1000 + 4} textAnchor="middle" fill="#111" fontSize="12">
                        {marks.indexOf(mark) + 1}
                    </text>
                </g>
            );
        if (mark.tool === "rect")
            return (
                <rect
                    key={mark.id}
                    x={Math.min(a[0], b[0]) * 1000}
                    y={Math.min(a[1], b[1]) * 1000}
                    width={Math.abs(a[0] - b[0]) * 1000}
                    height={Math.abs(a[1] - b[1]) * 1000}
                    stroke={mark.color}
                    fill="none"
                    strokeWidth="3"
                />
            );
        return (
            <polyline
                key={mark.id}
                points={mark.points.map((p) => `${p[0] * 1000},${p[1] * 1000}`).join(" ")}
                stroke={mark.color}
                fill="none"
                strokeWidth="3"
                markerEnd={mark.tool === "arrow" ? "url(#blend-arrow)" : undefined}
            />
        );
    }
    return (
        <>
            <div
                className="blend-scene-annotation"
                onPointerDown={(event) => {
                    if ((event.target as Element).closest(".blend-scene-note")) return;
                    event.stopPropagation();
                    const p = point(event);
                    const mark = {
                        id: crypto.randomUUID(),
                        tool,
                        points: [p],
                        text: "",
                        color,
                        objectId: scene?.activeObjectId,
                    };
                    if (tool === "note") {
                        save([...marks, mark]);
                        setEditing(mark.id);
                    } else {
                        setDraft(mark);
                        event.currentTarget.setPointerCapture(event.pointerId);
                    }
                }}
                onPointerMove={(event) => {
                    if (!draft) return;
                    setDraft({
                        ...draft,
                        points: tool === "pen" ? [...draft.points, point(event)] : [draft.points[0], point(event)],
                    });
                }}
                onPointerUp={() => {
                    if (draft) {
                        save([...marks, draft]);
                        setDraft(undefined);
                    }
                }}
                onPointerCancel={() => setDraft(undefined)}
            >
                <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
                    <defs>
                        <marker id="blend-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                            <path d="M0 0L8 4L0 8" fill="none" stroke={color} />
                        </marker>
                    </defs>
                    {marks.map(shape)}
                    {draft && shape(draft)}
                </svg>
                {note && (
                    <div
                        className="blend-scene-note"
                        style={{
                            left: `clamp(8px, calc(${note.points[0][0] * 100}% + 14px), calc(100% - 248px))`,
                            top: `clamp(8px, ${note.points[0][1] * 100}%, calc(100% - 160px))`,
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                    >
                        <textarea
                            autoFocus
                            aria-label="Annotation note"
                            placeholder="Describe the change…"
                            value={note.text}
                            onChange={(event) =>
                                save(
                                    marks.map((mark) =>
                                        mark.id === note.id ? { ...mark, text: event.target.value } : mark
                                    )
                                )
                            }
                        />
                        <SceneButton label="Close note" onClick={() => setEditing(undefined)}>
                            <X size={16} />
                        </SceneButton>
                    </div>
                )}
            </div>
            <div className="blend-scene-bottom" role="toolbar" aria-label="Annotation tools">
                {(
                    [
                        ["note", MessageCircle, "Object annotation"],
                        ["rect", Square, "Rectangle"],
                        ["pen", Pencil, "Pen"],
                        ["arrow", ArrowUpRight, "Arrow"],
                    ] as const
                ).map(([key, Icon, label]) => (
                    <SceneButton
                        key={key}
                        label={label}
                        pressed={tool === key}
                        onClick={() => {
                            setTool(key);
                            setEditing(undefined);
                        }}
                    >
                        <Icon size={16} />
                    </SceneButton>
                ))}
                <input
                    aria-label="Annotation color"
                    type="color"
                    value={color}
                    onChange={(event) => setColor(event.target.value)}
                    style={{ width: 24 }}
                />
                <SceneButton label="Undo annotation" disabled={!marks.length} onClick={() => save(marks.slice(0, -1))}>
                    <Undo2 size={16} />
                </SceneButton>
                <SceneButton label="Add to chat" disabled={!marks.length} onClick={() => void attach()}>
                    Add to chat
                </SceneButton>
                <SceneButton label="Exit annotation" onClick={exit}>
                    <X size={16} />
                </SceneButton>
                {notice && <span role="status">{notice}</span>}
            </div>
        </>
    );
}
