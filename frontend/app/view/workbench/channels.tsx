// React adaptation of Macro WorkspaceChannel/MessageRow and DemoMentionMenu.
// Upstream source and notices: channels-provenance.md.

import { hermesSurfaceController } from "@/app/view/hermes/hermes-surface-controller";
import {
    botMessageContent,
    botSessionId,
    focusBotConversation,
    parseBotSessionId,
} from "@/app/view/hermes/openmausbot-hermes-backend";
import { getApi } from "@/store/global";
import type { AgentBot, AgentBotMessage } from "@/types/agent-bot";
import {
    ArrowUpRight,
    AtSign,
    Bot,
    FileText,
    Hash,
    ListChecks,
    LoaderCircle,
    PanelRight,
    RefreshCw,
    Send,
    Square,
    X,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
    channelMentionAtCaret,
    channelMessageParts,
    channelReferences,
    channelReferenceToken,
    channelThreadKey,
    channelThreads,
    mergeChannelHistory,
    type ChannelDraft,
    type ChannelReference,
    type ChannelSavedReference,
    type ChannelThread,
} from "./channels-model";
import styles from "./channels.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { getWorkRecords, useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps, WorkRecord } from "./workbench-types";

function problem(reason: unknown) {
    return reason instanceof Error ? reason.message : String(reason);
}

function useReferences(scope: string) {
    const tasks = useWorkRecords<WorkRecord>("tasks", scope);
    const projects = useWorkRecords<WorkRecord>("projects", scope);
    const documents = useWorkRecords<WorkRecord>("documents", scope);
    return {
        references: useMemo(
            () =>
                channelReferences([
                    { section: "tasks", records: tasks.records },
                    { section: "projects", records: projects.records },
                    { section: "documents", records: documents.records },
                ]),
            [tasks.records, projects.records, documents.records]
        ),
        error: tasks.error || projects.error || documents.error,
    };
}

function referenceIcon(section: string) {
    return section === "documents" ? (
        <FileText size={14} />
    ) : section === "channels" ? (
        <Hash size={14} />
    ) : (
        <ListChecks size={14} />
    );
}

function ReferencePreview({
    reference,
    close,
    onOpen,
    save,
}: {
    reference: ChannelReference;
    close: () => void;
    onOpen?: WorkbenchSectionProps["onOpen"];
    save?: () => void;
}) {
    return (
        <aside className="channels-native-preview" aria-label="Reference preview">
            <button type="button" aria-label="Close reference preview" onClick={close}>
                <X size={15} />
            </button>
            {referenceIcon(reference.section)}
            <h3>{reference.label}</h3>
            <small>{reference.detail}</small>
            <p>{reference.body.slice(0, 2400) || "Open this record to view its details."}</p>
            <footer>
                {onOpen && (
                    <button type="button" onClick={() => onOpen(reference.section, reference.id)}>
                        Open record <ArrowUpRight size={12} />
                    </button>
                )}
                {save && (
                    <button type="button" onClick={save}>
                        Save reference
                    </button>
                )}
            </footer>
        </aside>
    );
}

function MessageBody({
    text,
    references,
    onReference,
}: {
    text: string;
    references: ChannelReference[];
    onReference: (reference: ChannelReference) => void;
}) {
    return (
        <>
            {channelMessageParts(text).map((part, index) =>
                typeof part === "string" ? (
                    part
                ) : (
                    <button
                        key={index}
                        type="button"
                        className="channels-native-reference"
                        title="Preview reference"
                        onClick={() =>
                            onReference(
                                references.find((item) => item.id === part.id && item.section === part.section) ?? {
                                    ...part,
                                    detail: "Record unavailable in this workspace",
                                    body: "This record may have been removed or belong to another workspace.",
                                }
                            )
                        }
                    >
                        {referenceIcon(part.section)}
                        {part.label}
                    </button>
                )
            )}
        </>
    );
}

function openConversation(thread: ChannelThread, presentation: "hud" | "panel") {
    const id = botSessionId(thread.botId, thread.threadId);
    focusBotConversation(id);
    if (presentation === "panel") hermesSurfaceController.requestOpenPanel(id);
    else hermesSurfaceController.requestOpenHud(id);
}

