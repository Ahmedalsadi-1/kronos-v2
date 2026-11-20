// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { StartupViewSettings } from "./os-startup-view-settings";

const saveConfig = vi.hoisted(() => vi.fn());
vi.mock("@/app/store/wshclientapi", () => ({ RpcApi: { SetConfigCommand: saveConfig } }));
vi.mock("@/app/store/wshrpcutil", () => ({ TabRpcClient: {} }));
vi.mock("@/store/global", () => ({ getSettingsKeyAtom: () => "new-tab" }));
vi.mock("jotai", () => ({ useAtomValue: () => "new-tab" }));

it("saves the startup choice and keeps a failed save retryable", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () => root.render(<StartupViewSettings />));
        const select = host.querySelector("select");
        expect(Array.from(select.options, (option) => option.text)).toEqual([
            "Full-screen chat",
            "New tab",
            "Canvas",
        ]);
        saveConfig.mockRejectedValueOnce(new Error("offline"));
        await act(async () => {
            select.value = "canvas";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(saveConfig).toHaveBeenLastCalledWith({}, { "app:startupview": "canvas" });
        expect(host.querySelector('[role="alert"]')?.textContent).toContain("Could not save");
        expect(select.disabled).toBe(false);
        expect(select.value).toBe("new-tab");

        saveConfig.mockResolvedValueOnce(undefined);
        await act(async () => {
            select.value = "chat";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(saveConfig).toHaveBeenLastCalledWith({}, { "app:startupview": "chat" });
        expect(host.querySelector('[role="alert"]')).toBeNull();
        expect(select.disabled).toBe(false);
    } finally {
        await act(async () => root.unmount());
        host.remove();
        saveConfig.mockReset();
    }
});
