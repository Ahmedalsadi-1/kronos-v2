// @vitest-environment jsdom
import {
    $activeSessionId,
    $currentModel,
    $currentModelSource,
    $currentProvider,
    setActiveSessionId,
    setCurrentModel,
    setCurrentModelSource,
    setCurrentProvider,
} from "@hermes/store/session";
import { $sessionStates, setSessionTileDelegate, type SessionTileDelegate } from "@hermes/store/session-states";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComponentSessions } from "./component-lab-approval";
import { ComponentLabComposer } from "./component-lab-composer";
import { OSChatModelPicker } from "./os-chat-model-picker";

const Api = vi.hoisted(() => ({
    configure: vi.fn(),
    global: vi.fn(async () => ({ ok: true, provider: "anthropic", model: "three" })),
    gatewayRequest: vi.fn(async () => ({})),
}));
vi.mock("./os-pen-bot-runtime", () => ({
    nativeBotGateway: async () => ({ request: Api.gatewayRequest }),
}));
vi.mock("@hermes/lib/model-options", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@hermes/lib/model-options")>()),
    requestModelOptions: async () => ({
        provider: "openai",
        model: "one",
        providers: [
            {
                name: "OpenAI",
                slug: "openai",
                authenticated: true,
                models: ["one", "two", "locked"],
                unavailable_models: ["locked"],
            },
            { name: "Anthropic", slug: "anthropic", authenticated: true, models: ["three"] },
        ],
    }),
}));
vi.mock("@hermes/hermes", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@hermes/hermes")>();
    return { ...actual, setGlobalModel: Api.global };
});
vi.mock("@hermes/plugins/bots/upstream/hermes-bot-mode.js", () => ({
    botConversationRooms: { get: () => ({ room: {} }) },
    configureBotConversation: Api.configure,
}));

