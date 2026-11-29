// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { BlenderState } from "@/types/blender";
import { useState } from "react";
import { BlenderCatalogBrowser } from "./blender-catalog";
import { pinBlenderSection } from "./blender-surface-controls";

export function BlenderWorkspace({ scene }: { scene?: string }) {
    const [state, setState] = useState<BlenderState>();
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [editor, setEditor] = useState("VIEW_3D");
    const button = "cursor-pointer rounded border border-[var(--coucou-border)] px-3 py-2 disabled:opacity-40";
    async function run(operation: () => Promise<BlenderState>) {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            setState(await operation());
        } catch (error) {
            setError(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    }
    async function createEditor() {
        const window = state?.windows[0],
            area = window?.areas.find((area) => area.type === "VIEW_3D") ?? window?.areas[0];
        if (!area) throw new Error("Refresh Blender to find a source editor.");
        const previous = new Set(state.windows.map((window) => window.id));
        const next = (await getApi().blenderWorkspace({
            operation: "detach",
            payload: { windowId: window.id, areaId: area.id },
        })) as BlenderState;
        const detached = next.windows.find((window) => !previous.has(window.id));
        if (!detached?.areas.length) throw new Error("Blender did not provide a detached editor. Refresh its state.");
        const [type, uiType] = editor.split(":");
        const updated = (await getApi().blenderWorkspace({
            operation: "set_editor",
            payload: { windowId: detached.id, areaId: detached.areas[0].id, type, ...(uiType ? { uiType } : {}) },
        })) as BlenderState;
        const target = updated.windows.find((window) => window.id === detached.id);
        await pinBlenderSection(target, target.areas[0]);
        return updated;
    }
    const contextWindow = state?.windows[0];
    const contextArea = contextWindow?.areas.find((area) => area.type === "VIEW_3D") ?? contextWindow?.areas[0];
    return (
        <section
            className="my-5 space-y-3 border-y border-[var(--coucou-border)] py-4"
            aria-label="Native Blend workspace"
        >
            <h3 className="font-semibold">Blend workspace</h3>
            <p className="text-sm text-[var(--coucou-secondary)]">
                Pin native editors, panels, toolbars and project controls to your canvas. Every section uses the same
                running Blender project.
            </p>
            <div className="flex flex-wrap gap-2">
                <button
                    className={button}
                    disabled={busy}
                    onClick={() =>
                        void run(
                            async () =>
                                (await getApi().blenderWorkspace({
                                    operation: "start",
                                    payload: scene ? { scene } : {},
                                })) as BlenderState
                        )
                    }
                >
                    {busy ? "Connecting…" : "Start native workspace"}
                </button>
                <button
                    className={button}
                    disabled={busy}
                    onClick={() =>
                        void run(async () => (await getApi().blenderWorkspace({ operation: "state" })) as BlenderState)
                    }
                >
                    Refresh sections
                </button>
            </div>
            {error && (
                <p role="alert" className="text-sm text-red-400">
                    {error}
                </p>
            )}
            {state && (
                <>
                    <p role="status" className="text-sm">
                        Blender {state.version} · {state.filepath || "Unsaved project"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            aria-label="New Blend editor type"
                            value={editor}
                            onChange={(event) => setEditor(event.target.value)}
                            className={button}
                        >
                            {state.editors
                                .filter((item) => !["TOPBAR", "STATUSBAR"].includes(item.id))
                                .map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.label}
                                    </option>
                                ))}
                            {state.editorVariants?.map((item) => (
                                <option key={`${item.type}:${item.uiType}`} value={`${item.type}:${item.uiType}`}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                        <button className={button} disabled={busy} onClick={() => void run(createEditor)}>
                            Create editor section
                        </button>
                    </div>
                    {state.windows.map((window) => (
                        <div key={window.id} className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-sm">
                                    {window.workspace} · {window.scene}
                                </p>
                                <button
                                    className={button}
                                    disabled={busy}
                                    onClick={() =>
                                        void run(async () => {
                                            await pinBlenderSection(window);
                                            return state;
                                        })
                                    }
                                >
                                    Pin whole Blender window
                                </button>
                            </div>
                            {window.globalRegions?.map((region) => (
                                <div key={region.id} className="flex items-center justify-between gap-3 text-sm">
                                    <span>{region.type}</span>
                                    <button
                                        className={button}
                                        disabled={busy}
                                        onClick={() =>
                                            void run(async () => {
                                                await pinBlenderSection(window, undefined, region.id, region.type);
                                                return state;
                                            })
                                        }
                                    >
                                        Pin section
                                    </button>
                                </div>
                            ))}
                            {window.areas.map((area) => (
                                <div key={area.id} className="rounded border border-[var(--coucou-border)] p-2 text-sm">
                                    <div className="flex items-center justify-between gap-3">
                                        <span>
                                            {area.uiType || area.type} · {area.width} × {area.height}
                                        </span>
                                        <button
                                            className={button}
                                            disabled={busy}
                                            onClick={() =>
                                                void run(async () => {
                                                    await pinBlenderSection(window, area);
                                                    return state;
                                                })
                                            }
                                        >
                                            Pin editor
                                        </button>
                                    </div>
                                    <details className="mt-2">
                                        <summary className="cursor-pointer">
                                            Panels, toolbar, sidebar and header regions
                                        </summary>
                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {area.regions
                                                ?.filter((region) => region.width > 1 && region.height > 1)
                                                .map((region) => (
                                                    <button
                                                        key={region.id}
                                                        className={button}
                                                        disabled={busy}
                                                        onClick={() =>
                                                            void run(async () => {
                                                                await pinBlenderSection(
                                                                    window,
                                                                    area,
                                                                    region.id,
                                                                    `${area.uiType} · ${region.type}`
                                                                );
                                                                return state;
                                                            })
                                                        }
                                                    >
                                                        {region.type}
                                                    </button>
                                                ))}
                                        </div>
                                    </details>
                                </div>
                            ))}
                        </div>
                    ))}
                    {contextArea && <BlenderCatalogBrowser windowId={contextWindow.id} areaId={contextArea.id} />}
                </>
            )}
        </section>
    );
}
