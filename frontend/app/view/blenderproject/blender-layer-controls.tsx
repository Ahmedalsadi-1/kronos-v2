// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from "@/app/store/jotaiStore";
import { createBlock, getApi } from "@/store/global";
import type { BlenderState, BlenderWorkspaceRequest } from "@/types/blender";
import { useAtom, useAtomValue } from "jotai";
import { Box, ChevronDown, ChevronRight, Move3D, Redo2, Rotate3D, Scaling, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { BlendEditTools } from "./blend-edit-tools";
import { BlendTripoControls } from "./blend-tripo-controls";
import { BlenderSceneModel } from "./blender-scene-model";

const SceneModel = BlenderSceneModel.getInstance();

export function BlenderLayerControls({
    onReveal,
    revealLabel = "Show asset on canvas",
    onTransform,
    embedded = false,
}: {
    onReveal: () => void;
    revealLabel?: string;
    onTransform?: (mode: "translate" | "rotate" | "scale") => void;
    embedded?: boolean;
}) {
    const [expanded, setExpanded] = useAtom(SceneModel.controlsExpanded);
    const [mode, setMode] = useAtom(SceneModel.transformMode);
    const snapshot = useAtomValue(SceneModel.scene);
    const status = useAtomValue(SceneModel.status);
    const [state, setState] = useState<BlenderState>();
    const [tab, setTab] = useAtom(SceneModel.controlsTab);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const window = state?.windows[0];
    const area = window?.areas.find((value) => value.type === "VIEW_3D") ?? window?.areas[0];
    useEffect(() => {
        let cancelled = false;
        if ((embedded || expanded) && status === "ready")
            getApi()
                .blenderWorkspace({ operation: "state" })
                .then((value) => {
                    if (!cancelled) {
                        setState(value as BlenderState);
                        setError("");
                    }
                })
                .catch((error) => {
                    if (!cancelled) setError(String(error.message || error));
                });
        return () => {
            cancelled = true;
        };
    }, [embedded, expanded, tab, snapshot?.sceneName, status]);
    async function run(operation: BlenderWorkspaceRequest["operation"], payload: Record<string, unknown>) {
        setError("");
        setBusy(true);
        try {
            await getApi().blenderWorkspace({
                operation,
                payload: { windowId: window?.id, areaId: area?.id, ...payload },
            });
            setState((await getApi().blenderWorkspace({ operation: "state" })) as BlenderState);
            await SceneModel.refresh();
        } catch (error) {
            setError(String(error.message || error));
        } finally {
            setBusy(false);
        }
    }
    function placeAsset() {
        const object = snapshot?.objects.find((object) => object.id === snapshot.activeObjectId);
        if (!object?.geometry) return;
        void createBlock({
            meta: {
                view: "blenderproject",
                "blender:canvas": true,
                "blender:object": object.name,
                "blender:objectid": object.id,
                "blender:sessionid": snapshot.sessionId,
                "blender:title": object.name,
                "frame:title": object.name,
            } as MetaType,
        }).catch((error) => setError(String(error.message || error)));
    }
    return (
        <section
            className="blender-layer-controls"
            aria-label="Blend controls"
            data-embedded={embedded ? "" : undefined}
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
        >
            <style>{`
            .blender-layer-controls { display: flex; flex-direction: column; min-height: 0; padding: 0 10px; color: var(--foreground, inherit); font: inherit; font-size: 12px; border-top: 1px solid var(--border, #ffffff16); border-bottom: 1px solid var(--border, #ffffff16); }
            .blender-layer-controls * { box-sizing: border-box; }
            .blender-layer-controls button, .blender-layer-controls select, .blender-layer-controls input { color: inherit; font: inherit; background: transparent; border: 0; border-radius: 5px; min-height: 26px; padding: 4px 6px; cursor: pointer; }
            .blender-layer-controls button:hover, .blender-layer-controls button[aria-pressed=true] { background: color-mix(in srgb, currentColor 10%, transparent); }
            .blender-layer-controls :is(button, select, input):focus-visible { outline: 2px solid var(--ring, #8ca9df); outline-offset: -2px; }
            .blender-layer-controls button:disabled { opacity: .4; }
            .blender-layer-controls select, .blender-layer-controls input { width: 100%; background: color-mix(in srgb, currentColor 5%, transparent); }
            .blender-layer-controls option { background: var(--island, #27272a); }
            .blender-layer-heading, .blender-layer-toolbar, .blender-layer-tabs { display: flex; align-items: center; gap: 4px; }
            .blender-layer-heading { flex: none; min-height: 30px !important; width: 100%; text-align: left; font-weight: 500; }
            .blender-layer-heading span { flex: 1; }
            .blender-layer-body { min-height: 0; overflow: auto; padding-bottom: 8px; scrollbar-width: thin; }
            .blender-layer-toolbar { margin: 0 0 4px; gap: 2px; }
            .blender-layer-toolbar .blender-layer-reveal { width: auto; margin-right: auto; font-size: 11px; }
            .blender-layer-toolbar button { display: grid; place-items: center; width: 26px; flex: none; }
            .blender-layer-toolbar .blender-layer-spacer { flex: 1; }
            .blender-layer-tabs { margin: 0 0 5px; padding: 2px; border-radius: 6px; background: color-mix(in srgb, currentColor 4%, transparent); }
            .blender-layer-tabs button { flex: 1; min-width: 0; min-height: 24px; padding: 3px; font-size: 11px; }
            .blender-layer-fields { display: grid; gap: 4px; }
            .blender-layer-fields label { display: grid; grid-template-columns: minmax(70px, .8fr) minmax(0, 1.2fr); align-items: center; gap: 8px; color: inherit; }
            .blender-layer-fields label > span { opacity: .6; font-size: 11px; }
            .blender-tool-category, .blender-tool-add { display: flex; align-items: center; gap: 5px; margin-bottom: 5px; }
            .blender-tool-category label { display: flex; flex: 1; align-items: center; gap: 8px; min-width: 0; }
            .blender-library-shortcut { flex: none; font-size: 11px !important; }
            .blender-library-place-asset { display: none; }
            .blender-layer-controls[data-embedded] .blender-layer-toolbar { display: flex; }
            .blender-layer-controls[data-embedded]:has([data-library-open]) .blender-library-place-asset { display: block; width: 100%; margin-top: 6px; }
            .blender-library-results { max-height: 180px; overflow: auto; scrollbar-width: thin; }
            .blender-catalog-embedded p { margin: 0; }
            .blender-library-results > div { gap: 6px; padding: 6px 0; }
            .blender-library-run-mode { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; }
            .blender-library-run-mode select { width: auto; }
            .blender-tool-category label > span { font-size: 11px; opacity: .7; }
            .blender-tool-category select, .blender-tool-add select { flex: 1; min-width: 0; width: auto; }
            .blender-tool-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
            .blender-tool-grid button { text-align: left; background: color-mix(in srgb, currentColor 5%, transparent); font-size: 11px; }
            .blender-tool-hint { font-size: 11px; opacity: .65; margin: 3px 0 6px; }
            .blender-layer-sections { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; max-height: 300px; overflow: auto; }
            .blender-layer-sections button { text-align: left; }
            .blender-layer-library { max-height: 380px; overflow: auto; }
            .blender-layer-library > section { border: 0; margin: 0; padding: 0; }
            .blender-layer-library .flex { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
            .blender-layer-library .grid { display: grid; gap: 3px; }
            .blender-layer-library :is(p, small) { opacity: .6; font-size: 11px; margin: 6px 0; }
            .blender-layer-library button { white-space: normal; text-align: left; }
            .blender-layer-controls [role=alert] { color: var(--destructive, #f4a1a1); font-size: 11px; padding-block: 6px; }
        `}</style>
            <button className="blender-layer-heading" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
                <Box size={14} aria-hidden="true" />
                <span>Blend settings</span>
                {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {(embedded || expanded) && (
                <div className="blender-layer-body">
                    <div className="blender-layer-toolbar" aria-label="Blend transform tools">
                        <button
                            className="blender-layer-reveal"
                            onClick={() => {
                                globalStore.set(SceneModel.fitView, (value) => value + 1);
                                onReveal();
                            }}
                        >
                            {revealLabel}
                        </button>
                        {(
                            [
                                ["translate", Move3D, "Move"],
                                ["rotate", Rotate3D, "Rotate"],
                                ["scale", Scaling, "Scale"],
                            ] as const
                        ).map(([value, Icon, label]) => (
                            <button
                                key={value}
                                aria-label={label}
                                title={label}
                                aria-pressed={mode === value}
                                onClick={() => {
                                    setMode(value);
                                    onTransform?.(value);
                                }}
                            >
                                <Icon size={15} />
                            </button>
                        ))}
                        <span className="blender-layer-spacer" />
                        <button
                            aria-label="Undo Blend edit"
                            title="Undo"
                            onClick={() => void run("invoke_operator", { id: "ed.undo" })}
                        >
                            <Undo2 size={14} />
                        </button>
                        <button
                            aria-label="Redo Blend edit"
                            title="Redo"
                            onClick={() => void run("invoke_operator", { id: "ed.redo" })}
                        >
                            <Redo2 size={14} />
                        </button>
                    </div>
                    <div className="blender-layer-tabs" aria-label="Blend control sections">
                        {["tools", "project", "tripo"].map((value) => (
                            <button
                                key={value}
                                aria-pressed={(tab === "sections" ? "tools" : tab) === value}
                                onClick={() => setTab(value)}
                            >
                                {value === "tripo" ? "Tripo" : value === "project" ? "Scene" : "Tools"}
                            </button>
                        ))}
                    </div>
                    {!embedded && tab === "tripo" && <BlendTripoControls />}
                    {(embedded || tab === "project") && (
                        <div className="blender-layer-fields blender-project-config">
                            {!embedded && (
                                <label>
                                    <span>Active asset</span>
                                    <select
                                        aria-label="Active Blend asset"
                                        value={snapshot?.activeObjectId || ""}
                                        onChange={(event) => {
                                            const object = snapshot?.objects.find(
                                                (value) => value.id === event.target.value
                                            );
                                            if (object) void SceneModel.select(object);
                                        }}
                                    >
                                        <option value="" disabled>
                                            Select an asset
                                        </option>
                                        {snapshot?.objects.map((object) => (
                                            <option key={object.id} value={object.id}>
                                                {object.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            {!embedded &&
                                snapshot?.objects.find((object) => object.id === snapshot.activeObjectId)?.geometry && (
                                    <button onClick={placeAsset}>Place asset separately on canvas</button>
                                )}
                            {window && (
                                <>
                                    <label>
                                        <span>Mode</span>
                                        <select
                                            aria-label="Blend mode"
                                            value={state.mode}
                                            onChange={(event) => void run("set_mode", { mode: event.target.value })}
                                        >
                                            {state.modes?.map((mode) => (
                                                <option key={mode.id} value={mode.id}>
                                                    {mode.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label>
                                        <span>Scene</span>
                                        <select
                                            aria-label="Blend scene"
                                            value={window.scene}
                                            onChange={(event) => void run("set_scene", { name: event.target.value })}
                                        >
                                            {state.scenes?.map((name) => (
                                                <option key={name}>{name}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <label>
                                        <span>Workspace</span>
                                        <select
                                            aria-label="Blend workspace"
                                            value={window.workspace}
                                            onChange={(event) =>
                                                void run("set_workspace", { name: event.target.value })
                                            }
                                        >
                                            {state.workspaces?.map((name) => (
                                                <option key={name}>{name}</option>
                                            ))}
                                        </select>
                                    </label>
                                </>
                            )}
                        </div>
                    )}
                    {(embedded || tab === "tools" || tab === "sections") && (
                        <BlendEditTools
                            object={snapshot?.objects.find((object) => object.id === snapshot.activeObjectId)}
                            mode={state?.mode}
                            busy={busy}
                            run={run}
                            windowId={window?.id}
                            areaId={area?.id}
                            sceneName={snapshot?.sceneName}
                            sessionId={snapshot?.sessionId}
                        />
                    )}
                    {embedded &&
                        snapshot?.objects.find((object) => object.id === snapshot.activeObjectId)?.geometry && (
                            <button className="blender-library-place-asset" onClick={placeAsset}>
                                Place selected asset on canvas
                            </button>
                        )}
                    {error && <p role="alert">{error}</p>}
                </div>
            )}
        </section>
    );
}
