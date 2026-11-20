import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ startLanguageServer: vi.fn(), clientConstructor: vi.fn() }));
vi.mock("@/app/lsp/lsp-service", () => ({ LspService: { startLanguageServer: mocks.startLanguageServer } }));
vi.mock("@/app/lsp/lsp-transport", () => ({ IpcMessageReader: class {}, IpcMessageWriter: class {} }));
vi.mock("vscode-languageclient/browser.js", () => ({
    CloseAction: { DoNotRestart: 1, Restart: 2 },
    ErrorAction: { Continue: 1, Shutdown: 2 },
}));
vi.mock("monaco-languageclient", () => ({
    MonacoLanguageClient: class {
        constructor(options: unknown) {
            return mocks.clientConstructor(options);
        }
    },
}));

import { startLspClient, stopAllLspClients, stopLspClient } from "./lsp-client-manager";

afterEach(() => {
    stopAllLspClients();
    vi.clearAllMocks();
});

describe("LSP client resource ownership", () => {
    const model = () => ({
        uri: { toString: () => "file:///main.go" },
        getValue: () => "",
        onDidChangeContent: vi.fn(() => ({ dispose: vi.fn() })),
    });

    it("does not restart closed IPC transports when cancellation interrupts initialization", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        let rejectStart: (error: Error) => void;
        const initialized = new Promise<void>((_resolve, reject) => (rejectStart = reject));
        const restart = vi.fn();
        let options: any;
        const client = {
            start: vi.fn(() => initialized),
            stop: vi.fn(() => Promise.reject(new Error("Client is not running and can't be stopped"))),
            dispose: vi.fn(() => client.stop()),
            sendNotification: vi.fn(),
            onDidChangeState: vi.fn(),
        };
        const session = {
            stop: vi.fn(() => {
                const closed = options.clientOptions.errorHandler?.closed() ?? { action: 2 };
                if (closed.action === 2) restart();
                rejectStart(new Error("Initialization connection closed"));
            }),
        };
        mocks.startLanguageServer.mockResolvedValueOnce(session);
        mocks.clientConstructor.mockImplementationOnce((next) => {
            options = next;
            return client;
        });
        try {
            const pending = startLspClient(model() as any, "go");
            await Promise.resolve();
            stopAllLspClients();
            expect(await pending).toBeNull();
            expect(restart).not.toHaveBeenCalled();
            expect(client.dispose).toHaveBeenCalledOnce();
        } finally {
            log.mockRestore();
        }
    });

    it("does not create a client after a pending server start is stopped", async () => {
        let resolveStart: (session: any) => void;
        mocks.startLanguageServer.mockImplementationOnce(() => new Promise((resolve) => (resolveStart = resolve)));
        const session = { stop: vi.fn() };
        const pending = startLspClient(model() as any, "go");
        stopLspClient("go");
        resolveStart(session);
        expect(await pending).toBeNull();
        expect(mocks.clientConstructor).not.toHaveBeenCalled();
        expect(session.stop).toHaveBeenCalledOnce();
    });

    it("waits for initialization before publishing document content", async () => {
        let ready: () => void;
        const started = new Promise<void>((resolve) => (ready = resolve));
        const client = {
            start: vi.fn(() => started),
            stop: vi.fn(),
            dispose: vi.fn(),
            sendNotification: vi.fn(),
            onDidChangeState: vi.fn(),
        };
        mocks.startLanguageServer.mockResolvedValueOnce({ stop: vi.fn() });
        mocks.clientConstructor.mockReturnValueOnce(client);
        const pending = startLspClient(model() as any, "go");
        await Promise.resolve();
        expect(client.sendNotification).not.toHaveBeenCalled();
        ready();
        expect(await pending).toBe(client);
        expect(client.sendNotification).toHaveBeenCalledOnce();
    });

    it("does not reactivate a client when stopAll happens during initialization", async () => {
        let ready: () => void;
        const started = new Promise<void>((resolve) => (ready = resolve));
        const session = { stop: vi.fn() };
        const client = {
            start: vi.fn(() => started),
            stop: vi.fn(),
            dispose: vi.fn(),
            sendNotification: vi.fn(),
            onDidChangeState: vi.fn(),
        };
        mocks.startLanguageServer.mockResolvedValueOnce(session);
        mocks.clientConstructor.mockReturnValueOnce(client);
        const pending = startLspClient(model() as any, "go");
        await Promise.resolve();
        stopAllLspClients();
        expect(client.dispose).toHaveBeenCalledOnce();
        expect(session.stop).toHaveBeenCalledOnce();
        ready();
        expect(await pending).toBeNull();
        expect(client.sendNotification).not.toHaveBeenCalled();
        expect(client.dispose).toHaveBeenCalledOnce();
        expect(session.stop).toHaveBeenCalledOnce();
    });

    it("releases a server when client initialization fails and allows retry", async () => {
        const error = new Error("Initialization failed");
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const session = { stop: vi.fn() };
        const client = { start: vi.fn(() => Promise.reject(error)), stop: vi.fn(), dispose: vi.fn() };
        mocks.startLanguageServer.mockResolvedValueOnce(session);
        mocks.clientConstructor.mockReturnValueOnce(client);
        try {
            expect(await startLspClient(model() as any, "go")).toBeNull();
            expect(session.stop).toHaveBeenCalledOnce();
            expect(client.dispose).toHaveBeenCalledOnce();
            const replacement = {
                start: vi.fn(),
                stop: vi.fn(),
                sendNotification: vi.fn(),
                onDidChangeState: vi.fn(),
            };
            mocks.startLanguageServer.mockResolvedValueOnce({ stop: vi.fn() });
            mocks.clientConstructor.mockReturnValueOnce(replacement);
            expect(await startLspClient(model() as any, "go")).toBe(replacement);
        } finally {
            log.mockRestore();
        }
    });

    it("constructs only one client while the language server is starting", async () => {
        let resolveStart: (session: any) => void;
        mocks.startLanguageServer.mockImplementationOnce(() => new Promise((resolve) => (resolveStart = resolve)));
        const client = {
            start: vi.fn(),
            stop: vi.fn(),
            sendNotification: vi.fn(),
            onDidChangeState: vi.fn(),
        };
        mocks.clientConstructor.mockReturnValue(client);
        const model = { uri: { toString: () => "file:///main.go" }, getValue: () => "", onDidChangeContent: vi.fn() };
        const first = startLspClient(model as any, "go");
        const second = startLspClient(model as any, "go");
        resolveStart({ stop: vi.fn() });
        expect(await first).toBe(await second);
        expect(mocks.startLanguageServer).toHaveBeenCalledTimes(1);
        expect(mocks.clientConstructor).toHaveBeenCalledTimes(1);
    });

    it("releases the language server when its client reaches the stopped state", async () => {
        const session = { stop: vi.fn() };
        const changeSub = { dispose: vi.fn() };
        let onStateChange: (state: { newState: number }) => void;
        mocks.startLanguageServer.mockResolvedValueOnce(session);
        mocks.clientConstructor.mockReturnValue({
            start: vi.fn(),
            stop: vi.fn(),
            sendNotification: vi.fn(),
            onDidChangeState: (handler: typeof onStateChange) => (onStateChange = handler),
        });
        const model = {
            uri: { toString: () => "file:///main.go" },
            getValue: () => "",
            onDidChangeContent: () => changeSub,
        };
        await startLspClient(model as any, "go");
        onStateChange({ newState: 3 });
        expect(changeSub.dispose).toHaveBeenCalledOnce();
        expect(session.stop).toHaveBeenCalledOnce();
    });
});
