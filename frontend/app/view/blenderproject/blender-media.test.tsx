// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { BlenderMediaPanel } from "./blender-media";

it("fits the same live scene to the media tab without a second toolbar or draggable wrapper", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div"),
        root = createRoot(host);
    const render = (active: boolean) => (
        <BlenderMediaPanel active={active}>
            <div data-live-scene="">Owner-bound scene</div>
        </BlenderMediaPanel>
    );
    await act(async () => root.render(render(true)));
    const scene = host.querySelector("[data-live-scene]");
    expect(host.querySelector("header")).toBeNull();
    expect(host.querySelector('[aria-label="Drag scene widget"]')).toBeNull();
    expect(host.querySelector('[aria-label="Blend media panel"]').className).toContain("h-full");
    await act(async () => root.render(render(false)));
    expect(host.querySelector("[data-live-scene]")).toBe(scene);
    await act(async () => root.unmount());
});
