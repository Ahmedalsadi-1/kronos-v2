// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from "@/app/store/jotaiStore";
import { activePenCanvasTabAtom, requestPenEditor } from "@/app/tab/os-pen-editor-bridge";
import { getApi } from "@/store/global";
import { atom, useAtomValue, type PrimitiveAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BlendInspectorResizer } from "./blend-inspector-resizer";
import { BlendTimelineComments, type BlendTimelineComment } from "./blend-timeline-comments";
import { BlenderLayerControls } from "./blender-layer-controls";
import { BlenderSceneModel } from "./blender-scene-model";

const Model = BlenderSceneModel.getInstance();
const EditorState = atom(null) as PrimitiveAtom<any>;
let ActiveEditor: HTMLIFrameElement;
const Origin = window.location.origin;
const TargetOrigin = Origin === "null" ? "*" : Origin;
function post(frame: HTMLIFrameElement, message: unknown) {
    frame?.contentWindow?.postMessage(message, TargetOrigin);
}
function findBlendControls(doc: Document) {
    return (
        doc?.querySelector<HTMLElement>("#blend-unified-inspector #blend-native-controls") ??
        doc?.getElementById("blend-native-controls")
    );
}
function editorUrl(panel = false) {
    const url = new URL("blend-editor/index.html", document.baseURI);
    url.searchParams.set("surface", panel ? "inspector" : "canvas");
    url.searchParams.set("revision", "unified-inspector-28");
    url.searchParams.set("theme", "dark");
    if (panel) url.searchParams.set("panel", "inspector");
    return url.href;
}

