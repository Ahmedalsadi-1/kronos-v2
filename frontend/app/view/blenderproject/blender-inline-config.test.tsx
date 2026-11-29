// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BlenderInlineConfig } from "./blender-inline-config";

const { workspace } = vi.hoisted(() => ({ workspace: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ blenderWorkspace: workspace }) }));
let dispose: () => Promise<void>;
afterEach(async () => {
    await dispose?.();
    vi.clearAllMocks();
});
async function mount(category: "operators" | "panels", contexts?: { id: string; label: string }[], response?: any) {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    workspace.mockResolvedValue(
        response ??
            (category === "operators"
                ? { contexts, properties: [{ id: "size", label: "Size", type: "FLOAT", default: 1 }] }
                : {
                      controls: [
                          {
                              id: "energy",
                              label: "Power",
                              type: "FLOAT",
                              kind: "property",
                              value: 1000,
                              token: "power-token",
                          },
                      ],
                  })
    );
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () =>
        root.render(
            <BlenderInlineConfig
                id="test.tool"
                label="Test tool"
                category={category}
                windowId="window"
                areaId="area"
                onBack={() => {}}
            />
        )
    );
    dispose = async () => {
        await act(async () => root.unmount());
        host.remove();
    };
    return {
        host,
        change: async (value: string) => {
            await act(async () => {
                const input = host.querySelector("input");
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
        },
        apply: async () => {
            await act(async () =>
                host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
            );
        },
    };
}
it("applies operator parameters from the shared inspector without invoking native dialogs", async () => {
    const { change, apply } = await mount("operators");
    await change("2.5");
    await apply();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "invoke_operator",
        payload: { id: "test.tool", windowId: "window", areaId: "area", properties: { size: 2.5 }, invoke: false },
    });
});
it("keeps panel edits local until Apply and writes only the bound field", async () => {
    const { change, apply } = await mount("panels");
    await change("250");
    expect(workspace.mock.calls.filter(([request]) => request.operation === "set_ui_property")).toHaveLength(0);
    await apply();
    expect(workspace).toHaveBeenCalledWith({
        operation: "set_ui_property",
        payload: { windowId: "window", areaId: "area", token: "power-token", value: 250 },
    });
});

it("routes an animation operator to the compatible native animation editor", async () => {
    const { apply } = await mount("operators", [{ id: "dopesheet", label: "Dope Sheet" }]);
    await apply();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "invoke_operator",
        payload: expect.objectContaining({ areaId: "dopesheet", invoke: false }),
    });
});

it("configures nested macro parameters with the same form controls", async () => {
    const { host, change, apply } = await mount("operators", undefined, {
        properties: [
            {
                id: "TRANSFORM_OT_translate",
                label: "Move",
                type: "POINTER",
                readonly: false,
                children: [{ id: "threshold", label: "Threshold", type: "FLOAT", default: 0.01 }],
            },
        ],
    });
    expect(host.querySelector('[aria-label="Threshold"]')).not.toBeNull();
    expect(host.querySelector('[role="application"],iframe,img')).toBeNull();
    expect(host.textContent).not.toContain("Interactive controls");
    await change("0.25");
    await apply();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "invoke_operator",
        payload: expect.objectContaining({
            properties: { TRANSFORM_OT_translate: { threshold: 0.25 } },
            invoke: false,
        }),
    });
});
it("expands a complex widget into editable config rows without native surfaces", async () => {
    const { host } = await mount("panels", undefined, {
        controls: [{ kind: "group", label: "Curve mapping", token: "curve" }],
    });
    workspace.mockImplementation(async ({ operation }) =>
        operation === "catalog"
            ? {
                  controls: [
                      {
                          kind: "property",
                          type: "FLOAT",
                          id: "position",
                          label: "Position",
                          value: 0.5,
                          token: "point",
                      },
                  ],
              }
            : { updated: true }
    );
    const group = host.querySelector("details");
    await act(async () => {
        group.open = true;
        group.dispatchEvent(new Event("toggle"));
    });
    const input = host.querySelector<HTMLInputElement>('[aria-label="Position"]');
    expect(input).not.toBeNull();
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "0.75");
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () =>
        [...host.querySelectorAll("button")].find((button) => button.textContent === "Apply Curve mapping").click()
    );
    expect(workspace).toHaveBeenCalledWith({
        operation: "set_ui_property",
        payload: { windowId: "window", areaId: "area", token: "point", value: 0.75 },
    });
    expect(host.querySelector('[role="application"],iframe,img')).toBeNull();
});

it("edits boolean vectors as axis toggles rather than numeric inputs", async () => {
    const { host, apply } = await mount("operators", undefined, {
        properties: [
            {
                id: "constraint_axis",
                label: "Axes",
                type: "BOOLEAN",
                array_length: 3,
                default_array: [false, false, false],
            },
        ],
    });
    const x = host.querySelector<HTMLInputElement>('[aria-label="Axes X"]');
    expect(x.type).toBe("checkbox");
    await act(async () => x.click());
    await apply();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "invoke_operator",
        payload: expect.objectContaining({ properties: { constraint_axis: [true, false, false] } }),
    });
});

it("shows angles in degrees while sending native radians", async () => {
    const { host, change, apply } = await mount("operators", undefined, {
        properties: [{ id: "angle", label: "Angle", type: "FLOAT", subtype: "ANGLE", default: Math.PI / 2 }],
    });
    expect(host.querySelector<HTMLInputElement>('[aria-label="Angle (degrees)"]').value).toBe("90");
    await change("180");
    await apply();
    expect(workspace).toHaveBeenLastCalledWith({
        operation: "invoke_operator",
        payload: expect.objectContaining({ properties: { angle: Math.PI } }),
    });
});
