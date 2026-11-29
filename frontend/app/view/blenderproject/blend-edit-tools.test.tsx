// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BlendEditTools } from "./blend-edit-tools";

vi.mock("./blender-catalog", () => ({ BlenderCatalogBrowser: () => <div>Operator search</div> }));
vi.mock("./blend-tripo-controls", () => ({ BlendTripoControls: () => <div>Generate 3D</div> }));
let dispose: () => Promise<void>;
afterEach(async () => {
    await dispose?.();
});
async function mount(type = "MESH") {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const run = vi.fn().mockResolvedValue(undefined);
    const object = {
        id: "mesh-1",
        name: "Cube",
        type,
        geometry: { materials: [{ color: [0.8, 0.8, 0.8, 1], roughness: 0.5, metalness: 0 }] },
    } as any;
    const render = async (mode = "OBJECT") => {
        await act(async () =>
            root.render(
                <BlendEditTools
                    object={object}
                    mode={mode}
                    busy={false}
                    run={run}
                    windowId="window-1"
                    areaId="viewport-1"
                    sceneName="Scene"
                    sessionId="session-1"
                />
            )
        );
    };
    await render();
    dispose = async () => {
        await act(async () => root.unmount());
        host.remove();
    };
    const category = async (value: string) => {
        const select = host.querySelector<HTMLSelectElement>('[aria-label="Blend editing category"]');
        await act(async () => {
            select.value = value;
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
    };
    const button = (label: string) =>
        Array.from(host.querySelectorAll("button")).find((button) => button.textContent === label);
    await category("object");
    return { host, run, render, category, button };
}

it("runs object and light tools directly without opening another editor", async () => {
    const { run, category, button } = await mount();
    await act(async () => button("Duplicate").click());
    expect(run).toHaveBeenLastCalledWith("invoke_operator", { id: "object.duplicate", properties: {}, invoke: false });
    await category("lighting");
    await act(async () => button("Area light").click());
    expect(run).toHaveBeenLastCalledWith("invoke_operator", {
        id: "object.light_add",
        properties: { type: "AREA" },
        invoke: false,
    });
    expect(run.mock.calls.some(([operation]) => operation === "detach" || operation === "open_ui")).toBe(false);
});
it("requires mesh edit context before modeling and provides an inline mode switch", async () => {
    const { run, render, category, button } = await mount();
    await category("mesh");
    expect(button("Subdivide").disabled).toBe(true);
    await act(async () => button("Edit mesh").click());
    expect(run).toHaveBeenLastCalledWith("set_mode", { mode: "EDIT" });
    await render("EDIT_MESH");
    expect(button("Subdivide").disabled).toBe(false);
    await act(async () => button("Subdivide").click());
    expect(run).toHaveBeenLastCalledWith("invoke_operator", {
        id: "mesh.subdivide",
        properties: { number_cuts: 1 },
        invoke: false,
    });
});
it("scopes material edits to the selected native object and scene session", async () => {
    const { host, category, run } = await mount();
    await category("material");
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(run).toHaveBeenLastCalledWith(
        "scene_edit",
        expect.objectContaining({
            objectId: "mesh-1",
            name: "Cube",
            sessionId: "session-1",
            sceneName: "Scene",
            action: "material",
            roughness: 0.5,
            metalness: 0,
        })
    );
});
it("keeps mesh operations unavailable for a selected camera", async () => {
    const { category, button } = await mount("CAMERA");
    expect(button("Shade smooth")).toBeUndefined();
    await category("mesh");
    expect(button("Subdivide").disabled).toBe(true);
    expect(button("Edit mesh")).toBeUndefined();
});
