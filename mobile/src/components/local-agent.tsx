import { KeychainAccess, SecureStorage } from "@aparajita/capacitor-secure-storage";
import { Capacitor } from "@capacitor/core";
import { LayoutGrid, Server, Settings2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { runLocalAgentTurn, type LocalAgentMessage, type LocalModelConfig } from "../lib/local-agent-adapter";
import { registerLocalAgentControl } from "../lib/local-agent-control";
import type { Surface } from "../types";
import { AgentAvatar } from "./agent-avatar";
import { KronosChatMessage } from "./kronos-chat-message";
import { KronosChatStart } from "./kronos-chat-start";
import { KronosComposer, type ContextFile } from "./kronos-composer";
import { KronosTaskPreview } from "./kronos-task-preview";
import { MobileSettings } from "./mobile-settings";
import { useConversationView } from "./use-conversation-view";

const ConfigKey = "kronterm.mobile.model.v1";
export function LocalAgent({
    open = true,
    surfaces = [],
    lastUsedSurfaceId,
    onOpenSurface,
    onWorkspace,
    onHosts,
    onLaunchWidget,
    resumeRequest,
}: {
    open?: boolean;
    surfaces?: Surface[];
    lastUsedSurfaceId?: string;
    onOpenSurface?: (surface: Surface) => void;
    onWorkspace?: () => void;
    onHosts?: () => void;
    onLaunchWidget?: (widget: "browser" | "desktop" | "terminal") => void;
    resumeRequest?: { id: string; text: string };
}) {
    const [config, setConfig] = useState<LocalModelConfig>({ endpoint: "", model: "", apiKey: "" });
    const [messages, setMessages] = useState<LocalAgentMessage[]>([]);
    const [draft, setDraft] = useState("");
    const [error, setError] = useState("");
    const [activity, setActivity] = useState("");
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [widgetsOpen, setWidgetsOpen] = useState(false);
    const turnGeneration = useRef(0);
    const conversation = useConversationView(open, `local:${turnGeneration.current}`, messages);
    useEffect(() => {
        const settings = () => setSettingsOpen(true);
        const reset = () => {
            turnGeneration.current += 1;
            abort.current?.abort();
            setMessages([]);
            setDraft("");
            setError("");
            setActivity("");
        };
        document.addEventListener("kronos:model-settings", settings);
        document.addEventListener("kronos:new-local-chat", reset);
        return () => {
            document.removeEventListener("kronos:model-settings", settings);
            document.removeEventListener("kronos:new-local-chat", reset);
        };
    }, []);
    const abort = useRef<AbortController | undefined>(undefined);
    const alive = useRef(true);
    useEffect(() => {
        alive.current = true;
        void (async () => {
            try {
                if (Capacitor.isNativePlatform()) await SecureStorage.setKeyPrefix("kronterm_");
                const value = Capacitor.isNativePlatform()
                    ? await SecureStorage.get(ConfigKey, false, false)
                    : JSON.parse(sessionStorage.getItem(ConfigKey) ?? "null");
                if (
                    alive.current &&
                    value &&
                    typeof value.endpoint === "string" &&
                    typeof value.model === "string" &&
                    typeof value.apiKey === "string"
                )
                    setConfig(value);
            } catch {
                /* A missing model configuration is a normal first launch. */
            }
        })();
        return () => {
            alive.current = false;
            abort.current?.abort();
        };
    }, []);
    const send = async (override?: string, files: ContextFile[] = []) => {
        const input = override ?? draft;
        if (abort.current || !input.trim()) return;
        if (!config.endpoint || !config.model || !config.apiKey) {
            setDraft(input);
            setSettingsOpen(true);
            setError("Configure a model connection to continue.");
            return;
        }
        const controller = new AbortController();
        const generation = turnGeneration.current;
        const isCurrent = () => alive.current && generation === turnGeneration.current;
        let finish!: () => void;
        const finished = new Promise<void>((resolve) => {
            finish = resolve;
        });
        const unregister = registerLocalAgentControl(controller, finished);
        abort.current = controller;
        const history: LocalAgentMessage[] = [...messages, { role: "user", content: input, attachments: files }];
        setMessages(history);
        setDraft("");
        setError("");
        setActivity("Calling model…");
        try {
            const text = await runLocalAgentTurn(config, history, controller.signal, (name) => {
                if (isCurrent()) setActivity(`Running ${name} on this device…`);
            });
            if (isCurrent()) setMessages([...history, { role: "assistant", content: text }]);
            return true;
        } catch (reason) {
            if (isCurrent()) setError(reason instanceof Error ? reason.message : String(reason));
        } finally {
            unregister();
            finish();
            abort.current = undefined;
            if (isCurrent()) setActivity("");
        }
    };
    const lastResume = useRef<string | undefined>(undefined);
    useEffect(() => {
        if (!resumeRequest || lastResume.current === resumeRequest.id) return;
        lastResume.current = resumeRequest.id;
        void send(resumeRequest.text);
    }, [resumeRequest?.id]);
    const save = async () => {
        try {
            const url = new URL(config.endpoint);
            if (url.protocol !== "https:") throw new Error("Use HTTPS");
            if (Capacitor.isNativePlatform()) {
                await SecureStorage.setKeyPrefix("kronterm_");
                await SecureStorage.set(
                    ConfigKey,
                    { ...config },
                    false,
                    false,
                    KeychainAccess.whenUnlockedThisDeviceOnly
                );
            } else sessionStorage.setItem(ConfigKey, JSON.stringify(config));
            setError("");
            setSettingsOpen(false);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : String(reason));
        }
    };
    return (
        <section className={`agent-chat local-agent-shell ${open ? "is-open" : ""}`} aria-hidden={!open} inert={!open}>
            <header className="agent-chat-shell-bar">
                <div className="agent-chat-shell-identity">
                    <AgentAvatar small />
                    <span>
                        <strong>KronOS Agent</strong>
                        <small>This iPhone · Labs</small>
                    </span>
                </div>
                <div className="agent-chat-shell-actions">
                    <button type="button" aria-label="Model settings" onClick={() => setSettingsOpen(!settingsOpen)}>
                        <Settings2 />
                    </button>
                    {onHosts && (
                        <button type="button" aria-label="Connect Mac" onClick={onHosts}>
                            <Server />
                        </button>
                    )}
                    {onWorkspace && (
                        <button type="button" aria-label="Open workspace" onClick={onWorkspace}>
                            <LayoutGrid />
                        </button>
                    )}
                </div>
            </header>
            {settingsOpen && (
                <MobileSettings
                    config={config}
                    onChange={setConfig}
                    onSave={save}
                    error={error}
                    onClose={() => setSettingsOpen(false)}
                    onHosts={onHosts}
                />
            )}
            <div className="agent-chat-mobile-body">
                {conversation.searchPanel}
                <div
                    className="agent-chat-transcript"
                    ref={conversation.transcript}
                    onScroll={conversation.onScroll}
                    role="log"
                    aria-label="Local agent conversation"
                >
                    {!messages.length && !conversation.query && <KronosChatStart onPrompt={setDraft} />}
                    {messages
                        .filter(
                            (message) =>
                                !conversation.query ||
                                message.content.toLowerCase().includes(conversation.query.toLowerCase())
                        )
                        .map((message, i) => (
                            <KronosChatMessage
                                key={i}
                                role={message.role}
                                text={message.content}
                                onReply={(quote) => setDraft(`> ${quote.replaceAll("\n", "\n> ")}\n\n`)}
                            />
                        ))}
                    {onOpenSurface && messages.length > 0 && !conversation.query && (
                        <KronosTaskPreview
                            surfaces={surfaces}
                            lastUsedId={lastUsedSurfaceId}
                            agentSurfaceId={
                                activity.startsWith("Running vm_")
                                    ? surfaces.find((surface) => surface.localLinux && !surface.localWidget)?.id
                                    : undefined
                            }
                            onOpen={onOpenSurface}
                        />
                    )}
                    {conversation.query &&
                        !messages.some((message) =>
                            message.content.toLowerCase().includes(conversation.query.toLowerCase())
                        ) && <p role="status">No matching loaded messages.</p>}
                    {activity && <p role="status">{activity}</p>}
                    {error && (
                        <p role="alert" className="local-error">
                            {error}
                        </p>
                    )}
                </div>
                {conversation.jumpButton}
                {widgetsOpen && (
                    <div className="composer-widget-menu" role="group" aria-label="Open local widget">
                        {(["browser", "terminal", "desktop"] as const).map((widget) => (
                            <button
                                type="button"
                                key={widget}
                                onClick={() => {
                                    setWidgetsOpen(false);
                                    onLaunchWidget?.(widget);
                                }}
                            >
                                {widget}
                            </button>
                        ))}
                    </div>
                )}
                <KronosComposer
                    draft={draft}
                    onDraft={setDraft}
                    onSubmit={(event, files) => {
                        event.preventDefault();
                        return send(undefined, files);
                    }}
                    busy={!!activity}
                    onStop={() => abort.current?.abort()}
                    onWorkspace={onWorkspace}
                    onSettings={() => setSettingsOpen(true)}
                />
            </div>
        </section>
    );
}
