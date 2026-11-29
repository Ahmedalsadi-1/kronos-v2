// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import {
    registerBlockComponentModel,
    subscribeBlockComponentModel,
    unregisterBlockComponentModel,
    useBlockComponentModel,
} from "./block-model-registry";

it("notifies only the changed block and releases subscriptions", () => {
    const changed = vi.fn();
    const other = vi.fn();
    const off = subscribeBlockComponentModel("first", changed);
    const offOther = subscribeBlockComponentModel("second", other);
    const model = { viewModel: {} } as BlockComponentModel;
    registerBlockComponentModel("first", model);
    registerBlockComponentModel("first", model);
    expect(changed).toHaveBeenCalledOnce();
    expect(other).not.toHaveBeenCalled();
    unregisterBlockComponentModel("first");
    expect(changed).toHaveBeenCalledTimes(2);
    off();
    registerBlockComponentModel("first", model);
    expect(changed).toHaveBeenCalledTimes(2);
    offOther();
    unregisterBlockComponentModel("first");
});

it("switches subscriptions immediately without showing a previous block model", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const container = document.createElement("div");
    const root = createRoot(container);
    function Label({ id }: { id: string }) {
        const model = useBlockComponentModel(id);
        return <span>{model?.viewModel?.viewType ?? "pending"}</span>;
    }
    try {
        registerBlockComponentModel("first", { viewModel: { viewType: "web" } } as any);
        await act(async () => root.render(<Label id="first" />));
        expect(container.textContent).toBe("web");
        await act(async () => root.render(<Label id="second" />));
        expect(container.textContent).toBe("pending");
        await act(async () => registerBlockComponentModel("second", { viewModel: { viewType: "preview" } } as any));
        expect(container.textContent).toBe("preview");
    } finally {
        await act(async () => root.unmount());
        unregisterBlockComponentModel("first");
        unregisterBlockComponentModel("second");
        vi.unstubAllGlobals();
    }
});
