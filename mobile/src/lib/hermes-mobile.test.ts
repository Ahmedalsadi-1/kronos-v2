import { beforeEach, describe, expect, it, vi } from "vitest";
import { HermesMobile } from "./hermes-mobile";

const mocks = vi.hoisted(() => ({
    request: vi.fn(),
    connect: vi.fn(),
    event: undefined as undefined | ((event: any) => void),
    states: [] as Array<(state: string) => void>,
}));
vi.mock("../../../frontend/hermes-shared/json-rpc-gateway", () => ({
    JsonRpcGatewayClient: class {
        connectionState = "idle";
        on(_type: string, handler: (event: unknown) => void) {
            mocks.event = handler;
        }
        onState(handler: (state: string) => void) {
            mocks.states.push(handler);
            return () => {};
        }
        async connect(url: string) {
            await mocks.connect(url);
            this.connectionState = "open";
        }
        request = mocks.request;
        close() {
            this.connectionState = "closed";
        }
    },
}));

beforeEach(() => {
    vi.clearAllMocks();
    mocks.states = [];
    mocks.request.mockImplementation(async (method: string) =>
        method === "session.resume"
            ? { session_id: "live-1", running: false }
            : method === "session.create"
              ? { session_id: "live-1", stored_session_id: "stored-1" }
              : method === "image.attach_bytes"
                ? { attached: true }
                : {}
    );
});

describe("the actual Hermes mobile transport", () => {
    it("removes expired streaming and approval state after reconnect", async () => {
        const request = vi
            .fn()
            .mockImplementation(async (path: string) =>
                path.includes("gateway-ticket") ? { wsUrl: "/api/hermes/gateway?ticket=t" } : { messages: [] }
            );
        const client = new HermesMobile(request, "https://computer.example");
        await client.create("Conversation");
        mocks.event?.({ type: "message.delta", session_id: "live-1", payload: { text: "Unfinished reply" } });
        mocks.event?.({
            type: "approval.request",
            session_id: "live-1",
            payload: { request_id: "old", command: "old command" },
        });
        mocks.states.forEach((handler) => handler("closed"));
        expect(await client.messages("stored-1")).toEqual([]);
        expect(client.interaction("stored-1")).toBeUndefined();
        expect(client.statuses()).toEqual({});
    });
    it("resumes the stored conversation again after a gateway restart", async () => {
        const client = new HermesMobile(
            vi.fn().mockResolvedValue({ wsUrl: "/api/hermes/gateway?ticket=t" }),
            "https://computer.example"
        );
        await client.send("stored-1", "First turn");
        mocks.states.forEach((handler) => handler("closed"));
        await client.send("stored-1", "After restart");
        expect(mocks.request.mock.calls.filter(([method]) => method === "session.resume")).toHaveLength(2);
    });
    it("uses stored conversation identity and resumes once before submitting to the real runtime id", async () => {
        const request = vi.fn().mockResolvedValue({ wsUrl: "/api/hermes/gateway?ticket=single-use" });
        const client = new HermesMobile(request, "https://computer.example");
        await client.send("stored-1", "Inspect my project");
        await client.send("stored-1", "Continue");
        expect(mocks.connect).toHaveBeenCalledExactlyOnceWith(
            "wss://computer.example/api/hermes/gateway?ticket=single-use"
        );
        expect(mocks.request.mock.calls.filter(([method]) => method === "session.resume")).toHaveLength(1);
        expect(mocks.request).toHaveBeenCalledWith(
            "prompt.submit",
            { session_id: "live-1", text: "Inspect my project" },
            1_800_000
        );
    });

    it("stages image bytes with the same gateway method as desktop before submitting text", async () => {
        const client = new HermesMobile(
            vi.fn().mockResolvedValue({ wsUrl: "/api/hermes/gateway?ticket=t" }),
            "https://computer.example"
        );
        await client.send("stored-1", "Review this", [{ name: "screen.png", dataUrl: "data:image/png;base64,YQ==" }]);
        expect(mocks.request).toHaveBeenCalledWith("image.attach_bytes", {
            session_id: "live-1",
            filename: "screen.png",
            content_base64: "YQ==",
        });
        expect(mocks.request.mock.calls.map(([method]) => method)).toEqual([
            "session.resume",
            "image.attach_bytes",
            "prompt.submit",
        ]);
    });

    it("does not resend a prompt after an uncertain gateway failure", async () => {
        const client = new HermesMobile(
            vi.fn().mockResolvedValue({ wsUrl: "/api/hermes/gateway?ticket=t" }),
            "https://computer.example"
        );
        mocks.request.mockImplementation(async (method: string) => {
            if (method === "session.resume") return { session_id: "live-1" };
            throw new Error("Connection lost after submission");
        });
        await expect(client.send("stored-1", "Make a change")).rejects.toThrow("Connection lost");
        expect(mocks.request.mock.calls.filter(([method]) => method === "prompt.submit")).toHaveLength(1);
    });

    it("routes live deltas, interruption, and approval responses to their owning session", async () => {
        const client = new HermesMobile(
            vi.fn().mockResolvedValue({ wsUrl: "/api/hermes/gateway?ticket=t" }),
            "https://computer.example"
        );
        const session = await client.create("New conversation");
        expect(session.id).toBe("stored-1");
        mocks.event?.({
            type: "approval.request",
            session_id: "live-1",
            payload: { request_id: "approval-1", command: "npm test" },
        });
        expect(client.interaction("stored-1")?.command).toBe("npm test");
        await client.respond("stored-1", "once");
        expect(mocks.request).toHaveBeenCalledWith("approval.respond", {
            session_id: "live-1",
            request_id: "approval-1",
            choice: "once",
        });
        expect(client.interaction("stored-1")).toBeUndefined();
        await client.stop("stored-1");
        expect(mocks.request).toHaveBeenCalledWith("session.interrupt", { session_id: "live-1" });
    });
});
