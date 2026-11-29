// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from "@/app/store/jotaiStore";
import { getApi } from "@/store/global";
import type { BlenderObject, BlenderSceneSnapshot } from "@/types/blender";
import { atom, type PrimitiveAtom } from "jotai";

export class BlenderSceneModel {
    private static instance: BlenderSceneModel;
    static getInstance() {
        return (this.instance ??= new BlenderSceneModel());
    }
    scene = atom(null) as PrimitiveAtom<BlenderSceneSnapshot>;
    controlsRequest = atom(0);
    controlsTab = atom("tools");
    requestControls(tab?: string) {
        if (tab) globalStore.set(this.controlsTab, tab);
        globalStore.set(this.controlsExpanded, true);
        globalStore.set(this.controlsRequest, (value) => value + 1);
    }
    fitView = atom(0);
    controlsExpanded = atom(true);
    sceneInspectorOpen = atom(true);
    transformMode = atom<"translate" | "rotate" | "scale">("translate");
    error = atom("");
    actionError = atom("");
    status = atom("starting");
    private startup: Promise<void>;
    private consumers = 0;
    private timer: ReturnType<typeof setTimeout>;
    private fetching = false;
    private dragging = new Set<string>();
    private constructor() {}
    retain(path?: string) {
        this.consumers++;
        void this.start(path)
            .then(() => this.poll())
            .catch((error) => globalStore.set(this.error, String(error.message || error)));
        return () => {
            this.consumers--;
            if (!this.consumers) clearTimeout(this.timer);
        };
    }
    async start(path?: string) {
        if (!this.startup) {
            this.startup = (async () => {
                globalStore.set(this.status, "starting");
                await getApi().blenderWorkspace({
                    operation: "start",
                    payload: { embedded: true, ...(path ? { scene: path } : {}) },
                });
                await getApi().blenderWorkspace({ operation: "embedded", payload: { enabled: true } });
                globalStore.set(this.status, "ready");
            })().catch((error) => {
                this.startup = undefined;
                globalStore.set(this.status, "error");
                throw error;
            });
        }
        return this.startup;
    }
    private async poll() {
        clearTimeout(this.timer);
        if (!this.consumers || this.fetching) return;
        if (document.hidden) {
            this.timer = setTimeout(() => void this.poll(), 500);
            return;
        }
        this.fetching = true;
        try {
            const previous = globalStore.get(this.scene);
            const knownGeometry = Object.fromEntries(
                (previous?.objects ?? [])
                    .filter((object) => object.geometry)
                    .map((object) => [object.id, object.geometryRevision])
            );
            const next = (await getApi().blenderWorkspace({
                operation: "scene",
                payload: { knownGeometry },
            })) as BlenderSceneSnapshot;
            if (next.sessionId === previous?.sessionId) {
                const old = new Map(previous.objects.map((object) => [object.id, object]));
                next.objects = next.objects.map((object) => ({
                    ...object,
                    geometry: object.geometry ?? old.get(object.id)?.geometry,
                    ...(this.dragging.has(object.id)
                        ? { matrixWorld: old.get(object.id)?.matrixWorld ?? object.matrixWorld }
                        : {}),
                }));
            }
            globalStore.set(this.scene, next);
            globalStore.set(this.error, "");
        } catch (error) {
            globalStore.set(this.error, String(error.message || error));
        } finally {
            this.fetching = false;
            if (this.consumers) this.timer = setTimeout(() => void this.poll(), 200);
        }
    }
    async edit(
        action: "undo" | "redo" | "visibility" | "material" | "editor-state",
        object?: BlenderObject,
        values: Record<string, unknown> = {}
    ) {
        const scene = globalStore.get(this.scene);
        if (!scene) return;
        globalStore.set(this.actionError, "");
        try {
            await getApi().blenderWorkspace({
                operation: "scene_edit",
                payload: {
                    sessionId: scene.sessionId,
                    sceneName: scene.sceneName,
                    action,
                    ...(object ? { objectId: object.id, name: object.name } : {}),
                    ...values,
                },
            });
            await this.refresh();
        } catch (error) {
            globalStore.set(this.actionError, String(error.message || error));
        }
    }
    async animate(action: "play" | "pause" | "seek" | "keyframe", frame?: number) {
        const scene = globalStore.get(this.scene);
        if (!scene) return;
        globalStore.set(this.actionError, "");
        try {
            const object = scene.objects.find((value) => value.id === scene.activeObjectId);
            const animation = (await getApi().blenderWorkspace({
                operation: "animation",
                payload: {
                    sessionId: scene.sessionId,
                    sceneName: scene.sceneName,
                    action,
                    frame,
                    ...(object ? { objectId: object.id, name: object.name } : {}),
                },
            })) as import("@/types/blender").BlenderAnimation;
            const current = globalStore.get(this.scene);
            if (current?.sessionId === scene.sessionId && current.sceneName === scene.sceneName)
                globalStore.set(this.scene, { ...current, animation });
            await this.refresh();
        } catch (error) {
            globalStore.set(this.actionError, String(error.message || error));
        }
    }
    async select(object: BlenderObject, extend = false) {
        const scene = globalStore.get(this.scene);
        if (scene)
            globalStore.set(this.scene, {
                ...scene,
                activeObjectId: object.id,
                objects: scene.objects.map((value) => ({
                    ...value,
                    selected: value.id === object.id || (extend && value.selected),
                })),
            });
        try {
            await getApi().blenderWorkspace({
                operation: "select_object",
                payload: {
                    sessionId: scene?.sessionId,
                    objectId: object.sourceObjectId || object.id,
                    name: object.name,
                    extend,
                },
            });
        } catch (error) {
            globalStore.set(this.error, String(error.message || error));
        }
    }
    beginTransform(id: string) {
        this.dragging.add(id);
    }
    async transform(object: BlenderObject, matrixWorld: number[], commit: boolean) {
        const scene = globalStore.get(this.scene);
        if (scene)
            globalStore.set(this.scene, {
                ...scene,
                objects: scene.objects.map((value) => (value.id === object.id ? { ...value, matrixWorld } : value)),
            });
        try {
            await getApi().blenderWorkspace({
                operation: "transform_object",
                payload: { sessionId: scene?.sessionId, objectId: object.id, name: object.name, matrixWorld, commit },
            });
        } catch (error) {
            globalStore.set(this.error, String(error.message || error));
        } finally {
            if (commit) this.dragging.delete(object.id);
        }
    }
    async cancelTransform(object: BlenderObject) {
        try {
            await getApi().blenderWorkspace({
                operation: "transform_object",
                payload: { objectId: object.id, name: object.name, cancel: true },
            });
        } finally {
            this.dragging.delete(object.id);
            void this.poll();
        }
    }
    async refresh() {
        await this.start();
        await this.poll();
    }
}