describe("OSChatModelPicker", () => {
    afterEach(() => {
        vi.clearAllMocks();
        setActiveSessionId(null);
        setCurrentModel("");
        setCurrentProvider("");
        setCurrentModelSource("");
        $sessionStates.set({});
        ComponentSessions.set({});
        setSessionTileDelegate(null as unknown as SessionTileDelegate);
    });

    it("lists real catalog providers and applies a model only to the selected bot room", async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        const host = document.createElement("div");
        document.body.append(host);
        const root = createRoot(host);
        const close = vi.fn();
        try {
            await act(async () =>
                root.render(<OSChatModelPicker editorDocument={document} roomId="room" onClose={close} />)
            );
            expect(document.body.textContent).toContain("OpenAI");
            expect(document.body.textContent).toContain("Anthropic");
            expect(
                [...document.querySelectorAll<HTMLButtonElement>("button")].find(
                    (button) => button.textContent === "locked"
                )?.disabled
            ).toBe(true);
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>("button")]
                    .find((button) => button.textContent === "three")
                    .click()
            );
            expect(Api.configure).toHaveBeenCalledWith("room", { provider: "anthropic", model: "three" });
            expect(Api.global).not.toHaveBeenCalled();
            expect(close).toHaveBeenCalledOnce();
        } finally {
            await act(async () => root.unmount());
            host.remove();
            vi.unstubAllGlobals();
        }
    });

    it("updates the composer model stores and persists global default in draft chat", async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        setCurrentModel("one");
        setCurrentProvider("openai");
        const host = document.createElement("div");
        document.body.append(host);
        const root = createRoot(host);
        const close = vi.fn();
        try {
            await act(async () => root.render(<OSChatModelPicker editorDocument={document} onClose={close} />));
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>("button")]
                    .find((button) => button.textContent?.includes("three"))
                    .click()
            );
            expect(Api.global).toHaveBeenCalledWith("anthropic", "three");
            expect($currentModel.get()).toBe("three");
            expect($currentProvider.get()).toBe("anthropic");
            expect($currentModelSource.get()).toBe("manual");
            expect(close).toHaveBeenCalledOnce();
        } finally {
            await act(async () => root.unmount());
            host.remove();
            vi.unstubAllGlobals();
        }
    });

    it("updates the active session via gateway config.set and optimistic session state", async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        setActiveSessionId("rt-1");
        setCurrentModel("one");
        setCurrentProvider("openai");
        $sessionStates.set({
            "rt-1": { model: "one", provider: "openai" } as any,
        });
        const updateSession = vi.fn((id: string, updater: (state: any) => any) => {
            const next = updater($sessionStates.get()[id]);
            $sessionStates.set({ ...$sessionStates.get(), [id]: next });
            return next;
        });
        setSessionTileDelegate({ updateSession } as unknown as SessionTileDelegate);

        const host = document.createElement("div");
        document.body.append(host);
        const root = createRoot(host);
        const close = vi.fn();
        try {
            await act(async () => root.render(<OSChatModelPicker editorDocument={document} onClose={close} />));
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>("button")]
                    .find((button) => button.textContent?.includes("three"))
                    .click()
            );
            expect(Api.gatewayRequest).toHaveBeenCalledWith("config.set", {
                session_id: "rt-1",
                key: "model",
                value: "three --provider anthropic --global",
                confirm_expensive_model: true,
            });
            expect(Api.global).not.toHaveBeenCalled();
            expect($currentModel.get()).toBe("three");
            expect($currentProvider.get()).toBe("anthropic");
            expect($sessionStates.get()["rt-1"].model).toBe("three");
            expect($sessionStates.get()["rt-1"].provider).toBe("anthropic");
            expect(close).toHaveBeenCalledOnce();
        } finally {
            await act(async () => root.unmount());
            host.remove();
            vi.unstubAllGlobals();
        }
    });

    it("rolls back the selection and stays open when persisting fails", async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        setCurrentModel("one");
        setCurrentProvider("openai");
        setCurrentModelSource("default");
        Api.global.mockRejectedValueOnce(new Error("Gateway rejected model"));

        const host = document.createElement("div");
        document.body.append(host);
        const root = createRoot(host);
        const close = vi.fn();
        try {
            await act(async () => root.render(<OSChatModelPicker editorDocument={document} onClose={close} />));
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>("button")]
                    .find((button) => button.textContent?.includes("three"))
                    .click()
            );
            expect($currentModel.get()).toBe("one");
            expect($currentProvider.get()).toBe("openai");
            expect($currentModelSource.get()).toBe("default");
            expect(close).not.toHaveBeenCalled();
            expect(document.querySelector('[role="alert"]')?.textContent).toContain("Gateway rejected model");
        } finally {
            await act(async () => root.unmount());
            host.remove();
            vi.unstubAllGlobals();
        }
    });

    it.each(["confirmation", "busy"])("rolls back when the gateway rejects a switch: %s", async (failure) => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        setActiveSessionId("rt-1");
        setCurrentModel("one");
        setCurrentProvider("openai");
        setCurrentModelSource("default");
        $sessionStates.set({
            "rt-1": { model: "one", provider: "openai" } as any,
        });
        const message =
            failure === "busy"
                ? "Session busy: switching models is unavailable during a turn"
                : "Expensive model confirmation required";
        if (failure === "busy") {
            Api.gatewayRequest.mockRejectedValueOnce(new Error(message));
        } else {
            Api.gatewayRequest.mockResolvedValueOnce({ confirm_required: true, confirm_message: message });
        }

        const host = document.createElement("div");
        document.body.append(host);
        const root = createRoot(host);
        const close = vi.fn();
        try {
            await act(async () => root.render(<OSChatModelPicker editorDocument={document} onClose={close} />));
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>("button")]
                    .find((button) => button.textContent?.includes("three"))
                    .click()
            );
            expect($currentModel.get()).toBe("one");
            expect($currentProvider.get()).toBe("openai");
            expect($sessionStates.get()["rt-1"].model).toBe("one");
            expect(close).not.toHaveBeenCalled();
            expect(document.querySelector('[role="alert"]')?.textContent).toContain(message);
        } finally {
            await act(async () => root.unmount());
            host.remove();
            vi.unstubAllGlobals();
        }
    });

    it("tracks opened hermes conversations in ComponentLabComposer and targets their session", async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        vi.stubGlobal("requestAnimationFrame", () => 1);
        vi.stubGlobal("cancelAnimationFrame", () => {});
        setActiveSessionId("rt-primary");
        setCurrentModel("one");
        setCurrentProvider("openai");
        ComponentSessions.set({ "hermes:stored-2": "rt-secondary" });
        $sessionStates.set({
            "rt-primary": { model: "one", provider: "openai" } as any,
            "rt-secondary": { model: "two", provider: "openai" } as any,
        });

        const host = document.createElement("div");
        const composerHost = document.createElement("div");
        composerHost.innerHTML =
            '<div class="island-shine"><textarea></textarea><div data-kronos-pen-composer-controls="hermes:stored-2"></div></div>';
        document.body.append(host, composerHost);
        const island = composerHost.querySelector<HTMLElement>(".island-shine")!;
        vi.spyOn(island, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 680, 180));

        const root = createRoot(host);
        try {
            await act(async () =>
                root.render(<ComponentLabComposer editorDocument={document} conversationHost={composerHost} />)
            );
            const trigger = composerHost.querySelector<HTMLButtonElement>(".ui-chat-composer__model")!;
            expect(trigger.textContent).toContain("two");

            await act(async () => trigger.click());
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>(".os-model-dialog button")]
                    .find((button) => button.textContent?.includes("three"))!
                    .click()
            );

            expect(Api.gatewayRequest).toHaveBeenCalledWith("config.set", {
                session_id: "rt-secondary",
                key: "model",
                value: "three --provider anthropic --session",
                confirm_expensive_model: true,
            });
            expect(trigger.textContent).toContain("three");
            expect($sessionStates.get()["rt-secondary"].model).toBe("three");
            expect($currentModel.get()).toBe("one");
        } finally {
            await act(async () => root.unmount());
            host.remove();
            composerHost.remove();
            vi.unstubAllGlobals();
        }
    });

    it("updates the ComponentLabComposer model label immediately when a model is chosen", async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        vi.stubGlobal("requestAnimationFrame", () => 1);
        vi.stubGlobal("cancelAnimationFrame", () => {});
        setCurrentModel("one");
        setCurrentProvider("openai");

        const host = document.createElement("div");
        const composerHost = document.createElement("div");
        composerHost.innerHTML =
            '<div class="island-shine"><textarea></textarea><div data-kronos-pen-composer-controls="chat"></div></div>';
        document.body.append(host, composerHost);
        const island = composerHost.querySelector<HTMLElement>(".island-shine")!;
        vi.spyOn(island, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 680, 180));

        const root = createRoot(host);
        try {
            await act(async () =>
                root.render(<ComponentLabComposer editorDocument={document} conversationHost={composerHost} />)
            );
            const trigger = composerHost.querySelector<HTMLButtonElement>(".ui-chat-composer__model")!;
            expect(trigger.textContent).toContain("one");

            await act(async () => trigger.click());
            await act(async () =>
                [...document.querySelectorAll<HTMLButtonElement>(".os-model-dialog button")]
                    .find((button) => button.textContent?.includes("three"))!
                    .click()
            );

            expect(trigger.textContent).toContain("three");
            expect($activeSessionId.get()).toBeNull();
        } finally {
            await act(async () => root.unmount());
            host.remove();
            composerHost.remove();
            vi.unstubAllGlobals();
        }
    });
});
