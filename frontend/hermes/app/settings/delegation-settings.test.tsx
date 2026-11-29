// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { DelegationSettings } from "./delegation-settings";

const Api = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn() }));
vi.mock("@hermes/hermes", () => ({ getHermesConfigRecord: Api.get, saveHermesConfig: Api.save }));
afterEach(() => vi.unstubAllGlobals());

async function mount() {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("hermesDesktop", { api: async () => ({ configured: "kronterm_smart" }) });
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(<DelegationSettings />));
    return {
        container,
        cleanup: async () => {
            await act(async () => root.unmount());
            container.remove();
        },
    };
}

it("saves bounded worker limits while retaining unrelated and advanced route configuration", async () => {
    const config = {
        agent: { model: "parent" },
        delegation: {
            max_concurrent_children: 3,
            max_iterations: 30,
            child_timeout_seconds: 90,
            max_spawn_depth: 1,
            backends: {
                model_map: {
                    options: [
                        {
                            name: "research",
                            description: "Research",
                            model: "worker",
                            provider: "configured",
                            base_url: "",
                            reasoning_effort: "high",
                        },
                    ],
                },
            },
        },
    };
    Api.get.mockResolvedValue(config);
    Api.save.mockResolvedValue({});
    const { container, cleanup } = await mount();
    try {
        expect(
            [...container.querySelectorAll<HTMLInputElement>('input[type="number"]')].map((input) => input.value)
        ).toEqual(["3", "30", "90"]);
        await act(async () =>
            [...container.querySelectorAll("button")].find((button) => button.textContent === "Save delegation").click()
        );
        expect(Api.save).toHaveBeenLastCalledWith({
            ...config,
            delegation: { ...config.delegation, backend: "kronterm_smart" },
        });
        expect(container.textContent).toContain("Start a new chat session");
    } finally {
        await cleanup();
    }
});

it("prevents an unavailable configuration from being overwritten with defaults", async () => {
    Api.get.mockRejectedValue(new Error("Disconnected"));
    const { container, cleanup } = await mount();
    try {
        expect(container.textContent).toContain("Disconnected");
        expect([...container.querySelectorAll("button")].every((button) => button.disabled)).toBe(true);
    } finally {
        await cleanup();
    }
});
