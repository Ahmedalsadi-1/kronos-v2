// Adapted from Macro WorkspaceEmail / EmailRows at 5cff5f5; see mail-provenance.md.

import type { GoogleWorkspaceStatus } from "@/types/google-workspace";
import { deliverWorkspaceNotification } from "@hermes/lib/workspace-notifications";
import {
    Archive,
    ArrowLeft,
    ChevronDown,
    Download,
    Inbox,
    Mail,
    MailOpen,
    Paperclip,
    PenSquare,
    Search,
    Star,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GoogleConnection, googleWorkspace } from "./google-workspace";
import { googleMailLabels, googleMailQuery, googleMailRecord } from "./mail-google";
import { exportEml, filterMail, parseEml, parseMailArchive, type MailFolder, type MailMessage } from "./mail-model";
import { MailArrivalTracker } from "./mail-notification-model";
import { mailDraftAccountMatches, makePreferredMailDraft, useMailPreferences } from "./mail-preferences";
import styles from "./mail.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps, WorkRecord } from "./workbench-types";

const Folders: { id: MailFolder; label: string; icon: typeof Inbox }[] = [
    { id: "inbox", label: "Inbox", icon: Inbox },
    { id: "drafts", label: "Drafts", icon: PenSquare },
    { id: "sent", label: "Sent", icon: Mail },
    { id: "archive", label: "Archive", icon: Archive },
    { id: "trash", label: "Trash", icon: Trash2 },
];

