// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import {
    agentActivityTimeline,
    subscribeAgentActivityStream,
    type LiveAgentSurfaceActivity,
} from "@/types/agent-activity";
import { AgentCursorReferenceFont, mountReferenceCursor } from "@/util/agent-cursor-reference";

export function mountPenAgentCursors(
    scene: any,
    document: Document,
    resolveSession: (id: string) => string = (id) => id
) {
    const manager = scene.agentCursors;
    if (!manager?.render || !manager.createView || !manager.cursors) return () => {};
    const host = document.createElement("div");
    host.dataset.kronosNativeAgentCursors = "true";
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "Agent activity");
    host.style.cssText = "position:fixed;inset:0;z-index:2147483600;pointer-events:none;overflow:visible";
    document.body.append(host);
    const cursors = new Map<
        string,
        { host: HTMLElement; cursor: ReturnType<typeof mountReferenceCursor>; signature: string }
    >();
    const activities = new Map<string, LiveAgentSurfaceActivity>();
    const expiry = new Map<string, ReturnType<typeof setTimeout>>();
    const nativeRender = manager.render,
        nativeCreate = manager.createView;
    const views = new WeakMap<object, (...args: any[]) => any>();
    const noNativePaint = () => {};
    const mute = (view: any) => {
        if (view?.render && !views.has(view)) {
            views.set(view, view.render);
            view.render = noNativePaint;
        }
        return view;
    };
    const create = function (...args: any[]) {
        return mute(nativeCreate.apply(this, args));
    };
    const remove = (id: string) => {
        const value = cursors.get(id);
        value?.cursor.destroy();
        value?.host.remove();
        cursors.delete(id);
    };
    const activityFor = (id: string) => {
        const session = resolveSession(id);
        const conversation = scene.chatManager?.conversations.get(id);
        return (
            activities.get(session) ??
            activities.get(conversation?.sessionId) ??
            activities.get(id.replace(/^hermes:/, ""))
        );
    };
    const show = (
        id: string,
        point: { x: number; y: number },
        label: string,
        activity?: LiveAgentSurfaceActivity,
        drawing = false,
        badge = false
    ) => {
        let value = cursors.get(id);
        if (!value) {
            const slot = document.createElement("div");
            slot.style.cssText = "position:absolute;inset:0;pointer-events:none";
            host.append(slot);
            value = { host: slot, cursor: mountReferenceCursor(slot, AgentCursorReferenceFont), signature: "" };
            cursors.set(id, value);
        }
        const action = drawing ? "drag" : activity?.action;
        const detail = activity?.detail || (drawing ? "Drawing a path" : "Working on the design");
        const signature = JSON.stringify([
            point.x,
            point.y,
            label,
            detail,
            action,
            activity?.timestamp,
            activity?.id,
            badge,
        ]);
        if (signature === value.signature) return;
        value.signature = signature;
        value.cursor.update(
            point,
            `${label} · ${detail}`,
            action === "click" || action === "doubleClick",
            document.documentElement.hasAttribute("data-reduced-motion"),
            { action, description: detail, dragging: drawing || action === "drag", badge }
        );
    };
    const sync = () => {
        const seen = new Set<string>();
        if (scene.config.data.agentCursorSize === "hidden") {
            [...cursors.keys()].forEach(remove);
            return;
        }
        const fullChat = document.documentElement.hasAttribute("data-kronos-full-chat");
        if (!fullChat) {
            for (const [id, entry] of manager.cursors) {
                const params = manager.getViewParams(id, entry);
                if (!params || !Number.isFinite(entry.motion.targetX) || !Number.isFinite(entry.motion.targetY))
                    continue;
                const point = scene.camera.toScreen(entry.motion.targetX, entry.motion.targetY);
                show(
                    id,
                    { x: point.x + scene.containerBounds.x, y: point.y + scene.containerBounds.y },
                    params.label,
                    activityFor(id),
                    entry.glyph === 1
                );
                seen.add(id);
                const opacity = entry.motion.opacity(scene.currentTime, manager.isAgentRunning(id));
                cursors.get(id).host.style.opacity = String(opacity);
            }
        }

        for (const id of cursors.keys()) if (!seen.has(id)) remove(id);
    };
    const render = function (...args: any[]) {
        for (const entry of manager.cursors.values()) mute(entry.view?.container);
        const result = nativeRender.apply(this, args);
        sync();
        return result;
    };
    manager.createView = create;
    manager.render = render;
    const remember = (activity: LiveAgentSurfaceActivity) => {
        if (!activity.sessionid) return;
        const id = activity.sessionid;
        clearTimeout(expiry.get(id));
        activities.delete(id);
        activities.set(id, activity);
        expiry.set(
            id,
            setTimeout(
                () => {
                    activities.delete(id);
                    expiry.delete(id);
                    sync();
                },
                Math.max(0, activity.timestamp + 15000 - Date.now())
            )
        );
        if (activities.size > 64) {
            const oldest = activities.keys().next().value;
            clearTimeout(expiry.get(oldest));
            expiry.delete(oldest);
            activities.delete(oldest);
        }
        sync();
        scene.requestFrame();
    };
    const unsubscribe = subscribeAgentActivityStream(remember);
    for (const activity of agentActivityTimeline.getAll().filter((activity) => Date.now() - activity.timestamp < 15000))
        remember(activity);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-kronos-full-chat", "data-reduced-motion"],
    });
    sync();
    scene.requestFrame();
    return () => {
        unsubscribe();
        observer.disconnect();
        expiry.forEach(clearTimeout);
        if (manager.render === render) manager.render = nativeRender;
        if (manager.createView === create) manager.createView = nativeCreate;
        for (const entry of manager.cursors.values()) {
            const view = entry.view?.container;
            const original = view && views.get(view);
            if (original && view.render === noNativePaint) view.render = original;
        }
        [...cursors.keys()].forEach(remove);
        host.remove();
        scene.requestFrame();
    };
}