function getBotApi() {
    const api = getApi();
    if (!api?.agentBotCommand) throw new Error("Bot conversations require the KronOS desktop runtime.");
    return api;
}

export function ChannelsSection({ scope, compact, recordId, onOpen }: WorkbenchSectionProps) {
    const [bots, setBots] = useState<AgentBot[]>([]);
    const [selectedKey, setSelectedKey] = useState("");
    const [search, setSearch] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [loadingBots, setLoadingBots] = useState(true);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [messages, setMessages] = useState<AgentBotMessage[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [busy, setBusy] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [tab, setTab] = useState<"Messages" | "References">("Messages");
    const [preview, setPreview] = useState<ChannelReference>();
    const [mention, setMention] = useState<ReturnType<typeof channelMentionAtCaret>>();
    const [mentionIndex, setMentionIndex] = useState(0);
    const draftStore = useWorkRecords<ChannelDraft>("conversation-drafts", scope);
    const saved = useWorkRecords<ChannelSavedReference>("saved-references", scope);
    const { references: recordReferences, error: referenceError } = useReferences(scope);
    const threads = useMemo(() => channelThreads(bots), [bots]);
    const references = useMemo(
        () => [
            ...recordReferences,
            ...threads.map((thread) => ({
                id: botSessionId(thread.botId, thread.threadId),
                label: thread.title,
                section: "channels" as const,
                detail: thread.botName,
                body: "Existing bot conversation. Open it to view its current messages.",
            })),
        ],
        [recordReferences, threads]
    );
    const selected = threads.find((thread) => channelThreadKey(thread) === selectedKey);
    useWorkbenchRecordState(selected ? botSessionId(selected.botId, selected.threadId) : undefined, sending);
    const selectionRef = useRef("");
    selectionRef.current = `${scope}:${selectedKey}`;
    const draft = draftStore.records.find((item) => item.id === selectedKey)?.text ?? "";
    const editor = useRef<HTMLTextAreaElement>(null);
    const loadLatest = useRef<() => Promise<void>>(async () => {});
    const sendPending = useRef(false);
    const menuId = useId();
    const mentionOptions = mention
        ? references
              .filter((item) => item.label.toLocaleLowerCase().includes(mention.query.trim().toLocaleLowerCase()))
              .slice(0, 12)
        : [];

    useEffect(() => {
        let active = true;
        setLoadingBots(true);
        setError("");
        Promise.resolve()
            .then(() => getBotApi().agentBotCommand({ action: "list" }))
            .then(
                (result) => {
                    if (!active) return;
                    const available = result.bots ?? [];
                    setBots(available);
                    setSelectedKey((previous) =>
                        channelThreads(available).some((thread) => channelThreadKey(thread) === previous)
                            ? previous
                            : channelThreads(available)[0]
                              ? channelThreadKey(channelThreads(available)[0])
                              : ""
                    );
                },
                (reason) => {
                    if (active) setError(`Could not load bot conversations: ${problem(reason)}`);
                }
            )
            .finally(() => {
                if (active) setLoadingBots(false);
            });
        return () => {
            active = false;
        };
    }, [attempt, scope]);

    useEffect(() => {
        const identity = parseBotSessionId(recordId);
        if (identity) setSelectedKey(channelThreadKey(identity));
    }, [recordId]);

    useEffect(() => {
        let active = true;
        let timer: ReturnType<typeof setTimeout>;
        setMessages([]);
        setPreview(undefined);
        setMention(undefined);
        setBusy(false);
        setHasMore(false);
        if (!selected) {
            loadLatest.current = async () => {};
            return;
        }
        setLoadingHistory(true);
        let firstLoad = true;
        const refresh = async () => {
            try {
                const result = await getBotApi().agentBotCommand({
                    action: "history",
                    botId: selected.botId,
                    threadId: selected.threadId,
                });
                if (!active) return;
                setMessages((previous) => mergeChannelHistory(previous, result.messages ?? []));
                if (firstLoad) setHasMore(!!result.hasMore);
                firstLoad = false;
                setBusy(!!result.busy);
                setError((previous) => (previous.startsWith("Could not load conversation:") ? "" : previous));
            } catch (reason) {
                if (active) setError(`Could not load conversation: ${problem(reason)}`);
            } finally {
                if (active) setLoadingHistory(false);
            }
        };
        loadLatest.current = refresh;
        const poll = async () => {
            await refresh();
            if (active) timer = setTimeout(poll, 4000);
        };
        void poll();
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [selected?.botId, selected?.threadId, attempt, scope]);

    const updateDraft = (text: string) => {
        try {
            draftStore.upsert({ id: selectedKey, text });
        } catch (reason) {
            setError(problem(reason));
        }
    };
    const insertMention = (reference: ChannelReference) => {
        const position = mention;
        if (!position) return;
        const token = `${channelReferenceToken(reference)} `;
        updateDraft(draft.slice(0, position.start) + token + draft.slice(position.end));
        setMention(undefined);
        queueMicrotask(() => {
            editor.current?.focus();
            editor.current?.setSelectionRange(position.start + token.length, position.start + token.length);
        });
    };
    const send = async () => {
        if (!selected || !draft.trim() || sendPending.current || busy) return;
        sendPending.current = true;
        setSending(true);
        setError("");
        const text = draft;
        const key = selectedKey;
        const previous = getWorkRecords<ChannelDraft>("conversation-drafts", scope).find((item) => item.id === key);
        const sendId =
            previous?.pendingText === text && previous.pendingSendId ? previous.pendingSendId : crypto.randomUUID();
        try {
            draftStore.upsert({ id: key, text, pendingSendId: sendId, pendingText: text });
            await getBotApi().agentBotCommand({
                action: "send",
                botId: selected.botId,
                threadId: selected.threadId,
                text,
                sendId,
            });
            const currentDraft = getWorkRecords<ChannelDraft>("conversation-drafts", scope).find(
                (item) => item.id === key
            );
            draftStore.upsert({
                id: key,
                ...(currentDraft?.text === text ? { text: "" } : {}),
                pendingSendId: "",
                pendingText: "",
            });
            await loadLatest.current();
        } catch (reason) {
            setError(`Message was not confirmed: ${problem(reason)}. Your draft is retained.`);
        } finally {
            sendPending.current = false;
            setSending(false);
        }
    };
    const previewReference = (reference: ChannelReference) => {
        setPreview(reference);
        setMention(undefined);
    };
    const saveReference = () => {
        if (!preview) return;
        try {
            saved.upsert({
                id: `${preview.section}:${preview.id}`,
                section: preview.section,
                recordId: preview.id,
                label: preview.label,
            });
        } catch (reason) {
            setError(problem(reason));
        }
    };
    const messageReferences = messages
        .flatMap((message) =>
            channelMessageParts(botMessageContent(message)).filter(
                (part): part is Exclude<ReturnType<typeof channelMessageParts>[number], string> =>
                    typeof part !== "string"
            )
        )
        .filter(
            (item, index, all) =>
                all.findIndex((other) => item.id === other.id && item.section === other.section) === index
        );

    return (
        <div className="channels-native" data-compact={!!compact}>
            <style>{styles}</style>
            <header className="channels-native-toolbar">
                <Hash size={16} />
                <strong>{selected?.title || "Bot conversations"}</strong>
                <input
                    aria-label="Search conversations"
                    placeholder="Search conversations"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <button
                    type="button"
                    aria-label="Refresh conversations"
                    onClick={() => setAttempt((value) => value + 1)}
                >
                    <RefreshCw size={14} />
                </button>
            </header>
            {(error || draftStore.error || referenceError || saved.error) && (
                <p role="alert" className="channels-native-error">
                    {error || draftStore.error || referenceError || saved.error}
                </p>
            )}
            <div className="channels-native-body">
                <nav className="channels-native-rail" aria-label="Bot channels">
                    {loadingBots && (
                        <p className="channels-native-status" role="status">
                            Loading bots…
                        </p>
                    )}
                    {bots.map((bot) => (
                        <div key={bot.id}>
                            <h3>{bot.name}</h3>
                            {threads
                                .filter(
                                    (thread) =>
                                        thread.botId === bot.id &&
                                        thread.title.toLocaleLowerCase().includes(search.toLocaleLowerCase())
                                )
                                .map((thread) => (
                                    <button
                                        type="button"
                                        key={thread.threadId}
                                        aria-pressed={selectedKey === channelThreadKey(thread)}
                                        onClick={() => setSelectedKey(channelThreadKey(thread))}
                                    >
                                        <Hash size={13} />
                                        <span>{thread.title}</span>
                                        {thread.busy && <i className="channels-native-unread" aria-label="Working" />}
                                    </button>
                                ))}
                        </div>
                    ))}
                </nav>
                <div className="channels-native-conversation">
                    {!selected ? (
                        <div className="channels-native-empty">
                            <Bot size={26} />
                            <h3>{loadingBots ? "Loading conversations" : "No bot conversations"}</h3>
                            <p>
                                Configured bots and their existing threads appear here. Conversations keep their
                                original bot identity and runtime.
                            </p>
                            <button type="button" onClick={() => hermesSurfaceController.requestOpenHud()}>
                                Open KronOS Agent
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="channels-native-tabs" role="tablist" aria-label="Conversation view">
                                {(["Messages", "References"] as const).map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="tab"
                                        aria-selected={tab === value}
                                        onClick={() => setTab(value)}
                                    >
                                        {value}
                                    </button>
                                ))}
                                <div className="channels-native-handoff">
                                    <button
                                        type="button"
                                        title="Open this conversation in the Agent HUD"
                                        onClick={() => openConversation(selected, "hud")}
                                    >
                                        <ArrowUpRight size={12} />
                                        Agent
                                    </button>
                                    <button
                                        type="button"
                                        title="Open the same conversation in the Agent side panel"
                                        onClick={() => openConversation(selected, "panel")}
                                    >
                                        <PanelRight size={12} />
                                        Panel
                                    </button>
                                </div>
                            </div>
                            {tab === "References" ? (
                                <div className="channels-native-reference-list">
                                    {messageReferences.length ? (
                                        messageReferences.map((reference) => (
                                            <button
                                                type="button"
                                                key={`${reference.section}:${reference.id}`}
                                                onClick={() =>
                                                    previewReference(
                                                        references.find(
                                                            (item) =>
                                                                item.id === reference.id &&
                                                                item.section === reference.section
                                                        ) ?? {
                                                            ...reference,
                                                            detail: "Unavailable",
                                                            body: "This record is not available in the current workspace.",
                                                        }
                                                    )
                                                }
                                            >
                                                {referenceIcon(reference.section)}
                                                {reference.label}
                                                <small>{reference.section}</small>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="channels-native-empty">
                                            <h3>No linked records</h3>
                                            <p>Type @ in a message to link a workspace task, project or document.</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <div
                                        className="channels-native-log"
                                        role="log"
                                        aria-live="polite"
                                        aria-label={`Conversation ${selected.title}`}
                                        tabIndex={0}
                                    >
                                        {hasMore && (
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    const identity = `${scope}:${selectedKey}`;
                                                    try {
                                                        const result = await getBotApi().agentBotCommand({
                                                            action: "history",
                                                            botId: selected.botId,
                                                            threadId: selected.threadId,
                                                            before: messages[0]?.id,
                                                        });
                                                        if (selectionRef.current !== identity) return;
                                                        setMessages((previous) =>
                                                            mergeChannelHistory(result.messages ?? [], previous)
                                                        );
                                                        setHasMore(!!result.hasMore);
                                                    } catch (reason) {
                                                        if (selectionRef.current === identity)
                                                            setError(problem(reason));
                                                    }
                                                }}
                                            >
                                                Load older messages
                                            </button>
                                        )}
                                        {loadingHistory && (
                                            <p role="status" className="channels-native-status">
                                                Loading history…
                                            </p>
                                        )}
                                        {!loadingHistory && !messages.length && (
                                            <div className="channels-native-empty">
                                                <h3>No messages yet</h3>
                                                <p>
                                                    Messages sent here go to {selected.botName} through its existing
                                                    runtime.
                                                </p>
                                            </div>
                                        )}
                                        {messages.map((message, index) => (
                                            <div key={message.id}>
                                                {(!index ||
                                                    new Date(message.at).toDateString() !==
                                                        new Date(messages[index - 1].at).toDateString()) && (
                                                    <div className="channels-native-date">
                                                        <span>{new Date(message.at).toLocaleDateString()}</span>
                                                    </div>
                                                )}
                                                <article className="channels-native-message">
                                                    <span className="channels-native-avatar" aria-hidden="true">
                                                        {message.role === "bot" ? <Bot size={16} /> : "Y"}
                                                    </span>
                                                    <div>
                                                        <div className="channels-native-meta">
                                                            <strong>
                                                                {message.role === "bot" ? selected.botName : "You"}
                                                            </strong>
                                                            {message.role === "bot" && (
                                                                <span className="channels-native-agent">Agent</span>
                                                            )}
                                                            <time dateTime={new Date(message.at).toISOString()}>
                                                                {new Date(message.at).toLocaleTimeString([], {
                                                                    hour: "2-digit",
                                                                    minute: "2-digit",
                                                                })}
                                                            </time>
                                                        </div>
                                                        <p>
                                                            <MessageBody
                                                                text={botMessageContent(message)}
                                                                references={references}
                                                                onReference={previewReference}
                                                            />
                                                        </p>
                                                    </div>
                                                    <div
                                                        className="channels-native-actions"
                                                        role="toolbar"
                                                        aria-label="Message actions"
                                                    >
                                                        <button
                                                            type="button"
                                                            aria-label="Open conversation in Agent"
                                                            onClick={() => openConversation(selected, "hud")}
                                                        >
                                                            <ArrowUpRight size={14} />
                                                        </button>
                                                    </div>
                                                </article>
                                            </div>
                                        ))}
                                    </div>
                                    {busy && (
                                        <p className="channels-native-status" role="status">
                                            {selected.botName} is working.
                                        </p>
                                    )}
                                    <form
                                        className="channels-native-composer"
                                        onSubmit={(event) => {
                                            event.preventDefault();
                                            void send();
                                        }}
                                    >
                                        {mention && (
                                            <div
                                                className="channels-native-mention-menu"
                                                id={menuId}
                                                role="listbox"
                                                aria-label="Mention a workspace record"
                                            >
                                                <h4>Documents, projects & tasks</h4>
                                                {mentionOptions.length ? (
                                                    mentionOptions.map((reference, index) => (
                                                        <button
                                                            type="button"
                                                            role="option"
                                                            id={`${menuId}-${index}`}
                                                            aria-selected={mentionIndex === index}
                                                            key={`${reference.section}:${reference.id}`}
                                                            onMouseDown={(event) => event.preventDefault()}
                                                            onClick={() => insertMention(reference)}
                                                        >
                                                            {referenceIcon(reference.section)}
                                                            <span>{reference.label}</span>
                                                            <small>{reference.detail}</small>
                                                        </button>
                                                    ))
                                                ) : (
                                                    <p className="channels-native-status">
                                                        No matching workspace records.
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                        <textarea
                                            ref={editor}
                                            aria-label={`Message ${selected.botName}`}
                                            placeholder="Send a message. Type @ to mention a record."
                                            value={draft}
                                            aria-controls={mention ? menuId : undefined}
                                            aria-activedescendant={
                                                mentionOptions[mentionIndex] ? `${menuId}-${mentionIndex}` : undefined
                                            }
                                            onChange={(event) => {
                                                updateDraft(event.target.value);
                                                setMention(
                                                    channelMentionAtCaret(
                                                        event.target.value,
                                                        event.target.selectionStart
                                                    )
                                                );
                                                setMentionIndex(0);
                                            }}
                                            onKeyDown={(event) => {
                                                if (event.key === "Escape") {
                                                    setMention(undefined);
                                                    event.stopPropagation();
                                                }
                                                if (
                                                    mentionOptions.length &&
                                                    ["ArrowUp", "ArrowDown"].includes(event.key)
                                                ) {
                                                    event.preventDefault();
                                                    setMentionIndex(
                                                        (value) =>
                                                            (value +
                                                                (event.key === "ArrowDown"
                                                                    ? 1
                                                                    : mentionOptions.length - 1)) %
                                                            mentionOptions.length
                                                    );
                                                }
                                                if (event.key === "Enter" && mentionOptions[mentionIndex] && mention) {
                                                    event.preventDefault();
                                                    insertMention(mentionOptions[mentionIndex]);
                                                } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                                                    event.preventDefault();
                                                    void send();
                                                }
                                            }}
                                        />
                                        <div className="channels-native-composer-footer">
                                            <span>Draft saved locally · ⌘/Ctrl Enter to send</span>
                                            {busy ? (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            await getBotApi().agentBotCommand({
                                                                action: "interrupt",
                                                                botId: selected.botId,
                                                                threadId: selected.threadId,
                                                            });
                                                            await loadLatest.current();
                                                        } catch (reason) {
                                                            setError(problem(reason));
                                                        }
                                                    }}
                                                >
                                                    <Square size={12} />
                                                    Stop
                                                </button>
                                            ) : (
                                                <button type="submit" disabled={!draft.trim() || sending}>
                                                    {sending ? <LoaderCircle size={13} /> : <Send size={13} />}Send to
                                                    bot
                                                </button>
                                            )}
                                        </div>
                                    </form>
                                </>
                            )}
                        </>
                    )}
                </div>
                {preview && (
                    <ReferencePreview
                        reference={preview}
                        close={() => setPreview(undefined)}
                        onOpen={onOpen}
                        save={saveReference}
                    />
                )}
            </div>
        </div>
    );
}

export function MentionsSection({ scope, onOpen, compact }: WorkbenchSectionProps) {
    const { references, error } = useReferences(scope);
    const saved = useWorkRecords<ChannelSavedReference>("saved-references", scope);
    const [query, setQuery] = useState("");
    const [tab, setTab] = useState<"Workspace" | "Saved">("Workspace");
    const [preview, setPreview] = useState<ChannelReference>();
    const [failure, setFailure] = useState("");
    const records = references.filter(
        (reference) =>
            reference.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
            (tab === "Workspace" ||
                saved.records.some((item) => item.recordId === reference.id && item.section === reference.section))
    );
    return (
        <div className="channels-native" data-compact={!!compact}>
            <style>{styles}</style>
            <header className="channels-native-toolbar">
                <AtSign size={16} />
                <strong>Mentions & references</strong>
                <input
                    aria-label="Search referenceable records"
                    placeholder="Search records"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
            </header>
            {(error || saved.error || failure) && (
                <p role="alert" className="channels-native-error">
                    {error || saved.error || failure}
                </p>
            )}
            <div className="channels-native-tabs" role="tablist" aria-label="Reference collection">
                {(["Workspace", "Saved"] as const).map((value) => (
                    <button
                        type="button"
                        key={value}
                        role="tab"
                        aria-selected={tab === value}
                        onClick={() => setTab(value)}
                    >
                        {value}
                    </button>
                ))}
            </div>
            <div className="channels-native-body">
                <div className="channels-native-reference-list">
                    {records.map((reference) => (
                        <button
                            type="button"
                            key={`${reference.section}:${reference.id}`}
                            onClick={() => setPreview(reference)}
                        >
                            {referenceIcon(reference.section)}
                            <span>{reference.label}</span>
                            <small>{reference.detail}</small>
                        </button>
                    ))}
                    {!records.length && (
                        <div className="channels-native-empty">
                            <h3>
                                {query
                                    ? "No matching records"
                                    : tab === "Saved"
                                      ? "No saved references"
                                      : "No referenceable records yet"}
                            </h3>
                            <p>
                                Create a task, project or document to mention it in a conversation. This view contains
                                workspace references, not a simulated notification feed.
                            </p>
                        </div>
                    )}
                </div>
                {preview && (
                    <ReferencePreview
                        reference={preview}
                        close={() => setPreview(undefined)}
                        onOpen={onOpen}
                        save={() => {
                            try {
                                saved.upsert({
                                    id: `${preview.section}:${preview.id}`,
                                    section: preview.section,
                                    recordId: preview.id,
                                    label: preview.label,
                                });
                            } catch (reason) {
                                setFailure(problem(reason));
                            }
                        }}
                    />
                )}
            </div>
        </div>
    );
}
