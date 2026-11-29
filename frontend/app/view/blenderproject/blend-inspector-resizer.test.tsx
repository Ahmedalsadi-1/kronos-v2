// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BlendInspectorResizer } from "./blend-inspector-resizer";
let dispose: () => Promise<void>;
afterEach(async () => {
    await dispose?.();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});
async function mount(media = true) {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const root = document.createElement("aside");
    root.className = "scene-properties";
    if (media) root.id = "blend-unified-inspector";
    const tree = document.createElement("section");
    tree.className = media ? "blend-scene-outline" : "tree-section";
    const camera = document.createElement("section");
    camera.className = media ? "blend-scene-details" : "property-section";
    const tools = document.createElement("div");
    tools.textContent = "Blend tools";
    root.append(tree, camera, tools);
    document.body.append(root);
    let height = 600;
    vi.spyOn(root, "getBoundingClientRect").mockImplementation(() => ({ height }) as DOMRect);
    vi.spyOn(tree, "getBoundingClientRect").mockImplementation(
        () => ({ height: parseFloat(root.style.getPropertyValue("--blend-tree-height")) || 184 }) as DOMRect
    );
    vi.spyOn(camera, "getBoundingClientRect").mockImplementation(
        () => ({ height: parseFloat(root.style.getPropertyValue("--blend-camera-height")) || 120 }) as DOMRect
    );
    let resized: () => void;
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback) {
                resized = callback;
            }
            observe() {}
            disconnect() {}
        }
    );
    const mount = document.createElement("div");
    document.body.append(mount);
    const renderer = createRoot(mount);
    await act(async () => renderer.render(<BlendInspectorResizer container={tools} />));
    dispose = async () => {
        await act(async () => renderer.unmount());
        root.remove();
        mount.remove();
    };
    const handle = (name: string) => root.querySelector<HTMLElement>(`[aria-label="${name}"]`);
    const pointer = async (target: HTMLElement, type: string, y: number) => {
        target.setPointerCapture = vi.fn();
        await act(async () => target.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0, clientY: y })));
    };
    return {
        root,
        tree,
        camera,
        handle,
        pointer,
        resize: async (next: number) => {
            height = next;
            await act(async () => resized());
        },
    };
}
it("drags the divider above Blend tools and persists the camera allocation", async () => {
    localStorage.clear();
    const { root, handle, pointer } = await mount();
    const separator = handle("Resize camera and Blend tools");
    await pointer(separator, "pointerdown", 300);
    await pointer(separator, "pointermove", 440);
    expect(root.style.getPropertyValue("--blend-camera-height")).toBe("260px");
    await pointer(separator, "pointerup", 440);
    expect(JSON.parse(localStorage.getItem("kronos.blend.inspector.sizes")).media.camera).toBe(260);
    expect(document.documentElement.style.cursor).toBe("");
});
it("supports keyboard tree resizing and keeps settings usable after a shorter viewport", async () => {
    localStorage.clear();
    const { root, handle, resize } = await mount(false);
    await act(async () =>
        handle("Resize scene tree").dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowDown", shiftKey: true, bubbles: true })
        )
    );
    expect(root.style.getPropertyValue("--blend-tree-height")).toBe("216px");
    await resize(320);
    expect(parseFloat(root.style.getPropertyValue("--blend-tree-height"))).toBeLessThanOrEqual(108);
    expect(root.textContent).toContain("Blend tools");
    expect(root.querySelectorAll('[role="separator"]')).toHaveLength(2);
});
it("restores the original allocation when a drag is cancelled", async () => {
    localStorage.clear();
    const { root, handle, pointer } = await mount();
    const separator = handle("Resize scene tree");
    await pointer(separator, "pointerdown", 200);
    await pointer(separator, "pointermove", 300);
    expect(root.style.getPropertyValue("--blend-tree-height")).toBe("284px");
    const leaked = vi.fn();
    root.addEventListener("keydown", leaked);
    await act(async () =>
        separator.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    );
    expect(leaked).not.toHaveBeenCalled();
    expect(root.style.getPropertyValue("--blend-tree-height")).toBe("184px");
});
