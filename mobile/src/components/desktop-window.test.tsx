import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { KronosHostClient } from "../lib/kronos-client";
import type { Surface } from "../types";
import { DesktopWindow } from "./desktop-window";

it("navigates the paired browser and refreshes its view without opening the keyboard", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers();
    const agentApi = vi
        .fn()
        .mockResolvedValue({
            frame: "data:image/png;base64,eA==",
            width: 800,
            height: 600,
            url: "https://example.com/",
        });
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
        await act(async () =>
            root.render(
                <DesktopWindow
                    surface={
                        {
                            id: "web",
                            desktopBlockId: "block-1",
                            kind: "browser",
                            title: "Browser",
                            hostLabel: "My Mac",
                        } as Surface
                    }
                    client={{ agentApi } as unknown as KronosHostClient}
                    onClose={() => {}}
                />
            )
        );
        const address = container.querySelector<HTMLInputElement>('[aria-label="Browser address"]')!;
        expect(address.value).toBe("https://example.com/");
        expect(document.activeElement).not.toBe(address);
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(address, "kronos app");
            address.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () =>
            container
                .querySelector(".kronos-browser-bar")!
                .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        );
        expect(agentApi).toHaveBeenCalledWith(
            "/mobile/workspace/input",
            expect.objectContaining({
                body: JSON.stringify({
                    action: "navigate",
                    url: "https://www.google.com/search?q=kronos%20app",
                    blockId: "block-1",
                }),
            })
        );
        for (const [label, action] of [
            ["Browser back", "back"],
            ["Browser forward", "forward"],
            ["Reload page", "reload"],
        ]) {
            await act(async () => container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click());
            expect(agentApi).toHaveBeenLastCalledWith(
                "/mobile/workspace/input",
                expect.objectContaining({ body: JSON.stringify({ action, blockId: "block-1" }) })
            );
        }
        const count = agentApi.mock.calls.length;
        await act(async () => vi.advanceTimersByTime(2500));
        expect(agentApi.mock.calls.length).toBeGreaterThan(count);
        expect(container.querySelector("[aria-label='Type in connected window']")!.closest("form")!.hidden).toBe(true);
    } finally {
        await act(async () => root.unmount());
        container.remove();
        vi.useRealTimers();
    }
});
