// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { Scene3dDocument } from "@/types/scene3d";
import { makeScene3dDemo } from "@/util/scene3d";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Scene3dEditor } from "./scene3d-editor";

const runtime = vi.hoisted(() => ({ update: vi.fn(), exportGlb: vi.fn() }));
vi.mock("./scene3d-runtime", () => ({
    Scene3dRuntime: class {
        update = runtime.update;
        exportGlb = runtime.exportGlb;
        dispose() {}
        selection() {}
        mode() {}
        fit() {}
    },
}));
let root: Root;
let container: HTMLDivElement;
const changed = vi.fn();
const exported = vi.fn();
async function mount(document = makeScene3dDemo(), historyEpoch = 0, canvas = false) {
    await act(async () => {
        root.render(
            <Scene3dEditor
                presentation={canvas ? "canvas" : "editor"}
                allowGeneration={!canvas}
                document={document}
                historyEpoch={historyEpoch}
                onChange={changed}
                resolveModel={(path) => path}
                onExport={exported}
            />
        );
    });
}
const exportButton = () => [...container.querySelectorAll("button")].find((button) => button.textContent === "GLB")!;
beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.clearAllMocks();
    runtime.update.mockResolvedValue(true);
    runtime.exportGlb.mockResolvedValue(new ArrayBuffer(20));
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
});

describe("scene editor document readiness", () => {
    it("generates an editable sample locally on an empty canvas", async () => {
        await mount({ ...makeScene3dDemo(), nodes: [] }, 0, true);
        const sample = [...container.querySelectorAll("button")].find((button) => button.textContent === "Create sample lamp");
        await act(async () => sample.click());
        expect(changed).toHaveBeenCalledWith(makeScene3dDemo());
    });
    it("opens procedural canvas controls without offering hosted generation", async () => {
        await mount(makeScene3dDemo(), 0, true);
        expect(container.querySelector(".scene3d-canvas")).not.toBeNull();
        expect(container.querySelector('[aria-label="Scene inspector"]')).toBeNull();
        expect((container.querySelector(".scene3d-timeline") as HTMLElement).hidden).toBe(true);
        await act(async () =>
            (container.querySelector('[aria-label="Toggle scene inspector"]') as HTMLButtonElement).click()
        );
        expect([...container.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual([
            "Objects",
            "Scene",
        ]);
        const add = container.querySelector('select[aria-label="Add scene object"]') as HTMLSelectElement;
        await act(async () => {
            add.value = "sphere";
            add.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(changed.mock.calls[0][0].nodes.at(-1).kind).toBe("sphere");
        await act(async () => (container.querySelector('[aria-label="Undo scene edit"]') as HTMLButtonElement).click());
        expect(changed.mock.calls.at(-1)[0]).toEqual(makeScene3dDemo());
    });
    it("waits for the complete current document before exporting", async () => {
        let finish: (applied: boolean) => void;
        runtime.update.mockReturnValueOnce(
            new Promise<boolean>((resolve) => {
                finish = resolve;
            })
        );
        const document = makeScene3dDemo();
        await mount(document);
        expect(exportButton().disabled).toBe(true);
        await act(async () => finish(true));
        expect(exportButton().disabled).toBe(false);
        await act(async () => exportButton().click());
        expect(exported).toHaveBeenCalledOnce();
        runtime.update.mockReturnValueOnce(new Promise(() => {}));
        await mount({ ...document, name: "Changed by agent" });
        expect(exportButton().disabled).toBe(true);
    });
    it("cannot export a partial scene after a model load failure", async () => {
        runtime.update.mockRejectedValueOnce(new Error("Missing model"));
        await mount();
        expect(container.querySelector('[role="alert"]')?.textContent).toContain("Missing model");
        expect(exportButton().disabled).toBe(true);
        expect(runtime.exportGlb).not.toHaveBeenCalled();
    });
    it("ignores a stale completion from a replaced document", async () => {
        let first: (applied: boolean) => void;
        runtime.update.mockReturnValueOnce(
            new Promise<boolean>((resolve) => {
                first = resolve;
            })
        );
        await mount();
        runtime.update.mockReturnValueOnce(new Promise(() => {}));
        await mount(makeScene3dDemo(), 1);
        await act(async () => first(true));
        expect(exportButton().disabled).toBe(true);
    });
    it("clears local undo history when an external document epoch changes", async () => {
        const document: Scene3dDocument = makeScene3dDemo();
        await mount(document);
        const add = container.querySelector('select[aria-label="Add scene object"]') as HTMLSelectElement;
        await act(async () => {
            add.value = "box";
            add.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect((container.querySelector('[aria-label="Undo scene edit"]') as HTMLButtonElement).disabled).toBe(false);
        const external = { ...document, name: "Updated by agent", nodes: changed.mock.calls[0][0].nodes };
        await mount(external, 1);
        expect((container.querySelector('[aria-label="Undo scene edit"]') as HTMLButtonElement).disabled).toBe(true);
        expect((container.querySelector('[aria-label="Redo scene edit"]') as HTMLButtonElement).disabled).toBe(true);
    });
});
