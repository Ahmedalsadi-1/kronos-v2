import { expect, it, vi } from "vitest";
import { restoreWindowForComputerMode } from "./os-computer-mode-transition";

it.each(["select", "disable"])("restores the original window before %s proceeds", async (action) => {
    const state = { enabled: true };
    let finish: (state: { enabled: boolean }) => void;
    const setWindow = vi.fn(
        () =>
            new Promise<{ enabled: boolean }>((resolve) => {
                finish = resolve;
            })
    );
    const restore = restoreWindowForComputerMode(action, state, setWindow);
    expect(setWindow).toHaveBeenCalledWith({ enabled: false });
    expect(state.enabled).toBe(true);
    finish({ enabled: false });
    await restore;
    expect(state.enabled).toBe(false);
});

it("leaves normal windows and read-only selector refreshes alone", async () => {
    const setWindow = vi.fn();
    await restoreWindowForComputerMode("select", { enabled: false }, setWindow);
    await restoreWindowForComputerMode("list", { enabled: true }, setWindow);
    expect(setWindow).not.toHaveBeenCalled();
});

it("keeps the mode active if restoration fails instead of silently switching", async () => {
    const state = { enabled: true };
    await expect(
        restoreWindowForComputerMode("select", state, async () => {
            throw new Error("Window unavailable");
        })
    ).rejects.toThrow("Window unavailable");
    expect(state.enabled).toBe(true);
});
