// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { globalStore } from "@/app/store/jotaiStore";
import { RpcApi } from "@/app/store/wshclientapi";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { useCoucouWorkbenchAppearance } from "@/app/workspace/coucou-workbench-appearance";
import { createBlock, getApi, WOS } from "@/store/global";
import { isBlenderCanvasSurface } from "@/util/blender-surface";
import { getModelPreviewFormat } from "@/util/model-preview";
import { atom, useAtom, useAtomValue, type Atom, type PrimitiveAtom } from "jotai";
import { useEffect, useRef } from "react";
import { BlenderSceneEditor } from "./blender-scene-editor";
import { BlenderCatalogBrowser } from "./blender-catalog";
import { BlenderEditor } from "./blender-editor";
import { BlenderWorkspace } from "./blender-workspace";
import { ProceduralBlend } from "./procedural-blend";
import { findBlenderApp, validateBlendPath } from "./blenderproject-utils";

export class BlenderProjectModel implements ViewModel {
    viewType = "blenderproject";
    viewName: Atom<string>;
    viewIcon = atom("cube");
    noPadding = atom(true);
    noHeader: Atom<boolean>;
    viewComponent = BlenderProject;
    blockId: string;
    app = atom(null) as PrimitiveAtom<InstalledAppInfo>;
    loading = atom(false);
    discovered = atom(false);
    error = atom("");
    notice = atom("");
    sceneDraft = atom("");
    blockAtom: Atom<Block>;
    savedScene: Atom<string>;
    constructor({ blockId }: ViewModelInitType) {
        this.blockId = blockId;
        this.blockAtom = WOS.getWaveObjectAtom<Block>(`block:${blockId}`);
        this.viewName = atom((get) => String(get(this.blockAtom)?.meta?.["blender:title"] ?? "Blend").replace(/^Blender(?= ·| Project$| scene$|$)/, "Blend"));
        this.noHeader = atom((get) => isBlenderCanvasSurface(get(this.blockAtom)?.meta));
        this.savedScene = atom((get) => String(get(this.blockAtom)?.meta?.["blender:scene"] ?? ""));
    }
    async discover() {
        if (globalStore.get(this.loading)) return;
        globalStore.set(this.loading, true);
        globalStore.set(this.error, "");
        try {
            const apps = await RpcApi.ListInstalledAppsCommand(TabRpcClient);
            globalStore.set(this.app, findBlenderApp(apps));
            globalStore.set(this.discovered, true);
        } catch (error) {
            globalStore.set(this.error, `Could not inspect installed apps: ${String(error)}`);
        } finally {
            globalStore.set(this.loading, false);
        }
    }
    async saveScene() {
        globalStore.set(this.error, "");
        globalStore.set(this.notice, "");
        globalStore.set(this.loading, true);
        try {
            const scene = validateBlendPath(globalStore.get(this.sceneDraft));
            await RpcApi.SetMetaCommand(TabRpcClient, {
                oref: WOS.makeORef("block", this.blockId),
                meta: { "blender:scene": scene } as MetaType,
            });
            globalStore.set(this.notice, "Scene reference saved to this workspace widget.");
        } catch (error) {
            globalStore.set(this.error, String(error instanceof Error ? error.message : error));
        } finally {
            globalStore.set(this.loading, false);
        }
    }
    async previewExport(file: File) {
        globalStore.set(this.error, "");
        try {
            const path = getApi().getPathForFile(file);
            if (!path || !getModelPreviewFormat(path)) throw new Error("Choose a local GLB or STL file.");
            await createBlock({ meta: { view: "preview", file: path } });
        } catch (error) {
            globalStore.set(this.error, error instanceof Error ? error.message : String(error));
        }
    }
    native(action: "launch" | "open" | "reveal") {
        globalStore.set(this.error, "");
        try {
            const api = getApi();
            if (action === "launch") {
                const app = globalStore.get(this.app);
                if (!app) throw new Error("Blender was not found. Install it and refresh installed apps.");
                api.openNativePath(app.path || app.execpath);
            } else {
                const scene = validateBlendPath(globalStore.get(this.savedScene));
                if (action === "reveal") api.revealNativePath(scene);
                else api.openNativePath(scene);
            }
            globalStore.set(
                this.notice,
                "Request sent to macOS. Native launch failures are reported by the desktop host."
            );
        } catch (error) {
            globalStore.set(this.error, String(error instanceof Error ? error.message : error));
        }
    }
}

