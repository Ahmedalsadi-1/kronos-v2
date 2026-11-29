// @vitest-environment jsdom
import { globalStore } from "@/app/store/jotaiStore";
import { activePenCanvasTabAtom, registerPenEditor } from "@/app/tab/os-pen-editor-bridge";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BlenderSceneEditor, BlenderSceneInspector } from "./blender-scene-editor";
import { BlenderSceneModel } from "./blender-scene-model";

vi.mock("@/app/store/jotaiStore", async () => ({ globalStore: (await import("jotai")).createStore() }));
vi.mock("./blender-layer-controls", () => ({
    BlenderLayerControls: ({ onReveal }: { onReveal: () => void }) => <button onClick={onReveal}>Frame scene</button>,
}));
vi.mock("./blender-scene-model", async () => {
    const { atom } = await import("jotai");
    const model = {
        scene: atom({ sessionId: "native-session", sceneName: "Forest", objects: [] }),
        actionError: atom(""),
        error: atom(""),
        retain: () => () => {},
        animate: vi.fn(),
    };
    return { BlenderSceneModel: { getInstance: () => model } };
});

let dispose: () => void;
afterEach(async () => {
    await dispose?.();
    vi.restoreAllMocks();
});

async function mount(request: ReturnType<typeof vi.fn>, media = false) {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    host.dataset.liveBlockid = "blend";
    host.dataset.blenderPresentation = media ? "media" : "canvas";
    document.body.append(host);
    const root = createRoot(host);
    globalStore.set(activePenCanvasTabAtom, "workspace-owner");
    const unregister = registerPenEditor("workspace-owner", request);
    await act(async () => root.render(<BlenderSceneEditor />));
    const frame = host.querySelector("iframe");
    const post = vi.spyOn(frame.contentWindow, "postMessage");
    dispose = async () => {
        unregister();
        await act(async () => root.unmount());
        host.remove();
    };
    return { host, frame, post };
}
const payload = {
    text: "Forest · 0 seconds\n1. Keep the trail clear",
    dataUrl: "data:image/png;base64,aW1hZ2U=",
    context: {
        sceneId: "blend",
        targets: [{ id: "native-tree", name: "Pine 001" }],
        notes: [{ id: "note-1", text: "Keep the trail clear" }],
    },
};
async function submit(frame: HTMLIFrameElement, source: Window = frame.contentWindow) {
    await act(async () =>
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: window.location.origin,
                source,
                data: { kind: "blend-review", payload },
            })
        )
    );
}

it("stages annotation pixels, notes and native scene identity in the owning visible chat before clearing marks", async () => {
    let acknowledge: (value: unknown) => void;
    const request = vi.fn<(method: string, params: Record<string, any>) => Promise<unknown>>(
        () =>
            new Promise((resolve) => {
                acknowledge = resolve;
            })
    );
    const { frame, post } = await mount(request);
    await submit(frame);
    expect(request).toHaveBeenCalledWith("stage_chat_selection", {
        text: expect.stringContaining("Keep the trail clear"),
        images: [{ filename: "blend-annotations.png", dataUrl: payload.dataUrl }],
    });
    expect(request.mock.calls[0][1].text).toContain("native-session");
    expect(request.mock.calls[0][1].text).toContain("native-tree");
    expect(post.mock.calls.some(([data]) => data.kind === "blend-command")).toBe(false);
    await act(async () => acknowledge({ success: true }));
    expect(post.mock.calls.filter(([data]) => data.kind === "blend-command").map(([data]) => data.command)).toEqual([
        { type: "annotation", action: "clear" },
        { type: "annotation", action: "disable" },
        { type: "mode", mode: "preview" },
    ]);
});

it("keeps annotations available and shows the error if the owning chat cannot receive them", async () => {
    const { host, frame, post } = await mount(vi.fn().mockRejectedValue(new Error("Chat closed")));
    await submit(frame);
    expect(host.querySelector('[role="alert"]').textContent).toContain("Chat closed");
    expect(post.mock.calls.some(([data]) => data.kind === "blend-command")).toBe(false);
});

it("ignores annotation messages from another frame", async () => {
    const request = vi.fn();
    const { frame } = await mount(request);
    await submit(frame, window);
    expect(request).not.toHaveBeenCalled();
});

it("aligns native play and pause to the media timeline and prevents canvas playback", async () => {
    const model = BlenderSceneModel.getInstance();
    const animate = vi.mocked(model.animate);
    animate.mockClear();
    const { frame } = await mount(vi.fn(), true);
    const command = async (action: string, time: number) => {
        await act(async () =>
            window.dispatchEvent(
                new MessageEvent("message", {
                    origin: window.location.origin,
                    source: frame.contentWindow,
                    data: {
                        kind: "blend-native",
                        payload: {
                            type: "blend-native",
                            sessionId: "native-session",
                            sceneName: "Forest",
                            action: "playback",
                            command: { action, time },
                        },
                    },
                })
            )
        );
    };
    await command("play", 2.5);
    expect(animate.mock.calls).toEqual([["seek", 61], ["play"]]);
    animate.mockClear();
    await command("pause", 5);
    expect(animate.mock.calls).toEqual([["pause"], ["seek", 121]]);
    animate.mockClear();
    await act(async () => {
        frame.closest<HTMLElement>("[data-live-blockid]").dataset.blenderPresentation = "canvas";
    });
    animate.mockClear();
    await command("play", 0);
    expect(animate).not.toHaveBeenCalled();
});

it("mounts canvas Blend settings inside the scene inspector and preserves its reveal action", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const reveal = vi.fn();
    dispose = async () => {
        await act(async () => root.unmount());
        host.remove();
    };
    await act(async () => root.render(<BlenderSceneInspector onReveal={reveal} />));
    const frame = document.querySelector<HTMLIFrameElement>('[name="kronos-blend-inspector"]');
    frame.contentDocument.open();
    frame.contentDocument.write("<!doctype html><html><body></body></html>");
    frame.contentDocument.close();
    const controls = frame.contentDocument.createElement("div");
    controls.id = "blend-native-controls";
    const inspector = frame.contentDocument.createElement("aside");
    inspector.className = "scene-properties";
    const heading = frame.contentDocument.createElement("div");
    heading.className = "property-heading";
    heading.textContent = "Camera";
    inspector.append(heading, controls);
    frame.contentDocument.body.append(inspector);
    await act(async () => {
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: window.location.origin,
                source: window,
                data: { kind: "blend-controls-ready" },
            })
        );
    });
    expect(controls.querySelector("button")).toBeNull();
    await act(async () => {
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: window.location.origin,
                source: frame.contentWindow,
                data: { kind: "blend-controls-ready" },
            })
        );
    });
    expect(host.querySelector("button")).toBeNull();
    const button = controls.querySelector("button");
    expect(button.textContent).toBe("Frame scene");
    await act(async () => button.click());
    expect(reveal).toHaveBeenCalledOnce();
    const options = heading.querySelector("button");
    expect(options.textContent).toBe("Options");
    expect(inspector.dataset.blendOptions).toBe("closed");
    await act(async () => options.click());
    expect(options.getAttribute("aria-expanded")).toBe("true");
    expect(inspector.dataset.blendOptions).toBe("open");
    expect(heading.textContent).toContain("Camera");
});
