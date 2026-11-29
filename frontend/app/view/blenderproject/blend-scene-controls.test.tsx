// @vitest-environment jsdom
import { globalStore } from "@/app/store/jotaiStore";
import { Provider } from "jotai";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Matrix4 } from "three";
import { afterEach, expect, it, vi } from "vitest";
import { BlendSceneInspector, BlendSceneTimeline, BlendSceneTools } from "./blend-scene-controls";
import { BlenderSceneModel } from "./blender-scene-model";

vi.mock("./blender-scene-model", async () => {
    const { atom } = await import("jotai");
    const model = {
        scene: atom(null),
        sceneInspectorOpen: atom(true),
        transformMode: atom("translate"),
        select: vi.fn(),
        transform: vi.fn(),
        edit: vi.fn(),
        animate: vi.fn(),
    };
    return { BlenderSceneModel: { getInstance: () => model } };
});
const model = BlenderSceneModel.getInstance();
const disposals: (() => Promise<void>)[] = [];
afterEach(async () => {
    for (const dispose of disposals.splice(0)) await dispose();
    vi.clearAllMocks();
});
async function setup(children: React.ReactNode, empty = false) {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    globalStore.set(model.scene, {
        sessionId: "owner-1",
        sceneName: "Project",
        revision: "1",
        activeObjectId: "cube",
        objects: empty
            ? []
            : [
                  {
                      id: "cube",
                      name: "Cube",
                      type: "MESH",
                      visible: true,
                      selected: true,
                      matrixWorld: new Matrix4().toArray(),
                      geometry: { positions: [], indices: [], normals: [], materials: [] },
                  },
              ],
        animation: {
            frame: 1,
            start: 1,
            end: 60,
            fps: 24,
            playing: false,
            tracks: [{ objectId: "cube", name: "Cube", action: "Motion", frames: [1, 30] }],
        },
    });
    const host = document.createElement("div"),
        root = createRoot(host);
    document.body.append(host);
    await act(async () => root.render(<Provider store={globalStore}>{children}</Provider>));
    disposals.push(async () => {
        await act(async () => root.unmount());
        host.remove();
    });
    return host;
}
const tools = (media: boolean, setMode = vi.fn()) => (
    <BlendSceneTools
        media={media}
        mode="modeling"
        setMode={setMode}
        fit={vi.fn()}
        view={vi.fn()}
        pan={false}
        setPan={vi.fn()}
        inspector
        setInspector={vi.fn()}
        exportModel={vi.fn()}
        ratio="auto"
        setRatio={vi.fn()}
    />
);
it("exposes animation only in media while retaining modeling and annotation on canvas", async () => {
    const canvas = await setup(tools(false));
    expect(canvas.querySelector('[aria-label="Animation editing"]')).toBeNull();
    expect(canvas.querySelector('[aria-label="Annotate"]')).not.toBeNull();
    const mode = vi.fn(),
        media = await setup(tools(true, mode));
    await act(async () => (media.querySelector('[aria-label="Animation editing"]') as HTMLButtonElement).click());
    expect(mode).toHaveBeenCalledWith("animation");
});
it("does not show scene toolbars without an asset", async () => {
    const host = await setup(tools(false), true);
    expect(host.querySelector('[role="toolbar"]')).toBeNull();
});
it("selects the existing native object from the shared scene tree", async () => {
    const host = await setup(<BlendSceneInspector canvas />);
    await act(async () =>
        Array.from(host.querySelectorAll("button"))
            .find((button) => button.textContent === "Cube")
            .click()
    );
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ id: "cube" }));
});
it("seeks native keyframes and adds transform keyframes to the shared project", async () => {
    const host = await setup(<BlendSceneTimeline />);
    await act(async () => (host.querySelector('[aria-label="Cube frame 30"]') as HTMLButtonElement).click());
    expect(model.animate).toHaveBeenCalledWith("seek", 30);
    await act(async () => (host.querySelector('[aria-label="Add transform keyframe"]') as HTMLButtonElement).click());
    expect(model.animate).toHaveBeenCalledWith("keyframe");
});
