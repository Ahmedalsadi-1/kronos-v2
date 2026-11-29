import { JsonRpcGatewayClient } from "../../../frontend/hermes-shared/json-rpc-gateway";
import type {
    SessionCreateResponse,
    SessionInfo,
    SessionMessage,
    SessionResumeResponse,
} from "../../../frontend/hermes/types/hermes";
import type {
    AgentAttachment,
    AgentInteraction,
    GatewayEvent,
    KronosMessage,
    KronosSession,
    SessionStatusEnvelope,
} from "../types";

type Request = <T>(path: string, options?: RequestInit & { timeoutMs?: number }) => Promise<T>;

export class HermesMobile {
    private gateway = new JsonRpcGatewayClient();
    private connecting?: Promise<void>;
    private liveSessions = new Map<string, string>();
    private busy = new Set<string>();
    private streaming = new Map<string, string>();
    private events = new Set<(event: GatewayEvent) => void>();
    private generation = 0;
    private interactions = new Map<string, AgentInteraction>();
    private resuming = new Map<string, Promise<string>>();

    constructor(
        private request: Request,
        private rootUrl: string
    ) {
        this.gateway.onState((state) => {
            if (state === "closed" || state === "error") {
                this.liveSessions.clear();
                this.resuming.clear();
                this.busy.clear();
                this.streaming.clear();
                this.interactions.clear();
            }
        });
        this.gateway.on("*", (event) => {
            const stored =
                [...this.liveSessions].find(([, live]) => live === event.session_id)?.[0] ?? event.session_id;
            if (stored && ["approval.request", "clarify.request"].includes(event.type))
                this.interactions.set(stored, {
                    ...(event.payload as AgentInteraction),
                    type: event.type === "approval.request" ? "approval" : "clarify",
                });
            if (stored && event.type === "message.delta") {
                const payload = event.payload as { text?: string; delta?: string } | string;
                const delta = typeof payload === "string" ? payload : (payload?.delta ?? payload?.text ?? "");
                this.streaming.set(stored, (this.streaming.get(stored) || "") + delta);
            }
            if (stored && ["message.start", "tool.start"].includes(event.type)) this.busy.add(stored);
            if (stored && ["message.complete", "error"].includes(event.type)) {
                this.busy.delete(stored);
                this.streaming.delete(stored);
                this.interactions.delete(stored);
            }
            for (const handler of this.events)
                handler({ ...event, session_id: stored, directory: "", seq: 0, server_instance_id: "hermes" });
        });
    }

