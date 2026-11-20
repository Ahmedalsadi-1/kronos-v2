// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ChannelsSection } from "./channels";
import { getWorkRecords, upsertWorkRecord } from "./workbench-store";

const mocks = vi.hoisted(() => ({ command: vi.fn(), hud: vi.fn(), panel: vi.fn() }));
beforeAll(() => Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }));
afterAll(() => {
    delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});
vi.mock("@/store/global", () => ({ getApi: () => ({ agentBotCommand: mocks.command }) }));
vi.mock("@/app/view/hermes/hermes-surface-controller", () => ({
    hermesSurfaceController: { requestOpenHud: mocks.hud, requestOpenPanel: mocks.panel },
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe("connected bot channels", () => {
    it("opens the canonical bot session and keeps an unconfirmed send draft and request identity", async () => {
        const scope = "channel-test-" + crypto.randomUUID();
        upsertWorkRecord("conversation-drafts", { id: "research:main", text: "Please review this change" }, scope);
        mocks.command.mockImplementation(async (request) => {
            if (request.action === "list")
                return { bots: [{ id: "research", name: "Research bot", threadId: "main", tasks: [] }] };
            if (request.action === "history")
                return {
                    messages: [
                        {
                            id: "existing",
                            role: "bot",
                            kind: "text",
                            text: "Existing runtime history",
                            at: 1795200000000,
                        },
                    ],
                    busy: false,
                };
            if (request.action === "send") throw new Error("Runtime disconnected");
            throw new Error("Unexpected action");
        });
        const node = document.createElement("div");
        document.body.append(node);
        const root = createRoot(node);
        try {
            await act(async () => {
                root.render(createElement(ChannelsSection, { scope }));
            });
            expect(node.textContent).toContain("Existing runtime history");
            const panel = node.querySelector<HTMLButtonElement>(
                'button[title="Open the same conversation in the Agent side panel"]'
            );
            await act(async () => {
                panel.click();
            });
            expect(mocks.panel).toHaveBeenCalledWith("openmausbot:research:main");
            const form = node.querySelector("form");
            await act(async () => {
                form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
            });
            expect(node.textContent).toContain("Message was not confirmed");
            expect(getWorkRecords("conversation-drafts", scope)[0].text).toBe("Please review this change");
            const firstSend = mocks.command.mock.calls.find(([request]) => request.action === "send")[0];
            expect(firstSend).toMatchObject({ botId: "research", threadId: "main", text: "Please review this change" });
            await act(async () => {
                form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
            });
            const sends = mocks.command.mock.calls.filter(([request]) => request.action === "send");
            expect(sends[1][0].sendId).toBe(firstSend.sendId);
        } finally {
            await act(async () => root.unmount());
            node.remove();
        }
    });

    it("clears a draft only after the real command succeeds", async () => {
        const scope = "channel-success-" + crypto.randomUUID();
        upsertWorkRecord("conversation-drafts", { id: "research:main", text: "A real request" }, scope);
        mocks.command.mockImplementation(async (request) =>
            request.action === "list"
                ? { bots: [{ id: "research", name: "Research bot", threadId: "main", tasks: [] }] }
                : request.action === "history"
                  ? { messages: [], busy: false }
                  : { ok: true }
        );
        const node = document.createElement("div");
        document.body.append(node);
        const root = createRoot(node);
        try {
            await act(async () => {
                root.render(createElement(ChannelsSection, { scope }));
            });
            await act(async () => {
                node.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
            });
            expect(mocks.command).toHaveBeenCalledWith(
                expect.objectContaining({ action: "send", text: "A real request" })
            );
            expect(getWorkRecords("conversation-drafts", scope)[0].text).toBe("");
        } finally {
            await act(async () => root.unmount());
            node.remove();
        }
    });
});
