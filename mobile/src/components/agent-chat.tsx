import { LayoutGrid, LoaderCircle, RefreshCw, Server } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { KronosHostClient, messageText } from "../lib/kronos-client";
import type { AgentInteraction, HostProfile, KronosMessage, KronosSession, Surface } from "../types";
import { AgentAvatar } from "./agent-avatar";
import { KronosChatMessage } from "./kronos-chat-message";
import { KronosChatStart } from "./kronos-chat-start";
import { KronosComposer, type ContextFile } from "./kronos-composer";
import { KronosTaskPreview } from "./kronos-task-preview";
import { useConversationView } from "./use-conversation-view";

interface AgentChatProps {
    open: boolean;
    hostsLoaded: boolean;
    host?: HostProfile;
    session?: KronosSession;
    client: KronosHostClient | null;
    onEnsureSession: () => Promise<KronosSession>;
    onOpenHosts: () => void;
    onOpenWorkspace: () => void;
    surfaces?: Surface[];
    onOpenSurface?: (surface: Surface) => void;
    connectionError?: string;
    lastUsedSurfaceId?: string;
    agentSurfaceId?: string;
}

export function AgentChat({
    open,
    hostsLoaded,
    host,
    session,
    client,
    onEnsureSession,
    onOpenHosts,
    onOpenWorkspace,
    surfaces = [],
    onOpenSurface,
    connectionError,
    lastUsedSurfaceId,
    agentSurfaceId,
}: AgentChatProps) {
    const [messages, setMessages] = useState<KronosMessage[]>([]);
    const [draft, setDraft] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [busy, setBusy] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [interaction, setInteraction] = useState<AgentInteraction>();
    const [answer, setAnswer] = useState("");
    const submission = useRef(false);
    const drafts = useRef(new Map<string, string>());
    const scope = `${host?.id ?? ""}:${session?.id ?? ""}`;
    const conversation = useConversationView(open, scope, messages);
    const activeScope = useRef(scope);
    activeScope.current = scope;
    const previousScope = useRef(scope);
    const draftRef = useRef(draft);
    draftRef.current = draft;

    useEffect(() => {
        drafts.current.set(previousScope.current, draftRef.current);
        previousScope.current = scope;
        setDraft(drafts.current.get(scope) ?? "");
        setSubmitting(submission.current);
        setMessages([]);
        setError("");
        setBusy(false);
        setInteraction(undefined);
        setAnswer("");
    }, [scope]);

    useEffect(() => {
        if (!open || !client || !session?.id) return;
        let disposed = false;
        let refreshing = false;
        setLoading(true);
        const refresh = async () => {
            if (disposed || refreshing) return;
            refreshing = true;
            try {
                const [transcript, statuses] = await Promise.all([
                    client.listMessages(session.id),
                    client.getSessionStatuses(),
                ]);
                if (disposed) return;
                setMessages(transcript);
                setBusy(["busy", "retry"].includes(statuses[session.id]?.type));
                setInteraction(client.getInteraction?.(session.id));
                setError("");
            } catch (reason) {
                if (!disposed) setError(reason instanceof Error ? reason.message : String(reason));
            } finally {
                refreshing = false;
                if (!disposed) setLoading(false);
            }
        };
        void refresh();
        const unsubscribe = client.onEvent(() => void refresh());
        const timer = window.setInterval(() => void refresh(), 2_000);
        return () => {
            disposed = true;
            unsubscribe();
            window.clearInterval(timer);
        };
    }, [client, open, refreshKey, session?.id]);

    const submit = async (event: FormEvent, files: ContextFile[] = []) => {
        event.preventDefault();
        const text = draft.trim();
        if (!text || !host || !client || submission.current || busy || connectionError) return;
        const submittedScope = scope;
        let targetScope = scope;
        submission.current = true;
        setSubmitting(true);
        setError("");
        const isCurrent = () => [submittedScope, targetScope].includes(activeScope.current);
        try {
            const target = session ?? (await onEnsureSession());
            targetScope = `${host.id}:${target.id}`;
            drafts.current.set(targetScope, text);
            if (files.length) await client.sendMessage(target.id, text, target.directory, files);
            else await client.sendMessage(target.id, text, target.directory);
            drafts.current.set(submittedScope, "");
            drafts.current.set(targetScope, "");
            if (isCurrent()) {
                if (draftRef.current === text) setDraft("");
                setBusy(true);
                setRefreshKey((value) => value + 1);
            }
            return true;
        } catch (reason) {
            if (isCurrent()) setError(reason instanceof Error ? reason.message : String(reason));
        } finally {
            submission.current = false;
            setSubmitting(false);
        }
    };

    const stop = async () => {
        if (!client || !session) return;
        const stoppedScope = scope;
        try {
            const stopped = await client.abortSession(session.id, session.directory);
            if (!stopped) throw new Error("The runtime did not confirm cancellation. Retry or check the host.");
            if (activeScope.current !== stoppedScope) return;
            setBusy(false);
            setRefreshKey((value) => value + 1);
        } catch (reason) {
            if (activeScope.current === stoppedScope) {
                setError(reason instanceof Error ? reason.message : String(reason));
            }
        }
    };

    return (
        <section className={`agent-chat ${open ? "is-open" : ""}`} aria-hidden={!open} inert={!open}>
            <header className="agent-chat-shell-bar">
                <div className="agent-chat-shell-identity">
                    <AgentAvatar small />
                    <span>
                        <strong>KronOS Agent</strong>
                        <small>{host?.label ?? "KronOS"} · Labs</small>
                    </span>
                </div>
                <div className="agent-chat-shell-actions">
                    <button type="button" aria-label="Choose agent host" onClick={onOpenHosts}>
                        <Server />
                    </button>
                    <button type="button" aria-label="Open workspace" onClick={onOpenWorkspace}>
                        <LayoutGrid />
                    </button>
                </div>
            </header>
            {!hostsLoaded || !host ? (
                <div className="agent-chat-mobile-state">
                    {hostsLoaded ? <AgentAvatar /> : <LoaderCircle className="spin" />}
                    <strong>{hostsLoaded ? "Connect your agent" : "Loading your hosts"}</strong>
                    <p>Connect your computer to start or resume a conversation.</p>
                    {hostsLoaded && (
                        <button type="button" onClick={onOpenHosts}>
                            <Server />
                            Connect host
                        </button>
                    )}
                </div>
            ) : (
                <div className="agent-chat-mobile-body">
                    {connectionError && (
                        <div className="agent-connection-note" role="status">
                            <span>{connectionError} Your draft stays here.</span>
                            <button type="button" onClick={onOpenHosts}>
                                Reconnect
                            </button>
                        </div>
                    )}
                    {conversation.searchPanel}
                    <div
                        className="agent-chat-transcript"
                        ref={conversation.transcript}
                        onScroll={conversation.onScroll}
                        role="log"
                        aria-label="Agent conversation"
                    >
                        {loading && !messages.length && <p role="status">Loading conversation…</p>}
                        {!loading && !messages.length && !conversation.query && <KronosChatStart onPrompt={setDraft} />}
                        {messages
                            .filter(
                                (message) =>
                                    !conversation.query ||
                                    messageText(message.parts).toLowerCase().includes(conversation.query.toLowerCase())
                            )
                            .map((message) => {
                                const text = messageText(message.parts);
                                return text ? (
                                    <KronosChatMessage
                                        key={message.info.id}
                                        role={message.info.role}
                                        text={text}
                                        onReply={(quote) => setDraft(`> ${quote.replaceAll("\n", "\n> ")}\n\n`)}
                                    />
                                ) : message.parts.some((part) => part.type === "tool") ? (
                                    <article className="kronos-tool-call" key={message.info.id}>
                                        {message.parts
                                            .filter((part) => part.type === "tool")
                                            .map((part, i) => (
                                                <details key={i}>
                                                    <summary>
                                                        {part.name || part.tool || "Tool"}
                                                        <span>{part.state?.status || "completed"}</span>
                                                    </summary>
                                                    <pre>
                                                        {typeof part.output === "string"
                                                            ? part.output
                                                            : JSON.stringify(
                                                                  part.output ?? part.state?.output ?? part.input,
                                                                  null,
                                                                  2
                                                              )}
                                                    </pre>
                                                </details>
                                            ))}
                                    </article>
                                ) : null;
                            })}
                        {onOpenSurface && messages.length > 0 && !conversation.query && (
                            <KronosTaskPreview
                                surfaces={surfaces}
                                lastUsedId={lastUsedSurfaceId}
                                agentSurfaceId={agentSurfaceId}
                                onOpen={onOpenSurface}
                            />
                        )}
                        {conversation.query &&
                            !messages.some((message) =>
                                messageText(message.parts).toLowerCase().includes(conversation.query.toLowerCase())
                            ) && <p role="status">No matching loaded messages.</p>}
                        {busy && <p role="status">Agent is working…</p>}
                    </div>
                    {conversation.jumpButton}
                    {error && (
                        <div className="agent-chat-error" role="alert">
                            <p>{error}</p>
                            <button type="button" onClick={() => setRefreshKey((value) => value + 1)}>
                                <RefreshCw />
                                Refresh
                            </button>
                        </div>
                    )}
                    {interaction && (
                        <div className="kronos-interaction" role="group" aria-label="Agent needs your input">
                            <strong>{interaction.question || interaction.description || "Approve this action?"}</strong>
                            {interaction.command && <pre>{interaction.command}</pre>}
                            {interaction.type === "approval" ? (
                                <div>
                                    {["once", "deny"].map((choice) => (
                                        <button
                                            type="button"
                                            key={choice}
                                            onClick={() => {
                                                void client
                                                    ?.respondToInteraction(session!.id, choice)
                                                    .then(() => setRefreshKey((value) => value + 1))
                                                    .catch((reason) => setError(String(reason)));
                                            }}
                                        >
                                            {choice === "once" ? "Allow once" : "Deny"}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        void client
                                            ?.respondToInteraction(session!.id, answer)
                                            .then(() => {
                                                setAnswer("");
                                                setRefreshKey((value) => value + 1);
                                            })
                                            .catch((reason) => setError(String(reason)));
                                    }}
                                >
                                    <input
                                        aria-label="Answer the agent"
                                        value={answer}
                                        onChange={(event) => setAnswer(event.target.value)}
                                    />
                                    <button type="submit" disabled={!answer.trim()}>
                                        Send answer
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
                    <KronosComposer
                        scope={scope}
                        draft={draft}
                        onDraft={setDraft}
                        onSubmit={submit}
                        busy={busy || submitting}
                        submitting={submitting}
                        disabled={!!connectionError}
                        onStop={() => void stop()}
                        onWorkspace={onOpenWorkspace}
                        onSettings={onOpenHosts}
                    />
                </div>
            )}
        </section>
    );
}
