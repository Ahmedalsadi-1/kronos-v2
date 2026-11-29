import type {
    AgentAttachment,
    BrowserFrame,
    BrowserRuntimeState,
    BrowserSnapshot,
    GatewayEvent,
    HostProfile,
    KronosMessage,
    KronosMessagePart,
    KronosSession,
    PairingResult,
    PhoneActionResult,
    PhoneAuditEvent,
    PhoneContext,
    PhoneControlLease,
    PhoneControlStatus,
    SandboxRecord,
    SessionStatusEnvelope,
    TerminalStreamEvent,
} from "../types";
import { HermesMobile } from "./hermes-mobile";
import { JsonRpcGatewayClient, type GatewayConnectionState } from "./json-rpc-gateway";

const AbsoluteUrlPattern = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//;

interface GatewayTicket {
    wsUrl?: string;
    expiresAt?: number;
}

interface GatewayInitialization {
    serverInstanceId: string;
    latestSeq: number;
}

interface PromptSubmitResult {
    accepted: boolean;
    messageID: string;
}

interface TerminalSessionResult {
    sessionId: string;
    cols: number;
    rows: number;
}

interface HealthPayload {
    connected?: boolean;
    ready?: boolean;
    engine?: string;
    service?: string;
    version?: string;
    detail?: string;
    hostName?: string;
    capabilities?: string[];
    phoneControl?: PhoneControlStatus;
    [key: string]: unknown;
}

interface RequestOptions extends RequestInit {
    timeoutMs?: number;
}

export const normalizeHostUrl = (value: string): string => {
    const trimmed = value.trim();
    if (!trimmed) {
        throw new Error("Host address is required");
    }
    const candidate = AbsoluteUrlPattern.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Host address must use HTTPS or HTTP");
    }
    url.hash = "";
    url.search = "";
    url.pathname = url.pathname.replace(/\/+$/, "").replace(/\/api$/, "") || "/";
    return url.toString().replace(/\/$/, "");
};

const webSocketUrl = (baseUrl: string, candidate: string): string => {
    const url = new URL(candidate, `${baseUrl}/`);
    if (url.protocol === "http:") {
        url.protocol = "ws:";
    } else if (url.protocol === "https:") {
        url.protocol = "wss:";
    }
    if (url.protocol !== "ws:" && url.protocol !== "wss:") {
        throw new Error("Host returned an unsupported gateway URL");
    }
    return url.toString();
};

const unwrapArray = <T>(payload: unknown, key: string): T[] | undefined => {
    if (Array.isArray(payload)) {
        return payload as T[];
    }
    if (payload && typeof payload === "object") {
        const record = payload as Record<string, unknown>;
        if (Array.isArray(record[key])) {
            return record[key] as T[];
        }
        if (Array.isArray(record.data)) {
            return record.data as T[];
        }
    }
};

export const messageText = (parts: KronosMessagePart[]): string =>
    parts
        .filter((part) => part.type === "text")
        .map((part) => part.text ?? part.content ?? part.value ?? "")
        .join("\n")
        .trim();

export class KronosHostClient {
    readonly host: HostProfile;
    private hermes: HermesMobile | null = null;
    private gateway: JsonRpcGatewayClient | null = null;
    private gatewayPromise: Promise<JsonRpcGatewayClient> | null = null;
    private gatewayPromiseDirectory = "";
    private gatewayCursor = 0;
    private gatewayServerInstanceId: string | undefined;
    private gatewayDirectory = "";
    private gatewayGeneration = 0;
    private readonly eventHandlers = new Set<(event: GatewayEvent) => void>();
    private readonly gatewayStateHandlers = new Set<(state: GatewayConnectionState) => void>();

    constructor(host: HostProfile) {
        this.host = { ...host, baseUrl: normalizeHostUrl(host.baseUrl) };
    }

    get rootUrl(): string {
        return this.host.baseUrl;
    }

    get apiUrl(): string {
        return `${this.rootUrl}/api`;
    }

    close(): void {
        this.hermes?.close();
        this.gatewayGeneration += 1;
        this.gateway?.close();
        this.gateway = null;
        this.gatewayPromise = null;
        this.gatewayPromiseDirectory = "";
    }

    onEvent(handler: (event: GatewayEvent) => void): () => void {
        this.eventHandlers.add(handler);
        return () => this.eventHandlers.delete(handler);
    }