export function BlenderProject({ model }: ViewComponentProps<BlenderProjectModel>) {
    const appearance = useCoucouWorkbenchAppearance();
    const [draft, setDraft] = useAtom(model.sceneDraft);
    const app = useAtomValue(model.app);
    const loading = useAtomValue(model.loading);
    const discovered = useAtomValue(model.discovered);
    const error = useAtomValue(model.error);
    const notice = useAtomValue(model.notice);
    const scene = useAtomValue(model.savedScene);
    const block = useAtomValue(model.blockAtom);
    const windowId = String(block?.meta?.["blender:windowid"] ?? "");
    const areaId = String(block?.meta?.["blender:areaid"] ?? "");
    const regionId = String(block?.meta?.["blender:regionid"] ?? "");
    const surface = !!block?.meta?.["blender:surface"];
    const catalogKind = block?.meta?.["blender:catalogkind"];
    const exportFileInput = useRef<HTMLInputElement>(null);
    const procedural = block?.meta?.["scene3d:procedural"] === true;
    useEffect(() => {
        setDraft(globalStore.get(model.savedScene));
        if (!procedural && !windowId && !isBlenderCanvasSurface(block?.meta)) void model.discover();
    }, [model, setDraft, windowId]);
    const button = "cursor-pointer rounded border border-[var(--coucou-border)] px-3 py-2 disabled:opacity-40";
    if (procedural) return <ProceduralBlend blockId={model.blockId} path={String(block.meta["scene3d:path"] ?? "")} />;
    if (isBlenderCanvasSurface(block?.meta))
        return (
            <BlenderSceneEditor
                scenePath={scene}
                assetName={String(block.meta["blender:object"] || "")}
                assetId={String(block.meta["blender:objectid"] || "")}
                assetSession={String(block.meta["blender:sessionid"] || "")}
            />
        );
    if (windowId && catalogKind)
        return <BlenderCatalogBrowser windowId={windowId} areaId={areaId} kind={catalogKind as any} />;
    if (windowId && (areaId || surface))
        return (
            <BlenderEditor
                windowId={windowId}
                areaId={areaId}
                regionId={regionId}
                descriptor={block?.meta?.["blender:section"] as Record<string, unknown>}
                sectionId={String(block?.meta?.["blender:sectionid"] || model.blockId)}
            />
        );
    return (
        <section
            style={appearance}
            className="h-full overflow-auto bg-[var(--coucou-surface)] p-5 text-[var(--coucou-label)]"
        >
            <h2 className="text-lg font-semibold">Blend</h2>
            <p className="mt-2 text-sm text-[var(--coucou-secondary)]">
                Keep a local scene attached to your workspace. Edit materials, lighting and geometry in Blender.
            </p>
            <BlenderWorkspace scene={scene} />
            <div className="my-4 flex flex-wrap items-center gap-3">
                <span>
                    {loading
                        ? "Checking…"
                        : app
                          ? `Installed: ${app.name}`
                          : discovered
                            ? "Blender is not installed"
                            : "Installation has not been checked"}
                </span>
                <button className={button} disabled={loading} onClick={() => void model.discover()}>
                    Refresh installed apps
                </button>
                <button className={button} disabled={!app || loading} onClick={() => model.native("launch")}>
                    Launch Blender
                </button>
            </div>
            {error && (
                <p role="alert" className="my-3 text-sm text-red-400">
                    {error}
                </p>
            )}
            {notice && (
                <p role="status" className="my-3 text-sm">
                    {notice}
                </p>
            )}
            <label htmlFor={`scene-${model.blockId}`} className="block text-sm">
                Local .blend scene path
            </label>
            <input
                id={`scene-${model.blockId}`}
                className="my-2 w-full rounded border border-[var(--coucou-border)] bg-[var(--coucou-card)] p-3"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="~/Projects/MyScene.blend"
            />
            <div className="flex flex-wrap gap-2">
                <button className={button} disabled={loading || !draft.trim()} onClick={() => void model.saveScene()}>
                    Save scene reference
                </button>
                <button className={button} disabled={!scene} onClick={() => model.native("open")}>
                    Open in native app
                </button>
                <button className={button} disabled={!scene} onClick={() => model.native("reveal")}>
                    Reveal scene
                </button>
            </div>
            {scene && <p className="mt-4 break-all font-mono text-xs">Attached scene: {scene}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-3">
                <input
                    ref={exportFileInput}
                    type="file"
                    accept=".glb,.stl"
                    hidden
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        if (file) void model.previewExport(file);
                        event.currentTarget.value = "";
                    }}
                />
                <button type="button" className={button} onClick={() => exportFileInput.current?.click()}>
                    Preview exported model
                </button>
                <span className="text-sm text-[var(--coucou-secondary)]">GLB and STL open in Files.</span>
            </div>
        </section>
    );
}
