// @vitest-environment jsdom
import { SystemCenterOpenEvent } from "@/app/workspace/command-center-events";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { SkillsSection } from "./skills";

it("routes a legacy skills surface to the existing Settings destination without a parallel manager", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const node = document.createElement("div");
    document.body.append(node);
    const root = createRoot(node);
    const opened = vi.fn();
    window.addEventListener(SystemCenterOpenEvent, opened);
    try {
        await act(async () => root.render(<SkillsSection scope="legacy-workspace" />));
        expect(node.querySelector('[role="switch"]')).toBeNull();
        expect(node.querySelector("select")).toBeNull();
        expect(opened).not.toHaveBeenCalled();
        await act(async () => node.querySelector<HTMLButtonElement>("button").click());
        expect(opened).toHaveBeenCalledOnce();
        expect(opened.mock.calls[0][0].detail).toEqual({ center: "control", section: "skills" });
    } finally {
        await act(async () => root.unmount());
        node.remove();
        window.removeEventListener(SystemCenterOpenEvent, opened);
    }
});