function BlendInspectorContents({
    container,
    onReveal,
    onTransform,
}: {
    container: HTMLElement;
    onReveal: () => void;
    onTransform: (mode: "translate" | "rotate" | "scale") => void;
}) {
    const [heading, setHeading] = useState<HTMLElement>();
    const [options, setOptions] = useState(false);
    useEffect(() => {
        const inspector = container.closest<HTMLElement>(".scene-properties");
        const update = () =>
            setHeading(
                inspector?.querySelector<HTMLElement>(".blend-scene-details .property-heading") ??
                    inspector?.querySelector<HTMLElement>(".property-heading")
            );
        update();
        const observer = new MutationObserver(update);
        if (inspector) observer.observe(inspector, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [container]);
    useEffect(() => {
        const inspector = container.closest<HTMLElement>(".scene-properties");
        const panels = inspector ? [inspector, ...inspector.querySelectorAll<HTMLElement>(".scene-properties")] : [];
        panels.forEach((panel) => (panel.dataset.blendOptions = options ? "open" : "closed"));
        return () => panels.forEach((panel) => delete panel.dataset.blendOptions);
    }, [container, options]);
    return (
        <>
            {heading &&
                createPortal(
                    <button
                        className="blend-inspector-options"
                        aria-expanded={options}
                        onClick={() => setOptions(!options)}
                    >
                        Options
                    </button>,
                    heading
                )}
            <BlendInspectorResizer container={container} />
            <BlenderLayerControls embedded onReveal={onReveal} onTransform={onTransform} revealLabel="Frame scene" />
        </>
    );
}

export function BlenderSceneEditor({
    scenePath,
    assetId,
    assetName,
    assetSession,
}: {
    scenePath?: string;
    assetId?: string;
    assetName?: string;
    assetSession?: string;
}) {
    const editorState = useAtomValue(EditorState);
    const [editorDocument, setEditorDocument] = useState<Document>();
    const snapshot = useAtomValue(Model.scene),
        error = useAtomValue(Model.actionError),
        statusError = useAtomValue(Model.error);
    const frame = useRef<HTMLIFrameElement>(null),
        snapshotRef = useRef(snapshot),
        queue = useRef(Promise.resolve()),
        context = useRef({ surface: "canvas", active: true });
    const [surface, setSurface] = useState("canvas"),
        [controls, setControls] = useState<HTMLElement>(),
        [startupError, setStartupError] = useState(""),
        [reviewError, setReviewError] = useState("");
    snapshotRef.current = snapshot;
    useEffect(() => {
        const node = frame.current;
        let observer: MutationObserver;
        const attach = () => {
            observer?.disconnect();
            const doc = node?.contentDocument;
            if (!doc?.body) return;
            setEditorDocument(doc);
            const update = () => setControls(findBlendControls(doc));
            update();
            observer = new MutationObserver(update);
            observer.observe(doc.body, { childList: true, subtree: true });
        };
        node?.addEventListener("load", attach);
        attach();
        return () => {
            node?.removeEventListener("load", attach);
            observer?.disconnect();
        };
    }, []);
    async function stageReview(payload: any) {
        const tabId = globalStore.get(activePenCanvasTabAtom);
        const text = `${payload.text || "Blend annotations"}\n\nBlend scene context:\n${JSON.stringify({ ...payload.context, sessionId: snapshotRef.current?.sessionId, nativeSceneName: snapshotRef.current?.sceneName }, null, 2)}`;
        if (tabId)
            await requestPenEditor(tabId, "stage_chat_selection", {
                text,
                images: payload.dataUrl ? [{ filename: "blend-annotations.png", dataUrl: payload.dataUrl }] : [],
            });
        else {
            const { addComposerAttachment } = await import("@hermes/store/composer");
            addComposerAttachment({
                id: crypto.randomUUID(),
                kind: "review",
                label: `${snapshotRef.current?.sceneName || "Blend"} annotations`,
                imageDataUrl: payload.dataUrl,
                refText: text,
            });
        }
    }
    async function saveTimelineComments(comments: BlendTimelineComment[]) {
        const scene = snapshotRef.current;
        if (!scene) throw new Error("The Blend scene is not ready.");
        await getApi().blenderWorkspace({
            operation: "scene_edit",
            payload: { action: "timeline-comments", sessionId: scene.sessionId, sceneName: scene.sceneName, comments },
        });
        await Model.refresh();
    }

    function sendSnapshot() {
        let data = snapshotRef.current;
        if (!data) return;
        if (assetName)
            data = {
                ...data,
                objects: data.objects.filter((object) =>
                    data.sessionId === assetSession && assetId ? object.id === assetId : object.name === assetName
                ),
            };
        post(frame.current, { kind: "blend-context", snapshot: data, surface: context.current.surface });
    }
    useEffect(() => Model.retain(scenePath), [scenePath]);
    useEffect(() => {
        const owner = frame.current?.closest<HTMLElement>("[data-live-blockid]"),
            panel = frame.current?.closest<HTMLElement>('[aria-label="Blend media panel"]');
        const update = () => {
            const media = owner?.dataset.blenderPresentation === "media" || !!panel;
            const active = owner?.dataset.blenderActive !== "false";
            const previous = context.current;
            context.current = { surface: media ? "media" : "canvas", active };
            setSurface(context.current.surface);
            if (previous.surface === "media" && (!media || !active)) {
                post(frame.current, { kind: "blend-command", command: { type: "mode", mode: "preview" } });
                void Model.animate("pause");
            }
            sendSnapshot();
        };
        update();
        const observer = new MutationObserver(update);
        if (owner)
            observer.observe(owner, {
                attributes: true,
                attributeFilter: ["data-blender-presentation", "data-blender-active"],
            });
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        sendSnapshot();
    }, [snapshot]);
    useEffect(() => {
        const node = frame.current;
        const handle = async (event: MessageEvent) => {
            if (event.origin !== Origin || event.source !== node.contentWindow) return;
            const data = event.data;
            if (data?.kind === "blend-ui-ready") {
                sendSnapshot();
                return;
            }
            if (data?.kind === "blend-controls-ready") {
                setControls(findBlendControls(node.contentDocument));
                return;
            }
            if (data?.kind === "blend-state") {
                globalStore.set(EditorState, data.state);
                if (["translate", "rotate", "scale"].includes(data.state?.tool))
                    globalStore.set(Model.transformMode, data.state.tool);
                ActiveEditor = node;
                setStartupError("");
                return;
            }
            if (data?.kind === "blend-review") {
                try {
                    await stageReview(data.payload);
                    post(node, { kind: "blend-command", command: { type: "annotation", action: "clear" } });
                    post(node, { kind: "blend-command", command: { type: "annotation", action: "disable" } });
                    post(node, { kind: "blend-command", command: { type: "mode", mode: "preview" } });
                    setReviewError("");
                } catch (error) {
                    setReviewError(`Could not add Blend annotations to chat: ${error.message || error}`);
                }
                return;
            }
            if (data?.kind !== "blend-native") return;
            const payload = data.payload;
            if (payload.type === "blend-ready") {
                sendSnapshot();
                return;
            }
            const scene = snapshotRef.current;
            if (!scene || payload.sessionId !== scene.sessionId || payload.sceneName !== scene.sceneName) return;
            const object = scene.objects.find((object) => object.id === payload.objectId);
            ActiveEditor = node;
            if (payload.action === "editor-state")
                await Model.edit("editor-state", undefined, { editor: payload.editor });
            if (payload.action === "select" && object && object.id !== scene.activeObjectId) await Model.select(object);
            if (payload.action === "transform" && object) {
                if (!payload.commit) Model.beginTransform(object.id);
                queue.current = queue.current
                    .catch(() => {})
                    .then(() => Model.transform(object, payload.matrix, payload.commit !== false));
            }
            if (payload.action === "visible" && object)
                await Model.edit("visibility", object, { visible: payload.visible });
            if (payload.action === "material" && object)
                await Model.edit("material", object, {
                    color: payload.color,
                    roughness: payload.roughness,
                    metalness: payload.metalness,
                });
            if (payload.action === "undo" || payload.action === "redo") await Model.edit(payload.action);
            if (payload.action === "playback" && context.current.surface === "media") {
                const command = payload.command;
                if (command.action === "seek")
                    await Model.animate(
                        "seek",
                        Math.max(
                            scene.animation?.start || 1,
                            Math.min(
                                scene.animation?.end || 250,
                                Math.round(command.time * (scene.animation?.fps || 24) + (scene.animation?.start || 1))
                            )
                        )
                    );
                else {
                    if (command.action === "play" && Number.isFinite(command.time)) {
                        await Model.animate(
                            "seek",
                            Math.max(
                                scene.animation?.start || 1,
                                Math.min(
                                    scene.animation?.end || 250,
                                    Math.round(
                                        command.time * (scene.animation?.fps || 24) + (scene.animation?.start || 1)
                                    )
                                )
                            )
                        );
                    }
                    await Model.animate(command.action === "play" ? "play" : "pause");
                    if (command.action === "pause" && Number.isFinite(command.time)) {
                        await Model.animate(
                            "seek",
                            Math.max(
                                scene.animation?.start || 1,
                                Math.min(
                                    scene.animation?.end || 250,
                                    Math.round(
                                        command.time * (scene.animation?.fps || 24) + (scene.animation?.start || 1)
                                    )
                                )
                            )
                        );
                    }
                }
            }
        };
        window.addEventListener("message", handle);
        return () => {
            window.removeEventListener("message", handle);
            if (ActiveEditor === node) ActiveEditor = undefined;
        };
    }, []);
    return (
        <section
            className="relative h-full w-full min-h-0 min-w-0 overflow-hidden bg-[#202020]"
            style={{
                pointerEvents: surface === "canvas" ? "none" : "auto",
                padding: surface === "canvas" ? 6 : 0,
                border: surface === "canvas" ? "1px solid #4a4a4d" : 0,
                borderRadius: surface === "canvas" ? 12 : 0,
            }}
            aria-label="Blend editable scene"
        >
            <iframe
                ref={frame}
                title="Blend scene controls"
                name="kronos-blend-editor"
                src={editorUrl()}
                className="h-full w-full border-0"
                style={{ pointerEvents: "auto", borderRadius: surface === "canvas" ? 8 : 0 }}
                onLoad={sendSnapshot}
                onError={() => setStartupError("Blend scene controls could not load.")}
            />
            {(error || statusError || reviewError || startupError) && (
                <p
                    role="alert"
                    className="absolute bottom-16 left-4 right-4 rounded bg-[#292929] p-3 text-xs text-red-300"
                >
                    {error || statusError || reviewError || startupError}
                </p>
            )}
            {editorDocument && (
                <BlendTimelineComments
                    document={editorDocument}
                    state={editorState}
                    comments={(snapshot?.timelineComments ?? []) as BlendTimelineComment[]}
                    fps={snapshot?.animation?.fps || 24}
                    startFrame={snapshot?.animation?.start || 1}
                    onSave={saveTimelineComments}
                    onSend={stageReview}
                />
            )}
            {surface === "media" &&
                controls &&
                createPortal(
                    <BlendInspectorContents
                        container={controls}
                        onTransform={(tool) =>
                            post(frame.current, { kind: "blend-command", command: { type: "tool", tool } })
                        }
                        onReveal={() => post(frame.current, { kind: "blend-command", command: { type: "reset" } })}
                    />,
                    controls
                )}
        </section>
    );
}

export function BlenderSceneInspector({ onReveal }: { onReveal?: () => void }) {
    const state = useAtomValue(EditorState),
        frame = useRef<HTMLIFrameElement>(null),
        anchor = useRef<HTMLDivElement>(null);
    const [controls, setControls] = useState<HTMLElement>();
    function send() {
        if (state) post(frame.current, { kind: "blend-state", state });
    }
    useEffect(send, [state]);
    useEffect(() => {
        const handler = (event: MessageEvent) => {
            if (event.origin !== Origin || event.source !== frame.current?.contentWindow) return;
            if (["blend-ui-ready", "blend-controls-ready"].includes(event.data?.kind))
                post(frame.current, { kind: "blend-state", state: globalStore.get(EditorState) });
            if (event.data?.kind === "blend-controls-ready")
                setControls(frame.current?.contentDocument?.getElementById("blend-native-controls"));
            if (event.data?.kind === "blend-command") post(ActiveEditor, event.data);
        };
        window.addEventListener("message", handler);
        return () => window.removeEventListener("message", handler);
    }, []);
    useEffect(() => {
        let raf: number,
            last = "";
        const update = () => {
            const host = anchor.current,
                iframe = frame.current;
            if (host && iframe) {
                const local = host.getBoundingClientRect();
                let left = local.left,
                    top = local.top,
                    width = local.width,
                    height = local.height,
                    doc = host.ownerDocument;
                let visible = host.isConnected && width > 0 && height > 0;
                let cropTop = 0,
                    cropBottom = 0;
                let availableHeight = Math.min(620, doc.defaultView.innerHeight - local.top - 8);
                for (let parent = host.parentElement; parent; parent = parent.parentElement) {
                    const style = doc.defaultView.getComputedStyle(parent);
                    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0)
                        visible = false;
                    if (["hidden", "auto", "scroll", "clip"].includes(style.overflowY)) {
                        const box = parent.getBoundingClientRect();
                        if (box.width > 0 && box.height > 0) {
                            cropTop = Math.max(cropTop, box.top - local.top);
                            cropBottom = Math.max(cropBottom, local.bottom - box.bottom);
                            availableHeight = Math.min(availableHeight, box.bottom - local.top);
                        }
                    }
                }
                // The sidebar's layers and composer share its height with this cross-document frame.
                const nextHeight = Math.max(240, Math.floor(availableHeight));
                if (visible && Math.abs(local.height - nextHeight) > 1) host.style.height = `${nextHeight}px`;
                while (doc !== document) {
                    const element = doc.defaultView?.frameElement as HTMLElement;
                    if (!element) {
                        visible = false;
                        break;
                    }
                    const box = element.getBoundingClientRect(),
                        sx = box.width / (element.offsetWidth || box.width || 1),
                        sy = box.height / (element.offsetHeight || box.height || 1);
                    left = box.left + (left + element.clientLeft) * sx;
                    top = box.top + (top + element.clientTop) * sy;
                    width *= sx;
                    height *= sy;
                    cropTop *= sy;
                    cropBottom *= sy;
                    if (!box.width || !box.height) visible = false;
                    doc = element.ownerDocument;
                }
                visible = visible && top + height > 0 && top < window.innerHeight && cropTop + cropBottom < height;
                const css = visible
                    ? `position:fixed;left:${left}px;top:${top}px;width:${width}px;height:${height}px;border:0;display:block;background:#111;z-index:910;clip-path:inset(${Math.max(0, cropTop)}px 0 ${Math.max(0, cropBottom)}px 0)`
                    : "display:none";
                if (css !== last) {
                    iframe.style.cssText = css;
                    last = css;
                }
            }
            raf = requestAnimationFrame(update);
        };
        raf = requestAnimationFrame(update);
        return () => cancelAnimationFrame(raf);
    }, []);
    return (
        <>
            <div ref={anchor} style={{ width: "100%", height: "clamp(320px, calc(100dvh - 340px), 620px)" }} />
            {controls &&
                createPortal(
                    <BlendInspectorContents
                        container={controls}
                        onTransform={(tool) =>
                            post(ActiveEditor, { kind: "blend-command", command: { type: "tool", tool } })
                        }
                        onReveal={
                            onReveal ??
                            (() => post(ActiveEditor, { kind: "blend-command", command: { type: "reset" } }))
                        }
                    />,
                    controls
                )}
            {createPortal(
                <iframe
                    ref={frame}
                    title="Blend scene settings"
                    name="kronos-blend-inspector"
                    src={editorUrl(true)}
                    onLoad={send}
                    style={{ display: "none" }}
                />,
                document.body
            )}
        </>
    );
}