    onEvent(handler: (event: GatewayEvent) => void) {
        this.events.add(handler);
        return () => this.events.delete(handler);
    }
    requestGateway<T>(method: string, params: Record<string, unknown> = {}, timeout = 120_000): Promise<T> {
        return this.gateway.request<T>(method, params, timeout);
    }
    onState(handler: (state: "idle" | "connecting" | "open" | "closed" | "error") => void) {
        return this.gateway.onState(handler);
    }
    close() {
        this.generation += 1;
        this.gateway.close();
        this.connecting = undefined;
        this.liveSessions.clear();
    }
    async connect() {
        if (this.gateway.connectionState === "open") return;
        if (this.connecting) return this.connecting;
        const generation = this.generation;
        const pending = (async () => {
            const ticket = await this.request<{ wsUrl: string }>("/hermes/gateway-ticket", {
                method: "POST",
                body: "{}",
            });
            if (generation !== this.generation) throw new Error("Connection was closed");
            const url = new URL(ticket.wsUrl, this.rootUrl + "/");
            url.protocol = url.protocol === "https:" ? "wss:" : url.protocol === "http:" ? "ws:" : url.protocol;
            if (!["ws:", "wss:"].includes(url.protocol)) throw new Error("Unsupported gateway address");
            await this.gateway.connect(url.toString());
            if (generation !== this.generation) {
                this.gateway.close();
                throw new Error("Connection was closed");
            }
        })();
        this.connecting = pending;
        try {
            await pending;
        } finally {
            if (this.connecting === pending) this.connecting = undefined;
        }
    }
    async sessions(): Promise<KronosSession[]> {
        const payload = await this.request<{ sessions: SessionInfo[] }>(
            "/sessions?limit=100&offset=0&min_messages=0&archived=exclude&order=recent"
        );
        if (!Array.isArray(payload.sessions)) throw new Error("The computer did not return Hermes conversations");
        return payload.sessions.map((session) => ({
            id: session.id,
            title: session.title || "Untitled conversation",
            directory: session.cwd || "",
            time: { updated: session.last_active * 1000 },
        }));
    }
    async create(title: string): Promise<KronosSession> {
        await this.connect();
        const created = await this.gateway.request<SessionCreateResponse>("session.create", {});
        const id = created.stored_session_id || created.session_id;
        if (!id) throw new Error("The computer did not create a conversation");
        this.liveSessions.set(id, created.session_id);
        return { id, title };
    }
    private async live(id: string): Promise<string> {
        await this.connect();
        const existing = this.liveSessions.get(id);
        if (existing) return existing;
        const pending = this.resuming.get(id);
        if (pending) return pending;
        const promise = (async () => {
            const resumed = await this.gateway.request<SessionResumeResponse>("session.resume", { session_id: id });
            if (!resumed.session_id) throw new Error("Could not resume this conversation");
            this.liveSessions.set(id, resumed.session_id);
            if (resumed.running) this.busy.add(id);
            else this.busy.delete(id);
            if (resumed.inflight?.assistant) this.streaming.set(id, resumed.inflight.assistant);
            else this.streaming.delete(id);
            if (resumed.pending_approval) this.interactions.set(id, { ...resumed.pending_approval, type: "approval" });
            else if (resumed.pending_clarify)
                this.interactions.set(id, {
                    ...resumed.pending_clarify,
                    choices: resumed.pending_clarify.choices ?? undefined,
                    type: "clarify",
                });
            else this.interactions.delete(id);
            return resumed.session_id;
        })();
        this.resuming.set(id, promise);
        try {
            return await promise;
        } finally {
            if (this.resuming.get(id) === promise) this.resuming.delete(id);
        }
    }
    async messages(id: string): Promise<KronosMessage[]> {
        await this.live(id);
        const payload = await this.request<{ messages: SessionMessage[] }>(
            `/sessions/${encodeURIComponent(id)}/messages?limit=200&order=latest`
        );
        const messages = (payload.messages || [])
            .filter((message) => message.display_kind !== "hidden")
            .map((message, index): KronosMessage => {
                const content =
                    typeof message.content === "string"
                        ? message.content
                        : Array.isArray(message.content)
                          ? message.content.map((part: { text?: string }) => part.text || "").join("\n")
                          : "";
                return {
                    info: { id: String(message.row_id ?? message.id ?? index), role: message.role },
                    parts:
                        message.role === "tool"
                            ? [
                                  {
                                      type: "tool",
                                      name: message.tool_name || message.name || "Tool",
                                      input: message.args,
                                      output: content,
                                      state: { status: "completed" },
                                  },
                              ]
                            : [{ type: "text", text: content }],
                };
            });
        const stream = this.streaming.get(id);
        if (stream)
            messages.push({ info: { id: "live-stream", role: "assistant" }, parts: [{ type: "text", text: stream }] });
        return messages;
    }
    async send(id: string, text: string, attachments: AgentAttachment[] = []): Promise<string> {
        const live = await this.live(id);
        for (const file of attachments) {
            if (file.dataUrl) {
                const attached = await this.gateway.request<{ attached?: boolean; message?: string }>(
                    "image.attach_bytes",
                    { session_id: live, filename: file.name, content_base64: file.dataUrl.split(",", 2)[1] }
                );
                if (!attached.attached) throw new Error(attached.message || `Could not attach ${file.name}`);
            } else if (file.text != null) text += `\n\nAttached file: ${file.name}\n${file.text}`;
        }
        this.busy.add(id);
        try {
            await this.gateway.request("prompt.submit", { session_id: live, text }, 1_800_000);
            return live;
        } catch (reason) {
            this.busy.delete(id);
            throw reason;
        }
    }
    async stop(id: string): Promise<boolean> {
        const live = await this.live(id);
        await this.gateway.request("session.interrupt", { session_id: live });
        this.busy.delete(id);
        return true;
    }
    interaction(id: string) {
        return this.interactions.get(id);
    }
    async respond(id: string, answer: string) {
        const interaction = this.interactions.get(id);
        if (!interaction) throw new Error("This request is no longer waiting for a response");
        const live = await this.live(id);
        await this.gateway.request(
            `${interaction.type}.respond`,
            interaction.type === "approval"
                ? { session_id: live, request_id: interaction.request_id, choice: answer }
                : { request_id: interaction.request_id, answer }
        );
        if (this.interactions.get(id) === interaction) this.interactions.delete(id);
    }
    statuses(): Record<string, SessionStatusEnvelope> {
        return Object.fromEntries([...this.busy].map((id) => [id, { type: "busy" }]));
    }
}