    onGatewayState(handler: (state: GatewayConnectionState) => void): () => void {
        this.gatewayStateHandlers.add(handler);
        handler(this.gateway?.connectionState ?? "idle");
        return () => this.gatewayStateHandlers.delete(handler);
    }

    async health(): Promise<HealthPayload> {
        const health = await this.requestAbsolute<HealthPayload>(`${this.rootUrl}/health`, { timeoutMs: 8_000 });
        if (health.engine === "Hermes" && !this.hermes) {
            this.hermes = new HermesMobile((path, options) => this.request(path, options), this.rootUrl);
            this.hermes.onEvent((event) => {
                for (const handler of this.eventHandlers) handler(event);
            });
            this.hermes.onState((state) => {
                for (const handler of this.gatewayStateHandlers) handler(state);
            });
        }
        return health;
    }

    async connectGateway(directory = ""): Promise<Pick<JsonRpcGatewayClient, "request">> {
        if (this.hermes) {
            await this.hermes.connect();
            return { request: (method, params, timeout) => this.hermes!.requestGateway(method, params, timeout) };
        }
        if (this.gateway?.connectionState === "open" && this.gatewayDirectory === directory) {
            return this.gateway;
        }
        if (this.gateway?.connectionState === "open" && this.gatewayDirectory !== directory) {
            this.gateway.close();
            this.gateway = null;
        }
        if (this.gatewayPromise) {
            if (this.gatewayPromiseDirectory === directory) {
                return this.gatewayPromise;
            }
            await this.gatewayPromise.catch(() => undefined);
            return this.connectGateway(directory);
        }

        const generation = this.gatewayGeneration;
        this.gatewayPromiseDirectory = directory;
        const gatewayPromise = (async () => {
            const ticket = await this.request<GatewayTicket>("/kronoscode/gateway-ticket", {
                method: "POST",
                body: JSON.stringify({ directory, surfaceId: `iphone:${this.host.id}` }),
                timeoutMs: 8_000,
            });
            if (!ticket.wsUrl) {
                throw new Error("Host does not expose the KronosCode gateway");
            }

            const gateway = new JsonRpcGatewayClient();
            try {
                gateway.onState((state) => {
                    for (const handler of this.gatewayStateHandlers) {
                        handler(state);
                    }
                });
                gateway.onEvent((event) => {
                    this.gatewayCursor = Math.max(this.gatewayCursor, event.seq || 0);
                    this.gatewayServerInstanceId = event.server_instance_id || this.gatewayServerInstanceId;
                    for (const handler of this.eventHandlers) {
                        handler(event);
                    }
                });
                await gateway.connect(webSocketUrl(this.rootUrl, ticket.wsUrl));
                if (generation !== this.gatewayGeneration) {
                    throw new Error("Gateway connection was superseded");
                }
                const initialized = await gateway.request<GatewayInitialization>(
                    "connection.initialize",
                    {
                        directory,
                        cursor: this.gatewayCursor,
                        server_instance_id: this.gatewayServerInstanceId,
                    },
                    15_000
                );
                if (generation !== this.gatewayGeneration) {
                    throw new Error("Gateway connection was superseded");
                }
                this.gatewayServerInstanceId = initialized.serverInstanceId;
                this.gatewayDirectory = directory;
                this.gateway = gateway;
                return gateway;
            } catch (error) {
                gateway.close();
                throw error;
            }
        })();
        this.gatewayPromise = gatewayPromise;

        try {
            return await gatewayPromise;
        } finally {
            if (this.gatewayPromise === gatewayPromise) {
                this.gatewayPromise = null;
                this.gatewayPromiseDirectory = "";
            }
        }
    }

    async listSessions(): Promise<KronosSession[]> {
        if (this.hermes) return this.hermes.sessions();
        const payload = await this.request<unknown>("/session", { timeoutMs: 15_000 });
        const sessions = unwrapArray<KronosSession>(payload, "sessions");
        if (!sessions?.every((session) => typeof session?.id === "string" && session.id)) {
            throw new Error("Host did not return a compatible iPhone session list");
        }
        return sessions;
    }

    async createSession(title = "New conversation"): Promise<KronosSession> {
        if (this.hermes) return this.hermes.create(title);
        try {
            const gateway = await this.connectGateway();
            return await gateway.request<KronosSession>("session.create", { title });
        } catch (gatewayError) {
            const payload = await this.request<unknown>("/session", {
                method: "POST",
                body: JSON.stringify({ title }),
                timeoutMs: 15_000,
            }).catch(() => {
                throw gatewayError;
            });
            const session = (payload as { data?: KronosSession })?.data ?? (payload as KronosSession);
            if (!session?.id) {
                throw new Error("Host did not create a KronosCode session");
            }
            return session;
        }
    }