function downloadMail(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function shortDate(date: string): string {
    const parsed = new Date(date);
    return Number.isFinite(parsed.valueOf())
        ? parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" })
        : "";
}

export function MailSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const preferences = useMailPreferences();
    const { records: localRecords, upsert, error } = useWorkRecords<MailMessage>("mail", scope);
    const viewStore = useWorkRecords<WorkRecord & { source: "local" | "gmail"; folder: MailFolder }>(
        "mail-view",
        scope
    );
    const savedView = viewStore.records.find((record) => record.id === "view");
    const [account, setAccount] = useState<GoogleWorkspaceStatus>({ configured: false, connected: false });
    const [source, setSourceState] = useState<"local" | "gmail">(savedView?.source === "gmail" ? "gmail" : "local");
    const [remoteMessages, setRemoteMessages] = useState<MailMessage[]>([]);
    const [nextPage, setNextPage] = useState<string>();
    const [loadingGoogle, setLoadingGoogle] = useState(false);
    const [sending, setSending] = useState(false);
    const googleGeneration = useRef(0);
    const sendBusy = useRef(false);
    const arrivals = useRef(new MailArrivalTracker());
    const previousMailbox = useRef({ source, email: account.email });
    const records =
        source === "gmail"
            ? [...remoteMessages, ...localRecords.filter((message) => message.folder === "drafts")]
            : localRecords;
    const [folder, setFolderState] = useState<MailFolder>(savedView?.folder || "inbox");
    const [query, setQuery] = useState("");
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [selectedId, setSelectedId] = useState<string>(recordId);
    const [notice, setNotice] = useState("");
    const [importError, setImportError] = useState("");
    const [importing, setImporting] = useState(false);
    const [savingError, setSavingError] = useState("");
    const [showDetails, setShowDetails] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);
    const searchInput = useRef<HTMLInputElement>(null);
    const selected = records.find((record) => record.id === selectedId);
    const messages = filterMail(records, folder, query, unreadOnly);
    const draft = selected?.folder === "drafts" ? selected : undefined;
    const draftAccountMatches = !draft || mailDraftAccountMatches(draft, account.email);
    useWorkbenchRecordState(selectedId, sending);
    const setSource = (next: "local" | "gmail") => {
        setSourceState(next);
        try {
            viewStore.upsert({ id: "view", source: next, folder });
        } catch (cause) {
            setSavingError(String(cause));
        }
    };
    const setFolder = (next: MailFolder) => {
        setFolderState(next);
        try {
            viewStore.upsert({ id: "view", source, folder: next });
        } catch (cause) {
            setSavingError(String(cause));
        }
    };
    useEffect(() => {
        setSourceState(savedView?.source === "gmail" ? "gmail" : "local");
        setFolderState(Folders.some((item) => item.id === savedView?.folder) ? savedView.folder : "inbox");
    }, [scope, savedView?.source, savedView?.folder]);

    const loadGoogle = async (pageToken?: string) => {
        if (!account.connected) return;
        const revision = ++googleGeneration.current;
        setLoadingGoogle(true);
        setSavingError("");
        try {
            const result = await googleWorkspace({
                action: "mail.list",
                expectedEmail: account.email,
                query: googleMailQuery(folder, query),
                pageToken,
            });
            if (revision !== googleGeneration.current) return;
            const received = result.messages.map((message) => googleMailRecord(message, account.email || ""));
            if (!pageToken && folder === "inbox" && !query.trim() && account.email) {
                for (const message of arrivals.current.arrivals(`${scope}:${account.email}`, received)) {
                    void deliverWorkspaceNotification({
                        kind: "mail",
                        id: message.id,
                        title: "New mail",
                        body: `${message.from}: ${message.subject}`,
                        ...(onOpen ? { onOpen: () => onOpen("mail", message.id) } : {}),
                    }).catch(() => {});
                }
            }
            setRemoteMessages((previous) =>
                pageToken
                    ? [...new Map([...previous, ...received].map((message) => [message.id, message])).values()]
                    : received
            );
            setNextPage(result.nextPageToken);
        } catch (cause) {
            if (revision === googleGeneration.current)
                setSavingError(cause instanceof Error ? cause.message : "Could not load Gmail.");
        } finally {
            if (revision === googleGeneration.current) setLoadingGoogle(false);
        }
    };
    useEffect(() => {
        googleGeneration.current++;
        setRemoteMessages([]);
        setNextPage(undefined);
        if (source === "gmail" && account.connected && folder !== "drafts") void loadGoogle();
        else setLoadingGoogle(false);
        return () => {
            googleGeneration.current++;
        };
    }, [source, account.connected, account.email, folder, scope]);
    useEffect(() => {
        if (
            previousMailbox.current.source !== source ||
            (source === "gmail" && previousMailbox.current.email && previousMailbox.current.email !== account.email)
        )
            setSelectedId(undefined);
        previousMailbox.current = { source, email: account.email };
    }, [source, account.email]);

    useEffect(() => {
        setSelectedId(recordId);
        setNotice("");
        setImportError("");
        setSavingError("");
    }, [scope, recordId]);

    const save = (record: Partial<MailMessage> & { id?: string }): MailMessage | undefined => {
        try {
            const result = upsert(record);
            setSavingError("");
            return result;
        } catch (cause) {
            setSavingError(cause instanceof Error ? cause.message : "Could not save mail. Your change was not saved.");
            return undefined;
        }
    };
    const compose = (reply?: MailMessage) => {
        const created = save({
            ...makePreferredMailDraft(preferences, reply),
            ...(source === "gmail"
                ? { from: account.email || "", googleAccount: account.email, googleThreadId: reply?.googleThreadId }
                : {}),
        });
        if (!created) return;
        setFolder("drafts");
        setSelectedId(created.id);
        setNotice("");
        setShowDetails(false);
    };
    const patchMessage = async (message: MailMessage, patch: Partial<MailMessage>) => {
        if (!message.googleId) return Boolean(save({ ...message, ...patch }));
        try {
            const updated = await googleWorkspace({
                action: "mail.modify",
                expectedEmail: message.googleAccount || account.email,
                id: message.googleId,
                ...googleMailLabels(message, patch),
            });
            setRemoteMessages((previous) =>
                previous.map((item) =>
                    item.id === message.id
                        ? googleMailRecord(updated, message.googleAccount || account.email || "")
                        : item
                )
            );
            return true;
        } catch (cause) {
            setSavingError(cause instanceof Error ? cause.message : "Could not update Gmail.");
            return false;
        }
    };
    const move = async (message: MailMessage, target: MailFolder) => {
        if (await patchMessage(message, { folder: target })) {
            setSelectedId(undefined);
            setNotice(`Moved to ${Folders.find((entry) => entry.id === target)?.label.toLowerCase()}.`);
        }
    };
    const open = async (message: MailMessage) => {
        if (message.unread && !(await patchMessage(message, { unread: false }))) return;
        setSelectedId(message.id);
        setNotice("");
    };
    const send = async () => {
        if (!draft || sendBusy.current || !account.connected || source !== "gmail") return;
        if (!mailDraftAccountMatches(draft, account.email)) {
            setSavingError(`This draft belongs to ${draft.googleAccount}. Reconnect that account to send it.`);
            return;
        }
        const sendingAccount = draft.googleAccount || account.email;
        if (draft.deliveryState === "sending" || draft.deliveryState === "uncertain") {
            setSavingError("Delivery was not confirmed. Check Gmail Sent before creating another message.");
            return;
        }
        if (!draft.to.trim()) {
            setSavingError("Enter a recipient.");
            return;
        }
        sendBusy.current = true;
        setSending(true);
        setSavingError("");
        const requestId = draft.sendRequestId || crypto.randomUUID();
        if (!save({ ...draft, googleAccount: sendingAccount, sendRequestId: requestId, deliveryState: "sending" })) {
            sendBusy.current = false;
            setSending(false);
            return;
        }
        try {
            await googleWorkspace({
                action: "mail.send",
                expectedEmail: sendingAccount,
                requestId,
                to: draft.to,
                cc: draft.cc,
                subject: draft.subject,
                body: draft.body,
                replyToMessageId: draft.inReplyTo,
                threadId: draft.googleThreadId,
            });
            save({
                ...draft,
                from: sendingAccount || draft.from,
                googleAccount: sendingAccount,
                folder: "sent",
                deliveryState: "sent",
                sendRequestId: requestId,
            });
            setSelectedId(undefined);
            setFolder("sent");
            setNotice("Sent through Gmail.");
        } catch (cause) {
            save({ ...draft, googleAccount: sendingAccount, sendRequestId: requestId, deliveryState: "uncertain" });
            setSavingError(
                `${cause instanceof Error ? cause.message : "Sending failed."} Delivery is not confirmed. Check Gmail Sent before retrying.`
            );
        } finally {
            sendBusy.current = false;
            setSending(false);
        }
    };
    const importFiles = async (files: FileList) => {
        setImportError("");
        setNotice("");
        setImporting(true);
        try {
            const imported = [];
            for (const file of Array.from(files)) {
                if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} exceeds the 5 MB limit.`);
                const text = await file.text();
                const parsed = file.name.toLowerCase().endsWith(".json") ? parseMailArchive(text) : [parseEml(text)];
                imported.push(...parsed);
            }
            let count = 0;
            const knownIds = new Set(records.map((record) => record.messageId).filter(Boolean));
            let duplicates = 0;
            for (const message of imported) {
                if (message.messageId && knownIds.has(message.messageId)) {
                    duplicates++;
                    continue;
                }
                upsert(message);
                if (message.messageId) knownIds.add(message.messageId);
                count++;
            }
            setNotice(
                `Imported ${count} message${count === 1 ? "" : "s"}${duplicates ? `; skipped ${duplicates} duplicate${duplicates === 1 ? "" : "s"}` : ""}.`
            );
        } catch (cause) {
            setImportError(cause instanceof Error ? cause.message : "Could not import this file.");
        } finally {
            setImporting(false);
            if (fileInput.current) fileInput.current.value = "";
        }
    };

    return (
        <section
            className="kronos-workbench-mail"
            data-compact={compact || undefined}
            data-row-style={preferences.rowStyle}
            aria-label="Mail workspace"
            onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
                    event.preventDefault();
                    searchInput.current?.focus();
                }
                if (event.key === "Escape" && selectedId) setSelectedId(undefined);
            }}
        >
            <style>{styles}</style>
            <header className="kw-mail-topbar">
                {selected && (
                    <button
                        type="button"
                        className="kw-mail-icon"
                        aria-label="Back to mail list"
                        onClick={() => setSelectedId(undefined)}
                    >
                        <ArrowLeft size={16} />
                    </button>
                )}
                <div className="kw-mail-actions">
                    {compact && onOpen && (
                        <button type="button" onClick={() => onOpen("mail", selectedId)}>
                            Expand
                        </button>
                    )}
                    <button type="button" onClick={() => fileInput.current?.click()} disabled={importing}>
                        <Upload size={14} />
                        {importing ? "Importing…" : "Import"}
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            downloadMail(
                                "kronos-mail.json",
                                JSON.stringify({ version: 1, messages: records }, null, 2),
                                "application/json"
                            )
                        }
                        disabled={!records.length}
                    >
                        <Download size={14} />
                        Export
                    </button>
                    <button type="button" className="kw-mail-compose" onClick={() => compose()}>
                        <PenSquare size={14} />
                        Compose
                    </button>
                    <input
                        ref={fileInput}
                        type="file"
                        accept=".eml,.json,message/rfc822,application/json"
                        multiple
                        hidden
                        aria-label="Import mail files"
                        onChange={(event) => {
                            if (event.target.files?.length) void importFiles(event.target.files);
                        }}
                    />
                </div>
            </header>
            <div className="kw-mail-provider">
                <GoogleConnection compact onChange={setAccount} />
                <label>
                    Mailbox{" "}
                    <select
                        aria-label="Mail source"
                        value={source}
                        onChange={(event) => setSource(event.target.value as "local" | "gmail")}
                    >
                        <option value="local">Local archive</option>
                        <option value="gmail" disabled={!account.connected}>
                            Gmail
                        </option>
                    </select>
                </label>
                {source === "gmail" && (
                    <button type="button" disabled={loadingGoogle} onClick={() => void loadGoogle()}>
                        {loadingGoogle ? "Syncing…" : "Sync Gmail"}
                    </button>
                )}
            </div>
            {(error || savingError || importError) && (
                <p className="kw-mail-error" role="alert">
                    {error || savingError || importError}
                </p>
            )}
            {notice && (
                <p className="kw-mail-notice" role="status">
                    {notice}
                    <button
                        type="button"
                        className="kw-mail-icon"
                        aria-label="Dismiss mail notice"
                        onClick={() => setNotice("")}
                    >
                        <X size={13} />
                    </button>
                </p>
            )}
            <div className="kw-mail-layout">
                <nav className="kw-mail-navigation" aria-label="Mail folders">
                    {Folders.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-label={label}
                            aria-current={folder === id ? "page" : undefined}
                            onClick={() => {
                                setFolder(id);
                                setSelectedId(undefined);
                            }}
                        >
                            <Icon size={15} />
                            <span>{label}</span>
                            <span className="kw-mail-count">
                                {records.filter((record) => record.folder === id).length || ""}
                            </span>
                        </button>
                    ))}
                    <p>
                        {source === "gmail"
                            ? "Gmail messages sync from your connected account. Compose drafts stay on this device until you send them."
                            : "Import .eml messages or a KronOS mail archive. Drafts stay on this device. Choose Gmail to sync and send."}
                    </p>
                </nav>
                <main className="kw-mail-main">
                    {!selected ? (
                        <>
                            <div className="kw-mail-searchbar">
                                <label className="kw-mail-search">
                                    <Search size={15} />
                                    <input
                                        ref={searchInput}
                                        type="search"
                                        aria-label="Search mail"
                                        placeholder="Search email"
                                        value={query}
                                        onChange={(event) => setQuery(event.target.value)}
                                    />
                                    <kbd>⌘ F</kbd>
                                </label>
                                <button
                                    type="button"
                                    className="kw-mail-filter"
                                    aria-pressed={unreadOnly}
                                    onClick={() => setUnreadOnly(!unreadOnly)}
                                >
                                    Unread only
                                    <ChevronDown size={13} />
                                </button>
                            </div>
                            <div className="kw-mail-rows" aria-label="Email messages">
                                {messages.map((message) => (
                                    <button
                                        key={message.id}
                                        type="button"
                                        className="kw-mail-row"
                                        data-unread={message.unread || undefined}
                                        aria-label={`Read ${message.subject || "(No subject)"}`}
                                        onClick={() => open(message)}
                                    >
                                        <span className="kw-mail-indicator">{message.unread && <span />}</span>
                                        {message.unread ? (
                                            <Mail className="kw-mail-glyph" size={16} />
                                        ) : (
                                            <MailOpen className="kw-mail-glyph" size={16} />
                                        )}
                                        <span className="kw-mail-sender">{message.from || "Draft"}</span>
                                        <span className="kw-mail-subject">{message.subject || "(No subject)"}</span>
                                        {preferences.rowStyle === "classic" && (
                                            <span className="kw-mail-snippet">{message.body.replace(/\s+/g, " ")}</span>
                                        )}
                                        {message.starred && (
                                            <Star className="kw-mail-star" size={12} fill="currentColor" />
                                        )}
                                        {!!message.attachments?.length && (
                                            <Paperclip
                                                size={12}
                                                aria-label={`${message.attachments.length} attachments`}
                                            />
                                        )}
                                        <time dateTime={message.date}>{shortDate(message.date)}</time>
                                    </button>
                                ))}
                                {!messages.length && (
                                    <div className="kw-mail-empty">
                                        <Inbox size={28} />
                                        <h3>
                                            {loadingGoogle
                                                ? "Loading Gmail…"
                                                : records.some((record) => record.folder === folder)
                                                  ? "No matching messages"
                                                  : folder === "drafts"
                                                    ? "No drafts"
                                                    : "No messages here"}
                                        </h3>
                                        <p>
                                            {query || unreadOnly
                                                ? "Try changing your search or unread filter."
                                                : "Import mail from a plain-text .eml file, or compose a draft."}
                                        </p>
                                        <button type="button" onClick={() => fileInput.current?.click()}>
                                            Import mail
                                        </button>
                                    </div>
                                )}
                            </div>
                            {source === "gmail" && nextPage && (
                                <button
                                    type="button"
                                    disabled={loadingGoogle}
                                    onClick={() => void loadGoogle(nextPage)}
                                >
                                    Load more messages
                                </button>
                            )}
                        </>
                    ) : draft ? (
                        <div className="kw-mail-draft">
                            <div className="kw-mail-draft-top">
                                <h2>New email</h2>
                                <span>{draft.googleId ? "Gmail draft" : "Saved locally"}</span>
                            </div>
                            {(
                                [
                                    ["from", "From"],
                                    ["to", "To"],
                                    ["cc", "Cc"],
                                    ["subject", "Subject"],
                                ] as const
                            ).map(([field, label]) => (
                                <label key={field}>
                                    <span>{label}</span>
                                    <input
                                        aria-label={`Draft ${label.toLowerCase()}`}
                                        value={
                                            field === "from" && source === "gmail"
                                                ? draft.googleAccount || account.email || draft.from
                                                : draft[field]
                                        }
                                        readOnly={Boolean(draft.googleId) || (field === "from" && source === "gmail")}
                                        disabled={sending}
                                        onChange={(event) => save({ ...draft, [field]: event.target.value })}
                                    />
                                </label>
                            ))}
                            <textarea
                                aria-label="Draft message"
                                placeholder="Write your message…"
                                value={draft.body}
                                readOnly={Boolean(draft.googleId)}
                                disabled={sending}
                                onChange={(event) => save({ ...draft, body: event.target.value })}
                            />
                            <footer>
                                {source === "gmail" && !draft.googleId && (
                                    <button
                                        type="button"
                                        className="kw-mail-compose"
                                        disabled={
                                            sending ||
                                            !account.connected ||
                                            !draftAccountMatches ||
                                            draft.deliveryState === "sending" ||
                                            draft.deliveryState === "uncertain"
                                        }
                                        onClick={() => void send()}
                                    >
                                        {sending ? "Sending…" : "Send with Gmail"}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => downloadMail("draft.eml", exportEml(draft), "message/rfc822")}
                                >
                                    <Download size={14} />
                                    Export draft .eml
                                </button>
                                <p>
                                    {draft.deliveryState === "uncertain" || draft.deliveryState === "sending"
                                        ? "Delivery is unconfirmed. Check Gmail Sent before creating another draft."
                                        : draft.googleId
                                          ? "This draft is read-only here. Open Gmail to edit it."
                                          : source === "gmail" && !draftAccountMatches
                                            ? `This draft belongs to ${draft.googleAccount}. Reconnect that account to send it.`
                                            : source === "gmail"
                                              ? "Sends from your connected Google account."
                                              : "Choose a connected Gmail account to send, or export this draft."}
                                </p>
                                <button
                                    type="button"
                                    className="kw-mail-icon"
                                    aria-label="Move draft to trash"
                                    onClick={() => move(draft, "trash")}
                                >
                                    <Trash2 size={15} />
                                </button>
                            </footer>
                        </div>
                    ) : (
                        <div className="kw-mail-reader-layout">
                            <article className="kw-mail-thread">
                                <div className="kw-mail-thread-actions">
                                    <button
                                        type="button"
                                        aria-pressed={selected.starred}
                                        aria-label={selected.starred ? "Unstar email" : "Star email"}
                                        onClick={() => void patchMessage(selected, { starred: !selected.starred })}
                                    >
                                        <Star size={15} fill={selected.starred ? "currentColor" : "none"} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            void patchMessage(selected, { unread: true }).then((success) => {
                                                if (success) setSelectedId(undefined);
                                            });
                                        }}
                                    >
                                        <Mail size={15} />
                                        Unread
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={
                                            selected.folder === "archive" || selected.folder === "trash"
                                                ? "Restore email"
                                                : "Archive email"
                                        }
                                        onClick={() =>
                                            move(
                                                selected,
                                                selected.folder === "archive" || selected.folder === "trash"
                                                    ? "inbox"
                                                    : "archive"
                                            )
                                        }
                                    >
                                        <Archive size={15} />
                                        {selected.folder === "archive" || selected.folder === "trash"
                                            ? "Restore"
                                            : "Archive"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            downloadMail("message.eml", exportEml(selected), "message/rfc822")
                                        }
                                        aria-label="Export selected email"
                                    >
                                        <Download size={15} />
                                    </button>
                                    {selected.folder !== "trash" && (
                                        <button
                                            type="button"
                                            onClick={() => move(selected, "trash")}
                                            aria-label="Move email to trash"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        aria-expanded={showDetails}
                                        onClick={() => setShowDetails(!showDetails)}
                                    >
                                        Details
                                    </button>
                                </div>
                                <h1>{selected.subject || "(No subject)"}</h1>
                                <div className="kw-mail-message-card">
                                    <div className="kw-mail-author">
                                        <span className="kw-mail-avatar">
                                            {(selected.from.trim()[0] || "?").toUpperCase()}
                                        </span>
                                        <div>
                                            <strong>{selected.from}</strong>
                                            <span>to {selected.to || "(Unspecified)"}</span>
                                        </div>
                                        <time dateTime={selected.date}>{new Date(selected.date).toLocaleString()}</time>
                                    </div>
                                    <div className="kw-mail-body">{selected.body || "(Empty message)"}</div>
                                    {!!selected.attachments?.length && (
                                        <p className="kw-mail-attachments">
                                            <Paperclip size={14} />
                                            {selected.attachments.join(", ")}
                                            <span>Names only; attachment contents were not imported.</span>
                                        </p>
                                    )}
                                    <button type="button" className="kw-mail-reply" onClick={() => compose(selected)}>
                                        <PenSquare size={15} />
                                        Reply…
                                    </button>
                                </div>
                            </article>
                            {showDetails && (
                                <aside className="kw-mail-details" aria-label="Email details">
                                    <h3>Details</h3>
                                    <dl>
                                        <dt>From</dt>
                                        <dd>{selected.from}</dd>
                                        <dt>To</dt>
                                        <dd>{selected.to || "—"}</dd>
                                        {selected.cc && (
                                            <>
                                                <dt>Cc</dt>
                                                <dd>{selected.cc}</dd>
                                            </>
                                        )}
                                        <dt>Date</dt>
                                        <dd>{new Date(selected.date).toLocaleString()}</dd>
                                        <dt>Location</dt>
                                        <dd>Local mail archive</dd>
                                        {selected.messageId && (
                                            <>
                                                <dt>Message ID</dt>
                                                <dd>{selected.messageId}</dd>
                                            </>
                                        )}
                                    </dl>
                                </aside>
                            )}
                        </div>
                    )}
                </main>
            </div>
        </section>
    );
}
