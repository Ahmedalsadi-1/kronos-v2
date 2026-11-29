// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { nativeBotGateway } from "./os-pen-bot-runtime";

const Runtime = vi.hoisted(() => ({
    connection: vi.fn(async () => ({
        baseUrl: "http://localhost:9119",
        wsUrl: "ws://localhost:9119/api/ws",
        token: "test",
    })),
    connect: vi.fn(async (_url: string) => {}),
    shared: null as any,
}));
vi.mock("@/store/global", () => ({ getApi: () => ({ hermesGetConnection: Runtime.connection }) }));
vi.mock("@/app/view/hermes/hermes-desktop-shim", () => ({ installHermesDesktopShim: vi.fn() }));
vi.mock("@hermes/contrib/plugin", () => ({ createPluginContext: () => ({ storage: {} }) }));
vi.mock("@hermes/plugins/bots/upstream/hermes-bot-mode.js", () => ({ initializeBotConversationRuntime: vi.fn() }));
vi.mock("@hermes/store/gateway", () => ({
    activeGateway: vi.fn(() => null),
    isActivePrimary: vi.fn(() => true),
    setPrimaryGateway: vi.fn(),
    ensureGatewayForProfile: vi.fn(async () => {}),
}));
vi.mock("@hermes/plugin-sdk", () => ({ host: { getGateway: () => Runtime.shared } }));
vi.mock("@hermes/hermes", () => ({
    HermesGateway: class {
        connectionState = "idle";
        async connect(url: string) {
            await Runtime.connect(url);
            this.connectionState = "open";
        }
        close() {}
    },
}));

it("starts the managed gateway once when full chat has no mounted Hermes session", async () => {
    const [one, two] = await Promise.all([nativeBotGateway(), nativeBotGateway()]);
    expect(one).toBe(two);
    expect(one.connectionState).toBe("open");
    expect(Runtime.connection).toHaveBeenCalledOnce();
    const registry = await import("@hermes/store/gateway");
    expect(registry.setPrimaryGateway).toHaveBeenCalledWith(one);
    expect(registry.ensureGatewayForProfile).toHaveBeenCalledWith("default");
    expect(Runtime.connect).toHaveBeenCalledWith("ws://localhost:9119/api/ws");
    expect(await nativeBotGateway()).toBe(one);
    Runtime.shared = { connectionState: "open" };
    expect(await nativeBotGateway()).toBe(Runtime.shared);
    Runtime.shared = null;
});
