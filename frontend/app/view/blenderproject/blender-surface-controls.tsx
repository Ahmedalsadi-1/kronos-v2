// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { createBlock, getApi } from "@/store/global";
import type { BlenderArea, BlenderState, BlenderWindow } from "@/types/blender";
import { useEffect, useState } from "react";
import { BlenderCatalogBrowser } from "./blender-catalog";

export function BlenderSurfaceControls({
    windowId,
    areaId,
    regionId,
    onScope,
    wholeWindow,
}: {
    windowId: string;
    areaId?: string;
    regionId?: string;
    onScope: () => void;
    wholeWindow: boolean;
}) {
    const [state, setState] = useState<BlenderState>();
    const [expanded, setExpanded] = useState(false);
    const [library, setLibrary] = useState(false);
    const [error, setError] = useState("");
    const [size, setSize] = useState({ width: 1280, height: 900 });
    async function refresh() {
        try {
            setState((await getApi().blenderWorkspace({ operation: "state" })) as BlenderState);
        } catch (error) {
            setError(String(error.message || error));
        }
    }
    useEffect(() => {
        if (expanded) void refresh();
    }, [expanded, windowId, areaId]);
    async function run(
        operation: Parameters<ElectronApi["blenderWorkspace"]>[0]["operation"],
        payload: Record<string, unknown>
    ) {
        try {
            setState(
                (await getApi().blenderWorkspace({
                    operation,
                    payload: { windowId, areaId, ...payload },
                })) as BlenderState
            );
            setError("");
        } catch (error) {
            setError(String(error.message || error));
        }
    }
    const window = state?.windows?.find((window) => window.id === windowId);
    const area =
        window?.areas.find((area) => area.id === areaId) ??
        window?.areas.find((area) => area.type === "VIEW_3D") ??
        window?.areas[0];
    const button = "cursor-pointer rounded border border-white/20 bg-black/10 px-2 py-1 text-xs";
    return (
        <div className="shrink-0 border-b border-white/10 bg-[#242424] text-white">
            <div className="flex flex-wrap items-center gap-2 px-2 py-1">
                <button className={button} onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
                    Blend controls
                </button>
                {(areaId || regionId) && (
                    <button className={button} onClick={onScope}>
                        {wholeWindow ? "Show section" : "Show whole window / menus"}
                    </button>
                )}
                <button
                    className={button}
                    onClick={() => {
                        setLibrary(!library);
                        if (!state) void refresh();
                    }}
                >
                    All tools, panels and menus
                </button>
            </div>
            {error && (
                <p role="alert" className="px-2 py-1 text-xs text-red-300">
                    {error}
                </p>
            )}
            {expanded && window && (
                <div className="max-h-72 space-y-2 overflow-auto p-2 text-xs">
                    <div className="flex flex-wrap gap-2">
                        <select
                            className={button}
                            aria-label="Blend workspace"
                            value={window.workspace}
                            onChange={(event) => void run("set_workspace", { name: event.target.value })}
                        >
                            {state.workspaces?.map((name) => (
                                <option key={name}>{name}</option>
                            ))}
                        </select>
                        <select
                            className={button}
                            aria-label="Blend scene"
                            value={window.scene}
                            onChange={(event) => void run("set_scene", { name: event.target.value })}
                        >
                            {state.scenes.map((name) => (
                                <option key={name}>{name}</option>
                            ))}
                        </select>
                        {area && (
                            <select
                                className={button}
                                aria-label="Blend interaction mode"
                                value={state.mode?.startsWith("EDIT_") ? "EDIT" : state.mode}
                                onChange={(event) =>
                                    void run("set_mode", { areaId: area.id, mode: event.target.value })
                                }
                            >
                                {state.modes?.map((mode) => (
                                    <option key={mode.id} value={mode.id}>
                                        {mode.label}
                                    </option>
                                ))}
                            </select>
                        )}
                        <button className={button} onClick={() => void refresh()}>
                            Refresh context
                        </button>
                    </div>
                    {area?.settings?.map((setting) => (
                        <label key={setting.id} className="flex items-center justify-between gap-3">
                            <span>{setting.label}</span>
                            {setting.type === "BOOLEAN" ? (
                                <input
                                    type="checkbox"
                                    checked={!!setting.value}
                                    onChange={(event) =>
                                        void run("set_space", {
                                            areaId: area.id,
                                            property: setting.id,
                                            value: event.target.checked,
                                        })
                                    }
                                />
                            ) : !setting.enumFlag && setting.choices.length > 0 ? (
                                <select
                                    className={button}
                                    value={String(setting.value)}
                                    onChange={(event) =>
                                        void run("set_space", {
                                            areaId: area.id,
                                            property: setting.id,
                                            value: event.target.value,
                                        })
                                    }
                                >
                                    {setting.choices.map((choice) => (
                                        <option key={choice.id} value={choice.id}>
                                            {choice.label}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <span>{String(setting.value)}</span>
                            )}
                        </label>
                    ))}
                    <p>Native regions</p>
                    <div className="flex flex-wrap gap-2">
                        {area?.regions
                            ?.filter((region) => region.width > 1 && region.height > 1)
                            .map((region) => (
                                <button
                                    key={region.id}
                                    className={button}
                                    onClick={() => void pinBlenderSection(window, area, region.id, region.type)}
                                >
                                    {region.type} · Pin section
                                </button>
                            ))}
                    </div>
                </div>
            )}
            {expanded && (
                <div className="flex flex-wrap items-center gap-2 px-2 pb-2 text-xs">
                    <label>
                        Native width{" "}
                        <input
                            aria-label="Native Blend width"
                            className="w-20 rounded border border-white/20 bg-transparent px-2 py-1"
                            type="number"
                            min={320}
                            max={7680}
                            value={size.width}
                            onChange={(event) => setSize({ ...size, width: Number(event.target.value) })}
                        />
                    </label>
                    <label>
                        Height{" "}
                        <input
                            aria-label="Native Blend height"
                            className="w-20 rounded border border-white/20 bg-transparent px-2 py-1"
                            type="number"
                            min={240}
                            max={4320}
                            value={size.height}
                            onChange={(event) => setSize({ ...size, height: Number(event.target.value) })}
                        />
                    </label>
                    <button className={button} onClick={() => void run("resize", size)}>
                        Resize native window
                    </button>
                </div>
            )}
            {library && area && <BlenderCatalogBrowser windowId={windowId} areaId={area.id} />}
        </div>
    );
}

export async function pinBlenderSection(window: BlenderWindow, area?: BlenderArea, regionId?: string, label?: string) {
    await createBlock({
        meta: {
            view: "blenderproject",
            "blender:windowid": window.id,
            "blender:areaid": area?.id || "",
            "blender:regionid": regionId || "",
            "blender:surface": true,
            "blender:sectionid": crypto.randomUUID(),
            "blender:title": `Blend · ${label || area?.uiType || "Project"}`,
            "blender:section": {
                editorType: area?.type,
                uiType: area?.uiType,
                regionType: area?.regions?.find((region) => region.id === regionId)?.type,
                workspace: window.workspace,
                scene: window.scene,
            },
        } as MetaType,
    });
}
