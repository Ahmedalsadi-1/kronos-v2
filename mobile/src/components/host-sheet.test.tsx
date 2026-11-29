import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { HostSheet } from "./host-sheet";

it("exchanges a scanned QR once, after saved hosts load, without requesting a manual code", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const onConnect = vi.fn().mockResolvedValue(undefined);
    const ticket = "a".repeat(43);
    const pairingUrl = `kronterm://pair?host=${encodeURIComponent("http://192.168.1.10:4119")}&ticket=${ticket}&name=My%20Mac&expires=${Date.now() + 60000}`;
    const render = (hostsLoaded: boolean) =>
        root.render(
            <StrictMode>
                <HostSheet
                    open
                    hostsLoaded={hostsLoaded}
                    hosts={[]}
                    connecting={false}
                    pairingUrl={pairingUrl}
                    onConnect={onConnect}
                    onClose={vi.fn()}
                    onRefresh={async () => {}}
                    onRemove={async () => {}}
                />
            </StrictMode>
        );
    try {
        await act(async () => render(false));
        expect(onConnect).not.toHaveBeenCalled();
        await act(async () => render(true));
        expect(onConnect).toHaveBeenCalledExactlyOnceWith({
            kind: "computer",
            label: "My Mac",
            baseUrl: "http://192.168.1.10:4119",
            qrTicket: ticket,
        });
        expect(container.querySelector(".pair-code-input")).toBeNull();
        await act(async () => render(true));
        expect(onConnect).toHaveBeenCalledTimes(1);
    } finally {
        await act(async () => root.unmount());
        container.remove();
    }
});