    async listMessages(sessionId: string): Promise<KronosMessage[]> {
        if (this.hermes) return this.hermes.messages(sessionId);
        const payload = await this.request<unknown>(`/session/${encodeURIComponent(sessionId)}/message`, {
            timeoutMs: 20_000,
        });
        return (unwrapArray<KronosMessage>(payload, "messages") ?? []).filter(
            (message) => Boolean(message?.info?.id) && Array.isArray(message.parts)
        );
    }

    getInteraction(sessionId: string) {
        return this.hermes?.interaction(sessionId);
    }
    async respondToInteraction(sessionId: string, answer: string): Promise<void> {
        if (!this.hermes) throw new Error("Interactive requests require the KronOS Agent runtime");
        await this.hermes.respond(sessionId, answer);
    }

    async sendMessage(
        sessionId: string,
        text: string,
        directory = "",
        attachments: AgentAttachment[] = []
    ): Promise<string> {
        if (this.hermes) return this.hermes.send(sessionId, text, attachments);
        text += attachments
            .map((file) => `\n\nAttached file: ${file.name}\n${file.text ?? file.dataUrl ?? ""}`)
            .join("");
        const messageID = `iphone_${Date.now().toString(16)}_${crypto.randomUUID().slice(0, 8)}`;
        const prompt = {
            session_id: sessionId,
            messageID,
            parts: [{ type: "text", text }],
        };

        try {
            const gateway = await this.connectGateway(directory);
            const result = await gateway.request<PromptSubmitResult>("prompt.submit", prompt);
            if (!result.accepted) {
                throw new Error("KronosCode did not accept the objective");
            }
            return result.messageID || messageID;
        } catch (gatewayError) {
            await this.request<unknown>(`/session/${encodeURIComponent(sessionId)}/prompt_async`, {
                method: "POST",
                body: JSON.stringify({ messageID, parts: prompt.parts }),
                timeoutMs: 20_000,
            }).catch(() => {
                throw gatewayError;
            });
            return messageID;
        }
    }

    async abortSession(sessionId: string, directory = ""): Promise<boolean> {
        if (this.hermes) return this.hermes.stop(sessionId);
        try {
            const gateway = await this.connectGateway(directory);
            return await gateway.request<boolean>("session.abort", { session_id: sessionId });
        } catch {
            const payload = await this.request<unknown>(`/session/${encodeURIComponent(sessionId)}/abort`, {
                method: "POST",
                timeoutMs: 15_000,
            });
            return payload === true || (payload as { data?: boolean })?.data === true;
        }
    }

