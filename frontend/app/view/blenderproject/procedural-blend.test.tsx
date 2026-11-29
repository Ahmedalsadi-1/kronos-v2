// @vitest-environment jsdom
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ProceduralBlend } from "./procedural-blend";

const api = vi.hoisted(() => ({ create: vi.fn(), meta: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ scene3dWorkspace: api.create }) }));
vi.mock("@/app/store/wshclientapi", () => ({ RpcApi: { SetMetaCommand: api.meta } }));
vi.mock("@/app/store/wshrpcutil", () => ({ TabRpcClient: {} }));
vi.mock("@/view/preview/scene3d-file", () => ({
    Scene3dFilePreview: ({ path, presentation }) => <div data-path={path} data-presentation={presentation} />,
}));

it("creates one persisted procedural project under StrictMode and reopens its canvas", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    api.create.mockResolvedValue({ path: "/project/lamp.kronos3d.json" });
    api.meta.mockResolvedValue({});
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
        await act(async () =>
            root.render(
                <StrictMode>
                    <ProceduralBlend blockId="owner" path="" />
                </StrictMode>
            )
        );
        expect(api.create).toHaveBeenCalledTimes(1);
        expect(api.create).toHaveBeenCalledWith({ operation: "create", payload: {} });
        expect(api.meta).toHaveBeenCalledWith(
            {},
            { oref: "block:owner", meta: { "scene3d:path": "/project/lamp.kronos3d.json" } }
        );
        await act(async () =>
            root.render(
                <StrictMode>
                    <ProceduralBlend blockId="owner" path="/project/lamp.kronos3d.json" />
                </StrictMode>
            )
        );
        expect(container.querySelector('[data-presentation="canvas"]')?.getAttribute("data-path")).toBe(
            "/project/lamp.kronos3d.json"
        );
        expect(api.create).toHaveBeenCalledTimes(1);
    } finally {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    }
});
