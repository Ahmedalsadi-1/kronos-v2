import { BotPixelAvatar } from "@hermes/components/bot-pixel-avatar";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { invalidateBotConversationSessions, type BotConversationRoom } from "./upstream/hermes-bot-mode.js";
import styles from "./workspace-dialog.css?inline";
import {
    BotSettingsSaveError,
    botToolKey,
    botWorkspaceRequest,
    generateBotInstructions,
    loadBotSettings,
    saveBotSettings,
    toolCategory,
    type BotSettings,
    type BotTool,
} from "./workspace-settings";

type Bot = { id: string; title: string };
export function BotWorkspaceDialog({
    bots,
    room,
    onClose,
    onChat,
    onReload,
    onInstructions,
    initialGroup = false,
    initialInstructions = "",
}: {
    bots: Bot[];
    room?: BotConversationRoom;
    onClose: () => void;
    onChat: (bots: Bot[], title: string, instructions: string) => void;
    onReload: () => Promise<void>;
    onInstructions: (instructions: string) => void;
    initialGroup?: boolean;
    initialInstructions?: string;
}) {
    const [page, setPage] = useState(initialGroup ? "group" : "overview");
    const [settings, setSettings] = useState<BotSettings>();
    const [original, setOriginal] = useState<BotSettings>();
    const [section, setSection] = useState("Instructions");
    const [editingName, setEditingName] = useState(false);
    const [selected, setSelected] = useState<string[]>(room?.members || bots.map((bot) => bot.id).slice(0, 6));
    const [groupTitle, setGroupTitle] = useState("");
    const [instructions, setInstructions] = useState(room?.instructions || initialInstructions);
    const [task, setTask] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [groupProfiles, setGroupProfiles] = useState<BotSettings[]>([]);
    const [tools, setTools] = useState<BotTool[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const root = useRef<HTMLDivElement>(null);
    const run = async (work: () => Promise<void>) => {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            await work();
        } catch (failure) {
            if (failure instanceof BotSettingsSaveError && failure.current) {
                setSettings(failure.current);
                setOriginal(failure.current);
                invalidateBotConversationSessions(failure.current.name);
                if (page === "tools") {
                    const profiles = await Promise.all(
                        groupProfiles.map((profile) => loadBotSettings(profile.name).catch(() => profile))
                    );
                    setGroupProfiles(profiles);
                }
            }
            setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            setBusy(false);
        }
    };
    useEffect(() => {
        const previous = document.activeElement as HTMLElement;
        const key = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !busy) onClose();
            if (event.key !== "Tab") return;
            const elements = [
                ...root.current.querySelectorAll<HTMLElement>(
                    "button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled)"
                ),
            ].filter((element) => element.getClientRects().length);
            const first = elements[0],
                last = elements.at(-1);
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            }
            if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        };
        document.addEventListener("keydown", key);
        root.current?.querySelector<HTMLElement>("button")?.focus();
        return () => {
            document.removeEventListener("keydown", key);
            previous?.focus();
        };
    }, [onClose, busy]);
    const openBot = (bot: Bot) =>
        run(async () => {
            const value = await loadBotSettings(bot.id);
            setSettings({ ...value, title: value.title || bot.title });
            setOriginal({ ...value, title: value.title || bot.title });
            setEditingName(false);
            setSection("Instructions");
            setPage("edit");
        });
    const openGroupTools = () =>
        run(async () => {
            const profiles = await Promise.all(
                bots.filter((bot) => selected.includes(bot.id)).map((bot) => loadBotSettings(bot.id))
            );
            if (!profiles.length) throw new Error("Select bots in Groupchat first.");
            setGroupProfiles(profiles);
            const union = new Map<string, BotTool>();
            profiles.forEach((profile) =>
                profile.tools.forEach((tool) => {
                    const existing = union.get(botToolKey(tool));
                    union.set(botToolKey(tool), {
                        ...tool,
                        enabled: existing ? existing.enabled && tool.enabled : tool.enabled,
                    });
                })
            );
            setTools([...union.values()]);
            setPage("tools");
        });
    const chat = (members: Bot[]) => {
        onChat(members, groupTitle.trim() || members.map((bot) => bot.title).join(", "), instructions);
        onClose();
    };
    return createPortal(
        <>
            <style>{styles}</style>
            <div
                className="kronos-bot-scrim"
                onClick={(event) => {
                    if (event.target === event.currentTarget && !busy) onClose();
                }}
            >
                <div
                    className="kronos-bot-popup"
                    ref={root}
                    role="dialog"
                    aria-modal="true"
                    aria-label={
                        page === "edit"
                            ? `Edit ${bots.find((bot) => bot.id === settings?.name)?.title || settings?.name}`
                            : page === "group"
                              ? "Create group chat"
                              : "Manage bots"
                    }
                >
                    <header>
                        <span>
                            Bots /{" "}
                            {page === "overview"
                                ? "Your team"
                                : page === "edit"
                                  ? "Edit bot"
                                  : page === "group"
                                    ? "Groupchat"
                                    : page === "add"
                                      ? "Add member"
                                      : page === "tools"
                                        ? "Tools"
                                        : "Instructions"}
                        </span>
                        <button aria-label="Close bot dialog" disabled={busy} onClick={onClose}>
                            ×
                        </button>
                    </header>
                    {page !== "overview" && (
                        <button
                            className="bot-back"
                            disabled={busy}
                            onClick={() => {
                                setPage("overview");
                                setError("");
                            }}
                        >
                            ← Back
                        </button>
                    )}
                    {error && (
                        <p className="bot-error" role="alert">
                            {error}
                        </p>
                    )}
                    {busy && (
                        <p role="status" className="bot-status">
                            Saving or loading bot settings…
                        </p>
                    )}
                    <fieldset className="bot-content" disabled={busy}>
                        {page === "overview" && (
                            <>
                                <div className="bot-team" aria-hidden="true">
                                    {(bots.length ? bots.slice(0, 3) : [{ id: "default" }]).map((bot) => (
                                        <BotPixelAvatar key={bot.id} id={`bot:${bot.id}`} size={52} />
                                    ))}
                                </div>
                                <h2>{room?.kind === "group" ? room.title : "Your bot team"}</h2>
                                <p className="bot-subtitle">Choose a bot to chat, or bring a team together.</p>
                                <div className="bot-list">
                                    {bots.map((bot) => (
                                        <div className="bot-row" key={bot.id}>
                                            <BotPixelAvatar id={`bot:${bot.id}`} size={28} />
                                            <span>{bot.title}</span>
                                            <button
                                                className="bot-edit"
                                                aria-label={`Edit ${bot.title}`}
                                                onClick={() => void openBot(bot)}
                                            >
                                                Edit
                                            </button>
                                            <button aria-label={`Chat with ${bot.title}`} onClick={() => chat([bot])}>
                                                ›
                                            </button>
                                        </div>
                                    ))}
                                    {!bots.length && <p className="bot-status">No bots yet. Add a member to start.</p>}
                                    <div className="bot-actions">
                                        <button onClick={() => setPage("add")}>＋ Add member</button>
                                        <button onClick={() => setPage("group")}>Groupchat ↗</button>
                                    </div>
                                </div>
                                <button className="bot-nav-row" onClick={openGroupTools}>
                                    Tools <span>›</span>
                                </button>
                                <button className="bot-nav-row" onClick={() => setPage("instructions")}>
                                    Instructions <span>›</span>
                                </button>
                                <footer>
                                    <span>{bots.length} bots</span>
                                    <button className="bot-primary" onClick={() => setPage("group")}>
                                        Open group chat ↗
                                    </button>
                                </footer>
                            </>
                        )}
                        {page === "group" && (
                            <>
                                <h2>Groupchat</h2>
                                <p>Select 2–6 bots for a shared conversation.</p>
                                <label>
                                    Group name
                                    <input
                                        value={groupTitle}
                                        placeholder="Optional group name"
                                        onChange={(event) => setGroupTitle(event.target.value)}
                                    />
                                </label>
                                <div className="bot-list">
                                    {bots.map((bot) => (
                                        <label className="bot-row bot-check" key={bot.id}>
                                            <BotPixelAvatar id={`bot:${bot.id}`} size={28} />
                                            <span>{bot.title}</span>
                                            <input
                                                type="checkbox"
                                                checked={selected.includes(bot.id)}
                                                disabled={!selected.includes(bot.id) && selected.length >= 6}
                                                onChange={(event) =>
                                                    setSelected((current) =>
                                                        event.target.checked
                                                            ? [...current, bot.id]
                                                            : current.filter((name) => name !== bot.id)
                                                    )
                                                }
                                            />
                                        </label>
                                    ))}
                                </div>
                                <footer>
                                    <span>{selected.length} selected</span>
                                    <button
                                        className="bot-primary"
                                        disabled={selected.length < 2 || selected.length > 6}
                                        onClick={() => chat(bots.filter((bot) => selected.includes(bot.id)))}
                                    >
                                        Open groupchat
                                    </button>
                                </footer>
                            </>
                        )}
                        {page === "edit" && settings && (
                            <>
                                <div className="bot-name-heading">
                                    <h2>Edit {settings.title || settings.name}</h2>
                                    <button className="bot-edit" onClick={() => setEditingName((value) => !value)}>
                                        {editingName ? "Done" : "Edit name"}
                                    </button>
                                </div>
                                {editingName && (
                                    <label>
                                        Bot name
                                        <input
                                            autoFocus
                                            required
                                            maxLength={80}
                                            value={settings.title || ""}
                                            onChange={(event) =>
                                                setSettings({ ...settings, title: event.target.value })
                                            }
                                        />
                                        <small>Handle: @{settings.name}</small>
                                    </label>
                                )}
                                <div className="bot-pills" role="tablist" aria-label="Bot settings">
                                    {["Instructions", "Tools", "Admin level"].map((name) => (
                                        <button
                                            key={name}
                                            role="tab"
                                            aria-selected={section === name}
                                            onClick={() => setSection(name)}
                                        >
                                            {name}
                                        </button>
                                    ))}
                                </div>
                                {section === "Instructions" && (
                                    <label>
                                        Bot instructions
                                        <textarea
                                            rows={7}
                                            value={settings.soul}
                                            onChange={(event) => setSettings({ ...settings, soul: event.target.value })}
                                        />
                                    </label>
                                )}
                                {section === "Tools" && (
                                    <>
                                        {settings.role === "Viewer" && (
                                            <p>Viewers chat without tools. Choose Member or Admin to enable tools.</p>
                                        )}
                                        <fieldset className="bot-content" disabled={settings.role === "Viewer"}>
                                            <ToolPicker
                                                tools={settings.tools}
                                                onChange={(tools) => setSettings({ ...settings, tools })}
                                            />
                                        </fieldset>
                                    </>
                                )}
                                {section === "Admin level" && (
                                    <>
                                        <p>Role in the team. System approvals always apply.</p>
                                        {(["Viewer", "Member", "Admin"] as const).map((role) => (
                                            <label className="bot-role" key={role}>
                                                <input
                                                    type="radio"
                                                    name="bot-role"
                                                    checked={settings.role === role}
                                                    onChange={() => setSettings({ ...settings, role })}
                                                />
                                                <span>
                                                    <strong>{role}</strong>
                                                    <small>
                                                        {role === "Viewer"
                                                            ? "Chat without tools."
                                                            : role === "Member"
                                                              ? "Use selected tools with existing approvals."
                                                              : "Dispatch jobs to teammates and review their results. Keeps existing approvals."}
                                                    </small>
                                                </span>
                                            </label>
                                        ))}
                                    </>
                                )}
                                <footer>
                                    <span>Applies to this bot in all chats</span>
                                    <button
                                        className="bot-primary"
                                        disabled={!settings.title?.trim()}
                                        onClick={() =>
                                            void run(async () => {
                                                await saveBotSettings(settings, original);
                                                invalidateBotConversationSessions(settings.name);
                                                await onReload();
                                                setPage("overview");
                                            })
                                        }
                                    >
                                        Save changes
                                    </button>
                                </footer>
                            </>
                        )}
                        {page === "tools" && (
                            <>
                                <h2>Tools</h2>
                                <p>Apply tool access to the selected group bots.</p>
                                <ToolPicker tools={tools} onChange={setTools} />
                                <footer>
                                    <span>{groupProfiles.length} bots · Existing approvals apply</span>
                                    <button
                                        className="bot-primary"
                                        onClick={() =>
                                            void run(async () => {
                                                for (const profile of groupProfiles) {
                                                    await saveBotSettings(
                                                        {
                                                            ...profile,
                                                            tools: profile.tools.map((tool) => ({
                                                                ...tool,
                                                                enabled: !!tools.find(
                                                                    (item) => botToolKey(item) === botToolKey(tool)
                                                                )?.enabled,
                                                            })),
                                                        },
                                                        profile
                                                    );
                                                    invalidateBotConversationSessions(profile.name);
                                                }
                                                setPage("overview");
                                            })
                                        }
                                    >
                                        Save tools
                                    </button>
                                </footer>
                            </>
                        )}
                        {page === "instructions" && (
                            <>
                                <h2>Instructions</h2>
                                <label>
                                    Describe the task
                                    <input
                                        placeholder="What should the team work on?"
                                        value={task}
                                        onChange={(event) => setTask(event.target.value)}
                                    />
                                </label>
                                <div className="bot-generate">
                                    <span>Uses the selected bots’ enabled tools</span>
                                    <button
                                        onClick={() =>
                                            void run(async () => {
                                                const profiles = await Promise.all(
                                                    bots
                                                        .filter((bot) => selected.includes(bot.id))
                                                        .map((bot) => loadBotSettings(bot.id))
                                                );
                                                setInstructions(
                                                    await generateBotInstructions(
                                                        task,
                                                        profiles.flatMap((profile) => profile.tools)
                                                    )
                                                );
                                            })
                                        }
                                    >
                                        Generate instructions
                                    </button>
                                </div>
                                <label>
                                    Group instructions
                                    <textarea
                                        rows={7}
                                        value={instructions}
                                        onChange={(event) => setInstructions(event.target.value)}
                                    />
                                </label>
                                <footer>
                                    <span>
                                        {room
                                            ? "Applies to the current conversation"
                                            : "Applies to the next conversation"}
                                    </span>
                                    <button
                                        className="bot-primary"
                                        onClick={() => {
                                            void run(async () => {
                                                onInstructions(instructions);
                                                setPage("overview");
                                            });
                                        }}
                                    >
                                        Save instructions
                                    </button>
                                </footer>
                            </>
                        )}
                        {page === "add" && (
                            <>
                                <h2>Add member</h2>
                                <label>
                                    Bot name
                                    <input
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        placeholder="e.g. researcher"
                                    />
                                </label>
                                <label>
                                    Role or description
                                    <textarea
                                        rows={3}
                                        value={description}
                                        onChange={(event) => setDescription(event.target.value)}
                                    />
                                </label>
                                <footer>
                                    <span>Creates an agent profile</span>
                                    <button
                                        className="bot-primary"
                                        disabled={!name.trim()}
                                        onClick={() =>
                                            void run(async () => {
                                                if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name.trim()))
                                                    throw new Error(
                                                        "Use letters, numbers, hyphens, or underscores for the bot name."
                                                    );
                                                await botWorkspaceRequest("profiles.create", {
                                                    name: name.trim(),
                                                    description,
                                                    soul: description,
                                                    clone_from: "default",
                                                });
                                                await onReload();
                                                setName("");
                                                setDescription("");
                                                setPage("overview");
                                            })
                                        }
                                    >
                                        Add member
                                    </button>
                                </footer>
                            </>
                        )}
                    </fieldset>
                </div>
            </div>
        </>,
        document.body
    );
}
export function ToolPicker({ tools, onChange }: { tools: BotTool[]; onChange: (tools: BotTool[]) => void }) {
    const groups: string[] = [...new Set(tools.map(toolCategory))];
    const [category, setCategory] = useState("");
    const current = groups.includes(category) ? category : groups[0];
    return (
        <>
            <div className="bot-pills" role="tablist" aria-label="Tool categories">
                {groups.map((group) => (
                    <button key={group} role="tab" aria-selected={current === group} onClick={() => setCategory(group)}>
                        {group} {tools.filter((tool) => toolCategory(tool) === group && tool.enabled).length || ""}
                    </button>
                ))}
            </div>
            <div className="bot-tool-options" role="tabpanel" aria-label={current}>
                {tools
                    .filter((tool) => toolCategory(tool) === current)
                    .map((tool) => (
                        <label key={botToolKey(tool)} title={tool.description}>
                            <input
                                type="checkbox"
                                checked={tool.enabled}
                                onChange={(event) =>
                                    onChange(
                                        tools.map((item) =>
                                            botToolKey(item) === botToolKey(tool)
                                                ? { ...item, enabled: event.target.checked }
                                                : item
                                        )
                                    )
                                }
                            />
                            {tool.label || tool.name}
                        </label>
                    ))}
            </div>
            <p className="bot-status">
                {tools.filter((tool) => tool.enabled).length} selected · Configured access; availability is checked when
                used
            </p>
        </>
    );
}