    async getSessionStatuses(): Promise<Record<string, SessionStatusEnvelope>> {
        if (this.hermes) return this.hermes.statuses();
        const payload = await this.request<unknown>("/session/status", { timeoutMs: 10_000 });
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
            return {};
        }
        return payload as Record<string, SessionStatusEnvelope>;
    }

    async getBrowserState(sessionID: string): Promise<BrowserRuntimeState> {
        return this.request<BrowserRuntimeState>(
            `/experimental/browser/state?sessionID=${encodeURIComponent(sessionID)}`,
            { timeoutMs: 12_000 }
        );
    }

    async getBrowserFrame(sessionID: string): Promise<BrowserFrame> {
        return this.request<BrowserFrame>(`/experimental/browser/frame?sessionID=${encodeURIComponent(sessionID)}`, {
            timeoutMs: 15_000,
        });
    }

    async runBrowserAction(sessionID: string, action: string, payload: Record<string, unknown> = {}): Promise<unknown> {
        return this.request<unknown>("/experimental/browser/action", {
            method: "POST",
            body: JSON.stringify({ sessionID, action, payload }),
            timeoutMs: 45_000,
        });
    }

    async getBrowserSnapshot(sessionID: string): Promise<BrowserSnapshot> {
        const result = await this.runBrowserAction(sessionID, "snapshot");
        if (!result || typeof result !== "object" || !Array.isArray((result as BrowserSnapshot).items)) {
            throw new Error("Host did not return browser controls");
        }
        return result as BrowserSnapshot;
    }

    async createTerminal(cwd: string): Promise<TerminalSessionResult> {
        if (!cwd.trim()) {
            throw new Error("A project directory is required to open a terminal");
        }
        return this.request<TerminalSessionResult>("/terminal/create", {
            method: "POST",
            body: JSON.stringify({ cwd, cols: 48, rows: 24 }),
            timeoutMs: 20_000,
        });
    }

    subscribeTerminal(sessionId: string, onEvent: (event: TerminalStreamEvent) => void): () => void {
        const controller = new AbortController();
        void (async () => {
            try {
                const response = await fetch(`${this.apiUrl}/terminal/${encodeURIComponent(sessionId)}/stream`, {
                    headers: {
                        Accept: "text/event-stream",
                        ...(this.host.token ? { Authorization: `Bearer ${this.host.token}` } : {}),
                    },
                    signal: controller.signal,
                });
                if (!response.ok || !response.body) {
                    throw new Error(`Terminal stream failed (${response.status})`);
                }
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "";
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) {
                        break;
                    }
                    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
                    const blocks = buffer.split("\n\n");
                    buffer = blocks.pop() ?? "";
                    for (const block of blocks) {
                        const serialized = block
                            .split("\n")
                            .filter((line) => line.startsWith("data:"))
                            .map((line) => line.slice(5).trimStart())
                            .join("\n");
                        if (serialized) {
                            onEvent(JSON.parse(serialized) as TerminalStreamEvent);
                        }
                    }
                }
            } catch (reason) {
                if (!controller.signal.aborted) {
                    onEvent({ type: "error", message: reason instanceof Error ? reason.message : String(reason) });
                }
            }
        })();
        return () => controller.abort();
    }

    async sendTerminalInput(sessionId: string, data: string): Promise<void> {
        await this.request(`/terminal/${encodeURIComponent(sessionId)}/input`, {
            method: "POST",
            headers: { "Content-Type": "text/plain; charset=utf-8" },
            body: data,
            timeoutMs: 10_000,
        });
    }

    async resizeTerminal(sessionId: string, cols: number, rows: number): Promise<void> {
        await this.request(`/terminal/${encodeURIComponent(sessionId)}/resize`, {
            method: "POST",
            body: JSON.stringify({ cols, rows }),
            timeoutMs: 10_000,
        });
    }

    async destroyTerminal(sessionId: string): Promise<void> {
        await this.request(`/terminal/${encodeURIComponent(sessionId)}`, {
            method: "DELETE",
            timeoutMs: 10_000,
        });
    }

    async listSandboxes(): Promise<SandboxRecord[]> {
        const payload = await this.request<unknown>("/desktop-sandbox", { timeoutMs: 15_000 });
        return unwrapArray<SandboxRecord>(payload, "sandboxes") ?? [];
    }

    async createSandbox(): Promise<SandboxRecord> {
        const payload = await this.request<{ sandbox?: SandboxRecord }>("/desktop-sandbox/create", {
            method: "POST",
            body: JSON.stringify({ provider: "sandbox-mcp", resolution: "1280x800" }),
            timeoutMs: 90_000,
        });
        if (!payload.sandbox?.id) {
            throw new Error("Host did not provision a Kron Sandbox");
        }
        return payload.sandbox;
    }

    async destroySandbox(sandboxId: string): Promise<void> {
        await this.request(`/desktop-sandbox/${encodeURIComponent(sandboxId)}/destroy`, {
            method: "POST",
            timeoutMs: 45_000,
        });
    }

    async getSandboxScreenshot(sandboxId: string): Promise<{ image: string; width?: number; height?: number }> {
        return this.request(`/desktop-sandbox/${encodeURIComponent(sandboxId)}/screenshot`, {
            method: "POST",
            body: JSON.stringify({}),
            timeoutMs: 20_000,
        });
    }

    async runSandboxAction(sandboxId: string, action: Record<string, unknown>): Promise<unknown> {
        return this.request(`/desktop-sandbox/${encodeURIComponent(sandboxId)}/execute`, {
            method: "POST",
            body: JSON.stringify(action),
            timeoutMs: 45_000,
        });
    }

    async getPhoneStatus(): Promise<PhoneControlStatus> {
        return this.requestAbsolute<PhoneControlStatus>(`${this.rootUrl}/v1/phone/status`, { timeoutMs: 5_000 });
    }

    async getPhoneContext(): Promise<PhoneContext> {
        const response = await this.requestAbsolute<PhoneActionResult>(`${this.rootUrl}/v1/phone/context`, {
            timeoutMs: 30_000,
        });
        return (response.result ?? {}) as PhoneContext;
    }

    async runPhoneAction(
        method: string,
        params: Record<string, unknown> = {},
        confirmCritical = false
    ): Promise<PhoneActionResult> {
        return this.requestAbsolute<PhoneActionResult>(`${this.rootUrl}/v1/phone/action`, {
            method: "POST",
            body: JSON.stringify({ method, params, confirmCritical }),
            timeoutMs: 45_000,
        });
    }

    async startPhoneControlLease(durationMs: number): Promise<PhoneControlLease> {
        return this.requestAbsolute<PhoneControlLease>(`${this.rootUrl}/v1/phone/lease`, {
            method: "POST",
            body: JSON.stringify({ durationMs }),
            timeoutMs: 10_000,
        });
    }

    async releasePhoneControlLease(): Promise<PhoneControlLease> {
        return this.requestAbsolute<PhoneControlLease>(`${this.rootUrl}/v1/phone/lease`, {
            method: "DELETE",
            timeoutMs: 10_000,
        });
    }

    async getPhoneAudit(): Promise<PhoneAuditEvent[]> {
        const response = await this.requestAbsolute<{ events?: PhoneAuditEvent[] }>(`${this.rootUrl}/v1/phone/audit`, {
            timeoutMs: 10_000,
        });
        return response.events ?? [];
    }

    agentApi<T>(path: string, options: RequestOptions = {}): Promise<T> {
        if (!path.startsWith("/") || path.startsWith("//") || path.split("?")[0].split("/").includes("..")) {
            return Promise.reject(new Error("Invalid agent API path"));
        }
        return this.request<T>(path, options);
    }

    private request<T>(path: string, options: RequestOptions = {}): Promise<T> {
        return this.requestAbsolute<T>(`${this.apiUrl}${path}`, options);
    }

    private async requestAbsolute<T>(url: string, options: RequestOptions = {}): Promise<T> {
        const { timeoutMs = 30_000, headers, ...requestOptions } = options;
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, {
                ...requestOptions,
                headers: {
                    Accept: "application/json",
                    ...(requestOptions.body ? { "Content-Type": "application/json" } : {}),
                    ...(this.host.token ? { Authorization: `Bearer ${this.host.token}` } : {}),
                    ...headers,
                },
                signal: controller.signal,
            });
            const contentType = response.headers.get("content-type") ?? "";
            const payload = contentType.includes("application/json")
                ? await response.json().catch(() => null)
                : await response.text().catch(() => "");
            if (!response.ok) {
                const detail =
                    payload && typeof payload === "object" && "error" in payload
                        ? String((payload as { error?: unknown }).error)
                        : typeof payload === "string" && payload.trim()
                          ? payload.slice(0, 300)
                          : `HTTP ${response.status}`;
                throw new Error(detail);
            }
            return payload as T;
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                throw new Error(`Host request timed out after ${Math.round(timeoutMs / 1000)}s`);
            }
            throw error;
        } finally {
            window.clearTimeout(timer);
        }
    }

    static async pair(baseUrl: string, code: string): Promise<PairingResult> {
        return this.exchangePairing(baseUrl, "/v1/pair", { code: code.replace(/\D/g, "") });
    }
    static async pairQr(baseUrl: string, ticket: string): Promise<PairingResult> {
        if (!/^[A-Za-z0-9_-]{43}$/.test(ticket)) throw new Error("Invalid QR pairing ticket");
        return this.exchangePairing(baseUrl, "/v1/pair/qr", { ticket });
    }
    private static async exchangePairing(
        baseUrl: string,
        path: string,
        input: Record<string, string>
    ): Promise<PairingResult> {
        const normalized = normalizeHostUrl(baseUrl);
        const response = await fetch(`${normalized}${path}`, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify(input),
            signal: AbortSignal.timeout(12_000),
        });
        const payload = (await response.json().catch(() => null)) as {
            token?: string;
            hostName?: string;
            macName?: string;
            capabilities?: string[];
            error?: string;
        } | null;
        if (!response.ok || !payload?.token) {
            throw new Error(payload?.error || "The computer rejected this pairing code");
        }
        return {
            token: payload.token,
            hostName: payload.hostName || payload.macName || "KronTerm Computer",
            capabilities: payload.capabilities,
        };
    }
}
