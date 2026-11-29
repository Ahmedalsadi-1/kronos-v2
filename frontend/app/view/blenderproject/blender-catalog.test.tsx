// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BlenderCatalogBrowser } from "./blender-catalog";

const { workspace, pin } = vi.hoisted(() => ({ workspace: vi.fn(), pin: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ blenderWorkspace: workspace }), createBlock: vi.fn() }));
vi.mock("./blender-surface-controls", () => ({ pinBlenderSection: pin }));
let dispose: () => Promise<void>;
afterEach(async () => {
    await dispose?.();
    vi.clearAllMocks();
});

async function mount() {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    workspace.mockImplementation(async ({ operation, payload }) => {
        if (operation === "catalog")
            return { kind: payload.kind, total: 1, items: [{ id: "test.action", label: "Test action" }] };
        return { editors: [{ id: "VIEW_3D", label: "3D Viewport" }], windows: [] };
    });
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<BlenderCatalogBrowser windowId="window" areaId="area" embedded />));
    const loaded = async () => {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 220));
        });
    };
    await loaded();
    dispose = async () => {
        await act(async () => root.unmount());
        host.remove();
    };
    const choose = async (label: string, value: string) => {
        await act(async () => {
            const select = host.querySelector<HTMLSelectElement>(`[aria-label="${label}"]`);
            select.value = value;
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        await loaded();
    };
    const click = async (label: string) => {
        const button = [...host.querySelectorAll("button")].find((item) => item.textContent === label);
        expect(button).toBeDefined();
        await act(async () => button.click());
    };
    return { host, choose, click };
}

it("configures tools inline without opening or detaching native UI", async () => {
    const { host, click } = await mount();
    const category = host.querySelector<HTMLSelectElement>('[aria-label="Blend tool category"]');
    expect([...category.options].map((option) => option.value)).toEqual([
        "operators",
        "panels",
        "menus",
        "tools",
        "uilists",
        "native_menus",
        "editors",
    ]);
    await click("Configure");
    expect(host.querySelector('[aria-label="Blend tool configuration"]')).not.toBeNull();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "catalog",
        payload: { kind: "operator", id: "test.action", windowId: "window", areaId: "area" },
    });
    expect(
        workspace.mock.calls.some(([request]) =>
            ["open_ui", "detach", "native_menu", "invoke_operator"].includes(request.operation)
        )
    ).toBe(false);
});

it("loads panel controls into the same configuration panel", async () => {
    const { host, choose, click } = await mount();
    await choose("Blend tool category", "panels");
    workspace.mockResolvedValue({
        controls: [{ id: "energy", token: "binding", kind: "property", type: "FLOAT", label: "Power", value: 1000 }],
    });
    await click("Configure");
    expect(host.querySelector('[aria-label="Power"]')).not.toBeNull();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "catalog",
        payload: { kind: "inline", category: "panels", id: "test.action", windowId: "window", areaId: "area" },
    });
    expect(host.textContent).not.toContain("Open native");
    expect(host.textContent).not.toContain("Pin native section");
});

it("activates toolbar tools without opening another panel", async () => {
    const { choose, click } = await mount();
    await choose("Blend tool category", "tools");
    await click("Activate");
    expect(workspace).toHaveBeenCalledWith({
        operation: "set_tool",
        payload: expect.objectContaining({ id: "test.action" }),
    });
});
