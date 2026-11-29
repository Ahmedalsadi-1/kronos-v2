// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ComponentApprovalMenu } from "./component-approval-menu";

const backend = vi.hoisted(() => ({ mode: "manual", active: true, fail: false, request: vi.fn() }));
vi.mock("./os-pen-bot-runtime", () => ({ nativeBotGateway: vi.fn(async () => ({ connectionState: "open", request: backend.request })) }));
vi.mock("@hermes/store/gateway", () => ({ ensureActiveGatewayOpen: async () => backend.active ? ({ connectionState: "open", request: backend.request }) : null }));
vi.mock("@hermes/store/profile", async () => ({ $activeGatewayProfile: (await import("nanostores")).atom("default") }));

for (const [label, value] of [["Ask for approval", "manual"], ["Approve for me", "smart"], ["Full access", "off"]]) {
    it(`saves ${label} through the backend and reads it back before closing`, async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        backend.mode = "manual";
        backend.active = value !== "smart";
        backend.request.mockReset().mockImplementation(async (method, params) => {
            if (method === "config.set") backend.mode = params.value;
            return { value: backend.mode };
        });
        const host = document.createElement("div");
        const anchor = document.createElement("button");
        document.body.append(host, anchor);
        const root = createRoot(host);
        const close = vi.fn();
        try {
            await act(async () => root.render(<ComponentApprovalMenu editorDocument={document} anchor={anchor} onClose={close} />));
            const button = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find(item => item.textContent.startsWith(label));
            expect(button.disabled).toBe(false);
            await act(async () => button.click());
            expect(backend.request).toHaveBeenCalledWith("config.set", { key: "approvals.mode", value });
            expect(backend.request.mock.calls.at(-1)).toEqual(["config.get", { key: "approvals.mode" }]);
            expect(backend.mode).toBe(value);
            expect(close).toHaveBeenCalledOnce();
        } finally {
            await act(async () => root.unmount());
            host.remove(); anchor.remove();
        }
    });
}
